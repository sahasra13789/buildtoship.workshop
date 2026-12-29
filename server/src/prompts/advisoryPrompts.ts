import { sanitizeForPrompt } from '../services/gemini.service.js';

// ============================================================
// JSON Schemas passed to @google/genai responseJsonSchema
// ============================================================

export const soilHealthJsonSchema: Record<string, unknown> = {
  type: 'object',
  required: ['summary', 'severity', 'deficiencies', 'soil_amendments', 'retest_interval_weeks'],
  properties: {
    summary: { type: 'string' },
    severity: { type: 'string', enum: ['low', 'moderate', 'high', 'critical'] },
    deficiencies: {
      type: 'array',
      items: {
        type: 'object',
        required: ['nutrient', 'status', 'evidence'],
        properties: {
          nutrient: { type: 'string' },
          status: { type: 'string', enum: ['deficient', 'low', 'optimal', 'excess'] },
          evidence: { type: 'string' },
        },
      },
    },
    soil_amendments: {
      type: 'array',
      items: {
        type: 'object',
        required: ['product_or_practice', 'rate_per_hectare', 'timing'],
        properties: {
          product_or_practice: { type: 'string' },
          rate_per_hectare: { type: 'string' },
          timing: { type: 'string' },
        },
      },
    },
    retest_interval_weeks: { type: 'integer' },
  },
};

export const cropRecommendationJsonSchema: Record<string, unknown> = {
  type: 'object',
  required: ['recommendations', 'rotation_note'],
  properties: {
    recommendations: {
      type: 'array',
      minItems: 3,
      maxItems: 5,
      items: {
        type: 'object',
        required: [
          'crop_name',
          'variety_note',
          'suitability_score',
          'expected_yield_t_ha',
          'water_need',
          'rationale',
          'key_risks',
        ],
        properties: {
          crop_name: { type: 'string' },
          variety_note: { type: 'string' },
          suitability_score: { type: 'number' },
          expected_yield_t_ha: { type: 'string' },
          water_need: { type: 'string', enum: ['low', 'moderate', 'high'] },
          rationale: { type: 'string' },
          key_risks: { type: 'array', items: { type: 'string' } },
        },
      },
    },
    rotation_note: { type: 'string' },
  },
};

export const pestScanJsonSchema: Record<string, unknown> = {
  type: 'object',
  required: [
    'identified_issue',
    'issue_type',
    'confidence',
    'severity',
    'visual_indicators',
    'ipm_actions',
    'chemical_safety_note',
    'requires_lab_confirmation',
  ],
  properties: {
    identified_issue: { type: 'string' },
    issue_type: {
      type: 'string',
      enum: ['pest', 'disease', 'deficiency', 'abiotic', 'healthy', 'inconclusive'],
    },
    confidence: { type: 'number' },
    severity: { type: 'string', enum: ['low', 'moderate', 'high', 'critical'] },
    visual_indicators: { type: 'array', items: { type: 'string' } },
    ipm_actions: {
      type: 'array',
      items: {
        type: 'object',
        required: ['step', 'details', 'urgency'],
        properties: {
          step: { type: 'string' },
          details: { type: 'string' },
          urgency: {
            type: 'string',
            enum: ['immediate', 'within_48h', 'this_week', 'preventive'],
          },
        },
      },
    },
    chemical_safety_note: { type: 'string' },
    requires_lab_confirmation: { type: 'boolean' },
  },
};

export const fertilizerJsonSchema: Record<string, unknown> = {
  type: 'object',
  required: ['npk_target_kg_ha', 'schedule', 'warnings'],
  properties: {
    npk_target_kg_ha: {
      type: 'object',
      required: ['n', 'p2o5', 'k2o'],
      properties: {
        n: { type: 'number' },
        p2o5: { type: 'number' },
        k2o: { type: 'number' },
      },
    },
    schedule: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        required: ['stage', 'timing_days_after_sowing', 'formulation', 'rate_kg_ha', 'method'],
        properties: {
          stage: { type: 'string' },
          timing_days_after_sowing: { type: 'string' },
          formulation: { type: 'string' },
          rate_kg_ha: { type: 'number' },
          method: { type: 'string' },
        },
      },
    },
    warnings: { type: 'array', items: { type: 'string' } },
  },
};

export const irrigationJsonSchema: Record<string, unknown> = {
  type: 'object',
  required: [
    'action',
    'recommended_mm',
    'next_window_hours',
    'frequency_days',
    'water_saving_tip',
    'rationale',
  ],
  properties: {
    action: {
      type: 'string',
      enum: ['irrigate_now', 'schedule', 'defer_rain', 'monitor'],
    },
    recommended_mm: { type: 'number' },
    next_window_hours: { type: 'integer' },
    frequency_days: { type: 'number' },
    water_saving_tip: { type: 'string' },
    rationale: { type: 'string' },
  },
};

export const weatherAlertJsonSchema: Record<string, unknown> = {
  type: 'object',
  required: ['alerts', 'field_work_windows'],
  properties: {
    alerts: {
      type: 'array',
      items: {
        type: 'object',
        required: ['hazard', 'severity', 'window', 'affected_crops', 'action_items'],
        properties: {
          hazard: { type: 'string' },
          severity: { type: 'string', enum: ['low', 'moderate', 'high', 'critical'] },
          window: { type: 'string' },
          affected_crops: { type: 'array', items: { type: 'string' } },
          action_items: { type: 'array', items: { type: 'string' } },
        },
      },
    },
    field_work_windows: { type: 'array', items: { type: 'string' } },
  },
};

export const seasonalPlanJsonSchema: Record<string, unknown> = {
  type: 'object',
  required: ['crop_name', 'estimated_duration_days', 'phases', 'harvest_readiness_signs'],
  properties: {
    crop_name: { type: 'string' },
    estimated_duration_days: { type: 'integer' },
    phases: {
      type: 'array',
      minItems: 3,
      items: {
        type: 'object',
        required: ['phase_name', 'start_day', 'end_day', 'tasks', 'inputs', 'scouting_focus'],
        properties: {
          phase_name: { type: 'string' },
          start_day: { type: 'integer' },
          end_day: { type: 'integer' },
          tasks: { type: 'array', items: { type: 'string' } },
          inputs: { type: 'array', items: { type: 'string' } },
          scouting_focus: { type: 'string' },
        },
      },
    },
    harvest_readiness_signs: { type: 'array', items: { type: 'string' } },
  },
};

export const assistantChatJsonSchema: Record<string, unknown> = {
  type: 'object',
  required: ['reply_markdown', 'follow_up_questions', 'referenced_domains'],
  properties: {
    reply_markdown: { type: 'string' },
    follow_up_questions: { type: 'array', items: { type: 'string' } },
    referenced_domains: { type: 'array', items: { type: 'string' } },
  },
};

// ============================================================
// Prompt Builders
// ============================================================

export function buildSoilHealthPrompt(context: {
  persona: string;
  units: string;
  plot: unknown;
  reading: unknown;
  targetCrop?: string;
  notes?: string;
}): string {
  return `TASK: Perform a Soil Health & Nutrient Deficiency Analysis.
USER_PERSONA: ${sanitizeForPrompt(context.persona)}
PREFERRED_UNITS: ${sanitizeForPrompt(context.units)}

<USER_DATA>
PLOT: ${sanitizeForPrompt(context.plot)}
SOIL_READING: ${sanitizeForPrompt(context.reading)}
TARGET_CROP: ${sanitizeForPrompt(context.targetCrop ?? 'General / not specified')}
NOTES: ${sanitizeForPrompt(context.notes ?? '')}
</USER_DATA>

Evaluate soil pH, NPK, EC, organic matter, and moisture. Identify deficiencies or excesses, cite the measured evidence, recommend practical soil amendments (rates per hectare), and suggest when to retest.`;
}

export function buildCropRecommendationPrompt(context: {
  persona: string;
  units: string;
  region?: string | null;
  plot: unknown;
  latestSoil: unknown;
  input: unknown;
}): string {
  return `TASK: Recommend 3 to 5 suitable crops ranked by agronomic fit.
USER_PERSONA: ${sanitizeForPrompt(context.persona)}
PREFERRED_UNITS: ${sanitizeForPrompt(context.units)}
REGION: ${sanitizeForPrompt(context.region ?? 'Not specified')}

<USER_DATA>
PLOT: ${sanitizeForPrompt(context.plot)}
LATEST_SOIL_READING: ${sanitizeForPrompt(context.latestSoil ?? 'None provided')}
REQUEST: ${sanitizeForPrompt(context.input)}
</USER_DATA>

Rank crops using soil texture, pH, NPK, moisture, water availability, season, and climate. Provide suitability scores (0-100), realistic yield range in t/ha, water need, rationale, key risks, and a crop rotation recommendation.`;
}

export function buildPestScanPrompt(context: {
  persona: string;
  plot: unknown;
  cropName?: string;
  symptomsNote?: string;
}): string {
  return `TASK: Analyze the attached plant photograph and identify pests, diseases, nutrient deficiencies, or abiotic stress.
USER_PERSONA: ${sanitizeForPrompt(context.persona)}

<USER_DATA>
PLOT: ${sanitizeForPrompt(context.plot ?? 'No plot selected')}
CROP_NAME: ${sanitizeForPrompt(context.cropName ?? 'Unspecified')}
SYMPTOMS_NOTE: ${sanitizeForPrompt(context.symptomsNote ?? 'None')}
</USER_DATA>

Carefully inspect the attached image. Report only visible cues. If the photo is blurry, dark, or non-plant, set issue_type to "inconclusive", lower confidence below 0.5, and set requires_lab_confirmation to true. Prioritize IPM (cultural, mechanical, biological controls) before threshold-based chemical options, and include clear PPE/PHI safety notes.`;
}

export function buildFertilizerPrompt(context: {
  persona: string;
  units: string;
  plot: unknown;
  latestSoil: unknown;
  input: unknown;
}): string {
  return `TASK: Calculate a balanced NPK Fertilizer Recommendation & Split-Application Schedule.
USER_PERSONA: ${sanitizeForPrompt(context.persona)}
PREFERRED_UNITS: ${sanitizeForPrompt(context.units)}

<USER_DATA>
PLOT: ${sanitizeForPrompt(context.plot)}
LATEST_SOIL_READING: ${sanitizeForPrompt(context.latestSoil ?? 'None provided — use conservative baseline')}
REQUEST: ${sanitizeForPrompt(context.input)}
</USER_DATA>

Provide total target N, P2O5, and K2O in kg/ha, a practical split schedule tied to growth stages and days after sowing, and precautions against leaching, volatilization, or salt burn.`;
}

export function buildIrrigationPrompt(context: {
  persona: string;
  units: string;
  plot: unknown;
  latestSoil: unknown;
  input: unknown;
}): string {
  return `TASK: Produce a Smart Irrigation Decision & Schedule.
USER_PERSONA: ${sanitizeForPrompt(context.persona)}
PREFERRED_UNITS: ${sanitizeForPrompt(context.units)}

<USER_DATA>
PLOT: ${sanitizeForPrompt(context.plot)}
LATEST_SOIL_READING: ${sanitizeForPrompt(context.latestSoil ?? 'None provided')}
REQUEST: ${sanitizeForPrompt(context.input)}
</USER_DATA>

Determine whether to irrigate_now, schedule, defer_rain, or monitor based on moisture, crop stage, soil texture, irrigation method, and forecast rainfall. Specify recommended depth in mm, next window in hours, repeat frequency in days, and a water-saving practice.`;
}

export function buildWeatherAlertPrompt(context: {
  persona: string;
  region?: string | null;
  plot: unknown;
  input: unknown;
}): string {
  return `TASK: Generate Weather-Based Farming Alerts & Optimal Field Work Windows.
USER_PERSONA: ${sanitizeForPrompt(context.persona)}
REGION: ${sanitizeForPrompt(context.region ?? 'Not specified')}

<USER_DATA>
PLOT: ${sanitizeForPrompt(context.plot)}
WEATHER_AND_CROPS: ${sanitizeForPrompt(context.input)}
</USER_DATA>

Analyze heat, frost, wind/spray-drift, heavy rainfall/leaching, and high-humidity fungal disease risks for the listed crops. Suggest concrete action items and safe windows for spraying, fertilizing, or harvesting.`;
}

export function buildSeasonalPlanPrompt(context: {
  persona: string;
  units: string;
  region?: string | null;
  plot: unknown;
  latestSoil: unknown;
  input: unknown;
}): string {
  return `TASK: Generate an End-to-End Seasonal Farming Plan from pre-sowing/sowing to harvesting.
USER_PERSONA: ${sanitizeForPrompt(context.persona)}
PREFERRED_UNITS: ${sanitizeForPrompt(context.units)}
REGION: ${sanitizeForPrompt(context.region ?? 'Not specified')}

<USER_DATA>
PLOT: ${sanitizeForPrompt(context.plot)}
LATEST_SOIL_READING: ${sanitizeForPrompt(context.latestSoil ?? 'None provided')}
REQUEST: ${sanitizeForPrompt(context.input)}
</USER_DATA>

Break the crop season into 4 to 7 sequential phases with start/end days from sowing, clear tasks, required inputs, scouting focus, and observable harvest readiness signs.`;
}

export function buildAssistantChatPrompt(context: {
  persona: string;
  units: string;
  region?: string | null;
  plot: unknown;
  recentAdvisories: unknown;
  history: Array<{ role: string; content: string }>;
  userMessage: string;
}): string {
  return `TASK: Respond to the user as AgriPulse AI Agronomist Assistant, grounded in their farm profile and recent advisories.
USER_PERSONA: ${sanitizeForPrompt(context.persona)}
PREFERRED_UNITS: ${sanitizeForPrompt(context.units)}
REGION: ${sanitizeForPrompt(context.region ?? 'Not specified')}

<USER_DATA>
ACTIVE_PLOT: ${sanitizeForPrompt(context.plot ?? 'No specific plot selected')}
RECENT_ADVISORIES: ${sanitizeForPrompt(context.recentAdvisories)}
CONVERSATION_HISTORY: ${sanitizeForPrompt(context.history)}
LATEST_QUESTION: ${sanitizeForPrompt(context.userMessage)}
</USER_DATA>

Provide a clear, practical markdown reply in reply_markdown (no code fences around the outer JSON), 2 to 4 concise follow_up_questions, and list any referenced_domains from [soil_health, crop_recommendation, pest_disease, fertilizer, irrigation, weather_alert, seasonal_plan, general_agronomy].`;
}

