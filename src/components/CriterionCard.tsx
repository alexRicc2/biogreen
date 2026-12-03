import type {
  Criterion8Extras,
  CriterionDefinition,
  CriterionMode,
  CriterionState,
} from '../types/biogreen';
import {
  criterion8EFactor,
  criterion8Score,
  formatScore,
  isCriterionEvaluated,
  resolveCriterionScore,
  scoreTransport,
  scoreWater,
  transportLevel,
  waterLevel,
} from '../utils/calculator';
import { contrastTextForScore, scoreToColor } from '../utils/colors';
import { ANC_SCORE } from '../data/criteriaConfig';

interface Props {
  definition: CriterionDefinition;
  state: CriterionState;
  onChange: (next: CriterionState) => void;
}

const MODE_LABELS: {
  value: CriterionMode;
  label: string;
  hint: string;
}[] = [
  { value: 'VALID', label: 'VALID', hint: 'Measured / Applicable' },
  { value: 'NA', label: 'N/A', hint: 'Not Applicable' },
  { value: 'ANC', label: 'A-NC', hint: 'Applies, Cannot be Calculated' },
];

export default function CriterionCard({ definition, state, onChange }: Props) {
  const evaluated = isCriterionEvaluated(definition.id, state);
  const liveScore = resolveCriterionScore(definition.id, state);
  const inputsEnabled = state.mode === 'VALID' || state.mode === 'UNANSWERED';
  const isFlagMode = state.mode === 'NA' || state.mode === 'ANC';
  // Unanswered keeps VALID visually selected so the entry path is obvious,
  // without inventing a score until the user picks an anchor / value.
  const activeMode: CriterionMode =
    state.mode === 'UNANSWERED' ? 'VALID' : state.mode;

  const patch = (partial: Partial<CriterionState>) => onChange({ ...state, ...partial });

  const badgeBg = evaluated
    ? scoreToColor(liveScore ?? 0, state.mode)
    : '#FFFFFF';
  const badgeFg = evaluated
    ? contrastTextForScore(liveScore ?? 0, state.mode)
    : '#475569';
  const badgeBorder = evaluated ? 'transparent' : '#94A3B8';

  return (
    <article
      id={`criterion-${definition.id}`}
      className={`min-w-0 scroll-mt-24 rounded-lg border bg-white p-3 shadow-sm sm:p-4 ${
        evaluated ? 'border-slate-200' : 'border-dashed border-slate-300'
      }`}
    >
      <header className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <span
              className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded bg-slate-900 px-1.5 text-xs font-semibold text-white"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {definition.id}
            </span>
            <h3 className="min-w-0 text-sm font-semibold break-words text-slate-900">
              {definition.title}
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            {definition.pillar} pillar · W ={' '}
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>{definition.weight.toFixed(1)}</span>
          </p>
        </div>
        <div
          className="rounded-md px-2.5 py-1 text-sm font-semibold"
          style={{
            background: badgeBg,
            color: badgeFg,
            border: `1px solid ${badgeBorder}`,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {evaluated
            ? state.mode === 'NA'
              ? 'S = —'
              : `S = ${formatScore(liveScore, 1)}`
            : 'Unanswered'}
        </div>
      </header>

      <div
        className="mb-1.5 flex flex-wrap gap-1 rounded-md bg-slate-100 p-1"
        role="group"
        aria-label="Criterion mode"
      >
        {MODE_LABELS.map((m) => {
          const selected = activeMode === m.value;
          return (
            <button
              key={m.value}
              type="button"
              title={m.hint}
              aria-pressed={selected}
              onClick={() => {
                if (m.value === 'VALID') {
                  patch({ mode: 'VALID' });
                } else {
                  patch({ mode: m.value });
                }
              }}
              className={`flex flex-1 items-center justify-center rounded px-2 py-1.5 text-xs font-semibold transition ${
                selected
                  ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-300'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {m.label}
            </button>
          );
        })}
      </div>
      <p className="mb-3 text-[11px] leading-relaxed text-slate-600">
        <span className="font-medium text-slate-700">N/A:</span> excluded from the score ·{' '}
        <span className="font-medium text-slate-700">A-NC:</span> counts as {formatScore(ANC_SCORE, 1)}
      </p>

      {state.mode === 'NA' && (
        <div className="mb-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-slate-700">
          <p className="font-semibold text-slate-900">Not Applicable (N/A)</p>
          <p className="mt-1">
            This criterion does not apply to this synthesis route (e.g., solvent selection in a
            solvent-free process). Its weight (W<sub>i</sub>) is set to 0 and excluded from both
            numerator and denominator.
          </p>
        </div>
      )}

      {state.mode === 'ANC' && (
        <div className="mb-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-950">
          <p className="font-semibold text-amber-950">Applies, but Cannot be Calculated (A-NC)</p>
          <p className="mt-1">
            This parameter applies to the process, but required data was omitted or unreported.
            Automatically penalized at S<sub>i</sub> = {formatScore(ANC_SCORE, 1)} with full weight (W<sub>i</sub>) retained
            to discourage incomplete reporting.
          </p>
        </div>
      )}

      {!evaluated && !isFlagMode && (
        <p className="mb-3 text-xs text-slate-600">
          Select one level of the rubric, enter the quantitative values, or mark N/A / A-NC.
        </p>
      )}

      {inputsEnabled && (
        <div>
          {definition.inputType === 'categorical' && (
            <CategoricalInputs definition={definition} state={state} patch={patch} />
          )}
          {definition.inputType === 'dual_quantitative' && (
            <DualQuantitativeInputs definition={definition} state={state} patch={patch} />
          )}
          {definition.inputType === 'efactor' && (
            <EFactorInputs definition={definition} state={state} patch={patch} />
          )}
        </div>
      )}

      <label className="mt-3 block">
        <span className="mb-1 block text-xs font-medium text-slate-600">
          {isFlagMode ? 'Justification (optional)' : 'Justification / Reference Note'}
        </span>
        {isFlagMode ? (
          <input
            type="text"
            value={state.justification}
            onChange={(e) => patch({ justification: e.target.value })}
            className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-800 outline-none focus:border-slate-400"
            placeholder="Why this flag applies — included in PDF/JSON exports…"
          />
        ) : (
          <textarea
            value={state.justification}
            onChange={(e) => patch({ justification: e.target.value })}
            rows={2}
            className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-800 outline-none focus:border-slate-400"
            placeholder="Optional citation or edge-case note…"
          />
        )}
      </label>
    </article>
  );
}

function CategoricalInputs({
  definition,
  state,
  patch,
}: {
  definition: CriterionDefinition;
  state: CriterionState;
  patch: (p: Partial<CriterionState>) => void;
}) {
  return (
    <div className="space-y-1.5">
      {definition.anchors.map((a) => {
        const selected = state.mode === 'VALID' && state.score === a.score;
        return (
          <label
            key={`${a.score}-${a.label}`}
            className={`flex min-w-0 cursor-pointer items-start gap-2 rounded-md border px-2.5 py-2 text-sm transition ${
              selected ? 'border-slate-900 bg-slate-50' : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <input
              type="radio"
              name={`criterion-${definition.id}`}
              className="mt-1 shrink-0"
              checked={selected}
              onChange={() => patch({ mode: 'VALID', score: a.score })}
            />
            <LevelChip score={a.score} />
            <span className="min-w-0 flex-1 break-words text-slate-700">{a.label}</span>
          </label>
        );
      })}
    </div>
  );
}

function LevelChip({ score }: { score: number }) {
  return (
    <span
      className="shrink-0 rounded px-1.5 py-0.5 text-xs font-semibold"
      style={{
        background: scoreToColor(score, 'VALID'),
        color: contrastTextForScore(score, 'VALID'),
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      {formatScore(score, 1)}
    </span>
  );
}

/** Parse a number input: '' / invalid → undefined; negatives clamp to 0. */
function parseNonNegative(raw: string): number | undefined {
  if (raw === '') return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.max(0, n) : undefined;
}

function DualQuantitativeInputs({
  definition,
  state,
  patch,
}: {
  definition: CriterionDefinition;
  state: CriterionState;
  patch: (p: Partial<CriterionState>) => void;
}) {
  const c2 = state.criterion2;
  const km = c2?.transportKm;
  const water = c2?.waterFootprintLkg;
  const complete = km !== undefined && water !== undefined;
  const lvlT = km !== undefined ? transportLevel(km) : null;
  const lvlW = water !== undefined ? waterLevel(water) : null;
  const decisive = lvlT !== null && lvlW !== null ? Math.max(lvlT, lvlW) : null;
  const sTrans = km !== undefined ? scoreTransport(km) : null;
  const sWater = water !== undefined ? scoreWater(water) : null;

  const merge = (partial: { transportKm?: number; waterFootprintLkg?: number }) => {
    const next = { ...c2, ...partial };
    const ready = next.transportKm !== undefined && next.waterFootprintLkg !== undefined;
    patch({
      mode: ready ? 'VALID' : 'UNANSWERED',
      criterion2: next.transportKm === undefined && next.waterFootprintLkg === undefined ? undefined : next,
    });
  };

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">
            Feedstock transport distance (km)
          </span>
          <input
            type="number"
            min={0}
            step={1}
            placeholder="Enter distance…"
            value={km ?? ''}
            onChange={(e) => merge({ transportKm: parseNonNegative(e.target.value) })}
            className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-sm outline-none focus:border-slate-400"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          />
          <p className="mt-1 text-xs text-slate-600" style={{ fontVariantNumeric: 'tabular-nums' }}>
            Transport level: {sTrans === null ? '—' : formatScore(sTrans, 1)}
          </p>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">
            Process water footprint (L kg⁻¹)
          </span>
          <input
            type="number"
            min={0}
            step={1}
            placeholder="Enter water footprint…"
            value={water ?? ''}
            onChange={(e) => merge({ waterFootprintLkg: parseNonNegative(e.target.value) })}
            className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-sm outline-none focus:border-slate-400"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          />
          <p className="mt-1 text-xs text-slate-600" style={{ fontVariantNumeric: 'tabular-nums' }}>
            Water level: {sWater === null ? '—' : formatScore(sWater, 1)}
          </p>
        </label>
      </div>

      <div className="space-y-1.5">
        {definition.anchors.map((a, i) => (
          <div
            key={a.score}
            className={`flex min-w-0 items-start gap-2 rounded-md border px-2.5 py-2 text-sm ${
              decisive === i ? 'border-slate-900 bg-slate-50' : 'border-slate-200 text-slate-600'
            }`}
          >
            <LevelChip score={a.score} />
            <span className="min-w-0 flex-1 break-words text-slate-700">{a.label}</span>
          </div>
        ))}
      </div>
      <p className="text-xs text-slate-600" style={{ fontVariantNumeric: 'tabular-nums' }}>
        {complete
          ? `Criterion score = less favourable of the two levels → S₂ = ${formatScore(
              resolveCriterionScore(definition.id, state),
              1,
            )}`
          : 'Enter both values to compute S₂ (the less favourable of the two levels is used).'}
      </p>
    </div>
  );
}

const EF_TABS: { value: Criterion8Extras['inputMode']; label: string }[] = [
  { value: 'efactor', label: 'E-Factor' },
  { value: 'pmi', label: 'PMI' },
  { value: 'masses', label: 'Mass calculator' },
];

function EFactorInputs({
  definition,
  state,
  patch,
}: {
  definition: CriterionDefinition;
  state: CriterionState;
  patch: (p: Partial<CriterionState>) => void;
}) {
  const c8: Criterion8Extras = state.criterion8 ?? { inputMode: 'efactor' };
  const e = criterion8EFactor(c8);
  const s = criterion8Score(c8);
  const decisiveIdx = s === null ? -1 : definition.anchors.findIndex((a) => a.score === s);

  /** Only the active mode's own fields are kept, so tabs never share values. */
  const commit = (next: Criterion8Extras) => {
    patch({
      mode: criterion8Score(next) === null ? 'UNANSWERED' : 'VALID',
      criterion8: next,
    });
  };

  const numberField = (
    label: string,
    value: number | undefined,
    onValue: (n: number | undefined) => void,
    placeholder: string,
    min = 0,
  ) => (
    <label className="block min-w-0">
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      <input
        type="number"
        min={min}
        step={0.1}
        placeholder={placeholder}
        value={value ?? ''}
        onChange={(ev) => onValue(parseNonNegative(ev.target.value))}
        className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-sm outline-none focus:border-slate-400"
        style={{ fontVariantNumeric: 'tabular-nums' }}
      />
    </label>
  );

  return (
    <div className="space-y-3">
      <div className="flex gap-1 rounded-md bg-slate-100 p-1" role="group" aria-label="Input method">
        {EF_TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            aria-pressed={c8.inputMode === t.value}
            onClick={() => commit({ ...c8, inputMode: t.value })}
            className={`flex-1 rounded px-2 py-1.5 text-xs font-semibold ${
              c8.inputMode === t.value ? 'bg-white shadow-sm' : 'text-slate-500'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {c8.inputMode === 'efactor' &&
        numberField(
          'Environmental Factor (E-Factor)',
          c8.eFactor,
          (n) => commit({ ...c8, eFactor: n }),
          'Enter E-Factor…',
        )}
      {c8.inputMode === 'pmi' &&
        numberField(
          'Process Mass Intensity (PMI)',
          c8.pmi,
          (n) => commit({ ...c8, pmi: n }),
          'Enter PMI (≥ 1)…',
          1,
        )}
      {c8.inputMode === 'masses' && (
        <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
          {numberField(
            'Total Waste Mass (kg)',
            c8.wasteMassKg,
            (n) => commit({ ...c8, wasteMassKg: n }),
            'Waste…',
          )}
          {numberField(
            'Final Product Mass (kg)',
            c8.productMassKg,
            (n) => commit({ ...c8, productMassKg: n }),
            'Product…',
          )}
        </div>
      )}

      <div className="space-y-1.5">
        {definition.anchors.map((a, i) => (
          <div
            key={a.score}
            className={`flex min-w-0 items-start gap-2 rounded-md border px-2.5 py-2 text-sm ${
              decisiveIdx === i ? 'border-slate-900 bg-slate-50' : 'border-slate-200 text-slate-600'
            }`}
          >
            <LevelChip score={a.score} />
            <span className="min-w-0 flex-1 break-words text-slate-700">{a.label}</span>
          </div>
        ))}
      </div>

      <p className="text-xs text-slate-500" style={{ fontVariantNumeric: 'tabular-nums' }}>
        {s === null
          ? 'Enter values to compute S₈'
          : `E-Factor = ${e.toFixed(2)} · PMI = ${(e + 1).toFixed(2)} → S₈ = ${formatScore(s, 1)}`}
      </p>
    </div>
  );
}
