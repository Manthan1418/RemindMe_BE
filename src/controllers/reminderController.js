const reminderService = require("../services/reminderService");

async function createReminder(req, res) {
  try {
    const reminder = await reminderService.createReminder(req.body);
    res.status(201).json(reminder);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
}

async function getReminders(req, res) {
  try {
    const reminders = await reminderService.getAllReminders(req.query.userId);
    res.json(reminders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

async function patchReminder(req, res) {
  try {
    const reminder = await reminderService.patchReminder(req.params.id, req.body);
    res.json(reminder);
  } catch (error) {
    const statusCode = error.message === "Reminder not found" ? 404 : 400;
    res.status(statusCode).json({ message: error.message });
  }
}

async function deleteReminder(req, res) {
  try {
    await reminderService.deleteReminder(req.params.id);
    res.status(204).send();
  } catch (error) {
    const statusCode = error.code === "P2025" ? 404 : 400;
    res.status(statusCode).json({ message: error.message || "Delete failed" });
  }
}

module.exports = {
  createReminder,
  getReminders,
  patchReminder,
  deleteReminder,
};
