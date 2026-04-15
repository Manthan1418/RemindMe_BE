const IORedis = require("ioredis");
const { REDIS_EVENTS_CHANNEL } = require("../utils/constants");

const redisPub = new IORedis({
  host: process.env.REDIS_HOST || "127.0.0.1",
  port: Number(process.env.REDIS_PORT || 6379),
  password: process.env.REDIS_PASSWORD || undefined,
  db: Number(process.env.REDIS_DB || 0),
  maxRetriesPerRequest: null,
});

const redisSub = new IORedis({
  host: process.env.REDIS_HOST || "127.0.0.1",
  port: Number(process.env.REDIS_PORT || 6379),
  password: process.env.REDIS_PASSWORD || undefined,
  db: Number(process.env.REDIS_DB || 0),
  maxRetriesPerRequest: null,
});

async function publishReminderEvent(event) {
  await redisPub.publish(REDIS_EVENTS_CHANNEL, JSON.stringify(event));
}

async function subscribeReminderEvents(onEvent) {
  await redisSub.subscribe(REDIS_EVENTS_CHANNEL);
  redisSub.on("message", (channel, message) => {
    if (channel !== REDIS_EVENTS_CHANNEL) {
      return;
    }

    try {
      onEvent(JSON.parse(message));
    } catch (error) {
      console.error("Failed to parse event payload", error);
    }
  });
}

module.exports = {
  publishReminderEvent,
  subscribeReminderEvents,
};
