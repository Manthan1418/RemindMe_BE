require("dotenv").config();
const { startReminderWorker } = require("./src/queue/worker");

startReminderWorker();
console.log("Dedicated reminder worker started");
