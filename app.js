require("dotenv").config();
const http = require("http");
const { Server } = require("socket.io");
const { buildApp } = require("./src/app");
const { initializeSocket } = require("./src/sockets");
const { startReminderWorker } = require("./src/queue/worker");

const app = buildApp();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
    credentials: true,
  },
});

initializeSocket(io);

if (process.env.ENABLE_EMBEDDED_WORKER === "true") {
  startReminderWorker();
  console.log("Embedded worker enabled");
}

const PORT = Number(process.env.PORT || 5000);

server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
