import { z } from 'zod';

// ============================================================
// Enums & Shared Constants
// ============================================================

export const userPersonaSchema = z.enum([
  'smallholder',
  'commercial',
  'student',
  'consultant',
]);

export const advisoryDomainSchema = z.enum([
  'soil_health',
  'crop_recommendation',
  'pest_disease',
  'fertilizer',
  'irrigation',
  'weather_alert',
  'seasonal_plan',
  'assistant_chat',
]);

export const riskLevelSchema = z.enum(['low', 'moderate', 'high', 'critical']);

export const soilTextureSchema = z.enum([
  'clay',
  'loam',
  'sandy',
  'silt',
  'peat',
  'chalky',
]);

export const irrigationMethodSchema = z.enum([
  'drip',
  'sprinkler',
  'furrow',
  'flood',
  'rainfed',
  'subsurface',
]);

export const waterAvailabilitySchema = z.enum(['low', 'moderate', 'high']);

export const preferredUnitsSchema = z.enum(['metric', 'imperial']);

export const growthStageSchema = z.enum([
  'pre_sowing',
  'germination',
  'vegetative',
  'flowering',
  'fruiting_grain_fill',
  'maturity_harvest',
  'post_harvest',
]);

export const seasonSchema = z.enum([
  'kharif',
  'rabi',
  'zaid',
  'spring',
  'summer',
  'autumn',
  'winter',
  'year_round',
]);

export const uuidSchema = z.string().uuid('Must be a valid UUID');

// ============================================================
// Profile & Auth Schemas
// ============================================================

export const updateProfileSchema = z
  .object({
    full_name: z.string().trim().min(2).max(120).optional(),
    persona: userPersonaSchema.optional(),
    organization_name: z.string().trim().max(120).nullable().optional(),
    region: z.string().trim().max(120).nullable().optional(),
    preferred_units: preferredUnitsSchema.optional(),
    weather_alerts_enabled: z.boolean().optional(),
    email_digest_enabled: z.boolean().optional(),
  })
  .strict();

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

// ============================================================
// Plot & Soil Reading Schemas
// ============================================================

export const createPlotSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    location_label: z.string().trim().max(160).nullable().optional(),
    latitude: z.number().min(-90).max(90).nullable().optional(),
    longitude: z.number().min(-180).max(180).nullable().optional(),
    area_hectares: z.number().positive().max(100000),
    soil_texture: soilTextureSchema.default('loam'),
    irrigation_method: irrigationMethodSchema.default('drip'),
    water_availability: waterAvailabilitySchema.default('moderate'),
    notes: z.string().trim().max(1000).nullable().optional(),
  })
  .superRefine((data, ctx) => {
    const hasLat = data.latitude !== null && data.latitude !== undefined;
    const hasLng = data.longitude !== null && data.longitude !== undefined;
    if (hasLat !== hasLng) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Provide both latitude and longitude, or leave both empty.',
        path: ['latitude'],
      });
    }
  });

export const updatePlotSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    location_label: z.string().trim().max(160).nullable().optional(),
    latitude: z.number().min(-90).max(90).nullable().optional(),
    longitude: z.number().min(-180).max(180).nullable().optional(),
    area_hectares: z.number().positive().max(100000).optional(),
    soil_texture: soilTextureSchema.optional(),
    irrigation_method: irrigationMethodSchema.optional(),
    water_availability: waterAvailabilitySchema.optional(),
    notes: z.string().trim().max(1000).nullable().optional(),
  })
  .strict();

export type CreatePlotInput = z.infer<typeof createPlotSchema>;
export type UpdatePlotInput = z.infer<typeof updatePlotSchema>;

export const createSoilReadingSchema = z.object({
  plot_id: uuidSchema,
  ph: z.number().min(3.5).max(10.0),
  nitrogen_ppm: z.number().min(0).max(5000).nullable().optional(),
  phosphorus_ppm: z.number().min(0).max(2000).nullable().optional(),
  potassium_ppm: z.number().min(0).max(5000).nullable().optional(),
  organic_matter_pct: z.number().min(0).max(100).nullable().optional(),
  ec_ds_m: z.number().min(0).max(50).nullable().optional(),
  moisture_pct: z.number().min(0).max(100).nullable().optional(),
  sampled_at: z.string().datetime({ offset: true }).optional(),
});

export type CreateSoilReadingInput = z.infer<typeof createSoilReadingSchema>;

// ============================================================
// Advisory Request Input Schemas (All 7 Domains + Chat)
// ============================================================

export const weatherContextSchema = z.object({
  temperature_c: z.number().min(-30).max(60).optional(),
  humidity_pct: z.number().min(0).max(100).optional(),
  rainfall_mm_24h: z.number().min(0).max(1000).optional(),
  rainfall_forecast_mm_7d: z.number().min(0).max(2000).optional(),
  wind_kph: z.number().min(0).max(250).optional(),
});

export const soilHealthRequestSchema = z.object({
  plot_id: uuidSchema,
  target_crop: z.string().trim().max(100).optional(),
  ph: z.number().min(3.5).max(10.0).optional(),
  nitrogen_ppm: z.number().min(0).max(5000).optional(),
  phosphorus_ppm: z.number().min(0).max(2000).optional(),
  potassium_ppm: z.number().min(0).max(5000).optional(),
  organic_matter_pct: z.number().min(0).max(100).optional(),
  ec_ds_m: z.number().min(0).max(50).optional(),
  moisture_pct: z.number().min(0).max(100).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const cropRecommendationRequestSchema = z.object({
  plot_id: uuidSchema,
  season: seasonSchema,
  climate_zone: z.string().trim().max(120).optional(),
  target_market: z.string().trim().max(160).optional(),
  budget_level: z.enum(['low', 'moderate', 'high']).optional(),
  previous_crop: z.string().trim().max(100).optional(),
  weather: weatherContextSchema.optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const fertilizerRequestSchema = z.object({
  plot_id: uuidSchema,
  target_crop: z.string().trim().min(2).max(100),
  yield_goal_t_ha: z.number().positive().max(200).optional(),
  growth_stage: growthStageSchema.optional(),
  organic_preference: z.boolean().optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const irrigationRequestSchema = z.object({
  plot_id: uuidSchema,
  crop_name: z.string().trim().min(2).max(100),
  growth_stage: growthStageSchema,
  moisture_pct: z.number().min(0).max(100).optional(),
  days_since_last_irrigation: z.number().int().min(0).max(90).optional(),
  weather: weatherContextSchema.optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const weatherAdvisoryRequestSchema = z.object({
  plot_id: uuidSchema,
  active_crops: z.array(z.string().trim().min(1).max(80)).max(10).default([]),
  weather: weatherContextSchema.optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const pestScanMetaSchema = z.object({
  plot_id: z.string().uuid().optional().or(z.literal('')),
  crop_name: z.string().trim().max(100).optional(),
  symptoms_note: z.string().trim().max(1500).optional(),
});

export const seasonalPlanRequestSchema = z.object({
  plot_id: uuidSchema,
  target_crop: z.string().trim().min(2).max(100),
  season: seasonSchema,
  sowing_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
  area_hectares: z.number().positive().max(100000).optional(),
  region: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const updatePlanTasksSchema = z.object({
  completed_tasks: z.array(z.string().max(200)).max(300),
});

export const assistantChatRequestSchema = z.object({
  session_id: uuidSchema.optional(),
  plot_id: uuidSchema.nullable().optional(),
  message: z.string().trim().min(1).max(2000),
});

// ============================================================
// AI Output Schemas (Strictly mirrors Section 15)
// ============================================================

export const soilHealthOutputSchema = z.object({
  summary: z.string().min(1),
  severity: riskLevelSchema,
  deficiencies: z.array(
    z.object({
      nutrient: z.string(),
      status: z.enum(['deficient', 'low', 'optimal', 'excess']),
      evidence: z.string(),
    })
  ),
  soil_amendments: z.array(
    z.object({
      product_or_practice: z.string(),
      rate_per_hectare: z.string(),
      timing: z.string(),
    })
  ),
  retest_interval_weeks: z.number().int().min(1).max(104),
});

export const cropRecommendationOutputSchema = z.object({
  recommendations: z
    .array(
      z.object({
        crop_name: z.string(),
        variety_note: z.string(),
        suitability_score: z.number().min(0).max(100),
        expected_yield_t_ha: z.string(),
        water_need: waterAvailabilitySchema,
        rationale: z.string(),
        key_risks: z.array(z.string()),
      })
    )
    .min(1),
  rotation_note: z.string(),
});

export const pestScanOutputSchema = z.object({
  identified_issue: z.string().min(1),
  issue_type: z.enum([
    'pest',
    'disease',
    'deficiency',
    'abiotic',
    'healthy',
    'inconclusive',
  ]),
  confidence: z.number().min(0).max(1),
  severity: riskLevelSchema,
  visual_indicators: z.array(z.string()),
  ipm_actions: z.array(
    z.object({
      step: z.string(),
      details: z.string(),
      urgency: z.enum(['immediate', 'within_48h', 'this_week', 'preventive']),
    })
  ),
  chemical_safety_note: z.string(),
  requires_lab_confirmation: z.boolean(),
});

export const fertilizerOutputSchema = z.object({
  npk_target_kg_ha: z.object({
    n: z.number().min(0),
    p2o5: z.number().min(0),
    k2o: z.number().min(0),
  }),
  schedule: z
    .array(
      z.object({
        stage: z.string(),
        timing_days_after_sowing: z.string(),
        formulation: z.string(),
        rate_kg_ha: z.number().min(0),
        method: z.string(),
      })
    )
    .min(1),
  warnings: z.array(z.string()),
});

export const irrigationOutputSchema = z.object({
  action: z.enum(['irrigate_now', 'schedule', 'defer_rain', 'monitor']),
  recommended_mm: z.number().min(0).max(200),
  next_window_hours: z.number().int().min(0).max(720),
  frequency_days: z.number().positive().max(60),
  water_saving_tip: z.string(),
  rationale: z.string(),
});

export const weatherAlertOutputSchema = z.object({
  alerts: z.array(
    z.object({
      hazard: z.string(),
      severity: riskLevelSchema,
      window: z.string(),
      affected_crops: z.array(z.string()),
      action_items: z.array(z.string()),
    })
  ),
  field_work_windows: z.array(z.string()),
});

export const seasonalPlanOutputSchema = z.object({
  crop_name: z.string(),
  estimated_duration_days: z.number().int().min(20).max(730),
  phases: z
    .array(
      z.object({
        phase_name: z.string(),
        start_day: z.number().int().min(0),
        end_day: z.number().int().min(0),
        tasks: z.array(z.string()),
        inputs: z.array(z.string()),
        scouting_focus: z.string(),
      })
    )
    .min(1),
  harvest_readiness_signs: z.array(z.string()),
});

export const assistantChatOutputSchema = z.object({
  reply_markdown: z.string().min(1),
  follow_up_questions: z.array(z.string()),
  referenced_domains: z.array(z.string()),
});

export type SoilHealthOutput = z.infer<typeof soilHealthOutputSchema>;
export type CropRecommendationOutput = z.infer<typeof cropRecommendationOutputSchema>;
export type PestScanOutput = z.infer<typeof pestScanOutputSchema>;
export type FertilizerOutput = z.infer<typeof fertilizerOutputSchema>;
export type IrrigationOutput = z.infer<typeof irrigationOutputSchema>;
export type WeatherAlertOutput = z.infer<typeof weatherAlertOutputSchema>;
export type SeasonalPlanOutput = z.infer<typeof seasonalPlanOutputSchema>;
export type AssistantChatOutput = z.infer<typeof assistantChatOutputSchema>;

// ============================================================
// Database Entity Interfaces (Frontend convenience types)
// ============================================================

export interface UserProfile {
  id: string;
  full_name: string;
  persona: z.infer<typeof userPersonaSchema>;
  organization_name: string | null;
  region: string | null;
  preferred_units: z.infer<typeof preferredUnitsSchema>;
  weather_alerts_enabled: boolean;
  email_digest_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface FarmPlot {
  id: string;
  user_id: string;
  name: string;
  location_label: string | null;
  latitude: number | null;
  longitude: number | null;
  area_hectares: number;
  soil_texture: z.infer<typeof soilTextureSchema>;
  irrigation_method: z.infer<typeof irrigationMethodSchema>;
  water_availability: z.infer<typeof waterAvailabilitySchema>;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface SoilReading {
  id: string;
  plot_id: string;
  user_id: string;
  ph: number;
  nitrogen_ppm: number | null;
  phosphorus_ppm: number | null;
  potassium_ppm: number | null;
  organic_matter_pct: number | null;
  ec_ds_m: number | null;
  moisture_pct: number | null;
  sampled_at: string;
  created_at: string;
}

export interface AdvisoryRecord {
  id: string;
  plot_id: string | null;
  user_id: string;
  domain: z.infer<typeof advisoryDomainSchema>;
  title: string;
  severity: z.infer<typeof riskLevelSchema>;
  input_snapshot: Record<string, unknown>;
  ai_output: Record<string, unknown>;
  model_used: string;
  created_at: string;
}

export interface PestScanRecord {
  id: string;
  plot_id: string | null;
  user_id: string;
  storage_path: string;
  mime_type: string;
  crop_name: string | null;
  symptoms_note: string | null;
  diagnosis_summary: string;
  confidence: number | null;
  severity: z.infer<typeof riskLevelSchema>;
  ai_payload: PestScanOutput;
  signed_url?: string | null;
  created_at: string;
}

export interface SeasonalPlanRecord {
  id: string;
  plot_id: string | null;
  user_id: string;
  crop_name: string;
  season: z.infer<typeof seasonSchema>;
  sowing_date: string;
  estimated_harvest_date: string | null;
  completed_tasks: string[];
  plan_json: SeasonalPlanOutput;
  created_at: string;
}

export interface ChatMessageRecord {
  id: string;
  plot_id: string | null;
  user_id: string;
  session_id: string;
  role: 'user' | 'assistant';
  content: string;
  metadata: {
    follow_up_questions?: string[];
    referenced_domains?: string[];
  };
  created_at: string;
}

