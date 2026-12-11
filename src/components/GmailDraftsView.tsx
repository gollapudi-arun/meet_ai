import React, { useState } from 'react';
import { AlertTriangle, Check, Copy, ExternalLink, Mail } from 'lucide-react';
import type { GmailDraft } from '../types/meeting.ts';
import { buildGmailComposeUrl } from '../utils/exports.ts';

interface GmailDraftsViewProps {
  drafts: GmailDraft[];
  onUpdateDraft: (draftId: string, patch: Partial<GmailDraft>) => void;
}

export const GmailDraftsView: React.FC<GmailDraftsViewProps> = ({ drafts, onUpdateDraft }) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (draft: GmailDraft) => {
    const text = [
      `To: ${draft.to.join(', ') || '(missing recipient)'}`,
      draft.cc.length > 0 ? `Cc: ${draft.cc.join(', ')}` : null,
      `Subject: ${draft.subject}`,
      '',
      draft.body,
    ]
      .filter((line) => line !== null)
      .join('\n');
    await navigator.clipboard.writeText(text);
    setCopiedId(draft.draft_id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Gmail Drafts</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Review, edit recipients or copy, and open directly in Gmail compose. Drafts are never auto-sent.
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500">
          {drafts.length} drafts
        </span>
      </div>

      {drafts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          No email drafts were generated for this meeting.
        </div>
      ) : (
        <div className="space-y-5">
          {drafts.map((draft) => {
            const missingRecipient = draft.to.length === 0;
            const gmailUrl = buildGmailComposeUrl(draft);

            return (
              <section
                key={draft.draft_id}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-700">{draft.draft_id}</span>
                    <span aria-hidden="true">·</span>
                    <span>{draft.purpose.replace(/_/g, ' ')}</span>
                    {draft.related_task_ids.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">Tasks: {draft.related_task_ids.join(', ')}</span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopy(draft)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedId === draft.draft_id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedId === draft.draft_id ? 'Copied' : 'Copy Draft'}</span>
                    </button>
                    <a
                      href={gmailUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Open in Gmail</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                {missingRecipient && (
                  <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      Recipient email was not provided in participants or transcript. Enter recipient email(s) below before sending.
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">To</label>
                    <input
                      type="text"
                      value={draft.to.join(', ')}
                      onChange={(e) =>
                        onUpdateDraft(draft.draft_id, {
                          to: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="recipient@company.com"
                      className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">CC</label>
                    <input
                      type="text"
                      value={draft.cc.join(', ')}
                      onChange={(e) =>
                        onUpdateDraft(draft.draft_id, {
                          cc: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="optional@company.com"
                      className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Subject</label>
                  <input
                    type="text"
                    value={draft.subject}
                    onChange={(e) => onUpdateDraft(draft.draft_id, { subject: e.target.value })}
                    className="w-full px-3 py-1.5 text-sm font-medium bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Body</label>
                  <textarea
                    rows={7}
                    value={draft.body}
                    onChange={(e) => onUpdateDraft(draft.draft_id, { body: e.target.value })}
                    className="w-full px-3 py-2 text-sm leading-relaxed bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 resize-y"
                  />
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
