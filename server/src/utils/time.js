export function formatDateStr(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayDateStr(now = new Date()) {
  return formatDateStr(now);
}

export function addDaysStr(daysOffset, now = new Date()) {
  const d = new Date(now);
  d.setDate(d.getDate() + daysOffset);
  return formatDateStr(d);
}

export function isValidDateStr(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const parsed = new Date(y, m - 1, d);
  return parsed.getFullYear() === y && parsed.getMonth() === m - 1 && parsed.getDate() === d;
}

export function isSlotInPast(dateStr, startHour, now = new Date()) {
  const today = getTodayDateStr(now);
  if (dateStr < today) return true;
  if (dateStr > today) return false;
  return Number(startHour) <= now.getHours();
}

export function buildHoursArray(startHour, endHour) {
  const start = Number(startHour);
  const end = Number(endHour);
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end > 24 || end <= start) {
    return null;
  }
  const hours = [];
  for (let h = start; h < end; h += 1) {
    hours.push(h);
  }
  return hours;
}

export function formatHourRange(startHour, endHour) {
  const pad = (h) => `${String(h).padStart(2, '0')}:00`;
  return `${pad(startHour)} - ${pad(endHour)}`;
}
