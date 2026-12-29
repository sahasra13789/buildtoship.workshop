import React, { useState } from 'react';
import { Loader2, Send, Sparkles, User } from 'lucide-react';
import type { ChatMessageRecord } from '@shared/schemas';

interface ChatThreadProps {
  messages: ChatMessageRecord[];
  sending: boolean;
  onSend: (message: string) => Promise<void>;
}

export function ChatThread({ messages, sending, onSend }: ChatThreadProps) {
  const [draft, setDraft] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || sending) return;
    setDraft('');
    await onSend(trimmed);
  };

  return (
    <div className="flex h-[600px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-700">
              <Sparkles className="h-6 w-6" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">
              Ask AgriPulse AI Agronomist
            </h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              Select a plot above for personalized soil, crop, irrigation, fertilizer, or pest management advice.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {[
                'How can I raise soil organic matter naturally?',
                'When should I apply nitrogen top-dressing for maize?',
                'How do I prevent fungal blight during humid weather?',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void onSend(prompt)}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-brand-400 hover:bg-brand-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser ? (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-700 text-white">
                    <Sparkles className="h-4 w-4" />
                  </div>
                ) : null}
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                    isUser
                      ? 'bg-brand-700 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-800'
                  }`}
                >
                  <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                  {!isUser &&
                  msg.metadata?.follow_up_questions &&
                  msg.metadata.follow_up_questions.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-200 pt-2.5">
                      {msg.metadata.follow_up_questions.map((q) => (
                        <button
                          key={q}
                          type="button"
                          disabled={sending}
                          onClick={() => void onSend(q)}
                          className="rounded-full border border-brand-200 bg-white px-2.5 py-1 text-[11px] font-medium text-brand-800 hover:bg-brand-50"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
                {isUser ? (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700">
                    <User className="h-4 w-4" />
                  </div>
                ) : null}
              </div>
            );
          })
        )}

        {sending ? (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-brand-700" />
            Analyzing farm context & preparing response...
          </div>
        ) : null}
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-slate-200 bg-slate-50 p-3"
      >
        <input
          type="text"
          className="input-field flex-1"
          placeholder="Ask about crops, soil pH, NPK doses, irrigation, or pests..."
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          disabled={sending}
        />
        <button
          type="submit"
          disabled={sending || !draft.trim()}
          className="btn-primary shrink-0 px-4"
        >
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
}

