export type SourceType = 'audio_transcript' | 'text_transcript';
export type OutputMode = 'full' | 'json_only';

export type TaskPriority = 'High' | 'Medium' | 'Low';
export type TaskStatus = 'To Do' | 'In Progress' | 'Done';

export type EmailPurpose = 'client_update' | 'internal_recap' | 'vendor_request' | 'follow_up';

export type TrackerAction = 'Update Row' | 'Append Row' | 'Flag Blocker';
export type TrackerStatus = 'Not Started' | 'In Progress' | 'Blocked' | 'Scheduled' | 'Completed';

export interface MeetingMetadata {
  title: string;
  meeting_date: string | null;
  timezone: string;
  participants: string[];
  source_type: SourceType;
}

export interface DecisionItem {
  decision_id: string;
  decision: string;
  owner: string;
  effective_date: string | null;
  workstream: string;
}

export interface TaskItem {
  task_id: string;
  title: string;
  description: string;
  owner: string;
  due_date: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  workstream: string;
  evidence: string;
  needs_confirmation: boolean;
}

export interface CalendarFollowUp {
  followup_id: string;
  event_title: string;
  proposed_date: string | null;
  proposed_time: string | null;
  duration_minutes: number;
  timezone: string;
  attendees: string[];
  agenda: string[];
  calendar_notes: string;
  related_task_ids: string[];
}

export interface GmailDraft {
  draft_id: string;
  to: string[];
  cc: string[];
  subject: string;
  body: string;
  purpose: EmailPurpose;
  related_task_ids: string[];
}

export interface TrackerUpdate {
  workstream_or_project: string;
  item_name: string;
  tracker_action: TrackerAction;
  new_status: TrackerStatus;
  owner: string;
  target_date: string | null;
  notes_for_sheet: string;
}

export interface OpenQuestion {
  question_id: string;
  item: string;
  reason_unconfirmed: string;
  suggested_owner: string | null;
}

export interface OrchestratorOutput {
  meeting_metadata: MeetingMetadata;
  executive_summary: string;
  decisions: DecisionItem[];
  tasks: TaskItem[];
  calendar_follow_ups: CalendarFollowUp[];
  gmail_drafts: GmailDraft[];
  tracker_updates: TrackerUpdate[];
  open_questions: OpenQuestion[];
  needs_review: string[];
  validation_warnings: string[];
}

export interface ProcessMeetingRequest {
  meetingTitle?: string;
  meetingDate?: string;
  timezone?: string;
  participants?: string[];
  sourceType: SourceType;
  outputMode: OutputMode;
  transcript?: string;
  audio?: {
    mimeType: string;
    dataBase64: string;
    fileName?: string;
  };
}

export interface MeetingRunRecord {
  id: string;
  createdAt: string;
  outputMode: OutputMode;
  rawTranscript: string;
  normalizedNotes?: string;
  humanReadableSummary: string;
  orchestrator: OrchestratorOutput;
  durationMs: number;
}

export type PipelineStageId =
  | 'intake'
  | 'branch'
  | 'stt'
  | 'normalize'
  | 'analyze'
  | 'extract'
  | 'validate'
  | 'orchestrate'
  | 'outputs'
  | 'dashboard';

export type WorkspaceView =
  | 'intake'
  | 'dashboard'
  | 'tasks'
  | 'calendar'
  | 'gmail'
  | 'tracker'
  | 'json';
