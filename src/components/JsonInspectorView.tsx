import React, { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import type { MeetingRunRecord } from '../types/meeting.ts';
import { downloadOrchestratorJson } from '../utils/exports.ts';

interface JsonInspectorViewProps {
  run: MeetingRunRecord;
}

export const JsonInspectorView: React.FC<JsonInspectorViewProps> = ({ run }) => {
  const [copiedJson, setCopiedJson] = useState(false);
  const [copiedFull, setCopiedFull] = useState(false);

  const formattedJson = JSON.stringify(run.orchestrator, null, 2);
  const fullPayload = `${run.humanReadableSummary}\n\n=== PART 2: ORCHESTRATOR JSON ===\n\`\`\`json\n${formattedJson}\n\`\`\``;

  const handleCopyJson = async () => {
    await navigator.clipboard.writeText(formattedJson);
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 1800);
  };

  const handleCopyFull = async () => {
    await navigator.clipboard.writeText(fullPayload);
    setCopiedFull(true);
    setTimeout(() => setCopiedFull(false), 1800);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Orchestrator JSON Payload</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Strict schema-validated JSON output ready for downstream webhooks, n8n/Zapier, or API orchestration.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyFull}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedFull ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedFull ? 'Copied Part 1 + 2' : 'Copy Full Agent Output'}</span>
          </button>
          <button
            type="button"
            onClick={handleCopyJson}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedJson ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedJson ? 'Copied JSON' : 'Copy JSON'}</span>
          </button>
          <button
            type="button"
            onClick={() => downloadOrchestratorJson(run.orchestrator)}
            className="px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download .json</span>
          </button>
        </div>
      </div>

      <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 overflow-x-auto">
        <pre className="text-xs leading-relaxed text-slate-200 font-mono">{formattedJson}</pre>
      </div>
    </div>
  );
};
