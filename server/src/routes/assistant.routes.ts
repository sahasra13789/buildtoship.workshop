import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import {
  assistantChatOutputSchema,
  assistantChatRequestSchema,
  uuidSchema,
} from '../../../shared/schemas.js';
import { AppError } from '../middleware/errorHandler.js';
import { chatRateLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import {
  assistantChatJsonSchema,
  buildAssistantChatPrompt,
} from '../prompts/advisoryPrompts.js';
import { generateStructuredJson } from '../services/gemini.service.js';

export const assistantRouter = Router();

// GET /api/v1/assistant/sessions (distinct recent sessions)
assistantRouter.get('/assistant/sessions', async (req, res, next) => {
  try {
    const supabase = req.supabase!;
    const userId = req.user!.id;

    const { data, error } = await supabase
      .from('chat_messages')
      .select('session_id, plot_id, role, content, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(120);

    if (error) throw new AppError(500, 'DB_ERROR', error.message);

    const sessionsMap = new Map<
      string,
      { session_id: string; plot_id: string | null; preview: string; updated_at: string }
    >();

    for (const row of data ?? []) {
      const existing = sessionsMap.get(row.session_id);
      if (!existing) {
        sessionsMap.set(row.session_id, {
          session_id: row.session_id,
          plot_id: row.plot_id,
          preview: row.content.slice(0, 80),
          updated_at: row.created_at,
        });
      } else if (row.role === 'user') {
        existing.preview = row.content.slice(0, 80);
      }
    }

    res.json({ data: Array.from(sessionsMap.values()) });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/assistant/sessions/:sessionId
assistantRouter.get(
  '/assistant/sessions/:sessionId',
  validate({ params: z.object({ sessionId: uuidSchema }) }),
  async (req, res, next) => {
    try {
      const supabase = req.supabase!;
      const userId = req.user!.id;

      const { data, error } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('user_id', userId)
        .eq('session_id', req.params.sessionId)
        .order('created_at', { ascending: true });

      if (error) throw new AppError(500, 'DB_ERROR', error.message);

      res.json({ data: data ?? [] });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/assistant/chat
assistantRouter.post(
  '/assistant/chat',
  chatRateLimiter,
  validate({ body: assistantChatRequestSchema }),
  async (req, res, next) => {
    try {
      const supabase = req.supabase!;
      const userId = req.user!.id;
      const body = req.body as z.infer<typeof assistantChatRequestSchema>;
      const sessionId = body.session_id ?? crypto.randomUUID();
      const plotId = body.plot_id ?? null;

      const [{ data: profile }, plotRes, historyRes, advisoriesRes] = await Promise.all([
        supabase
          .from('profiles')
          .select('persona, preferred_units, region')
          .eq('id', userId)
          .single(),
        plotId
          ? supabase
              .from('farm_plots')
              .select('*')
              .eq('id', plotId)
              .eq('user_id', userId)
              .maybeSingle()
          : Promise.resolve({ data: null }),
        supabase
          .from('chat_messages')
          .select('role, content')
          .eq('user_id', userId)
          .eq('session_id', sessionId)
          .order('created_at', { ascending: false })
          .limit(10),
        supabase
          .from('advisories')
          .select('domain, title, severity, ai_output, created_at')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(5),
      ]);

      if (plotId && !plotRes.data) {
        throw new AppError(404, 'PLOT_NOT_FOUND', 'Selected farm plot was not found.');
      }

      // Save user message first
      const { data: userMsg, error: userMsgErr } = await supabase
        .from('chat_messages')
        .insert({
          plot_id: plotId,
          user_id: userId,
          session_id: sessionId,
          role: 'user',
          content: body.message,
          metadata: {},
        })
        .select('*')
        .single();

      if (userMsgErr) throw new AppError(500, 'DB_ERROR', userMsgErr.message);

      const history = (historyRes.data ?? []).reverse();

      const aiResult = await generateStructuredJson({
        userPrompt: buildAssistantChatPrompt({
          persona: profile?.persona ?? 'smallholder',
          units: profile?.preferred_units ?? 'metric',
          region: profile?.region ?? null,
          plot: plotRes.data ?? null,
          recentAdvisories: advisoriesRes.data ?? [],
          history,
          userMessage: body.message,
        }),
        responseJsonSchema: assistantChatJsonSchema,
        outputSchema: assistantChatOutputSchema,
        temperature: 0.3,
      });

      const { data: assistantMsg, error: aiMsgErr } = await supabase
        .from('chat_messages')
        .insert({
          plot_id: plotId,
          user_id: userId,
          session_id: sessionId,
          role: 'assistant',
          content: aiResult.data.reply_markdown,
          metadata: {
            follow_up_questions: aiResult.data.follow_up_questions,
            referenced_domains: aiResult.data.referenced_domains,
          },
        })
        .select('*')
        .single();

      if (aiMsgErr) throw new AppError(500, 'DB_ERROR', aiMsgErr.message);

      res.status(201).json({
        data: {
          session_id: sessionId,
          user_message: userMsg,
          assistant_message: assistantMsg,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

