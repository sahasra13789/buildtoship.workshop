import { Router } from 'express';
import { z } from 'zod';
import {
  createPlotSchema,
  createSoilReadingSchema,
  updatePlotSchema,
  uuidSchema,
} from '../../../shared/schemas.js';
import { validate } from '../middleware/validate.js';
import { AppError } from '../middleware/errorHandler.js';

export const plotsRouter = Router();

const idParamSchema = z.object({ id: uuidSchema });

plotsRouter.get('/plots', async (req, res, next) => {
  try {
    const supabase = req.supabase!;
    const userId = req.user!.id;

    const { data, error } = await supabase
      .from('farm_plots')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new AppError(500, 'DB_ERROR', error.message);
    }

    res.json({ data: data ?? [] });
  } catch (err) {
    next(err);
  }
});

plotsRouter.post(
  '/plots',
  validate({ body: createPlotSchema }),
  async (req, res, next) => {
    try {
      const supabase = req.supabase!;
      const userId = req.user!.id;

      const { data, error } = await supabase
        .from('farm_plots')
        .insert({ ...req.body, user_id: userId })
        .select('*')
        .single();

      if (error || !data) {
        throw new AppError(400, 'PLOT_CREATE_FAILED', error?.message ?? 'Could not create plot.');
      }

      res.status(201).json({ data });
    } catch (err) {
      next(err);
    }
  }
);

plotsRouter.patch(
  '/plots/:id',
  validate({ params: idParamSchema, body: updatePlotSchema }),
  async (req, res, next) => {
    try {
      const supabase = req.supabase!;
      const userId = req.user!.id;
      const plotId = req.params.id;

      const { data, error } = await supabase
        .from('farm_plots')
        .update(req.body)
        .eq('id', plotId)
        .eq('user_id', userId)
        .select('*')
        .maybeSingle();

      if (error) {
        throw new AppError(400, 'PLOT_UPDATE_FAILED', error.message);
      }
      if (!data) {
        throw new AppError(404, 'PLOT_NOT_FOUND', 'Farm plot not found.');
      }

      res.json({ data });
    } catch (err) {
      next(err);
    }
  }
);

plotsRouter.delete(
  '/plots/:id',
  validate({ params: idParamSchema }),
  async (req, res, next) => {
    try {
      const supabase = req.supabase!;
      const userId = req.user!.id;
      const plotId = req.params.id;

      const { data, error } = await supabase
        .from('farm_plots')
        .delete()
        .eq('id', plotId)
        .eq('user_id', userId)
        .select('id')
        .maybeSingle();

      if (error) {
        throw new AppError(400, 'PLOT_DELETE_FAILED', error.message);
      }
      if (!data) {
        throw new AppError(404, 'PLOT_NOT_FOUND', 'Farm plot not found.');
      }

      res.json({ data: { deletedId: data.id } });
    } catch (err) {
      next(err);
    }
  }
);

plotsRouter.post(
  '/soil-readings',
  validate({ body: createSoilReadingSchema }),
  async (req, res, next) => {
    try {
      const supabase = req.supabase!;
      const userId = req.user!.id;

      // Verify ownership of target plot
      const { data: plot, error: plotError } = await supabase
        .from('farm_plots')
        .select('id')
        .eq('id', req.body.plot_id)
        .eq('user_id', userId)
        .maybeSingle();

      if (plotError || !plot) {
        throw new AppError(404, 'PLOT_NOT_FOUND', 'Target farm plot not found.');
      }

      const { data, error } = await supabase
        .from('soil_readings')
        .insert({ ...req.body, user_id: userId })
        .select('*')
        .single();

      if (error || !data) {
        throw new AppError(400, 'SOIL_READING_CREATE_FAILED', error?.message ?? 'Could not save soil reading.');
      }

      res.status(201).json({ data });
    } catch (err) {
      next(err);
    }
  }
);

plotsRouter.get(
  '/plots/:id/soil-readings',
  validate({ params: idParamSchema }),
  async (req, res, next) => {
    try {
      const supabase = req.supabase!;
      const userId = req.user!.id;
      const plotId = req.params.id;

      const { data: plot } = await supabase
        .from('farm_plots')
        .select('id')
        .eq('id', plotId)
        .eq('user_id', userId)
        .maybeSingle();

      if (!plot) {
        throw new AppError(404, 'PLOT_NOT_FOUND', 'Farm plot not found.');
      }

      const { data, error } = await supabase
        .from('soil_readings')
        .select('*')
        .eq('plot_id', plotId)
        .eq('user_id', userId)
        .order('sampled_at', { ascending: false })
        .limit(50);

      if (error) {
        throw new AppError(500, 'DB_ERROR', error.message);
      }

      res.json({ data: data ?? [] });
    } catch (err) {
      next(err);
    }
  }
);

