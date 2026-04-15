const { Worker } = require("bullmq");
const { ReminderStatus, ReminderType } = require("@prisma/client");
const { connection } = require("./queue");
const { QUEUE_NAME, ALARM_RETRY_INTERVAL_MINUTES } = require("../utils/constants");
const prisma = require("../services/prisma");
const {
  scheduleUntilDoneRetry,
} = require("../services/reminderSchedulerService");
const { publishReminderEvent } = require("../services/eventBus");
const { rescheduleRecurringReminder } = require("../services/reminderService");

function buildReminderPayload(reminder, alertOffsetMinutes) {
  return {
    id: reminder.id,
    userId: reminder.userId,
    title: reminder.title,
    description: reminder.description,
    datetime: reminder.datetime,
    type: reminder.type,
    repeat: reminder.repeat,
    alertOffsetMinutes,
  };
}

function startReminderWorker() {
  const worker = new Worker(
    QUEUE_NAME,
    async (job) => {
      const { reminderId, alertOffsetMinutes = 0 } = job.data;
      const reminder = await prisma.reminder.findUnique({ where: { id: reminderId } });

      if (!reminder) {
        return;
      }

      if (reminder.status === ReminderStatus.COMPLETED) {
        return;
      }

      const payload = buildReminderPayload(reminder, alertOffsetMinutes);
      await publishReminderEvent({
        type: "reminder:trigger",
        reminder: payload,
      });

      if (alertOffsetMinutes === 0 && reminder.type === ReminderType.RECURRING) {
        await rescheduleRecurringReminder(reminder);
        return;
      }

      if (alertOffsetMinutes === 0 && reminder.type === ReminderType.UNTIL_DONE) {
        const latestReminder = await prisma.reminder.findUnique({ where: { id: reminder.id } });
        if (latestReminder && latestReminder.status !== ReminderStatus.COMPLETED) {
          await scheduleUntilDoneRetry(latestReminder, ALARM_RETRY_INTERVAL_MINUTES);
        }
      }
    },
    {
      connection,
      concurrency: 10,
    }
  );

  worker.on("completed", (job) => {
    console.log(`Job completed: ${job.id}`);
  });

  worker.on("failed", (job, error) => {
    console.error(`Job failed: ${job?.id}`, error);
  });

  return worker;
}

module.exports = {
  startReminderWorker,
};
