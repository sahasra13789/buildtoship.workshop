import crypto from 'node:crypto';
import { Router } from 'express';
import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import {
  advisoryDomainSchema,
  cropRecommendationOutputSchema,
  cropRecommendationRequestSchema,
  fertilizerOutputSchema,
  fertilizerRequestSchema,
  irrigationOutputSchema,
  irrigationRequestSchema,
  pestScanMetaSchema,
  pestScanOutputSchema,
  soilHealthOutputSchema,
  soilHealthRequestSchema,
  weatherAdvisoryRequestSchema,
  weatherAlertOutputSchema,
} from '../../../shared/schemas.js';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import { advisoryRateLimiter } from '../middleware/rateLimiter.js';
import { uploadPlantImage, verifyImageMagicBytes } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  buildCropRecommendationPrompt,
  buildFertilizerPrompt,
  buildIrrigationPrompt,
  buildPestScanPrompt,
  buildSoilHealthPrompt,
  buildWeatherAlertPrompt,
  cropRecommendationJsonSchema,
  fertilizerJsonSchema,
  irrigationJsonSchema,
  pestScanJsonSchema,
  soilHealthJsonSchema,
  weatherAlertJsonSchema,
} from '../prompts/advisoryPrompts.js';
import { generateStructuredJson } from '../services/gemini.service.js';
import { createSignedScanUrl, supabaseAdmin } from '../services/supabase.service.js';

export const advisoriesRouter = Router();

const listAdvisoriesQuerySchema = z.object({
  domain: advisoryDomainSchema.optional(),
  plotId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

async function loadProfileAndPlot(
  supabase: SupabaseClient,
  userId: string,
  plotId: string
) {
  const [{ data: profile }, { data: plot, error: plotError }] = await Promise.all([
    supabase
      .from('profiles')
      .select('persona, preferred_units, region')
      .eq('id', userId)
      .single(),
    supabase
      .from('farm_plots')
      .select('*')
      .eq('id', plotId)
      .eq('user_id', userId)
      .maybeSingle(),
  ]);

  if (plotError || !plot) {
    throw new AppError(404, 'PLOT_NOT_FOUND', 'Selected farm plot was not found.');
  }

  const { data: latestSoil } = await supabase
    .from('soil_readings')
    .select('*')
    .eq('plot_id', plotId)
    .eq('user_id', userId)
    .order('sampled_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  return {
    persona: profile?.persona ?? 'smallholder',
    units: profile?.preferred_units ?? 'metric',
    region: profile?.region ?? null,
    plot,
    latestSoil: latestSoil ?? null,
  };
}

function highestRisk(severities: Array<'low' | 'moderate' | 'high' | 'critical'>) {
  const order = { low: 0, moderate: 1, high: 2, critical: 3 };
  return severities.reduce<'low' | 'moderate' | 'high' | 'critical'>(
    (max, current) => (order[current] > order[max] ? current : max),
    'low'
  );
}

// GET /api/v1/advisories
advisoriesRouter.get(
  '/advisories',
  validate({ query: listAdvisoriesQuerySchema }),
  async (req, res, next) => {
    try {
      const supabase = req.supabase!;
      const userId = req.user!.id;
      const { domain, plotId, page, limit } = req.query as unknown as z.infer<
        typeof listAdvisoriesQuerySchema
      >;

      const from = (page - 1) * limit;
      const to = from + limit - 1;

      let query = supabase
        .from('advisories')
        .select('*', { count: 'exact' })
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .range(from, to);

      if (domain) query = query.eq('domain', domain);
      if (plotId) query = query.eq('plot_id', plotId);

      const { data, error, count } = await query;
      if (error) throw new AppError(500, 'DB_ERROR', error.message);

      res.json({
        data: data ?? [],
        meta: { page, limit, total: count ?? 0 },
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/advisories/pest-scans (history with signed URLs)
advisoriesRouter.get('/advisories/pest-scans', async (req, res, next) => {
  try {
    const supabase = req.supabase!;
    const userId = req.user!.id;

    const { data, error } = await supabase
      .from('pest_scans')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(30);

    if (error) throw new AppError(500, 'DB_ERROR', error.message);

    const enriched = await Promise.all(
      (data ?? []).map(async (scan) => ({
        ...scan,
        signed_url: await createSignedScanUrl(scan.storage_path, 3600),
      }))
    );

    res.json({ data: enriched });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/advisories/soil-health
advisoriesRouter.post(
  '/advisories/soil-health',
  advisoryRateLimiter,
  validate({ body: soilHealthRequestSchema }),
  async (req, res, next) => {
    try {
      const supabase = req.supabase!;
      const userId = req.user!.id;
      const body = req.body as z.infer<typeof soilHealthRequestSchema>;
      const ctx = await loadProfileAndPlot(supabase, userId, body.plot_id);

      const reading = {
        ph: body.ph ?? ctx.latestSoil?.ph,
        nitrogen_ppm: body.nitrogen_ppm ?? ctx.latestSoil?.nitrogen_ppm,
        phosphorus_ppm: body.phosphorus_ppm ?? ctx.latestSoil?.phosphorus_ppm,
        potassium_ppm: body.potassium_ppm ?? ctx.latestSoil?.potassium_ppm,
        organic_matter_pct: body.organic_matter_pct ?? ctx.latestSoil?.organic_matter_pct,
        ec_ds_m: body.ec_ds_m ?? ctx.latestSoil?.ec_ds_m,
        moisture_pct: body.moisture_pct ?? ctx.latestSoil?.moisture_pct,
      };

      if (reading.ph === undefined || reading.ph === null) {
        throw new AppError(
          400,
          'MISSING_SOIL_PH',
          'Provide a soil pH value or record a soil reading for this plot first.'
        );
      }

      // Persist new inline soil reading if pH was explicitly submitted
      if (body.ph !== undefined) {
        await supabase.from('soil_readings').insert({
          plot_id: body.plot_id,
          user_id: userId,
          ph: body.ph,
          nitrogen_ppm: body.nitrogen_ppm ?? null,
          phosphorus_ppm: body.phosphorus_ppm ?? null,
          potassium_ppm: body.potassium_ppm ?? null,
          organic_matter_pct: body.organic_matter_pct ?? null,
          ec_ds_m: body.ec_ds_m ?? null,
          moisture_pct: body.moisture_pct ?? null,
        });
      }

      const aiResult = await generateStructuredJson({
        userPrompt: buildSoilHealthPrompt({
          persona: ctx.persona,
          units: ctx.units,
          plot: ctx.plot,
          reading,
          targetCrop: body.target_crop,
          notes: body.notes,
        }),
        responseJsonSchema: soilHealthJsonSchema,
        outputSchema: soilHealthOutputSchema,
      });

      const { data: saved, error } = await supabase
        .from('advisories')
        .insert({
          plot_id: body.plot_id,
          user_id: userId,
          domain: 'soil_health',
          title: `Soil Health Report — ${ctx.plot.name}`,
          severity: aiResult.data.severity,
          input_snapshot: { ...body, resolved_reading: reading },
          ai_output: aiResult.data,
          model_used: aiResult.modelUsed,
        })
        .select('*')
        .single();

      if (error) throw new AppError(500, 'DB_ERROR', error.message);

      res.status(201).json({ data: saved });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/advisories/crop-recommendation
advisoriesRouter.post(
  '/advisories/crop-recommendation',
  advisoryRateLimiter,
  validate({ body: cropRecommendationRequestSchema }),
  async (req, res, next) => {
    try {
      const supabase = req.supabase!;
      const userId = req.user!.id;
      const body = req.body as z.infer<typeof cropRecommendationRequestSchema>;
      const ctx = await loadProfileAndPlot(supabase, userId, body.plot_id);

      const aiResult = await generateStructuredJson({
        userPrompt: buildCropRecommendationPrompt({
          persona: ctx.persona,
          units: ctx.units,
          region: ctx.region,
          plot: ctx.plot,
          latestSoil: ctx.latestSoil,
          input: body,
        }),
        responseJsonSchema: cropRecommendationJsonSchema,
        outputSchema: cropRecommendationOutputSchema,
      });

      const { data: saved, error } = await supabase
        .from('advisories')
        .insert({
          plot_id: body.plot_id,
          user_id: userId,
          domain: 'crop_recommendation',
          title: `Crop Recommendations (${body.season}) — ${ctx.plot.name}`,
          severity: 'low',
          input_snapshot: body,
          ai_output: aiResult.data,
          model_used: aiResult.modelUsed,
        })
        .select('*')
        .single();

      if (error) throw new AppError(500, 'DB_ERROR', error.message);

      res.status(201).json({ data: saved });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/advisories/fertilizer
advisoriesRouter.post(
  '/advisories/fertilizer',
  advisoryRateLimiter,
  validate({ body: fertilizerRequestSchema }),
  async (req, res, next) => {
    try {
      const supabase = req.supabase!;
      const userId = req.user!.id;
      const body = req.body as z.infer<typeof fertilizerRequestSchema>;
      const ctx = await loadProfileAndPlot(supabase, userId, body.plot_id);

      const aiResult = await generateStructuredJson({
        userPrompt: buildFertilizerPrompt({
          persona: ctx.persona,
          units: ctx.units,
          plot: ctx.plot,
          latestSoil: ctx.latestSoil,
          input: body,
        }),
        responseJsonSchema: fertilizerJsonSchema,
        outputSchema: fertilizerOutputSchema,
      });

      const { data: saved, error } = await supabase
        .from('advisories')
        .insert({
          plot_id: body.plot_id,
          user_id: userId,
          domain: 'fertilizer',
          title: `Fertilizer Plan (${body.target_crop}) — ${ctx.plot.name}`,
          severity: aiResult.data.warnings.length > 0 ? 'moderate' : 'low',
          input_snapshot: body,
          ai_output: aiResult.data,
          model_used: aiResult.modelUsed,
        })
        .select('*')
        .single();

      if (error) throw new AppError(500, 'DB_ERROR', error.message);

      res.status(201).json({ data: saved });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/advisories/irrigation
advisoriesRouter.post(
  '/advisories/irrigation',
  advisoryRateLimiter,
  validate({ body: irrigationRequestSchema }),
  async (req, res, next) => {
    try {
      const supabase = req.supabase!;
      const userId = req.user!.id;
      const body = req.body as z.infer<typeof irrigationRequestSchema>;
      const ctx = await loadProfileAndPlot(supabase, userId, body.plot_id);

      const aiResult = await generateStructuredJson({
        userPrompt: buildIrrigationPrompt({
          persona: ctx.persona,
          units: ctx.units,
          plot: ctx.plot,
          latestSoil: ctx.latestSoil,
          input: body,
        }),
        responseJsonSchema: irrigationJsonSchema,
        outputSchema: irrigationOutputSchema,
      });

      const severity = aiResult.data.action === 'irrigate_now' ? 'high' : 'low';

      const { data: saved, error } = await supabase
        .from('advisories')
        .insert({
          plot_id: body.plot_id,
          user_id: userId,
          domain: 'irrigation',
          title: `Irrigation Advisory (${body.crop_name}) — ${ctx.plot.name}`,
          severity,
          input_snapshot: body,
          ai_output: aiResult.data,
          model_used: aiResult.modelUsed,
        })
        .select('*')
        .single();

      if (error) throw new AppError(500, 'DB_ERROR', error.message);

      res.status(201).json({ data: saved });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/advisories/weather
advisoriesRouter.post(
  '/advisories/weather',
  advisoryRateLimiter,
  validate({ body: weatherAdvisoryRequestSchema }),
  async (req, res, next) => {
    try {
      const supabase = req.supabase!;
      const userId = req.user!.id;
      const body = req.body as z.infer<typeof weatherAdvisoryRequestSchema>;
      const ctx = await loadProfileAndPlot(supabase, userId, body.plot_id);

      // Fetch live Open-Meteo data if coordinates exist and weather omitted
      let resolvedWeather = body.weather ?? {};
      if (
        Object.keys(resolvedWeather).length === 0 &&
        ctx.plot.latitude !== null &&
        ctx.plot.longitude !== null
      ) {
        try {
          const url = new URL('https://api.open-meteo.com/v1/forecast');
          url.searchParams.set('latitude', String(ctx.plot.latitude));
          url.searchParams.set('longitude', String(ctx.plot.longitude));
          url.searchParams.set(
            'current',
            'temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m'
          );
          url.searchParams.set('daily', 'precipitation_sum');
          url.searchParams.set('forecast_days', '7');

          const weatherRes = await fetch(url, { signal: AbortSignal.timeout(5000) });
          if (weatherRes.ok) {
            const wJson = (await weatherRes.json()) as {
              current?: {
                temperature_2m?: number;
                relative_humidity_2m?: number;
                precipitation?: number;
                wind_speed_10m?: number;
              };
              daily?: { precipitation_sum?: number[] };
            };
            const rain7d = (wJson.daily?.precipitation_sum ?? []).reduce(
              (sum, v) => sum + (Number.isFinite(v) ? v : 0),
              0
            );
            resolvedWeather = {
              temperature_c: wJson.current?.temperature_2m,
              humidity_pct: wJson.current?.relative_humidity_2m,
              rainfall_mm_24h: wJson.current?.precipitation,
              rainfall_forecast_mm_7d: Math.round(rain7d * 10) / 10,
              wind_kph: wJson.current?.wind_speed_10m,
            };
          }
        } catch {
          // Graceful fallback to user notes/context
        }
      }

      const aiResult = await generateStructuredJson({
        userPrompt: buildWeatherAlertPrompt({
          persona: ctx.persona,
          region: ctx.region,
          plot: ctx.plot,
          input: { ...body, weather: resolvedWeather },
        }),
        responseJsonSchema: weatherAlertJsonSchema,
        outputSchema: weatherAlertOutputSchema,
      });

      const severity = highestRisk(aiResult.data.alerts.map((a) => a.severity));

      const { data: saved, error } = await supabase
        .from('advisories')
        .insert({
          plot_id: body.plot_id,
          user_id: userId,
          domain: 'weather_alert',
          title: `Weather Alerts — ${ctx.plot.name}`,
          severity,
          input_snapshot: { ...body, weather: resolvedWeather },
          ai_output: aiResult.data,
          model_used: aiResult.modelUsed,
        })
        .select('*')
        .single();

      if (error) throw new AppError(500, 'DB_ERROR', error.message);

      res.status(201).json({ data: saved });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/advisories/pest-scan (multimodal upload)
advisoriesRouter.post(
  '/advisories/pest-scan',
  advisoryRateLimiter,
  uploadPlantImage.single('image'),
  async (req, res, next) => {
    try {
      const supabase = req.supabase!;
      const userId = req.user!.id;

      if (!req.file) {
        throw new AppError(400, 'IMAGE_REQUIRED', 'Please upload a JPEG, PNG, or WEBP plant image.');
      }

      const verified = verifyImageMagicBytes(req.file.buffer);
      if (!verified) {
        throw new AppError(
          415,
          'INVALID_IMAGE_SIGNATURE',
          'Uploaded file content does not match a valid JPEG, PNG, or WEBP image.'
        );
      }

      const meta = pestScanMetaSchema.parse(req.body);
      const plotId = meta.plot_id ? meta.plot_id : null;

      let plot: Record<string, unknown> | null = null;
      if (plotId) {
        const { data: plotRow } = await supabase
          .from('farm_plots')
          .select('*')
          .eq('id', plotId)
          .eq('user_id', userId)
          .maybeSingle();
        if (!plotRow) {
          throw new AppError(404, 'PLOT_NOT_FOUND', 'Selected farm plot was not found.');
        }
        plot = plotRow;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('persona')
        .eq('id', userId)
        .single();

      // Upload verified bytes to private Supabase Storage bucket
      const folderPlot = plotId ?? 'general';
      const storagePath = `${userId}/${folderPlot}/${crypto.randomUUID()}.${verified.ext}`;

      const { error: uploadError } = await supabaseAdmin.storage
        .from(env.SUPABASE_STORAGE_BUCKET)
        .upload(storagePath, req.file.buffer, {
          contentType: verified.mimeType,
          upsert: false,
        });

      if (uploadError) {
        throw new AppError(500, 'STORAGE_UPLOAD_FAILED', 'Failed to store uploaded plant image.');
      }

      // Run multimodal Gemini analysis
      const aiResult = await generateStructuredJson({
        userPrompt: buildPestScanPrompt({
          persona: profile?.persona ?? 'smallholder',
          plot,
          cropName: meta.crop_name,
          symptomsNote: meta.symptoms_note,
        }),
        responseJsonSchema: pestScanJsonSchema,
        outputSchema: pestScanOutputSchema,
        image: {
          mimeType: verified.mimeType,
          base64Data: req.file.buffer.toString('base64'),
        },
        temperature: 0.15,
      });

      // Persist in pest_scans and unified advisories table
      const { data: scanRow, error: scanError } = await supabase
        .from('pest_scans')
        .insert({
          plot_id: plotId,
          user_id: userId,
          storage_path: storagePath,
          mime_type: verified.mimeType,
          crop_name: meta.crop_name || null,
          symptoms_note: meta.symptoms_note || null,
          diagnosis_summary: aiResult.data.identified_issue,
          confidence: aiResult.data.confidence,
          severity: aiResult.data.severity,
          ai_payload: aiResult.data,
        })
        .select('*')
        .single();

      if (scanError || !scanRow) {
        throw new AppError(500, 'DB_ERROR', scanError?.message ?? 'Failed to save pest scan.');
      }

      await supabase.from('advisories').insert({
        plot_id: plotId,
        user_id: userId,
        domain: 'pest_disease',
        title: `Pest Scan: ${aiResult.data.identified_issue}`,
        severity: aiResult.data.severity,
        input_snapshot: {
          crop_name: meta.crop_name ?? null,
          symptoms_note: meta.symptoms_note ?? null,
          storage_path: storagePath,
        },
        ai_output: aiResult.data,
        model_used: aiResult.modelUsed,
      });

      const signedUrl = await createSignedScanUrl(storagePath, 3600);
      res.status(201).json({
        data: { ...scanRow, signed_url: signedUrl },
      });
    } catch (err) {
      next(err);
    }
  }
);

