import assert from "node:assert/strict";
import test from "node:test";

import {
  datePickerPartsFromValue,
  daysInMonth,
  formatDatePickerValue,
  formatTimePickerValue,
  isFutureBirthDate,
  timePickerPartsFromValue,
} from "../lib/pickers.ts";

test("date wheel respects leap years and valid month lengths", () => {
  assert.equal(daysInMonth(1900, 2), 28);
  assert.equal(daysInMonth(2000, 2), 29);
  assert.equal(daysInMonth(2024, 2), 29);
  assert.equal(daysInMonth(1985, 2), 28);
  assert.equal(daysInMonth(2026, 4), 30);
});

test("date wheel parses, formats, and falls back deterministically", () => {
  assert.deepEqual(datePickerPartsFromValue("1985-02-06"), {
    year: 1985,
    month: 2,
    day: 6,
  });
  assert.deepEqual(
    datePickerPartsFromValue("", new Date(2026, 7, 2, 12, 0, 0)),
    { year: 1996, month: 8, day: 2 },
  );
  assert.equal(
    formatDatePickerValue({ year: 1985, month: 2, day: 6 }),
    "1985-02-06",
  );
});

test("date wheel rejects future values relative to the local date", () => {
  const today = new Date(2026, 7, 2, 12, 0, 0);
  assert.equal(isFutureBirthDate("2026-08-02", today), false);
  assert.equal(isFutureBirthDate("2026-08-03", today), true);
  assert.equal(isFutureBirthDate("1985-02-06", today), false);
});

test("time wheel converts cleanly between 12-hour display and 24-hour values", () => {
  assert.deepEqual(timePickerPartsFromValue("00:00"), {
    hour: 12,
    minute: 0,
    period: "AM",
  });
  assert.deepEqual(timePickerPartsFromValue("12:00"), {
    hour: 12,
    minute: 0,
    period: "PM",
  });
  assert.deepEqual(timePickerPartsFromValue("13:05"), {
    hour: 1,
    minute: 5,
    period: "PM",
  });
  assert.equal(formatTimePickerValue({ hour: 12, minute: 0, period: "AM" }), "00:00");
  assert.equal(formatTimePickerValue({ hour: 12, minute: 0, period: "PM" }), "12:00");
  assert.equal(formatTimePickerValue({ hour: 1, minute: 5, period: "PM" }), "13:05");
});

