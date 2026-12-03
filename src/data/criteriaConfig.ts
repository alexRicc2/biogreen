import type {
  CriterionDefinition,
  CriterionState,
  EvaluationState,
  RouteState,
} from '../types/biogreen';

/**
 * BIOGREEN rubric v2.0 — scores run from 1.0 (severe burden) to 10.0 (excellent).
 * Every anchor label below is copied verbatim from the manuscript tables
 * (Paper_Review_Reestruturado_v2, Section 3.4.2). Do not paraphrase them.
 */
export const SCORE_MIN = 0.5;
export const SCORE_MAX = 10.0;
/** Fixed score of the "applies but cannot be calculated" flag. */
export const ANC_SCORE = 0.5;

export const CRITERIA: CriterionDefinition[] = [
  {
    id: 1,
    key: 'feedstock_origin',
    title: 'Feedstock origin & land-use conflict',
    axis: 'A',
    axisLabel: 'Axis A: Feedstock Sourcing & Water-Energy-Food Nexus',
    weight: 3.0,
    pillar: 'Environmental',
    description: 'Origin of the biomass feedstock and associated land-use conflicts.',
    inputType: 'categorical',
    anchors: [
      { score: 10.0, label: 'Agricultural, forestry or industrial wastes/passives' },
      { score: 8.0, label: 'Non-terrestrial biomass or invasive plant species' },
      {
        score: 6.0,
        label: 'Smallholder polyculture, certified sustainable forestry, or co-harvested residue',
      },
      { score: 4.0, label: 'Dedicated non-food energy crops cultivated on degraded lands' },
      {
        score: 1.0,
        label: 'Dedicated food crops or primary wild harvesting causing deforestation or land conflict',
      },
    ],
  },
  {
    id: 2,
    key: 'water_transport',
    title: 'Water footprint & transport logistics',
    axis: 'A',
    axisLabel: 'Axis A: Feedstock Sourcing & Water-Energy-Food Nexus',
    weight: 2.0,
    pillar: 'Social',
    description:
      'Feedstock transport distance and process water footprint. Each is placed in a level of the table; the criterion takes the less favourable of the two.',
    inputType: 'dual_quantitative',
    anchors: [
      { score: 10.0, label: 'Local sourcing (< 50 km) and low process water footprint (< 10 L kg⁻¹)' },
      {
        score: 7.5,
        label: 'Regional sourcing (50-250 km) or moderate water footprint (10-100 L kg⁻¹)',
      },
      {
        score: 5.0,
        label: 'National sourcing (250-1000 km) or high-water footprint (100-1000 L kg⁻¹)',
      },
      {
        score: 1.0,
        label:
          'Global long-distance transport (> 1000 km) and/or unrecycled water footprint (> 1000 L kg⁻¹)',
      },
    ],
  },
  {
    id: 3,
    key: 'pretreatment',
    title: 'Biomass pretreatment burden',
    axis: 'A',
    axisLabel: 'Axis A: Feedstock Sourcing & Water-Energy-Food Nexus',
    weight: 3.0,
    pillar: 'Environmental',
    description: 'Intensity of biomass pretreatment required before conversion.',
    inputType: 'categorical',
    anchors: [
      { score: 10.0, label: 'Zero pretreatment required (biomass used directly as received)' },
      {
        score: 8.0,
        label: 'Physical/mechanical conditioning only (milling, ambient/solar drying, sieving)',
      },
      {
        score: 6.0,
        label: 'Mild biological enzymatic, or green solvent extraction at room temperature',
      },
      {
        score: 3.0,
        label:
          'Moderate chemical treatment (dilute acids/bases, mild organosolv) or moderate temperature drying (until 80 °C, > 12 h)',
      },
      {
        score: 1.0,
        label:
          'Concentrated strong acids/bases (H₂SO₄, KOH) or prolonged high-temperature drying (> 80 °C, > 12 h)',
      },
    ],
  },
  {
    id: 4,
    key: 'solvent',
    title: 'Solvent selection & reaction media',
    axis: 'B',
    axisLabel: 'Axis B: Reaction & Process Efficiency',
    weight: 3.0,
    pillar: 'Environmental',
    description: 'Greenness of solvents and reaction media.',
    inputType: 'categorical',
    anchors: [
      { score: 10.0, label: 'Solvent-free operations (e.g., mechanochemistry) or water-only media' },
      { score: 8.0, label: 'Recommended green solvents (e.g., bioethanol, DES, ethyl lactate)' },
      {
        score: 5.0,
        label: 'Usable conventional solvents with moderate concerns (e.g., acetone, ethyl acetate)',
      },
      { score: 1.0, label: 'Restricted or hazardous solvents (e.g., DMF, NMP, DCM)' },
    ],
  },
  {
    id: 5,
    key: 'energy',
    title: 'Energy efficiency & process temperature',
    axis: 'B',
    axisLabel: 'Axis B: Reaction & Process Efficiency',
    weight: 3.0,
    pillar: 'Environmental',
    description: 'Process temperature, energy demand and electricity/heat source.',
    inputType: 'categorical',
    anchors: [
      { score: 10.0, label: 'Ambient temperature (20-30 °C) synthesis or direct solar/photovoltaic heating' },
      {
        score: 8.0,
        label: 'Low thermal heating (≤ 100 °C) or intensified short methods (MW, US) on renewable grid',
      },
      { score: 5.0, label: 'Moderate thermal processing (100-300 °C, hydrothermal carbonization ≤ 4 h)' },
      {
        score: 1.0,
        label: 'Severe high-temp pyrolysis/activation (> 400 °C for > 4 h) on fossil-heavy power grid',
      },
    ],
  },
  {
    id: 6,
    key: 'auxiliaries',
    title: 'Auxiliaries, catalysts & reagents',
    axis: 'B',
    axisLabel: 'Axis B: Reaction & Process Efficiency',
    weight: 2.0,
    pillar: 'Social',
    description: 'Toxicity, recoverability, and origin of catalysts and reagents.',
    inputType: 'categorical',
    anchors: [
      {
        score: 10.0,
        label: 'Biocatalysts, non-toxic bioreagents, or recyclable bio-heterogeneous catalysts',
      },
      {
        score: 8.0,
        label: 'Low-toxicity recyclable synthetic heterogeneous catalysts or recoverable auxiliaries',
      },
      {
        score: 4.0,
        label: 'Unrecoverable homogeneous catalysts requiring mild chemical neutralization',
      },
      {
        score: 1.0,
        label: 'Toxic heavy metals, corrosive activators (KOH, ZnCl₂), or unrecovered stoichiometric reagents',
      },
    ],
  },
  {
    id: 7,
    key: 'scalability',
    title: 'Process scalability & mode',
    axis: 'B',
    axisLabel: 'Axis B: Reaction & Process Efficiency',
    weight: 1.0,
    pillar: 'Economic',
    description: 'Batch vs continuous operation and reproducibility at scale.',
    inputType: 'categorical',
    anchors: [
      { score: 10.0, label: 'Continuous-flow, automated, high-throughput, highly reproducible process' },
      { score: 8.0, label: 'Semi-continuous flow or continuous reactive extrusion' },
      { score: 5.0, label: 'Single-step batch reaction with short duration (< 3 h)' },
      {
        score: 1.0,
        label: 'Multi-step, complex, non-reproducible batch synthesis requiring long times (> 24 h)',
      },
    ],
  },
  {
    id: 8,
    key: 'efactor',
    title: 'Mass efficiency: Environmental Factor (E-Factor) / Process Mass Intensity (PMI)',
    axis: 'C',
    axisLabel: 'Axis C: Material Performance & End-of-Life Passives',
    weight: 3.0,
    pillar: 'Environmental',
    description:
      'Process mass efficiency. E-Factor = mass of waste / mass of product; Process Mass Intensity (PMI) = total mass of inputs / mass of product, so PMI = E-Factor + 1.',
    inputType: 'efactor',
    anchors: [
      { score: 10.0, label: 'E-Factor ≤ 1.0 (PMI ≤ 2.0)' },
      { score: 7.5, label: 'E-Factor 1.1-5.0 (PMI 2.1-6.0)' },
      { score: 4.0, label: 'E-Factor 5.1-25.0 (PMI 6.1-26.0)' },
      { score: 1.0, label: 'E-Factor > 25.0 (PMI > 26.0)' },
    ],
  },
  {
    id: 9,
    key: 'stability',
    title: 'Application stability & leaching',
    axis: 'C',
    axisLabel: 'Axis C: Material Performance & End-of-Life Passives',
    weight: 3.0,
    pillar: 'Environmental',
    description: 'Reuse cycles, performance retention, and contaminant leaching.',
    inputType: 'categorical',
    anchors: [
      {
        score: 10.0,
        label: 'High stability over ≥ 5 reuse cycles (or extended life) with zero detectable leaching',
      },
      { score: 7.5, label: 'Slight performance decay (< 10%) with trace non-toxic leaching' },
      {
        score: 4.0,
        label: 'Moderate performance drop (10-30%) requiring mild washing or mild thermal regeneration',
      },
      {
        score: 1.0,
        label: 'Structural collapse, severe pollutant leaching (metal ions, high TOC), or acid/base wash needed',
      },
    ],
  },
  {
    id: 10,
    key: 'safety',
    title: 'Material safety & ecotoxicity',
    axis: 'C',
    axisLabel: 'Axis C: Material Performance & End-of-Life Passives',
    weight: 2.0,
    pillar: 'Social',
    description: 'Human and environmental hazard profile of the material.',
    inputType: 'categorical',
    anchors: [
      {
        score: 10.0,
        label: 'Fully non-toxic, non-flammable, bio-compatible, non-bioaccumulative material',
      },
      { score: 7.5, label: 'Low hazard level requiring basic standard laboratory safety handling' },
      { score: 4.0, label: 'Moderate localized handling hazard or mild aquatic toxicity' },
      {
        score: 1.0,
        label: 'Severe aquatic/terrestrial ecotoxicity, carcinogenic, mutagenic, or bioaccumulative hazards',
      },
    ],
  },
  {
    id: 11,
    key: 'eol',
    title: 'Design for degradation & end-of-life',
    axis: 'C',
    axisLabel: 'Axis C: Material Performance & End-of-Life Passives',
    weight: 3.0,
    pillar: 'Environmental',
    description: 'Biodegradability and closed-loop recyclability at end of life.',
    inputType: 'categorical',
    anchors: [
      {
        score: 10.0,
        label: 'Biodegradable in soil/water within 6 months or closed-loop monomer chemical recycling',
      },
      { score: 7.5, label: 'Industrially compostable or mechanically recyclable without downcycling' },
      { score: 4.0, label: 'Partially degradable leaving non-toxic inert mineral residue' },
      {
        score: 1.0,
        label: 'Non-degradable, persistent microplastic-generating, or toxic residue persisting in nature',
      },
    ],
  },
  {
    id: 12,
    key: 'effluent',
    title: 'Effluent management & integration',
    axis: 'C',
    axisLabel: 'Axis C: Material Performance & End-of-Life Passives',
    weight: 1.0,
    pillar: 'Economic',
    description: 'Treatment of process effluents and integration into biorefinery loops.',
    inputType: 'categorical',
    anchors: [
      {
        score: 10.0,
        label: 'Zero liquid discharge or effluents fully integrated into secondary biorefinery cycles',
      },
      { score: 7.5, label: 'Readily biodegradable wastewater suitable for direct municipal treatment' },
      { score: 4.0, label: 'Effluents requiring primary chemical neutralization or coagulant treatment' },
      {
        score: 1.0,
        label: 'Direct discharge of untreated hazardous effluent or requirement of advanced oxidation',
      },
    ],
  },
];

export const CRITERIA_BY_ID: Record<number, CriterionDefinition> = Object.fromEntries(
  CRITERIA.map((c) => [c.id, c]),
) as Record<number, CriterionDefinition>;

export const AXIS_GROUPS: { axis: 'A' | 'B' | 'C'; label: string; ids: number[] }[] = [
  { axis: 'A', label: 'Axis A: Feedstock Sourcing & Water-Energy-Food Nexus', ids: [1, 2, 3] },
  { axis: 'B', label: 'Axis B: Reaction & Process Efficiency', ids: [4, 5, 6, 7] },
  { axis: 'C', label: 'Axis C: Material Performance & End-of-Life Passives', ids: [8, 9, 10, 11, 12] },
];

/** Blank / Reset default: explicitly unanswered — never invent silent scores. */
function defaultCriterionState(): CriterionState {
  return {
    mode: 'UNANSWERED',
    score: null,
    justification: '',
  };
}

export function createEmptyRoute(label: string): RouteState {
  const criteria: Record<number, CriterionState> = {};
  for (let id = 1; id <= 12; id++) {
    criteria[id] = defaultCriterionState();
  }
  return { label, criteria };
}

export function createEmptyEvaluation(): EvaluationState {
  return {
    projectTitle: 'Untitled BIOGREEN Evaluation',
    proposed: createEmptyRoute('Proposed Synthesis'),
    baseline: createEmptyRoute('Baseline Reference'),
  };
}
