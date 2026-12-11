import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  FileAudio,
  FileText,
  Loader2,
  Mic,
  Play,
  Square,
  Upload,
} from 'lucide-react';
import { SAMPLE_MEETING_PRESETS } from '../data/sampleMeetings.ts';
import type {
  OrchestratorOutput,
  OutputMode,
  ProcessMeetingRequest,
  SourceType,
  WorkspaceView,
} from '../types/meeting.ts';
import { PipelineFlowDiagram } from './PipelineFlowDiagram.tsx';

interface MeetingIntakeViewProps {
  isProcessing: boolean;
  activeStage: string | null;
  completedStages: string[];
  stageDetail: string;
  errorMessage: string | null;
  latestOrchestrator: OrchestratorOutput | null;
  onRunPipeline: (payload: ProcessMeetingRequest) => Promise<void>;
  onNavigate: (view: WorkspaceView) => void;
}

const COMMON_TIMEZONES = [
  'Asia/Kolkata',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Singapore',
  'Australia/Sydney',
  'UTC',
];

export const MeetingIntakeView: React.FC<MeetingIntakeViewProps> = ({
  isProcessing,
  activeStage,
  completedStages,
  stageDetail,
  errorMessage,
  latestOrchestrator,
  onRunPipeline,
  onNavigate,
}) => {
  const [inputChannel, setInputChannel] = useState<'text' | 'audio_upload' | 'audio_record'>('text');
  const [meetingTitle, setMeetingTitle] = useState(SAMPLE_MEETING_PRESETS[0].title);
  const [meetingDate, setMeetingDate] = useState(SAMPLE_MEETING_PRESETS[0].meetingDate);
  const [timezone, setTimezone] = useState(SAMPLE_MEETING_PRESETS[0].timezone);
  const [participantsText, setParticipantsText] = useState(SAMPLE_MEETING_PRESETS[0].participants);
  const [sourceType, setSourceType] = useState<SourceType>('text_transcript');
  const [outputMode, setOutputMode] = useState<OutputMode>('full');
  const [transcript, setTranscript] = useState(SAMPLE_MEETING_PRESETS[0].transcript);

  const [audioFile, setAudioFile] = useState<{
    name: string;
    mimeType: string;
    dataBase64: string;
    sizeKb: number;
  } | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const applyPreset = (presetId: string) => {
    const preset = SAMPLE_MEETING_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setInputChannel('text');
    setMeetingTitle(preset.title);
    setMeetingDate(preset.meetingDate);
    setTimezone(preset.timezone);
    setParticipantsText(preset.participants);
    setSourceType(preset.sourceType);
    setTranscript(preset.transcript);
    setAudioFile(null);
  };

  const handleAudioFileSelected = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      setAudioFile({
        name: file.name,
        mimeType: file.type || 'audio/mp3',
        dataBase64: base64,
        sizeKb: Math.round(file.size / 1024),
      });
      setSourceType('audio_transcript');
    };
    reader.readAsDataURL(file);
  };

  const startRecording = async () => {
    setMicError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result || '');
          const base64 = result.includes(',') ? result.split(',')[1] : result;
          setAudioFile({
            name: `meeting-recording-${new Date().toISOString().slice(11, 19).replace(/:/g, '-')}.webm`,
            mimeType,
            dataBase64: base64,
            sizeKb: Math.round(blob.size / 1024),
          });
          setSourceType('audio_transcript');
        };
        reader.readAsDataURL(blob);
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordingSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setMicError('Microphone access was denied or unavailable. Upload an audio file or paste a transcript instead.');
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const participants = participantsText
      .split(/[\n,]/)
      .map((p) => p.trim())
      .filter(Boolean);

    await onRunPipeline({
      meetingTitle: meetingTitle.trim(),
      meetingDate: meetingDate.trim(),
      timezone: timezone.trim(),
      participants,
      sourceType: audioFile ? 'audio_transcript' : sourceType,
      outputMode,
      transcript: transcript.trim(),
      audio: audioFile
        ? {
            mimeType: audioFile.mimeType,
            dataBase64: audioFile.dataBase64,
            fileName: audioFile.name,
          }
        : undefined,
    });
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      {/* Sample scenarios bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Meeting Capture & Orchestration</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Provide a transcript or audio recording to generate validated tasks, calendar events, Gmail drafts, and tracker rows.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-slate-500 mr-1">Load sample:</span>
          {SAMPLE_MEETING_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Intake Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
        >
          <div className="space-y-5">
            {/* Input Channel Segmented Control */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setInputChannel('text');
                    setAudioFile(null);
                    setSourceType('text_transcript');
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                    inputChannel === 'text'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Text Transcript</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInputChannel('audio_upload')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                    inputChannel === 'audio_upload'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Audio</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInputChannel('audio_record')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                    inputChannel === 'audio_record'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>Record Mic</span>
                </button>
              </div>

              <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setOutputMode('full')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    outputMode === 'full'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Full Report + JSON
                </button>
                <button
                  type="button"
                  onClick={() => setOutputMode('json_only')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    outputMode === 'json_only'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  JSON Only
                </button>
              </div>
            </div>

            {/* Metadata Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Meeting Title
                </label>
                <input
                  type="text"
                  value={meetingTitle}
                  onChange={(e) => setMeetingTitle(e.target.value)}
                  placeholder="e.g., Q1 Client Onboarding & Scope Sync"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Meeting Date
                </label>
                <input
                  type="date"
                  value={meetingDate}
                  onChange={(e) => setMeetingDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Timezone (IANA)
                </label>
                <input
                  type="text"
                  list="iana-timezones"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  placeholder="Asia/Kolkata"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
                <datalist id="iana-timezones">
                  {COMMON_TIMEZONES.map((tz) => (
                    <option key={tz} value={tz} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Source Type
                </label>
                <select
                  value={audioFile ? 'audio_transcript' : sourceType}
                  onChange={(e) => setSourceType(e.target.value as SourceType)}
                  disabled={Boolean(audioFile)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 disabled:bg-slate-50 disabled:text-slate-500"
                >
                  <option value="text_transcript">text_transcript</option>
                  <option value="audio_transcript">audio_transcript</option>
                </select>
              </div>
            </div>

            {/* Participants */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-700">
                  Participants
                </label>
                <span className="text-[11px] text-slate-400">
                  One per line or comma-separated (optional email: Name &lt;email&gt;)
                </span>
              </div>
              <textarea
                rows={2}
                value={participantsText}
                onChange={(e) => setParticipantsText(e.target.value)}
                placeholder="Ananya Rao <ananya@company.com>, Rohan Mehta <rohan@company.com>"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 resize-y"
              />
            </div>

            {/* Audio Upload or Recorder */}
            {inputChannel === 'audio_upload' && (
              <div className="border border-dashed border-slate-300 rounded-lg p-5 bg-slate-50 text-center">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*,.mp3,.wav,.m4a,.webm,.ogg"
                  className="hidden"
                  onChange={(e) => handleAudioFileSelected(e.target.files?.[0])}
                />
                {audioFile ? (
                  <div className="flex items-center justify-between gap-3 text-left bg-white border border-slate-200 rounded-lg px-4 py-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <FileAudio className="w-5 h-5 text-blue-600 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{audioFile.name}</p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">
                          {audioFile.mimeType} · {audioFile.sizeKb} KB
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAudioFile(null)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Upload className="w-6 h-6 text-slate-400 mx-auto" />
                    <p className="text-sm font-medium text-slate-800">
                      Upload a meeting recording for Gemini Speech-to-Text
                    </p>
                    <p className="text-xs text-slate-500">Supports MP3, WAV, M4A, WebM, and OGG</p>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="mt-2 px-4 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      Select Audio File
                    </button>
                  </div>
                )}
              </div>
            )}

            {inputChannel === 'audio_record' && (
              <div className="border border-slate-200 rounded-lg p-5 bg-slate-50">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {isRecording ? 'Recording live meeting audio...' : 'Browser Microphone Capture'}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Recorded audio is transcribed via Gemini Speech-to-Text before extraction.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {isRecording && (
                      <span className="font-mono text-sm font-semibold text-red-600 tabular-nums">
                        {formatTimer(recordingSeconds)}
                      </span>
                    )}
                    {!isRecording ? (
                      <button
                        type="button"
                        onClick={startRecording}
                        className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Mic className="w-3.5 h-3.5" />
                        <span>Start Recording</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={stopRecording}
                        className="px-4 py-2 text-xs font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Square className="w-3.5 h-3.5" />
                        <span>Stop Recording</span>
                      </button>
                    )}
                  </div>
                </div>
                {micError && (
                  <p className="text-xs text-red-600 mt-3 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{micError}</span>
                  </p>
                )}
                {audioFile && !isRecording && (
                  <div className="mt-3 flex items-center justify-between bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">
                    <span className="text-xs font-medium text-slate-800 truncate">
                      Captured: {audioFile.name} ({audioFile.sizeKb} KB)
                    </span>
                    <button
                      type="button"
                      onClick={() => setAudioFile(null)}
                      className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Transcript Textarea */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-700">
                  {audioFile ? 'Additional Notes / Context (Optional)' : 'Meeting Transcript'}
                </label>
                <span className="text-[11px] font-mono tabular-nums text-slate-400">
                  {transcript.length} chars
                </span>
              </div>
              <textarea
                rows={9}
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Paste speaker-labeled meeting transcript here..."
                className="w-full px-3 py-2.5 text-sm leading-relaxed bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 resize-y"
              />
            </div>
          </div>

          {/* Error & Submit Bar */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            {errorMessage && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-500">
                {isProcessing ? (
                  <span className="text-blue-700 font-medium">{stageDetail || 'Processing...'}</span>
                ) : (
                  <span>Speaker labels and relative dates are resolved automatically.</span>
                )}
              </div>
              <button
                type="submit"
                disabled={isProcessing || isRecording || (!transcript.trim() && !audioFile)}
                className="px-5 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Running Pipeline</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    <span>Run Automation Pipeline</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

        {/* Right: Live Flowchart */}
        <div className="lg:col-span-5">
          <PipelineFlowDiagram
            sourceType={audioFile ? 'audio_transcript' : sourceType}
            isProcessing={isProcessing}
            activeStage={activeStage}
            completedStages={completedStages}
            orchestrator={latestOrchestrator}
            onNavigate={onNavigate}
          />
        </div>
      </div>
    </div>
  );
};
