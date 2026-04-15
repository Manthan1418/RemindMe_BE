const QUEUE_NAME = process.env.QUEUE_NAME || "reminders";
const REDIS_EVENTS_CHANNEL = process.env.REDIS_EVENTS_CHANNEL || "reminders:events";
const ALARM_RETRY_INTERVAL_MINUTES = Number(process.env.ALARM_RETRY_INTERVAL_MINUTES || 60);

module.exports = {
  QUEUE_NAME,
  REDIS_EVENTS_CHANNEL,
  ALARM_RETRY_INTERVAL_MINUTES,
};
