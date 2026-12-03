#!/usr/bin/env python3
"""
BIOGREEN reference scoring engine (Supporting Information).

Self-contained, standard-library-only implementation of the quantitative
green chemistry metric described in the BIOGREEN manuscript, rubric v2.0 (Section 3.4; scores from 0.5 to 10.0).

Usage as a library:
    from biogreen_engine import CriterionInput, score_route, delta_s

Usage from CLI:
    python biogreen_engine.py
"""

from __future__ import annotations

import json
from dataclasses import asdict, dataclass, field
from typing import Dict, List, Literal, Optional, Tuple

Mode = Literal["VALID", "NA", "ANC", "UNANSWERED"]

SCORE_MIN = 0.5
SCORE_MAX = 10.0

# Fixed pillar weights W_i for criteria 1..12
WEIGHTS: Dict[int, float] = {
    1: 3.0,
    2: 2.0,
    3: 3.0,
    4: 3.0,
    5: 3.0,
    6: 2.0,
    7: 1.0,
    8: 3.0,
    9: 3.0,
    10: 2.0,
    11: 3.0,
    12: 1.0,
}

# Score of the "applies but cannot be calculated" flag (full weight retained)
ANC_SCORE = 0.5

# The only levels a categorical criterion can take (manuscript Section 3.4.2 tables).
# Criteria 2 and 8 are computed from numbers, but follow the same level sets.
LEVELS: Dict[int, Tuple[float, ...]] = {
    1: (10.0, 8.0, 6.0, 4.0, 1.0),
    2: (10.0, 7.5, 5.0, 1.0),
    3: (10.0, 8.0, 6.0, 3.0, 1.0),
    4: (10.0, 8.0, 5.0, 1.0),
    5: (10.0, 8.0, 5.0, 1.0),
    6: (10.0, 8.0, 4.0, 1.0),
    7: (10.0, 8.0, 5.0, 1.0),
    8: (10.0, 7.5, 4.0, 1.0),
    9: (10.0, 7.5, 4.0, 1.0),
    10: (10.0, 7.5, 4.0, 1.0),
    11: (10.0, 7.5, 4.0, 1.0),
    12: (10.0, 7.5, 4.0, 1.0),
}

_C2_SCORES = (10.0, 7.5, 5.0, 1.0)


def transport_level(distance_km: float) -> int:
    """0 local (< 50 km) · 1 regional (50-250) · 2 national (250-1000) · 3 global (> 1000)."""
    if distance_km < 50:
        return 0
    if distance_km <= 250:
        return 1
    if distance_km <= 1000:
        return 2
    return 3


def water_level(water_l_per_kg: float) -> int:
    """0 (< 10 L/kg) · 1 (10-100) · 2 (100-1000) · 3 (> 1000)."""
    if water_l_per_kg < 10:
        return 0
    if water_l_per_kg <= 100:
        return 1
    if water_l_per_kg <= 1000:
        return 2
    return 3


def score_transport(distance_km: float) -> float:
    return _C2_SCORES[transport_level(distance_km)]


def score_water(water_l_per_kg: float) -> float:
    return _C2_SCORES[water_level(water_l_per_kg)]


def score_criterion_2(distance_km: float, water_l_per_kg: float) -> float:
    """Criterion 2 takes the less favourable of the transport and water levels."""
    return _C2_SCORES[max(transport_level(distance_km), water_level(water_l_per_kg))]


def score_efactor(e_factor: float) -> float:
    """E-Factor <= 1.0 / <= 5.0 / <= 25.0 / > 25.0 -> 10.0 / 7.5 / 4.0 / 1.0."""
    if e_factor < 0:
        raise ValueError("e_factor must be >= 0")
    if e_factor <= 1.0:
        return 10.0
    if e_factor <= 5.0:
        return 7.5
    if e_factor <= 25.0:
        return 4.0
    return 1.0


def score_pmi(pmi: float) -> float:
    """PMI <= 2.0 / <= 6.0 / <= 26.0 / > 26.0 -> 10.0 / 7.5 / 4.0 / 1.0 (PMI = E-Factor + 1)."""
    if pmi < 1:
        raise ValueError("pmi must be >= 1")
    if pmi <= 2.0:
        return 10.0
    if pmi <= 6.0:
        return 7.5
    if pmi <= 26.0:
        return 4.0
    return 1.0


def compute_efactor(waste_mass_kg: float, product_mass_kg: float) -> float:
    if product_mass_kg <= 0:
        raise ValueError("product_mass_kg must be > 0")
    if waste_mass_kg < 0:
        raise ValueError("waste_mass_kg must be >= 0")
    return waste_mass_kg / product_mass_kg


@dataclass
class CriterionInput:
    """Input for a single BIOGREEN criterion."""

    mode: Mode = "UNANSWERED"
    # Categorical criteria: one of LEVELS[criterion_id]
    score: Optional[float] = None
    # Criterion 2 extras
    transport_km: Optional[float] = None
    water_l_per_kg: Optional[float] = None
    # Criterion 8 extras (first one provided wins: e_factor, pmi, then masses)
    e_factor: Optional[float] = None
    pmi: Optional[float] = None
    waste_mass_kg: Optional[float] = None
    product_mass_kg: Optional[float] = None


@dataclass
class CriterionResult:
    criterion_id: int
    mode: Mode
    score: Optional[float]
    weight: float
    effective_weight: float
    contribution: float


@dataclass
class RouteResult:
    """global_score is None when nothing contributes (blank route or all N/A)."""

    global_score: Optional[float]
    total_weight: float
    all_na: bool
    criteria: List[CriterionResult] = field(default_factory=list)

    def to_dict(self) -> dict:
        return {
            "global_score": self.global_score,
            "total_weight": self.total_weight,
            "all_na": self.all_na,
            "criteria": [asdict(c) for c in self.criteria],
        }


def resolve_score(criterion_id: int, inp: CriterionInput) -> Optional[float]:
    """
    Effective S_i for a criterion, or None when it does not contribute
    (UNANSWERED, N/A, or a VALID criterion whose inputs are incomplete).

    Custom / intermediate scores are rejected: a categorical score must be one of
    the levels printed in the rubric table.
    """
    if inp.mode in ("UNANSWERED", "NA"):
        return None
    if inp.mode == "ANC":
        return ANC_SCORE

    if criterion_id == 2:
        if inp.transport_km is None or inp.water_l_per_kg is None:
            return None
        if inp.transport_km < 0 or inp.water_l_per_kg < 0:
            raise ValueError("transport_km and water_l_per_kg must be >= 0")
        return score_criterion_2(inp.transport_km, inp.water_l_per_kg)

    if criterion_id == 8:
        if inp.e_factor is not None:
            return score_efactor(inp.e_factor)
        if inp.pmi is not None:
            return score_pmi(inp.pmi)
        if inp.waste_mass_kg is not None and inp.product_mass_kg is not None:
            return score_efactor(compute_efactor(inp.waste_mass_kg, inp.product_mass_kg))
        return None

    if inp.score is None:
        return None
    if float(inp.score) not in LEVELS[criterion_id]:
        raise ValueError(
            f"criterion {criterion_id}: score {inp.score} is not a level of the rubric "
            f"{LEVELS[criterion_id]}"
        )
    return float(inp.score)


def score_route(criteria: Dict[int, CriterionInput]) -> RouteResult:
    """
    Compute S_global = sum(S_i * W_i) / sum(W_i) over the valid (non-N/A) criteria,
    on the 0.5-10.0 scale.

    * N/A       -> weight 0, omitted from numerator and denominator.
    * A-NC      -> S_i = 0.5 with the full weight retained.
    * UNANSWERED / incomplete criteria are excluded like N/A (a blank form has no score).
    * Missing criterion ids are treated as UNANSWERED.
    * If no criterion contributes, global_score is None (all_na=True when every
      answered criterion is N/A).
    """
    results: List[CriterionResult] = []
    numerator = 0.0
    denominator = 0.0

    for cid in range(1, 13):
        inp = criteria.get(cid, CriterionInput())
        weight = WEIGHTS[cid]
        score = resolve_score(cid, inp)
        if score is None:
            effective_weight = 0.0
            contribution = 0.0
        else:
            effective_weight = weight
            contribution = score * weight
        results.append(
            CriterionResult(
                criterion_id=cid,
                mode=inp.mode,
                score=score,
                weight=weight,
                effective_weight=effective_weight,
                contribution=contribution,
            )
        )
        numerator += contribution
        denominator += effective_weight

    if denominator == 0.0:
        answered = [
            criteria.get(i, CriterionInput()).mode
            for i in range(1, 13)
            if criteria.get(i, CriterionInput()).mode != "UNANSWERED"
        ]
        all_na = bool(answered) and all(m == "NA" for m in answered)
        return RouteResult(global_score=None, total_weight=0.0, all_na=all_na, criteria=results)

    return RouteResult(
        global_score=numerator / denominator,
        total_weight=denominator,
        all_na=False,
        criteria=results,
    )


def delta_s(proposed: Optional[float], baseline: Optional[float]) -> Optional[float]:
    """Delta S = S_proposed - S_baseline (None if either route has no score)."""
    if proposed is None or baseline is None:
        return None
    return proposed - baseline


def compare_routes(
    proposed: Dict[int, CriterionInput],
    baseline: Dict[int, CriterionInput],
) -> Tuple[RouteResult, RouteResult, Optional[float]]:
    p = score_route(proposed)
    b = score_route(baseline)
    return p, b, delta_s(p.global_score, b.global_score)


def _demo() -> None:
    proposed = {
        1: CriterionInput(mode="VALID", score=10.0),
        2: CriterionInput(mode="VALID", transport_km=80.0, water_l_per_kg=40.0),
        3: CriterionInput(mode="VALID", score=8.0),
        4: CriterionInput(mode="VALID", score=10.0),
        5: CriterionInput(mode="VALID", score=8.0),
        6: CriterionInput(mode="VALID", score=8.0),
        7: CriterionInput(mode="VALID", score=5.0),
        8: CriterionInput(mode="VALID", e_factor=2.5),
        9: CriterionInput(mode="VALID", score=10.0),
        10: CriterionInput(mode="VALID", score=10.0),
        11: CriterionInput(mode="VALID", score=10.0),
        12: CriterionInput(mode="VALID", score=7.5),
    }
    baseline = {
        1: CriterionInput(mode="VALID", score=1.0),
        2: CriterionInput(mode="VALID", transport_km=1200.0, water_l_per_kg=1500.0),
        3: CriterionInput(mode="VALID", score=1.0),
        4: CriterionInput(mode="VALID", score=1.0),
        5: CriterionInput(mode="VALID", score=1.0),
        6: CriterionInput(mode="VALID", score=1.0),
        7: CriterionInput(mode="VALID", score=1.0),
        8: CriterionInput(mode="VALID", e_factor=40.0),
        9: CriterionInput(mode="VALID", score=4.0),
        10: CriterionInput(mode="VALID", score=4.0),
        11: CriterionInput(mode="VALID", score=1.0),
        12: CriterionInput(mode="ANC"),
    }
    p, b, d = compare_routes(proposed, baseline)
    print(
        json.dumps(
            {
                "S_proposed": round(p.global_score, 4),
                "S_baseline": round(b.global_score, 4),
                "delta_S": round(d, 4),
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    _demo()
