import React from 'react';
import {
  ArrowDown,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Cpu,
  FileText,
  GitBranch,
  LayoutDashboard,
  Loader2,
  Mail,
  Mic,
  ShieldCheck,
  Table2,
  Workflow,
} from 'lucide-react';
import type { OrchestratorOutput, SourceType, WorkspaceView } from '../types/meeting.ts';

interface PipelineFlowDiagramProps {
  sourceType: SourceType;
  isProcessing: boolean;
  activeStage: string | null;
  completedStages: string[];
  orchestrator: OrchestratorOutput | null;
  onNavigate?: (view: WorkspaceView) => void;
}

const STAGE_ORDER = [
  'intake',
  'stt',
  'normalize',
  'analyze',
  'extract',
  'validate',
  'orchestrate',
  'dashboard',
];

export const PipelineFlowDiagram: React.FC<PipelineFlowDiagramProps> = ({
  sourceType,
  isProcessing,
  activeStage,
  completedStages,
  orchestrator,
  onNavigate,
}) => {
  const isCompleted = (stage: string) => {
    if (orchestrator && !isProcessing) {
      if (stage === 'stt') return orchestrator.meeting_metadata.source_type === 'audio_transcript';
      return true;
    }
    return completedStages.includes(stage);
  };

  const isActive = (stage: string) => isProcessing && activeStage === stage;

  const nodeStyle = (stage: string, skipped = false) => {
    if (skipped) {
      return 'border-slate-200 bg-slate-50 text-slate-400 opacity-60';
    }
    if (isActive(stage)) {
      return 'border-blue-600 bg-blue-50 text-blue-950 ring-2 ring-blue-600/20';
    }
    if (isCompleted(stage)) {
      return 'border-slate-300 bg-white text-slate-900';
    }
    return 'border-slate-200 bg-white text-slate-700';
  };

  const renderStatusIcon = (stage: string, defaultIcon: React.ReactNode, skipped = false) => {
    if (skipped) return defaultIcon;
    if (isActive(stage)) return <Loader2 className="w-4 h-4 text-blue-600 animate-spin shrink-0" />;
    if (isCompleted(stage)) return <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />;
    return defaultIcon;
  };

  const isAudio =
    orchestrator && !isProcessing
      ? orchestrator.meeting_metadata.source_type === 'audio_transcript'
      : sourceType === 'audio_transcript';

  const stageIdx = activeStage ? STAGE_ORDER.indexOf(activeStage) : -1;
  const effectiveAnalyzeDone =
    isCompleted('analyze') || stageIdx > STAGE_ORDER.indexOf('analyze');

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Automation Pipeline</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              End-to-end orchestration from transcript or audio into execution modules
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap shrink-0">
            {isProcessing ? 'Running' : orchestrator ? 'Completed' : 'Ready'}
          </span>
        </div>

        <div className="mt-5 flex flex-col items-center gap-2 text-xs">
          {/* 1. Intake */}
          <div
            className={`w-full max-w-xs border rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors ${nodeStyle(
              'intake'
            )}`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {renderStatusIcon('intake', <FileText className="w-4 h-4 text-slate-500 shrink-0" />)}
              <span className="font-medium truncate">Meeting Recording / Transcript</span>
            </div>
          </div>

          <ArrowDown className="w-3.5 h-3.5 text-slate-300" />

          {/* 2. Audio or Text Branch */}
          <div className="w-full max-w-xs border border-dashed border-slate-300 rounded-lg px-3 py-2 bg-slate-50/70">
            <div className="flex items-center justify-center gap-1.5 text-slate-600 font-medium mb-2">
              <GitBranch className="w-3.5 h-3.5 text-slate-400" />
              <span>Audio or Text?</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div
                className={`border rounded-md px-2.5 py-1.5 flex items-center gap-2 transition-colors ${nodeStyle(
                  'stt',
                  !isAudio
                )}`}
              >
                {renderStatusIcon(
                  'stt',
                  <Mic className="w-3.5 h-3.5 text-slate-500 shrink-0" />,
                  !isAudio
                )}
                <span className="font-medium truncate">Speech-to-Text</span>
              </div>
              <div
                className={`border rounded-md px-2.5 py-1.5 flex items-center gap-2 transition-colors ${
                  !isAudio && (isCompleted('normalize') || isActive('normalize') || isProcessing)
                    ? 'border-blue-600 bg-blue-50 text-blue-950'
                    : isAudio
                    ? 'border-slate-200 bg-slate-50 text-slate-400 opacity-60'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span className="font-medium truncate">Text Path</span>
              </div>
            </div>
          </div>

          <ArrowDown className="w-3.5 h-3.5 text-slate-300" />

          {/* 3. Transcript Processing */}
          <div
            className={`w-full max-w-xs border rounded-lg px-3.5 py-2 flex items-center justify-between gap-2 transition-colors ${nodeStyle(
              'normalize'
            )}`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {renderStatusIcon(
                'normalize',
                <Workflow className="w-4 h-4 text-slate-500 shrink-0" />
              )}
              <span className="font-medium truncate">Transcript Processing</span>
            </div>
            <span className="text-[11px] text-slate-400 whitespace-nowrap">Normalize</span>
          </div>

          <ArrowDown className="w-3.5 h-3.5 text-slate-300" />

          {/* 4. LLM / NLP Analysis + Extraction */}
          <div
            className={`w-full max-w-xs border rounded-lg px-3.5 py-2 flex items-center justify-between gap-2 transition-colors ${nodeStyle(
              'analyze'
            )}`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {renderStatusIcon('analyze', <Cpu className="w-4 h-4 text-slate-500 shrink-0" />)}
              <span className="font-medium truncate">LLM / NLP Analysis</span>
            </div>
            <span className="text-[11px] text-slate-400 whitespace-nowrap">Classify</span>
          </div>

          <ArrowDown className="w-3.5 h-3.5 text-slate-300" />

          <div
            className={`w-full max-w-xs border rounded-lg px-3.5 py-2 flex items-center justify-between gap-2 transition-colors ${
              effectiveAnalyzeDone
                ? 'border-slate-300 bg-white text-slate-900'
                : nodeStyle('extract')
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {effectiveAnalyzeDone ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <ClipboardList className="w-4 h-4 text-slate-500 shrink-0" />
              )}
              <span className="font-medium truncate">Extract Tasks, Owners & Dates</span>
            </div>
          </div>

          <ArrowDown className="w-3.5 h-3.5 text-slate-300" />

          {/* 5. Validate & Structure Data */}
          <div
            className={`w-full max-w-xs border rounded-lg px-3.5 py-2 flex items-center justify-between gap-2 transition-colors ${nodeStyle(
              'validate'
            )}`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {renderStatusIcon(
                'validate',
                <ShieldCheck className="w-4 h-4 text-slate-500 shrink-0" />
              )}
              <span className="font-medium truncate">Validate & Structure Data</span>
            </div>
            {orchestrator && (
              <span className="text-[11px] font-mono tabular-nums text-amber-700 whitespace-nowrap">
                {orchestrator.validation_warnings.length} warns
              </span>
            )}
          </div>

          <ArrowDown className="w-3.5 h-3.5 text-slate-300" />

          {/* 6. Automation Orchestrator */}
          <div
            className={`w-full max-w-xs border rounded-lg px-3.5 py-2 flex items-center justify-between gap-2 transition-colors ${nodeStyle(
              'orchestrate'
            )}`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {renderStatusIcon(
                'orchestrate',
                <Workflow className="w-4 h-4 text-blue-600 shrink-0" />
              )}
              <span className="font-semibold truncate">Automation Orchestrator</span>
            </div>
          </div>

          {/* Branching connector */}
          <div className="w-full max-w-md pt-1">
            <div className="h-3 border-t border-x border-slate-200 rounded-t-md mx-8" />
          </div>

          {/* 7. 4 Parallel Output Targets */}
          <div className="w-full grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => orchestrator && onNavigate?.('tasks')}
              disabled={!orchestrator}
              className={`border rounded-lg p-2.5 text-left transition-colors ${
                orchestrator
                  ? 'border-slate-200 bg-white hover:border-blue-500 cursor-pointer'
                  : 'border-slate-200 bg-slate-50 text-slate-500 cursor-default'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="flex items-center gap-1.5 font-medium text-slate-900 truncate">
                  <ClipboardList className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="truncate">Task Mgmt</span>
                </span>
                <span className="font-mono tabular-nums text-slate-600">
                  {orchestrator ? orchestrator.tasks.length : '—'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">Create Tasks</p>
            </button>

            <button
              type="button"
              onClick={() => orchestrator && onNavigate?.('calendar')}
              disabled={!orchestrator}
              className={`border rounded-lg p-2.5 text-left transition-colors ${
                orchestrator
                  ? 'border-slate-200 bg-white hover:border-blue-500 cursor-pointer'
                  : 'border-slate-200 bg-slate-50 text-slate-500 cursor-default'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="flex items-center gap-1.5 font-medium text-slate-900 truncate">
                  <Calendar className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="truncate">Calendar</span>
                </span>
                <span className="font-mono tabular-nums text-slate-600">
                  {orchestrator ? orchestrator.calendar_follow_ups.length : '—'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">Schedule Follow-ups</p>
            </button>

            <button
              type="button"
              onClick={() => orchestrator && onNavigate?.('gmail')}
              disabled={!orchestrator}
              className={`border rounded-lg p-2.5 text-left transition-colors ${
                orchestrator
                  ? 'border-slate-200 bg-white hover:border-blue-500 cursor-pointer'
                  : 'border-slate-200 bg-slate-50 text-slate-500 cursor-default'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="flex items-center gap-1.5 font-medium text-slate-900 truncate">
                  <Mail className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="truncate">Gmail</span>
                </span>
                <span className="font-mono tabular-nums text-slate-600">
                  {orchestrator ? orchestrator.gmail_drafts.length : '—'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">Generate Drafts</p>
            </button>

            <button
              type="button"
              onClick={() => orchestrator && onNavigate?.('tracker')}
              disabled={!orchestrator}
              className={`border rounded-lg p-2.5 text-left transition-colors ${
                orchestrator
                  ? 'border-slate-200 bg-white hover:border-blue-500 cursor-pointer'
                  : 'border-slate-200 bg-slate-50 text-slate-500 cursor-default'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="flex items-center gap-1.5 font-medium text-slate-900 truncate">
                  <Table2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="truncate">Sheets</span>
                </span>
                <span className="font-mono tabular-nums text-slate-600">
                  {orchestrator ? orchestrator.tracker_updates.length : '—'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">Update Tracker</p>
            </button>
          </div>

          <ArrowDown className="w-3.5 h-3.5 text-slate-300 mt-1" />

          {/* 8. Unified Dashboard */}
          <button
            type="button"
            onClick={() => orchestrator && onNavigate?.('dashboard')}
            disabled={!orchestrator}
            className={`w-full max-w-xs border rounded-lg px-3.5 py-2.5 flex items-center justify-center gap-2 font-semibold transition-colors ${
              orchestrator
                ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800 cursor-pointer'
                : 'border-slate-200 bg-slate-50 text-slate-400 cursor-default'
            }`}
          >
            <LayoutDashboard className="w-4 h-4 shrink-0" />
            <span>Unified Dashboard</span>
          </button>
        </div>
      </div>
    </div>
  );
};
