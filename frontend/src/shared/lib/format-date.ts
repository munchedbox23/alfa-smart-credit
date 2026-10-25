const LOCALE = "ru-RU";
const YEAR_SUFFIX = /\s?г\.$/;

function format(value: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(LOCALE, options).format(new Date(value));
}

export function formatLongDate(value: string) {
  return format(value, { day: "numeric", month: "long", year: "numeric" }).replace(YEAR_SUFFIX, "");
}

export function formatDayMonth(value: string) {
  return format(value, { day: "numeric", month: "long" });
}

export function formatTime(value: string) {
  return format(value, { hour: "2-digit", minute: "2-digit" });
}

export function formatDayMonthTime(value: string) {
  return `${formatDayMonth(value)}, ${formatTime(value)}`;
}

export function toDateInputValue(date: Date) {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function addDays(days: number, from = new Date()) {
  const date = new Date(from);
  date.setDate(date.getDate() + days);

  return date;
}
