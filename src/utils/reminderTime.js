function parseReminderDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid datetime provided");
  }

  return date;
}

function computeDelayMs(targetDate) {
  return Math.max(0, targetDate.getTime() - Date.now());
}

function nextRecurringDate(current, repeat) {
  const date = new Date(current);

  if (repeat === "DAILY") {
    date.setDate(date.getDate() + 1);
    return date;
  }

  if (repeat === "WEEKLY") {
    date.setDate(date.getDate() + 7);
    return date;
  }

  if (repeat === "MONTHLY") {
    date.setMonth(date.getMonth() + 1);
    return date;
  }

  return null;
}

function normalizeAlertOffsets(offsets) {
  if (!Array.isArray(offsets) || offsets.length === 0) {
    return [0];
  }

  return Array.from(
    new Set(
      offsets
        .map((value) => Number(value))
        .filter((value) => Number.isFinite(value) && value >= 0)
    )
  ).sort((a, b) => b - a);
}

module.exports = {
  parseReminderDate,
  computeDelayMs,
  nextRecurringDate,
  normalizeAlertOffsets,
};
