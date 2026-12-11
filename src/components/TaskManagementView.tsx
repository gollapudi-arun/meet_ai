import React, { useMemo, useState } from 'react';
import { AlertCircle, ChevronDown, ChevronRight, Search } from 'lucide-react';
import type { TaskItem, TaskPriority, TaskStatus } from '../types/meeting.ts';

interface TaskManagementViewProps {
  tasks: TaskItem[];
  onUpdateTask: (taskId: string, patch: Partial<TaskItem>) => void;
}

export const TaskManagementView: React.FC<TaskManagementViewProps> = ({
  tasks,
  onUpdateTask,
}) => {
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | TaskPriority>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | TaskStatus>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.owner.toLowerCase().includes(q) ||
        t.workstream.toLowerCase().includes(q) ||
        t.task_id.toLowerCase().includes(q)
      );
    });
  }, [tasks, search, priorityFilter, statusFilter]);

  const priorityTextColor = (p: TaskPriority) => {
    if (p === 'High') return 'text-red-700 font-semibold';
    if (p === 'Medium') return 'text-amber-700 font-medium';
    return 'text-slate-600';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Task Management</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Action items extracted from confirmed commitments with owner, due date, and transcript evidence.
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-500">
          {filtered.length} of {tasks.length} tasks
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by task, owner, or workstream..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
            {(['ALL', 'High', 'Medium', 'Low'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPriorityFilter(p)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  priorityFilter === p
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p === 'ALL' ? 'All Priority' : p}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
            {(['ALL', 'To Do', 'In Progress', 'Done'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === s
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {s === 'ALL' ? 'All Status' : s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No tasks match your current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-4 w-16">ID</th>
                  <th className="py-2.5 px-4">Task</th>
                  <th className="py-2.5 px-4">Owner</th>
                  <th className="py-2.5 px-4">Workstream</th>
                  <th className="py-2.5 px-4">Due Date</th>
                  <th className="py-2.5 px-4">Priority</th>
                  <th className="py-2.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((task) => {
                  const expanded = expandedId === task.task_id;
                  return (
                    <React.Fragment key={task.task_id}>
                      <tr className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums align-top">
                          <button
                            type="button"
                            onClick={() => setExpandedId(expanded ? null : task.task_id)}
                            className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                            title="Show description & transcript evidence"
                          >
                            {expanded ? (
                              <ChevronDown className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5" />
                            )}
                            <span>{task.task_id}</span>
                          </button>
                        </td>
                        <td className="py-3 px-4 align-top">
                          <div className="font-medium text-slate-900">{task.title}</div>
                          {task.needs_confirmation && (
                            <div className="mt-1 inline-flex items-center gap-1 text-xs text-amber-700">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>Tentative — needs confirmation</span>
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 align-top">
                          <span
                            className={
                              task.owner === 'Unassigned' ? 'text-amber-700 font-medium' : 'text-slate-700'
                            }
                          >
                            {task.owner}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-600 align-top">{task.workstream}</td>
                        <td className="py-3 px-4 font-mono text-xs tabular-nums align-top">
                          {task.due_date ? (
                            <span className="text-slate-800">{task.due_date}</span>
                          ) : (
                            <span className="text-amber-700">No deadline</span>
                          )}
                        </td>
                        <td className={`py-3 px-4 text-xs align-top ${priorityTextColor(task.priority)}`}>
                          {task.priority}
                        </td>
                        <td className="py-3 px-4 align-top">
                          <select
                            value={task.status}
                            onChange={(e) =>
                              onUpdateTask(task.task_id, { status: e.target.value as TaskStatus })
                            }
                            className="px-2.5 py-1 text-xs font-medium bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 cursor-pointer"
                          >
                            <option value="To Do">To Do</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Done">Done</option>
                          </select>
                        </td>
                      </tr>
                      {expanded && (
                        <tr className="bg-slate-50/70">
                          <td colSpan={7} className="px-10 py-3.5 text-xs text-slate-600 space-y-1.5">
                            <div>
                              <span className="font-semibold text-slate-800">Description: </span>
                              <span>{task.description}</span>
                            </div>
                            <div>
                              <span className="font-semibold text-slate-800">Evidence: </span>
                              <span className="italic">"{task.evidence}"</span>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
