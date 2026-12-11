import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  ClipboardList,
  Copy,
  HelpCircle,
  Mail,
  Plus,
  Table2,
} from 'lucide-react';
import type { MeetingRunRecord, OpenQuestion, WorkspaceView } from '../types/meeting.ts';

interface UnifiedDashboardViewProps {
  run: MeetingRunRecord;
  onNavigate: (view: WorkspaceView) => void;
  onPromoteQuestionToTask: (question: OpenQuestion) => void;
}

export const UnifiedDashboardView: React.FC<UnifiedDashboardViewProps> = ({
  run,
  onNavigate,
  onPromoteQuestionToTask,
}) => {
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [promotedIds, setPromotedIds] = useState<string[]>([]);
  const { orchestrator } = run;
  const meta = orchestrator.meeting_metadata;

  const handleCopySummary = async () => {
    await navigator.clipboard.writeText(run.humanReadableSummary);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 1800);
  };

  const handlePromote = (q: OpenQuestion) => {
    onPromoteQuestionToTask(q);
    setPromotedIds((prev) => [...prev, q.question_id]);
  };

  return (
    <div className="space-y-8">
      {/* Executive Header */}
      <div className="border-b border-slate-200 pb-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="font-mono tabular-nums">
            {meta.meeting_date ?? 'Undated'}
          </span>
          <span aria-hidden="true">·</span>
          <span>{meta.timezone}</span>
          <span aria-hidden="true">·</span>
          <span>{meta.source_type === 'audio_transcript' ? 'Audio Transcript' : 'Text Transcript'}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{(run.durationMs / 1000).toFixed(1)}s run</span>
        </div>

        <h1 className="text-2xl font-semibold text-slate-900 mt-1.5">{meta.title}</h1>
        <p className="text-sm text-slate-600 leading-relaxed mt-2 max-w-4xl">
          {orchestrator.executive_summary}
        </p>

        {meta.participants.length > 0 && (
          <div className="mt-3 text-xs text-slate-500">
            <span className="font-medium text-slate-700 mr-2">Participants:</span>
            <span>{meta.participants.join(' · ')}</span>
          </div>
        )}
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('tasks')}
          className="bg-white border border-slate-200 rounded-xl p-4 text-left hover:border-slate-300 transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Action Items</span>
            <ClipboardList className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
              {orchestrator.tasks.length}
            </span>
            <span className="text-xs text-blue-700 font-medium inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
              Open <ArrowRight className="w-3 h-3" />
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('calendar')}
          className="bg-white border border-slate-200 rounded-xl p-4 text-left hover:border-slate-300 transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Follow-up Meetings</span>
            <Calendar className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
              {orchestrator.calendar_follow_ups.length}
            </span>
            <span className="text-xs text-blue-700 font-medium inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
              Schedule <ArrowRight className="w-3 h-3" />
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('gmail')}
          className="bg-white border border-slate-200 rounded-xl p-4 text-left hover:border-slate-300 transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Gmail Drafts</span>
            <Mail className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
              {orchestrator.gmail_drafts.length}
            </span>
            <span className="text-xs text-blue-700 font-medium inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
              Review <ArrowRight className="w-3 h-3" />
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('tracker')}
          className="bg-white border border-slate-200 rounded-xl p-4 text-left hover:border-slate-300 transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Tracker Updates</span>
            <Table2 className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
              {orchestrator.tracker_updates.length}
            </span>
            <span className="text-xs text-blue-700 font-medium inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
              Export <ArrowRight className="w-3 h-3" />
            </span>
          </div>
        </button>
      </div>

      {/* Validation Warnings & Needs Review */}
      {(orchestrator.validation_warnings.length > 0 || orchestrator.needs_review.length > 0) && (
        <section className="bg-amber-50/70 border border-amber-200 rounded-xl p-5">
          <div className="flex items-center gap-2 text-amber-950 font-semibold text-sm">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <h2>Validation Warnings & Needs Review</h2>
            <span className="text-xs font-mono tabular-nums text-amber-700 ml-1">
              ({orchestrator.validation_warnings.length + orchestrator.needs_review.length})
            </span>
          </div>
          <ul className="mt-3 space-y-1.5 text-sm text-amber-900">
            {orchestrator.validation_warnings.map((w, idx) => (
              <li key={`warn-${idx}`} className="flex items-start gap-2">
                <span className="font-mono text-xs text-amber-700 mt-0.5">WARN</span>
                <span>{w}</span>
              </li>
            ))}
            {orchestrator.needs_review.map((r, idx) => (
              <li key={`rev-${idx}`} className="flex items-start gap-2">
                <span className="font-mono text-xs text-amber-700 mt-0.5">REVIEW</span>
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Key Decisions & Open Questions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Decisions */}
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">Key Decisions</h2>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {orchestrator.decisions.length} confirmed
            </span>
          </div>
          {orchestrator.decisions.length === 0 ? (
            <p className="text-sm text-slate-500 py-6">No confirmed decisions recorded.</p>
          ) : (
            <div className="divide-y divide-slate-100 mt-1">
              {orchestrator.decisions.map((d) => (
                <div key={d.decision_id} className="py-3.5">
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                    <span className="font-mono font-semibold text-slate-700">{d.decision_id}</span>
                    <span aria-hidden="true">·</span>
                    <span>{d.workstream}</span>
                    <span aria-hidden="true">·</span>
                    <span>Owner: {d.owner}</span>
                    {d.effective_date && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{d.effective_date}</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm text-slate-900 font-medium">{d.decision}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Open Questions / Tentative */}
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">Open Questions & Tentative Ideas</h2>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {orchestrator.open_questions.length} unconfirmed
            </span>
          </div>
          {orchestrator.open_questions.length === 0 ? (
            <p className="text-sm text-slate-500 py-6">No tentative items or open questions flagged.</p>
          ) : (
            <div className="divide-y divide-slate-100 mt-1">
              {orchestrator.open_questions.map((q) => {
                const isPromoted = promotedIds.includes(q.question_id);
                return (
                  <div key={q.question_id} className="py-3.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                        <HelpCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-mono font-semibold text-slate-700">{q.question_id}</span>
                        {q.suggested_owner && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Suggested: {q.suggested_owner}</span>
                          </>
                        )}
                      </div>
                      <p className="text-sm text-slate-900 font-medium">{q.item}</p>
                      <p className="text-xs text-slate-500 mt-1">{q.reason_unconfirmed}</p>
                    </div>
                    <button
                      type="button"
                      disabled={isPromoted}
                      onClick={() => handlePromote(q)}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1"
                    >
                      {isPromoted ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>Added</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3 h-3" />
                          <span>Confirm Task</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Part 1: Human-Readable Summary */}
      {run.outputMode !== 'json_only' && (
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Part 1: Human-Readable Summary
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Ready-to-share executive digest formatted per agent specification
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopySummary}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedSummary ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSummary ? 'Copied Summary' : 'Copy Summary'}</span>
            </button>
          </div>
          <pre className="mt-4 text-xs leading-relaxed text-slate-700 whitespace-pre-wrap font-mono bg-slate-50 border border-slate-200 rounded-lg p-4 overflow-x-auto">
            {run.humanReadableSummary}
          </pre>
        </section>
      )}
    </div>
  );
};
