import type { CalendarFollowUp, GmailDraft, OrchestratorOutput, TrackerUpdate } from '../types/meeting.ts';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatIcsDateTime(dateStr: string, timeStr: string | null): { start: string; end: string; isAllDay: boolean } {
  const cleanDate = dateStr.replace(/-/g, '');
  if (!timeStr) {
    // All-day event fallback when time is unspecified
    const d = new Date(`${dateStr}T00:00:00Z`);
    const next = new Date(d.getTime() + 86400000);
    const nextStr = `${next.getUTCFullYear()}${pad2(next.getUTCMonth() + 1)}${pad2(next.getUTCDate())}`;
    return { start: cleanDate, end: nextStr, isAllDay: true };
  }
  const [hh, mm] = timeStr.split(':').map(Number);
  const start = `${cleanDate}T${pad2(hh || 9)}${pad2(mm || 0)}00`;
  return { start, end: start, isAllDay: false };
}

export function buildGoogleCalendarUrl(event: CalendarFollowUp): string | null {
  if (!event.proposed_date) return null;
  const detailsLines = [
    event.calendar_notes,
    event.agenda.length > 0 ? `\nAgenda:\n${event.agenda.map((a) => `- ${a}`).join('\n')}` : '',
    event.related_task_ids.length > 0 ? `\nRelated Tasks: ${event.related_task_ids.join(', ')}` : '',
  ].filter(Boolean);

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.event_title,
    details: detailsLines.join('\n'),
    ctz: event.timezone || 'Asia/Kolkata',
  });

  if (event.proposed_time) {
    const [hh, mm] = event.proposed_time.split(':').map(Number);
    const base = new Date(`${event.proposed_date}T${pad2(hh || 9)}:${pad2(mm || 0)}:00`);
    const end = new Date(base.getTime() + (event.duration_minutes || 30) * 60000);
    const cleanDate = event.proposed_date.replace(/-/g, '');
    const startStr = `${cleanDate}T${pad2(hh || 9)}${pad2(mm || 0)}00`;
    const endDate = `${end.getFullYear()}${pad2(end.getMonth() + 1)}${pad2(end.getDate())}`;
    const endStr = `${endDate}T${pad2(end.getHours())}${pad2(end.getMinutes())}00`;
    params.set('dates', `${startStr}/${endStr}`);
  } else {
    const { start, end } = formatIcsDateTime(event.proposed_date, null);
    params.set('dates', `${start}/${end}`);
  }

  const emails = event.attendees
    .map((a) => {
      const match = a.match(/<([^>]+)>/);
      return match ? match[1] : a.includes('@') ? a : null;
    })
    .filter((v): v is string => Boolean(v));
  if (emails.length > 0) {
    params.set('add', emails.join(','));
  }

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadIcsFile(event: CalendarFollowUp): void {
  if (!event.proposed_date) return;
  const cleanDate = event.proposed_date.replace(/-/g, '');
  let dtStartLine = `DTSTART;VALUE=DATE:${cleanDate}`;
  let dtEndLine = '';

  if (event.proposed_time) {
    const [hh, mm] = event.proposed_time.split(':').map(Number);
    const base = new Date(`${event.proposed_date}T${pad2(hh || 9)}:${pad2(mm || 0)}:00`);
    const end = new Date(base.getTime() + (event.duration_minutes || 30) * 60000);
    const startStr = `${cleanDate}T${pad2(hh || 9)}${pad2(mm || 0)}00`;
    const endDate = `${end.getFullYear()}${pad2(end.getMonth() + 1)}${pad2(end.getDate())}`;
    const endStr = `${endDate}T${pad2(end.getHours())}${pad2(end.getMinutes())}00`;
    dtStartLine = `DTSTART;TZID=${event.timezone || 'Asia/Kolkata'}:${startStr}`;
    dtEndLine = `DTEND;TZID=${event.timezone || 'Asia/Kolkata'}:${endStr}`;
  } else {
    const d = new Date(`${event.proposed_date}T00:00:00Z`);
    const next = new Date(d.getTime() + 86400000);
    const nextStr = `${next.getUTCFullYear()}${pad2(next.getUTCMonth() + 1)}${pad2(next.getUTCDate())}`;
    dtEndLine = `DTEND;VALUE=DATE:${nextStr}`;
  }

  const description = [
    event.calendar_notes,
    ...event.agenda.map((a) => `- ${a}`),
  ]
    .filter(Boolean)
    .join('\\n');

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Cadence//Meeting-to-Action Orchestrator//EN',
    'BEGIN:VEVENT',
    `UID:${event.followup_id}-${Date.now()}@cadence`,
    dtStartLine,
    dtEndLine,
    `SUMMARY:${event.event_title}`,
    `DESCRIPTION:${description}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${event.followup_id.toLowerCase()}-${cleanDate}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

export function buildGmailComposeUrl(draft: GmailDraft): string {
  const params = new URLSearchParams({
    view: 'cm',
    fs: '1',
    su: draft.subject,
    body: draft.body,
  });
  if (draft.to.length > 0) params.set('to', draft.to.join(','));
  if (draft.cc.length > 0) params.set('cc', draft.cc.join(','));
  return `https://mail.google.com/mail/?${params.toString()}`;
}

function escapeCsvCell(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportTrackerCsv(rows: TrackerUpdate[], meetingTitle: string): void {
  const headers = [
    'Workstream / Project',
    'Item Name',
    'Tracker Action',
    'New Status',
    'Owner',
    'Target Date',
    'Notes for Sheet',
  ];
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) =>
      [
        r.workstream_or_project,
        r.item_name,
        r.tracker_action,
        r.new_status,
        r.owner,
        r.target_date ?? '',
        r.notes_for_sheet,
      ]
        .map(escapeCsvCell)
        .join(',')
    ),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const slug = meetingTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  a.download = `${slug || 'project'}-tracker-updates.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function formatTrackerTsv(rows: TrackerUpdate[]): string {
  const headers = [
    'Workstream / Project',
    'Item Name',
    'Tracker Action',
    'New Status',
    'Owner',
    'Target Date',
    'Notes for Sheet',
  ];
  const lines = [
    headers.join('\t'),
    ...rows.map((r) =>
      [
        r.workstream_or_project,
        r.item_name,
        r.tracker_action,
        r.new_status,
        r.owner,
        r.target_date ?? '',
        r.notes_for_sheet.replace(/\s+/g, ' '),
      ].join('\t')
    ),
  ];
  return lines.join('\n');
}

export function downloadOrchestratorJson(data: OrchestratorOutput): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `orchestrator-${data.meeting_metadata.meeting_date || 'undated'}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
