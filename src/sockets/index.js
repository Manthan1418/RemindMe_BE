const { subscribeReminderEvents } = require("../services/eventBus");

function initializeSocket(io) {
  io.on("connection", (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    socket.on("disconnect", () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  subscribeReminderEvents((event) => {
    io.emit(event.type, event.reminder);
  }).catch((error) => {
    console.error("Failed to subscribe reminder events", error);
  });
}

module.exports = {
  initializeSocket,
};
