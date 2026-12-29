import { Router } from 'express';
import { z } from 'zod';
import {
  seasonalPlanOutputSchema,
  seasonalPlanRequestSchema,
  updatePlanTasksSchema,
  uuidSchema,
} from '../../../shared/schemas.js';
import { AppError } from '../middleware/errorHandler.js';
import { advisoryRateLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import {
  buildSeasonalPlanPrompt,
  seasonalPlanJsonSchema,
} from '../prompts/advisoryPrompts.js';
import { generateStructuredJson } from '../services/gemini.service.js';

export const plansRouter = Router();

plansRouter.get('/plans/seasonal', async (req, res, next) => {
  try {
    const supabase = req.supabase!;
    const userId = req.user!.id;

    const { data, error } = await supabase
      .from('seasonal_plans')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(30);

    if (error) throw new AppError(500, 'DB_ERROR', error.message);

    res.json({ data: data ?? [] });
  } catch (err) {
    next(err);
  }
});

plansRouter.post(
  '/plans/seasonal',
  advisoryRateLimiter,
  validate({ body: seasonalPlanRequestSchema }),
  async (req, res, next) => {
    try {
      const supabase = req.supabase!;
      const userId = req.user!.id;
      const body = req.body as z.infer<typeof seasonalPlanRequestSchema>;

      const [{ data: profile }, { data: plot }] = await Promise.all([
        supabase
          .from('profiles')
          .select('persona, preferred_units, region')
          .eq('id', userId)
          .single(),
        supabase
          .from('farm_plots')
          .select('*')
          .eq('id', body.plot_id)
          .eq('user_id', userId)
          .maybeSingle(),
      ]);

      if (!plot) {
        throw new AppError(404, 'PLOT_NOT_FOUND', 'Selected farm plot was not found.');
      }

      const { data: latestSoil } = await supabase
        .from('soil_readings')
        .select('*')
        .eq('plot_id', body.plot_id)
        .eq('user_id', userId)
        .order('sampled_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      const aiResult = await generateStructuredJson({
        userPrompt: buildSeasonalPlanPrompt({
          persona: profile?.persona ?? 'smallholder',
          units: profile?.preferred_units ?? 'metric',
          region: body.region ?? profile?.region ?? null,
          plot,
          latestSoil: latestSoil ?? null,
          input: body,
        }),
        responseJsonSchema: seasonalPlanJsonSchema,
        outputSchema: seasonalPlanOutputSchema,
      });

      const sowingDateObj = new Date(`${body.sowing_date}T00:00:00Z`);
      const harvestDateObj = new Date(
        sowingDateObj.getTime() + aiResult.data.estimated_duration_days * 86_400_000
      );
      const estimatedHarvestDate = harvestDateObj.toISOString().slice(0, 10);

      const { data: plan, error } = await supabase
        .from('seasonal_plans')
        .insert({
          plot_id: body.plot_id,
          user_id: userId,
          crop_name: body.target_crop,
          season: body.season,
          sowing_date: body.sowing_date,
          estimated_harvest_date: estimatedHarvestDate,
          completed_tasks: [],
          plan_json: aiResult.data,
        })
        .select('*')
        .single();

      if (error || !plan) {
        throw new AppError(500, 'DB_ERROR', error?.message ?? 'Could not save seasonal plan.');
      }

      await supabase.from('advisories').insert({
        plot_id: body.plot_id,
        user_id: userId,
        domain: 'seasonal_plan',
        title: `Seasonal Plan: ${body.target_crop} (${body.season})`,
        severity: 'low',
        input_snapshot: body,
        ai_output: aiResult.data,
        model_used: aiResult.modelUsed,
      });

      res.status(201).json({ data: plan });
    } catch (err) {
      next(err);
    }
  }
);

plansRouter.patch(
  '/plans/seasonal/:id/tasks',
  validate({
    params: z.object({ id: uuidSchema }),
    body: updatePlanTasksSchema,
  }),
  async (req, res, next) => {
    try {
      const supabase = req.supabase!;
      const userId = req.user!.id;

      const { data, error } = await supabase
        .from('seasonal_plans')
        .update({ completed_tasks: req.body.completed_tasks })
        .eq('id', req.params.id)
        .eq('user_id', userId)
        .select('*')
        .maybeSingle();

      if (error) throw new AppError(400, 'UPDATE_FAILED', error.message);
      if (!data) throw new AppError(404, 'PLAN_NOT_FOUND', 'Seasonal plan not found.');

      res.json({ data });
    } catch (err) {
      next(err);
    }
  }
);

