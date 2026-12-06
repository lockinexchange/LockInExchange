/**
 * RFC-5545 ICS calendar generator & Google Calendar deep-link builder
 * for Babbal Exchange School CRM meetings and follow-up reminders.
 */

export interface SchoolCalendarEventInput {
  id: string;
  title: string;
  start_at: string;
  end_at?: string | null;
  location?: string | null;
  notes?: string | null;
}

function formatIcsDate(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) {
    return new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  }
  return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

function escapeIcsText(str = ''): string {
  return String(str)
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function generateIcsEvent(event: SchoolCalendarEventInput): string {
  const start = formatIcsDate(event.start_at);
  const endDate = event.end_at
    ? new Date(event.end_at)
    : new Date(new Date(event.start_at).getTime() + 30 * 60 * 1000);
  const end = formatIcsDate(endDate.toISOString());
  const now = formatIcsDate(new Date().toISOString());

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Babbal Exchange School CRM//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.id}@babbalexchange.com`,
    `DTSTAMP:${now}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapeIcsText(event.title)}`,
    `DESCRIPTION:${escapeIcsText(event.notes || 'Babbal Exchange — EX Changeable School Outreach')}`,
    event.location ? `LOCATION:${escapeIcsText(event.location)}` : '',
    'BEGIN:VALARM',
    'TRIGGER:-PT15M',
    'ACTION:DISPLAY',
    `DESCRIPTION:Reminder: ${escapeIcsText(event.title)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .filter(Boolean)
    .join('\r\n');
}

export function buildGoogleCalendarUrl(event: SchoolCalendarEventInput): string {
  const start = formatIcsDate(event.start_at);
  const endDate = event.end_at
    ? new Date(event.end_at)
    : new Date(new Date(event.start_at).getTime() + 30 * 60 * 1000);
  const end = formatIcsDate(endDate.toISOString());
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${start}/${end}`,
    details: event.notes || 'Babbal Exchange — EX Changeable School Outreach',
    ...(event.location ? { location: event.location } : {}),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
