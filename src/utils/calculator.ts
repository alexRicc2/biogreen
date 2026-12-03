import type {
  Criterion8Extras,
  CriterionMode,
  CriterionResult,
  CriterionState,
  GlobalScoreResult,
  RouteState,
} from '../types/biogreen';
import { ANC_SCORE, CRITERIA_BY_ID, SCORE_MAX, SCORE_MIN } from '../data/criteriaConfig';

/** Clamp a value into [min, max]. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/* ------------------------------------------------------------------ */
/* Criterion 2 — transport logistics + water footprint                 */
/* ------------------------------------------------------------------ */

/** Table levels of Criterion 2 (best → worst). */
const C2_LEVEL_SCORES = [10.0, 7.5, 5.0, 1.0] as const;

/**
 * Transport level (0 = local … 3 = global).
 * < 50 km local · 50–250 km regional · 250–1000 km national · > 1000 km global.
 * Shared boundary values belong to the lower (less burdensome) level.
 */
export function transportLevel(distanceKm: number): number {
  const d = Number.isFinite(distanceKm) ? distanceKm : 0;
  if (d < 50) return 0;
  if (d <= 250) return 1;
  if (d <= 1000) return 2;
  return 3;
}

/** Water-footprint level (L kg⁻¹): < 10 · 10–100 · 100–1000 · > 1000. */
export function waterLevel(waterLkg: number): number {
  const w = Number.isFinite(waterLkg) ? waterLkg : 0;
  if (w < 10) return 0;
  if (w <= 100) return 1;
  if (w <= 1000) return 2;
  return 3;
}

export function scoreTransport(distanceKm: number): number {
  return C2_LEVEL_SCORES[transportLevel(distanceKm)];
}

export function scoreWater(waterLkg: number): number {
  return C2_LEVEL_SCORES[waterLevel(waterLkg)];
}

/**
 * Combined Criterion 2 score. The table joins its two dimensions with
 * "and" (best level) and "or"/"and/or" (other levels), i.e. a route earns a
 * level only when neither dimension is worse than it: the worse of the two
 * sub-levels decides.
 */
export function scoreCriterion2(transportKm: number, waterLkg: number): number {
  return C2_LEVEL_SCORES[Math.max(transportLevel(transportKm), waterLevel(waterLkg))];
}

/* ------------------------------------------------------------------ */
/* Criterion 8 — E-Factor / PMI                                        */
/* ------------------------------------------------------------------ */

/** E-Factor → table level: ≤ 1.0 · ≤ 5.0 · ≤ 25.0 · > 25.0. */
export function scoreEFactor(eFactor: number): number {
  if (!Number.isFinite(eFactor) || eFactor < 0) return Number.NaN;
  if (eFactor <= 1.0) return 10.0;
  if (eFactor <= 5.0) return 7.5;
  if (eFactor <= 25.0) return 4.0;
  return 1.0;
}

/** PMI → table level: ≤ 2.0 · ≤ 6.0 · ≤ 26.0 · > 26.0. */
export function scorePMI(pmi: number): number {
  if (!Number.isFinite(pmi) || pmi < 1) return Number.NaN;
  if (pmi <= 2.0) return 10.0;
  if (pmi <= 6.0) return 7.5;
  if (pmi <= 26.0) return 4.0;
  return 1.0;
}

/** E-Factor from waste / product masses (NaN when not computable). */
export function computeEFactor(wasteMassKg: number, productMassKg: number): number {
  if (!Number.isFinite(wasteMassKg) || !Number.isFinite(productMassKg)) return Number.NaN;
  if (wasteMassKg < 0 || productMassKg <= 0) return Number.NaN;
  return wasteMassKg / productMassKg;
}

/** E-Factor implied by the active input mode of Criterion 8, or NaN if incomplete. */
export function criterion8EFactor(c8: Criterion8Extras | undefined): number {
  if (!c8) return Number.NaN;
  if (c8.inputMode === 'efactor') {
    return c8.eFactor !== undefined && Number.isFinite(c8.eFactor) && c8.eFactor >= 0
      ? c8.eFactor
      : Number.NaN;
  }
  if (c8.inputMode === 'pmi') {
    return c8.pmi !== undefined && Number.isFinite(c8.pmi) && c8.pmi >= 1
      ? c8.pmi - 1
      : Number.NaN;
  }
  return computeEFactor(c8.wasteMassKg ?? Number.NaN, c8.productMassKg ?? Number.NaN);
}

export function criterion8Score(c8: Criterion8Extras | undefined): number | null {
  const e = criterion8EFactor(c8);
  if (Number.isNaN(e)) return null;
  const s = c8?.inputMode === 'pmi' ? scorePMI((c8.pmi ?? Number.NaN)) : scoreEFactor(e);
  return Number.isNaN(s) ? null : s;
}

/* ------------------------------------------------------------------ */
/* Per-criterion resolution                                            */
/* ------------------------------------------------------------------ */

/** True when `score` is exactly one of the level scores printed in the rubric table. */
export function isAnchorScore(id: number, score: number): boolean {
  const def = CRITERIA_BY_ID[id];
  return def.anchors.some((a) => a.score === score);
}

function hasValue(n: number | undefined): n is number {
  return n !== undefined && Number.isFinite(n);
}

/**
 * A criterion counts as evaluated once the user has explicitly chosen
 * VALID (+ a rubric level / required numbers), N/A, or A-NC.
 * Blank / silent defaults do not count.
 */
export function isCriterionEvaluated(id: number, state: CriterionState): boolean {
  if (state.mode === 'UNANSWERED') return false;
  if (state.mode === 'NA' || state.mode === 'ANC') return true;

  if (id === 2) {
    const c2 = state.criterion2;
    return Boolean(
      c2 &&
        hasValue(c2.transportKm) &&
        hasValue(c2.waterFootprintLkg) &&
        c2.transportKm >= 0 &&
        c2.waterFootprintLkg >= 0,
    );
  }
  if (id === 8) return criterion8Score(state.criterion8) !== null;

  // Only the fixed levels of the rubric table are accepted (no custom scores).
  return state.score !== null && isAnchorScore(id, state.score);
}

/** Resolve the effective S_i, or null when unanswered, incomplete or N/A. */
export function resolveCriterionScore(id: number, state: CriterionState): number | null {
  if (state.mode === 'UNANSWERED' || state.mode === 'NA') return null;
  if (state.mode === 'ANC') return ANC_SCORE;
  if (!isCriterionEvaluated(id, state)) return null;

  if (id === 2 && state.criterion2) {
    return scoreCriterion2(state.criterion2.transportKm!, state.criterion2.waterFootprintLkg!);
  }
  if (id === 8) return criterion8Score(state.criterion8);
  if (state.score === null) return null;
  return clamp(state.score, SCORE_MIN, SCORE_MAX);
}

/**
 * Effective weight in the global formula.
 * N/A and unanswered / incomplete VALID contribute 0.
 */
export function resolveEffectiveWeight(
  id: number,
  state: CriterionState,
  pillarWeight: number,
): number {
  if (state.mode === 'NA' || state.mode === 'UNANSWERED') return 0;
  if (state.mode === 'ANC') return pillarWeight;
  if (!isCriterionEvaluated(id, state)) return 0;
  return pillarWeight;
}

/**
 * Global BIOGREEN score (0.5–10.0):
 *   S_global = Σ(S_i · W_i) / Σ(W_i)  over evaluated non-N/A criteria.
 * Returns score=null when nothing contributes (blank, all unanswered, or every
 * evaluated criterion is N/A — in which case allNa=true).
 */
export function computeGlobalScore(route: RouteState): GlobalScoreResult {
  const results: CriterionResult[] = [];
  let numerator = 0;
  let denominator = 0;
  let evaluatedCount = 0;
  let naCount = 0;

  for (let id = 1; id <= 12; id++) {
    const def = CRITERIA_BY_ID[id];
    const state = route.criteria[id];
    const evaluated = isCriterionEvaluated(id, state);
    if (evaluated) evaluatedCount += 1;
    if (state.mode === 'NA') naCount += 1;

    const score = resolveCriterionScore(id, state);
    const effectiveWeight = resolveEffectiveWeight(id, state, def.weight);
    const contribution = score === null ? 0 : score * effectiveWeight;

    results.push({
      id,
      mode: state.mode,
      score,
      weight: def.weight,
      effectiveWeight,
      contribution,
      evaluated,
    });

    numerator += contribution;
    denominator += effectiveWeight;
  }

  if (denominator === 0) {
    const allNa = evaluatedCount > 0 && naCount === evaluatedCount;
    return {
      score: null,
      totalWeight: 0,
      allNa,
      incomplete: true,
      evaluatedCount,
      results,
    };
  }

  return {
    score: numerator / denominator,
    totalWeight: denominator,
    allNa: false,
    incomplete: evaluatedCount < 12,
    evaluatedCount,
    results,
  };
}

/** ΔS = S_proposed − S_baseline (null if either side lacks a score) */
export function computeDeltaS(
  proposed: number | null,
  baseline: number | null,
): number | null {
  if (proposed === null || baseline === null) return null;
  return proposed - baseline;
}

/** Format a 1.0–10.0 score (no sign). */
export function formatScore(value: number | null, digits = 2): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return value.toFixed(digits);
}

/** Format a difference (ΔS) with an explicit sign. */
export function formatDelta(value: number | null, digits = 2): string {
  if (value === null || !Number.isFinite(value)) return '—';
  const rounded = Number(value.toFixed(digits));
  const sign = rounded > 0 ? '+' : '';
  return `${sign}${rounded.toFixed(digits)}`;
}

export function countEvaluated(route: RouteState): number {
  let n = 0;
  for (let id = 1; id <= 12; id++) {
    if (isCriterionEvaluated(id, route.criteria[id])) n += 1;
  }
  return n;
}

/** Count evaluated criteria within a subset of ids (e.g. one axis). */
export function countEvaluatedInIds(route: RouteState, ids: number[]): number {
  let n = 0;
  for (const id of ids) {
    if (isCriterionEvaluated(id, route.criteria[id])) n += 1;
  }
  return n;
}

export function modeLabel(mode: CriterionMode): string {
  if (mode === 'ANC') return 'A-NC';
  if (mode === 'NA') return 'N/A';
  if (mode === 'UNANSWERED') return 'Unanswered';
  return 'VALID';
}
