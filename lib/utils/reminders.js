/**
 * Reading reminder utilities:
 * - Generates standards-compliant RFC 5545 .ics daily calendar reminders
 * - Checks and triggers optional browser Notification alerts cleanly
 */

export function parseReminderTime(timeStr = "08:00") {
  const match = String(timeStr || "").match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return { hour: 8, minute: 0 };
  const hour = Math.min(Math.max(Number(match[1]), 0), 23);
  const minute = Math.min(Math.max(Number(match[2]), 0), 59);
  return { hour, minute };
}

export function formatReminderTime(timeStr = "08:00") {
  const { hour, minute } = parseReminderTime(timeStr);
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${String(minute).padStart(2, "0")} ${period}`;
}

function escapeIcsText(value) {
  return String(value || "")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

function formatIcsLocalDateTime(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${y}${m}${d}T${hh}${mm}00`;
}

export function buildDailyReminderIcs({
  time = "08:00",
  label = "Quiet Scripture Reading",
  now = new Date(),
} = {}) {
  const { hour, minute } = parseReminderTime(time);
  const start = new Date(now);
  start.setHours(hour, minute, 0, 0);
  if (start.getTime() <= now.getTime()) {
    start.setDate(start.getDate() + 1);
  }
  const end = new Date(start.getTime() + 15 * 60000);

  const stamp = formatIcsLocalDateTime(now);
  const dtStart = formatIcsLocalDateTime(start);
  const dtEnd = formatIcsLocalDateTime(end);
  const summary = `VerseBeliever — ${String(label || "Quiet Scripture Reading").trim()}`;

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//VerseBeliever//Scripture Reading Reminder//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:versebeliever-daily-reminder-${hour}${String(minute).padStart(2, "0")}@versebeliever.app`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    "RRULE:FREQ=DAILY",
    `SUMMARY:${escapeIcsText(summary)}`,
    "DESCRIPTION:Take an unhurried moment to read Scripture in VerseBeliever.",
    "BEGIN:VALARM",
    "TRIGGER:-PT0M",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcsText(summary)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export function downloadReminderIcs(options) {
  if (typeof window === "undefined") return false;
  const content = buildDailyReminderIcs(options);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "versebeliever-daily-reminder.ics";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return true;
}

export function supportsWebNotifications() {
  return typeof window !== "undefined" && "Notification" in window;
}

export function getNotificationPermission() {
  if (!supportsWebNotifications()) return "unsupported";
  return window.Notification.permission;
}

export async function requestNotificationPermission() {
  if (!supportsWebNotifications()) return "unsupported";
  try {
    return await window.Notification.requestPermission();
  } catch {
    return "denied";
  }
}

export function showGentleReminderNotification(label = "Quiet Scripture Reading") {
  if (!supportsWebNotifications() || window.Notification.permission !== "granted") {
    return false;
  }
  try {
    new window.Notification("VerseBeliever Reminder", {
      body: `${label} — Take an unhurried moment in Scripture.`,
    });
    return true;
  } catch {
    return false;
  }
}
