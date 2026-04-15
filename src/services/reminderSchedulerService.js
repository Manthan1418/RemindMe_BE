const { reminderQueue } = require("../queue/queue");
const { computeDelayMs } = require("../utils/reminderTime");

async function clearReminderJobs(reminderId) {
  const jobs = await reminderQueue.getJobs(["wait", "delayed", "prioritized", "active"]);
  const deletions = jobs
    .filter((job) => job.data?.reminderId === reminderId)
    .map((job) => job.remove());

  await Promise.allSettled(deletions);
}

async function scheduleReminderJobs(reminder) {
  await clearReminderJobs(reminder.id);

  const createdJobs = [];
  for (const alertOffsetMinutes of reminder.alertOffsets) {
    const triggerAt = new Date(reminder.datetime.getTime() - alertOffsetMinutes * 60 * 1000);
    const delay = computeDelayMs(triggerAt);

    const job = await reminderQueue.add(
      "trigger-reminder",
      {
        reminderId: reminder.id,
        alertOffsetMinutes,
      },
      {
        delay,
        jobId: `${reminder.id}:${alertOffsetMinutes}:${triggerAt.getTime()}`,
      }
    );

    createdJobs.push(job.id);
  }

  return createdJobs;
}

async function scheduleSnooze(reminder, snoozeMinutes) {
  const snoozeUntil = new Date(Date.now() + snoozeMinutes * 60 * 1000);
  const delay = computeDelayMs(snoozeUntil);

  await reminderQueue.add(
    "trigger-reminder",
    {
      reminderId: reminder.id,
      alertOffsetMinutes: 0,
      source: "snooze",
    },
    {
      delay,
      jobId: `${reminder.id}:snooze:${snoozeUntil.getTime()}`,
    }
  );

  return snoozeUntil;
}

async function scheduleUntilDoneRetry(reminder, intervalMinutes) {
  const retryAt = new Date(Date.now() + intervalMinutes * 60 * 1000);

  await reminderQueue.add(
    "trigger-reminder",
    {
      reminderId: reminder.id,
      alertOffsetMinutes: 0,
      source: "until-done",
    },
    {
      delay: computeDelayMs(retryAt),
      jobId: `${reminder.id}:until-done:${retryAt.getTime()}`,
    }
  );
}

module.exports = {
  clearReminderJobs,
  scheduleReminderJobs,
  scheduleSnooze,
  scheduleUntilDoneRetry,
};
