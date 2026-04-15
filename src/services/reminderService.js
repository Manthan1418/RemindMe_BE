const { ReminderStatus, ReminderType, RepeatInterval } = require("@prisma/client");
const prisma = require("./prisma");
const {
  normalizeAlertOffsets,
  parseReminderDate,
  nextRecurringDate,
} = require("../utils/reminderTime");
const {
  scheduleReminderJobs,
  scheduleSnooze,
  clearReminderJobs,
} = require("./reminderSchedulerService");

function normalizeReminderInput(payload) {
  const type = payload.type || "ONE_TIME";
  const repeat = payload.repeat || "NONE";

  if (!Object.values(ReminderType).includes(type)) {
    throw new Error("Invalid reminder type");
  }

  if (!Object.values(RepeatInterval).includes(repeat)) {
    throw new Error("Invalid repeat interval");
  }

  return {
    userId: payload.userId || "demo-user",
    title: payload.title?.trim(),
    description: payload.description?.trim() || null,
    datetime: parseReminderDate(payload.datetime),
    type,
    repeat,
    alertOffsets: normalizeAlertOffsets(payload.alertOffsets),
  };
}

async function createReminder(payload) {
  const data = normalizeReminderInput(payload);

  if (!data.title) {
    throw new Error("Title is required");
  }

  if (data.type === "RECURRING" && data.repeat === "NONE") {
    throw new Error("Recurring reminders must include repeat interval");
  }

  const reminder = await prisma.reminder.create({
    data,
  });

  await scheduleReminderJobs(reminder);
  return reminder;
}

async function getAllReminders(userId) {
  const where = userId ? { userId } : undefined;
  return prisma.reminder.findMany({
    where,
    orderBy: [{ datetime: "asc" }],
  });
}

async function patchReminder(reminderId, payload) {
  const reminder = await prisma.reminder.findUnique({ where: { id: reminderId } });
  if (!reminder) {
    throw new Error("Reminder not found");
  }

  if (payload.action === "snooze") {
    const minutes = Number(payload.minutes);
    if (![5, 10, 30].includes(minutes)) {
      throw new Error("Invalid snooze duration");
    }

    const snoozeUntil = await scheduleSnooze(reminder, minutes);
    return prisma.reminder.update({
      where: { id: reminder.id },
      data: {
        status: ReminderStatus.SNOOZED,
        snoozeUntil,
      },
    });
  }

  if (payload.action === "dismiss") {
    const status = reminder.type === ReminderType.UNTIL_DONE ? ReminderStatus.PENDING : ReminderStatus.COMPLETED;
    return prisma.reminder.update({
      where: { id: reminder.id },
      data: {
        status,
        snoozeUntil: null,
      },
    });
  }

  if (payload.status) {
    if (!Object.values(ReminderStatus).includes(payload.status)) {
      throw new Error("Invalid status value");
    }

    if (payload.status === ReminderStatus.COMPLETED) {
      await clearReminderJobs(reminder.id);
    }

    return prisma.reminder.update({
      where: { id: reminder.id },
      data: {
        status: payload.status,
      },
    });
  }

  const updateData = {};
  if (payload.title !== undefined) updateData.title = payload.title;
  if (payload.description !== undefined) updateData.description = payload.description;
  if (payload.datetime !== undefined) updateData.datetime = parseReminderDate(payload.datetime);
  if (payload.repeat !== undefined) updateData.repeat = payload.repeat;
  if (payload.alertOffsets !== undefined) updateData.alertOffsets = normalizeAlertOffsets(payload.alertOffsets);

  const updatedReminder = await prisma.reminder.update({
    where: { id: reminder.id },
    data: updateData,
  });

  await scheduleReminderJobs(updatedReminder);
  return updatedReminder;
}

async function deleteReminder(reminderId) {
  await clearReminderJobs(reminderId);
  return prisma.reminder.delete({ where: { id: reminderId } });
}

async function rescheduleRecurringReminder(reminder) {
  if (reminder.type !== ReminderType.RECURRING || reminder.repeat === RepeatInterval.NONE) {
    return null;
  }

  const nextDate = nextRecurringDate(reminder.datetime, reminder.repeat);
  if (!nextDate) {
    return null;
  }

  const updated = await prisma.reminder.update({
    where: { id: reminder.id },
    data: {
      datetime: nextDate,
      status: ReminderStatus.PENDING,
      snoozeUntil: null,
    },
  });

  await scheduleReminderJobs(updated);
  return updated;
}

module.exports = {
  createReminder,
  getAllReminders,
  patchReminder,
  deleteReminder,
  rescheduleRecurringReminder,
};
