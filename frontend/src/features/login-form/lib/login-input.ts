const PHONE_LENGTH = 11;

export function looksLikePhone(value: string) {
  const trimmed = value.trim();

  return /^[+\d]/.test(trimmed) && !/[^\d\s+()-]/.test(trimmed);
}

export function getPhoneDigits(value: string) {
  return value.replace(/\D/g, "");
}

function normalizeDigits(digits: string) {
  if (digits.startsWith("8")) {
    return `7${digits.slice(1)}`;
  }

  return digits.startsWith("7") ? digits : `7${digits}`;
}

function formatPhone(digits: string) {
  const rest = digits.slice(1);
  const code = rest.slice(0, 3);
  const first = rest.slice(3, 6);
  const second = rest.slice(6, 8);
  const third = rest.slice(8, 10);

  let result = "+7";

  if (code) {
    result += ` (${code}`;
  }

  if (first) {
    result += `) ${first}`;
  }

  if (second) {
    result += `-${second}`;
  }

  if (third) {
    result += `-${third}`;
  }

  return result;
}

export function formatLoginInput(next: string, previous = "") {
  if (!looksLikePhone(next)) {
    return next;
  }

  let digits = getPhoneDigits(next);

  if (next.length < previous.length && digits === getPhoneDigits(previous)) {
    digits = digits.slice(0, -1);
  }

  if (!digits) {
    return next.includes("+") ? "+" : "";
  }

  return formatPhone(normalizeDigits(digits).slice(0, PHONE_LENGTH));
}

export function isPhoneComplete(value: string) {
  return getPhoneDigits(value).length === PHONE_LENGTH;
}
