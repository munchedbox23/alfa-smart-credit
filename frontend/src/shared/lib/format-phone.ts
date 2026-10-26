const RUSSIAN_PHONE = /^\+7(\d{3})(\d{3})(\d{2})(\d{2})$/;

export function formatPhone(value: string) {
  const match = RUSSIAN_PHONE.exec(value);

  return match ? `+7 ${match[1]} ${match[2]}-${match[3]}-${match[4]}` : value;
}

export function getInitials(fullName: string) {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
