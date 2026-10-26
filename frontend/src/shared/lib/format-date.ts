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

const MS_IN_MINUTE = 60_000;
const MINUTES_IN_HOUR = 60;
const HOURS_IN_DAY = 24;

export function formatRelativeTime(value: string, now = Date.now()) {
  const minutes = Math.round((now - new Date(value).getTime()) / MS_IN_MINUTE);

  if (minutes < 1) {
    return "только что";
  }
  if (minutes < MINUTES_IN_HOUR) {
    return `${minutes} мин назад`;
  }

  const hours = Math.round(minutes / MINUTES_IN_HOUR);

  if (hours < HOURS_IN_DAY) {
    return `${hours} ч назад`;
  }

  return formatDayMonth(value);
}

export function formatDuration(totalMinutes: number) {
  const minutes = Math.max(0, Math.round(totalMinutes));

  if (minutes < MINUTES_IN_HOUR) {
    return `${minutes} мин`;
  }

  const hours = Math.floor(minutes / MINUTES_IN_HOUR);

  if (hours < HOURS_IN_DAY) {
    const rest = minutes % MINUTES_IN_HOUR;

    return rest === 0 ? `${hours} ч` : `${hours} ч ${rest} мин`;
  }

  const days = Math.floor(hours / HOURS_IN_DAY);
  const restHours = hours % HOURS_IN_DAY;

  return restHours === 0 ? `${days} д` : `${days} д ${restHours} ч`;
}
