const { Queue } = require("bullmq");
const IORedis = require("ioredis");
const { QUEUE_NAME } = require("../utils/constants");

const connection = new IORedis({
  host: process.env.REDIS_HOST || "127.0.0.1",
  port: Number(process.env.REDIS_PORT || 6379),
  password: process.env.REDIS_PASSWORD || undefined,
  db: Number(process.env.REDIS_DB || 0),
  maxRetriesPerRequest: null,
});

const reminderQueue = new Queue(QUEUE_NAME, {
  connection,
  defaultJobOptions: {
    removeOnComplete: 1000,
    removeOnFail: 1000,
    attempts: 5,
    backoff: {
      type: "exponential",
      delay: 1000,
    },
  },
});

module.exports = {
  connection,
  reminderQueue,
};
