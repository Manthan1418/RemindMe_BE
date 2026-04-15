const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const reminderRoutes = require("./routes/reminderRoutes");

function buildApp() {
  const app = express();

  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
      credentials: true,
    })
  );
  app.use(helmet());
  app.use(morgan("combined"));
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.json({ ok: true, service: "remindme-pro-api" });
  });

  app.use("/api", reminderRoutes);

  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  });

  return app;
}

module.exports = {
  buildApp,
};
