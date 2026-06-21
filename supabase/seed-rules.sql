-- ============================================================================
-- AthleteOS — Rule Definitions Seed (R1–R6)
-- ============================================================================
-- Run once per environment after migrations are applied.
-- user_id = NULL means global (available to all users).
-- RLS policy allows authenticated users to SELECT but not modify.
-- ============================================================================

insert into public.rule_definition
  (rule_key, version, enabled, condition_spec, action_template, impact, expected_component_delta, confidence_required)
values

-- R1: Protein adherence below 80% over trailing 7 days
(
  'R1_protein_adherence', 1, true,
  '{"protein_adherence_7d_lt": 0.80}'::jsonb,
  'Añadir una porción de proteína en el almuerzo.',
  '{"health":1,"appearance":1,"strength":1,"running":0,"convenience":0}'::jsonb,
  '{"habits":4,"composition":1}'::jsonb,
  0.70
),

-- R2: Sleep duration below threshold (avg < 390 min / 6.5 h over 7 days)
(
  'R2_sleep_duration', 1, true,
  '{"avg_sleep_min_7d_lt": 390}'::jsonb,
  'Ir a dormir 30 minutos antes durante los próximos 3 días.',
  '{"health":2,"appearance":1,"strength":1,"running":1,"convenience":-1}'::jsonb,
  '{"sleep_recovery":5}'::jsonb,
  0.65
),

-- R3: Planned session not completed (strength)
(
  'R3_missed_strength_session', 1, true,
  '{"planned_type": "strength", "session_completed": false}'::jsonb,
  'Completar la sesión de fuerza pendiente hoy antes de las 8 pm.',
  '{"health":0,"appearance":1,"strength":2,"running":0,"convenience":-1}'::jsonb,
  '{"strength":3}'::jsonb,
  0.80
),

-- R4: Planned session not completed (running)
(
  'R4_missed_running_session', 1, true,
  '{"planned_type": "running", "session_completed": false}'::jsonb,
  'Completar el entrenamiento de carrera pendiente hoy.',
  '{"health":0,"appearance":0,"strength":0,"running":3,"convenience":-1}'::jsonb,
  '{"cardio":4}'::jsonb,
  0.80
),

-- R5: Weekly running volume below baseline by >20%
(
  'R5_running_volume_low', 1, true,
  '{"weekly_km_vs_baseline_lt": 0.80}'::jsonb,
  'Añadir una carrera corta (5–8 km) esta semana para alcanzar el volumen objetivo.',
  '{"health":1,"appearance":0,"strength":0,"running":2,"convenience":-1}'::jsonb,
  '{"cardio":3}'::jsonb,
  0.70
),

-- R6: Health veto — active injury or illness (safety notice, not an action)
(
  'R6_health_veto', 1, true,
  '{"active_injury_or_illness": true}'::jsonb,
  'Tienes una lesión o enfermedad activa registrada. Prioriza la recuperación. Consulta a un profesional de salud si los síntomas persisten.',
  '{"health":3,"appearance":0,"strength":0,"running":0,"convenience":0}'::jsonb,
  '{}'::jsonb,
  0.50
)

on conflict (rule_key, version) do nothing;
