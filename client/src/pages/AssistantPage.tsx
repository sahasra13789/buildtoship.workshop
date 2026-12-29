import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquareText, Plus } from 'lucide-react';
import type { ChatMessageRecord, FarmPlot } from '@shared/schemas';
import { apiRequest } from '../lib/api';
import { ChatThread } from '../components/Assistant/ChatThread';
import { useToast } from '../components/Common/Toast';

interface SessionSummary {
  session_id: string;
  plot_id: string | null;
  preview: string;
  updated_at: string;
}

export function AssistantPage() {
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [plotId, setPlotId] = useState<string>('');
  const [sending, setSending] = useState(false);

  const plotsQuery = useQuery({
    queryKey: ['plots'],
    queryFn: () => apiRequest<FarmPlot[]>('/plots'),
  });

  const sessionsQuery = useQuery({
    queryKey: ['chat-sessions'],
    queryFn: () => apiRequest<SessionSummary[]>('/assistant/sessions'),
  });

  const messagesQuery = useQuery({
    queryKey: ['chat-messages', sessionId],
    queryFn: () => apiRequest<ChatMessageRecord[]>(`/assistant/sessions/${sessionId}`),
    enabled: Boolean(sessionId),
  });

  const handleSend = async (message: string) => {
    setSending(true);
    try {
      const res = await apiRequest<{
        session_id: string;
        user_message: ChatMessageRecord;
        assistant_message: ChatMessageRecord;
      }>('/assistant/chat', {
        method: 'POST',
        body: {
          session_id: sessionId ?? undefined,
          plot_id: plotId || null,
          message,
        },
      });
      setSessionId(res.session_id);
      void queryClient.invalidateQueries({ queryKey: ['chat-sessions'] });
      void queryClient.invalidateQueries({ queryKey: ['chat-messages', res.session_id] });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Assistant request failed.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">AI Agronomist Assistant</h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Ask farming questions grounded in your active farm plot and recent advisory history.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            className="input-field w-48"
            value={plotId}
            onChange={(e) => setPlotId(e.target.value)}
          >
            <option value="">General context</option>
            {(plotsQuery.data ?? []).map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setSessionId(null)}
            className="btn-secondary shrink-0"
          >
            <Plus className="h-4 w-4" /> New Chat
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-4">
        <aside className="no-print space-y-2 lg:col-span-1">
          <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">
            Recent Conversations
          </h2>
          {(sessionsQuery.data ?? []).length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-200 p-3 text-xs text-slate-500">
              No saved chats yet.
            </p>
          ) : (
            (sessionsQuery.data ?? []).map((s) => (
              <button
                key={s.session_id}
                type="button"
                onClick={() => {
                  setSessionId(s.session_id);
                  setPlotId(s.plot_id ?? '');
                }}
                className={`flex w-full items-start gap-2 rounded-xl border p-3 text-left text-xs transition ${
                  sessionId === s.session_id
                    ? 'border-brand-600 bg-brand-50'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <MessageSquareText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-700" />
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-800">{s.preview}</p>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    {new Date(s.updated_at).toLocaleDateString()}
                  </p>
                </div>
              </button>
            ))
          )}
        </aside>

        <div className="lg:col-span-3">
          <ChatThread
            messages={sessionId ? messagesQuery.data ?? [] : []}
            sending={sending}
            onSend={handleSend}
          />
        </div>
      </div>
    </div>
  );
}

