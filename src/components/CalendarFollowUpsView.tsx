import React from 'react';
import { CalendarPlus, Clock, Download, ExternalLink, Users } from 'lucide-react';
import type { CalendarFollowUp } from '../types/meeting.ts';
import { buildGoogleCalendarUrl, downloadIcsFile } from '../utils/exports.ts';

interface CalendarFollowUpsViewProps {
  followUps: CalendarFollowUp[];
}

export const CalendarFollowUpsView: React.FC<CalendarFollowUpsViewProps> = ({ followUps }) => {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Google Calendar Follow-ups</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Confirmed meetings, demos, and reviews ready to add directly to Google Calendar or export as .ics.
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500">
          {followUps.length} scheduled
        </span>
      </div>

      {followUps.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          No confirmed follow-up meetings were extracted from this transcript.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {followUps.map((event) => {
            const gcalUrl = buildGoogleCalendarUrl(event);
            return (
              <article
                key={event.followup_id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-700">{event.followup_id}</span>
                    <span className="font-mono tabular-nums">
                      {event.proposed_date ?? 'Date TBD'} · {event.proposed_time ?? 'Time TBD'} ·{' '}
                      {event.duration_minutes}m · {event.timezone}
                    </span>
                  </div>

                  <h2 className="text-base font-semibold text-slate-900">{event.event_title}</h2>

                  {event.calendar_notes && (
                    <p className="text-sm text-slate-600">{event.calendar_notes}</p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-xs">
                    <div>
                      <div className="flex items-center gap-1.5 font-medium text-slate-700 mb-1">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        <span>Attendees</span>
                      </div>
                      <p className="text-slate-600">
                        {event.attendees.length > 0 ? event.attendees.join(', ') : 'None specified'}
                      </p>
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 font-medium text-slate-700 mb-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>Related Tasks</span>
                      </div>
                      <p className="font-mono text-slate-600">
                        {event.related_task_ids.length > 0
                          ? event.related_task_ids.join(', ')
                          : 'None linked'}
                      </p>
                    </div>
                  </div>

                  {event.agenda.length > 0 && (
                    <div className="pt-2 border-t border-slate-100">
                      <p className="text-xs font-medium text-slate-700 mb-1.5">Agenda</p>
                      <ul className="space-y-1 text-xs text-slate-600 list-disc list-inside">
                        {event.agenda.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                  {gcalUrl ? (
                    <a
                      href={gcalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      <span>Open in Google Calendar</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-xs text-amber-700 font-medium">
                      Date required before exporting to calendar
                    </span>
                  )}

                  {event.proposed_date && (
                    <button
                      type="button"
                      onClick={() => downloadIcsFile(event)}
                      className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download .ics</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
