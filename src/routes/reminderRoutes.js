const express = require("express");
const controller = require("../controllers/reminderController");

const router = express.Router();

router.post("/reminders", controller.createReminder);
router.get("/reminders", controller.getReminders);
router.patch("/reminders/:id", controller.patchReminder);
router.delete("/reminders/:id", controller.deleteReminder);

module.exports = router;
