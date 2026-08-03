export const MONTH_LABELS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export type DatePickerParts = {
  year: number;
  month: number;
  day: number;
};

export type TimePeriod = "AM" | "PM";

export type TimePickerParts = {
  hour: number;
  minute: number;
  period: TimePeriod;
};

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function formatDatePickerValue(parts: DatePickerParts): string {
  return `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
}

export function datePickerPartsFromValue(
  value: string,
  today = new Date(),
): DatePickerParts {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (
      year >= 1800 &&
      month >= 1 &&
      month <= 12 &&
      day >= 1 &&
      day <= daysInMonth(year, month)
    ) {
      return { year, month, day };
    }
  }

  const year = Math.max(1800, today.getFullYear() - 30);
  const month = today.getMonth() + 1;
  return {
    year,
    month,
    day: Math.min(today.getDate(), daysInMonth(year, month)),
  };
}

export function isFutureBirthDate(value: string, today = new Date()): boolean {
  const todayValue = formatDatePickerValue({
    year: today.getFullYear(),
    month: today.getMonth() + 1,
    day: today.getDate(),
  });
  return value > todayValue;
}

export function timePickerPartsFromValue(value: string): TimePickerParts {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return { hour: 12, minute: 0, period: "PM" };

  const hour24 = Number(match[1]);
  const minute = Number(match[2]);
  if (hour24 < 0 || hour24 > 23 || minute < 0 || minute > 59) {
    return { hour: 12, minute: 0, period: "PM" };
  }

  return {
    hour: hour24 % 12 || 12,
    minute,
    period: hour24 >= 12 ? "PM" : "AM",
  };
}

export function formatTimePickerValue(parts: TimePickerParts): string {
  const hour24 =
    parts.period === "AM"
      ? parts.hour === 12
        ? 0
        : parts.hour
      : parts.hour === 12
        ? 12
        : parts.hour + 12;
  return `${String(hour24).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}`;
}
