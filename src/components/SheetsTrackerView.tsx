import React, { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import type { TrackerAction, TrackerUpdate } from '../types/meeting.ts';
import { exportTrackerCsv, formatTrackerTsv } from '../utils/exports.ts';

interface SheetsTrackerViewProps {
  updates: TrackerUpdate[];
  meetingTitle: string;
}

export const SheetsTrackerView: React.FC<SheetsTrackerViewProps> = ({
  updates,
  meetingTitle,
}) => {
  const [actionFilter, setActionFilter] = useState<'ALL' | TrackerAction>('ALL');
  const [copiedTsv, setCopiedTsv] = useState(false);

  const filtered = useMemo(() => {
    if (actionFilter === 'ALL') return updates;
    return updates.filter((u) => u.tracker_action === actionFilter);
  }, [updates, actionFilter]);

  const handleCopySheets = async () => {
    await navigator.clipboard.writeText(formatTrackerTsv(filtered));
    setCopiedTsv(true);
    setTimeout(() => setCopiedTsv(false), 1800);
  };

  const statusColor = (status: TrackerUpdate['new_status']) => {
    if (status === 'Blocked') return 'text-red-700 font-semibold';
    if (status === 'Completed') return 'text-emerald-700 font-medium';
    if (status === 'In Progress' || status === 'Scheduled') return 'text-blue-700 font-medium';
    return 'text-slate-600';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Google Sheets Project Tracker</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Structured row updates, new workstream entries, and blockers ready to paste into Google Sheets or export as CSV.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={handleCopySheets}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedTsv ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedTsv ? 'Copied TSV' : 'Copy for Google Sheets'}</span>
          </button>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => exportTrackerCsv(filtered, meetingTitle)}
            className="px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download CSV</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
          {(['ALL', 'Update Row', 'Append Row', 'Flag Blocker'] as const).map((action) => (
            <button
              key={action}
              type="button"
              onClick={() => setActionFilter(action)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                actionFilter === action
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {action === 'ALL' ? 'All Actions' : action}
            </button>
          ))}
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500">
          {filtered.length} rows
        </span>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No tracker updates match your filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-4">Workstream / Project</th>
                  <th className="py-2.5 px-4">Item Name</th>
                  <th className="py-2.5 px-4">Tracker Action</th>
                  <th className="py-2.5 px-4">New Status</th>
                  <th className="py-2.5 px-4">Owner</th>
                  <th className="py-2.5 px-4">Target Date</th>
                  <th className="py-2.5 px-4">Notes for Sheet</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-medium text-slate-800 align-top">
                      {row.workstream_or_project}
                    </td>
                    <td className="py-3 px-4 text-slate-900 align-top">{row.item_name}</td>
                    <td className="py-3 px-4 text-xs font-mono text-slate-700 align-top whitespace-nowrap">
                      {row.tracker_action}
                    </td>
                    <td className={`py-3 px-4 text-xs align-top whitespace-nowrap ${statusColor(row.new_status)}`}>
                      {row.new_status}
                    </td>
                    <td className="py-3 px-4 text-slate-700 align-top">{row.owner}</td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-600 align-top whitespace-nowrap">
                      {row.target_date ?? '—'}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 align-top max-w-xs">
                      {row.notes_for_sheet}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
