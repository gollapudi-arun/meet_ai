import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  ChevronRight,
  ClipboardList,
  Code2,
  FilePlus2,
  LayoutDashboard,
  Mail,
  Menu,
  PlayCircle,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import { CalendarFollowUpsView } from './components/CalendarFollowUpsView.tsx';
import { GmailDraftsView } from './components/GmailDraftsView.tsx';
import { JsonInspectorView } from './components/JsonInspectorView.tsx';
import { MeetingIntakeView } from './components/MeetingIntakeView.tsx';
import { SheetsTrackerView } from './components/SheetsTrackerView.tsx';
import { TaskManagementView } from './components/TaskManagementView.tsx';
import { UnifiedDashboardView } from './components/UnifiedDashboardView.tsx';
import type {
  GmailDraft,
  MeetingRunRecord,
  OpenQuestion,
  ProcessMeetingRequest,
  TaskItem,
  WorkspaceView,
} from './types/meeting.ts';

const STORAGE_KEY = 'cadence_meeting_runs_v1';

const VIEW_LABELS: Record<WorkspaceView, string> = {
  intake: 'Capture & Run',
  dashboard: 'Unified Dashboard',
  tasks: 'Task Management',
  calendar: 'Google Calendar',
  gmail: 'Gmail Drafts',
  tracker: 'Google Sheets',
  json: 'Orchestrator JSON',
};

export default function App() {
  const [runs, setRuns] = useState<MeetingRunRecord[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [activeRunId, setActiveRunId] = useState<string | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed[0].id : null;
    } catch {
      return null;
    }
  });

  const [activeView, setActiveView] = useState<WorkspaceView>('intake');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [activeStage, setActiveStage] = useState<string | null>(null);
  const [completedStages, setCompletedStages] = useState<string[]>([]);
  const [stageDetail, setStageDetail] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(runs.slice(0, 15)));
    } catch {
      // Ignore storage quota errors
    }
  }, [runs]);

  const activeRun = useMemo(
    () => runs.find((r) => r.id === activeRunId) ?? null,
    [runs, activeRunId]
  );

  const handleRunPipeline = async (payload: ProcessMeetingRequest) => {
    setIsProcessing(true);
    setErrorMessage(null);
    setActiveStage('intake');
    setCompletedStages([]);
    setStageDetail('Submitting meeting data to Automation Orchestrator...');

    try {
      const response = await fetch('/api/process-meeting-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok || !response.body) {
        const fallback = await response.json().catch(() => ({ error: 'Request failed.' }));
        throw new Error(fallback.error || `Server error (${response.status})`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let finalRun: MeetingRunRecord | null = null;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const chunks = buffer.split('\n\n');
        buffer = chunks.pop() || '';

        for (const chunk of chunks) {
          const lines = chunk.split('\n');
          let eventName = 'message';
          let dataLine = '';
          for (const line of lines) {
            if (line.startsWith('event:')) eventName = line.slice(6).trim();
            if (line.startsWith('data:')) dataLine += line.slice(5).trim();
          }
          if (!dataLine) continue;
          const parsed = JSON.parse(dataLine);

          if (eventName === 'progress') {
            setActiveStage((prev) => {
              if (prev && prev !== parsed.stage) {
                setCompletedStages((doneList) =>
                  doneList.includes(prev) ? doneList : [...doneList, prev]
                );
              }
              return parsed.stage;
            });
            setStageDetail(parsed.detail || '');
          } else if (eventName === 'error') {
            throw new Error(parsed.error || 'Pipeline execution failed.');
          } else if (eventName === 'complete') {
            finalRun = parsed as MeetingRunRecord;
          }
        }
      }

      if (!finalRun) {
        throw new Error('Pipeline did not return a completed orchestrator payload.');
      }

      setCompletedStages(['intake', 'stt', 'normalize', 'analyze', 'extract', 'validate', 'orchestrate', 'dashboard']);
      setActiveStage(null);
      setRuns((prev) => [finalRun!, ...prev]);
      setActiveRunId(finalRun.id);
      setActiveView(finalRun.outputMode === 'json_only' ? 'json' : 'dashboard');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unexpected error processing meeting.';
      setErrorMessage(msg);
      setActiveStage(null);
    } finally {
      setIsProcessing(false);
    }
  };

  const updateActiveRun = (updater: (run: MeetingRunRecord) => MeetingRunRecord) => {
    if (!activeRunId) return;
    setRuns((prev) => prev.map((r) => (r.id === activeRunId ? updater(r) : r)));
  };

  const handleUpdateTask = (taskId: string, patch: Partial<TaskItem>) => {
    updateActiveRun((run) => ({
      ...run,
      orchestrator: {
        ...run.orchestrator,
        tasks: run.orchestrator.tasks.map((t) =>
          t.task_id === taskId ? { ...t, ...patch } : t
        ),
      },
    }));
  };

  const handleUpdateDraft = (draftId: string, patch: Partial<GmailDraft>) => {
    updateActiveRun((run) => ({
      ...run,
      orchestrator: {
        ...run.orchestrator,
        gmail_drafts: run.orchestrator.gmail_drafts.map((d) =>
          d.draft_id === draftId ? { ...d, ...patch } : d
        ),
      },
    }));
  };

  const handlePromoteQuestionToTask = (q: OpenQuestion) => {
    updateActiveRun((run) => {
      const nextNum = run.orchestrator.tasks.length + 1;
      const newTask: TaskItem = {
        task_id: `T-${nextNum}`,
        title: q.item,
        description: `Confirmed from open question ${q.question_id}. ${q.reason_unconfirmed}`,
        owner: q.suggested_owner || 'Unassigned',
        due_date: null,
        priority: 'Medium',
        status: 'To Do',
        workstream: 'General',
        evidence: `Promoted from ${q.question_id}`,
        needs_confirmation: true,
      };
      return {
        ...run,
        orchestrator: {
          ...run.orchestrator,
          tasks: [...run.orchestrator.tasks, newTask],
        },
      };
    });
  };

  const handleDeleteRun = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setRuns((prev) => {
      const next = prev.filter((r) => r.id !== id);
      if (activeRunId === id) {
        setActiveRunId(next[0]?.id ?? null);
        if (next.length === 0) setActiveView('intake');
      }
      return next;
    });
  };

  const navItems: Array<{
    id: WorkspaceView;
    label: string;
    icon: React.ReactNode;
    count?: number;
    requiresRun?: boolean;
  }> = [
    {
      id: 'intake',
      label: 'Capture & Run',
      icon: <PlayCircle className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'dashboard',
      label: 'Unified Dashboard',
      icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
      requiresRun: true,
    },
    {
      id: 'tasks',
      label: 'Task Management',
      icon: <ClipboardList className="w-4 h-4 shrink-0" />,
      count: activeRun?.orchestrator.tasks.length,
      requiresRun: true,
    },
    {
      id: 'calendar',
      label: 'Google Calendar',
      icon: <Calendar className="w-4 h-4 shrink-0" />,
      count: activeRun?.orchestrator.calendar_follow_ups.length,
      requiresRun: true,
    },
    {
      id: 'gmail',
      label: 'Gmail Drafts',
      icon: <Mail className="w-4 h-4 shrink-0" />,
      count: activeRun?.orchestrator.gmail_drafts.length,
      requiresRun: true,
    },
    {
      id: 'tracker',
      label: 'Google Sheets',
      icon: <Table2 className="w-4 h-4 shrink-0" />,
      count: activeRun?.orchestrator.tracker_updates.length,
      requiresRun: true,
    },
    {
      id: 'json',
      label: 'Orchestrator JSON',
      icon: <Code2 className="w-4 h-4 shrink-0" />,
      requiresRun: true,
    },
  ];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full justify-between">
      <div>
        {/* Brand Zone: single text wordmark */}
        <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200">
          <button
            type="button"
            onClick={() => {
              setActiveView('intake');
              setMobileMenuOpen(false);
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Cadence
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1 text-slate-500 hover:text-slate-900"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const disabled = Boolean(item.requiresRun && !activeRun);
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                onClick={() => {
                  setActiveView(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full px-3 py-2 rounded-lg text-sm font-medium flex items-center justify-between gap-2 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-900 text-white'
                    : disabled
                    ? 'text-slate-300 cursor-not-allowed'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      active ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Recent Meetings History */}
        {runs.length > 0 && (
          <div className="px-3 pt-4 mt-2 border-t border-slate-200">
            <div className="px-3 pb-2 text-xs font-medium text-slate-400">
              Recent Meetings
            </div>
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {runs.map((run) => {
                const selected = run.id === activeRunId;
                return (
                  <div
                    key={run.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setActiveRunId(run.id);
                      if (activeView === 'intake') setActiveView('dashboard');
                      setMobileMenuOpen(false);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        setActiveRunId(run.id);
                        if (activeView === 'intake') setActiveView('dashboard');
                      }
                    }}
                    className={`group px-3 py-2 rounded-lg text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      selected
                        ? 'bg-blue-50 text-blue-950 font-medium'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate">{run.orchestrator.meeting_metadata.title}</p>
                      <p className="text-[11px] font-mono tabular-nums text-slate-400">
                        {run.orchestrator.meeting_metadata.meeting_date ?? 'Undated'} ·{' '}
                        {run.orchestrator.tasks.length} tasks
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteRun(run.id, e)}
                      aria-label="Delete meeting run"
                      className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-600 transition-opacity cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-slate-200 text-xs text-slate-400">
        Meeting-to-Action Orchestrator
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-full bg-white h-full border-r border-slate-200 z-10">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on left, 1 primary CTA on right */}
        <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-md hover:bg-slate-100"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-500 min-w-0">
              <span className="whitespace-nowrap shrink-0">Meetings</span>
              {activeRun && activeView !== 'intake' && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                  <span className="truncate max-w-[180px] sm:max-w-xs text-slate-700 font-medium">
                    {activeRun.orchestrator.meeting_metadata.title}
                  </span>
                </>
              )}
              <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
              <span className="text-slate-900 font-semibold whitespace-nowrap shrink-0">
                {VIEW_LABELS[activeView]}
              </span>
            </nav>
          </div>

          <button
            type="button"
            onClick={() => setActiveView('intake')}
            className="px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>New Meeting</span>
          </button>
        </header>

        {/* Viewport Content */}
        <main className="flex-1 p-4 sm:p-8 max-w-[1280px] w-full mx-auto">
          {activeView === 'intake' && (
            <MeetingIntakeView
              isProcessing={isProcessing}
              activeStage={activeStage}
              completedStages={completedStages}
              stageDetail={stageDetail}
              errorMessage={errorMessage}
              latestOrchestrator={activeRun?.orchestrator ?? null}
              onRunPipeline={handleRunPipeline}
              onNavigate={setActiveView}
            />
          )}

          {activeView === 'dashboard' && activeRun && (
            <UnifiedDashboardView
              run={activeRun}
              onNavigate={setActiveView}
              onPromoteQuestionToTask={handlePromoteQuestionToTask}
            />
          )}

          {activeView === 'tasks' && activeRun && (
            <TaskManagementView
              tasks={activeRun.orchestrator.tasks}
              onUpdateTask={handleUpdateTask}
            />
          )}

          {activeView === 'calendar' && activeRun && (
            <CalendarFollowUpsView followUps={activeRun.orchestrator.calendar_follow_ups} />
          )}

          {activeView === 'gmail' && activeRun && (
            <GmailDraftsView
              drafts={activeRun.orchestrator.gmail_drafts}
              onUpdateDraft={handleUpdateDraft}
            />
          )}

          {activeView === 'tracker' && activeRun && (
            <SheetsTrackerView
              updates={activeRun.orchestrator.tracker_updates}
              meetingTitle={activeRun.orchestrator.meeting_metadata.title}
            />
          )}

          {activeView === 'json' && activeRun && <JsonInspectorView run={activeRun} />}
        </main>
      </div>
    </div>
  );
}
