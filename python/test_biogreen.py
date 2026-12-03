#!/usr/bin/env python3
"""Unit tests for the BIOGREEN reference engine, rubric v2.0 (stdlib unittest)."""

from __future__ import annotations

import unittest

from biogreen_engine import (
    ANC_SCORE,
    LEVELS,
    WEIGHTS,
    CriterionInput,
    compare_routes,
    compute_efactor,
    delta_s,
    score_criterion_2,
    score_efactor,
    score_pmi,
    score_route,
    score_transport,
    score_water,
)


def only(**by_id: CriterionInput) -> dict:
    """Route where every criterion is N/A except the given ones (keys like c4=...)."""
    criteria = {i: CriterionInput(mode="NA") for i in range(1, 13)}
    for key, inp in by_id.items():
        criteria[int(key[1:])] = inp
    return criteria


class TestHelpers(unittest.TestCase):
    def test_transport_levels(self) -> None:
        self.assertEqual(score_transport(0), 10.0)
        self.assertEqual(score_transport(49.9), 10.0)
        self.assertEqual(score_transport(50), 7.5)
        self.assertEqual(score_transport(250), 7.5)
        self.assertEqual(score_transport(250.1), 5.0)
        self.assertEqual(score_transport(1000), 5.0)
        self.assertEqual(score_transport(1000.1), 1.0)

    def test_water_levels(self) -> None:
        self.assertEqual(score_water(9.99), 10.0)
        self.assertEqual(score_water(10), 7.5)
        self.assertEqual(score_water(100), 7.5)
        self.assertEqual(score_water(100.1), 5.0)
        self.assertEqual(score_water(1000), 5.0)
        self.assertEqual(score_water(1000.1), 1.0)

    def test_criterion_2_takes_less_favourable_level(self) -> None:
        self.assertEqual(score_criterion_2(10, 5), 10.0)  # local + low water
        self.assertEqual(score_criterion_2(10, 50), 7.5)  # local, moderate water
        self.assertEqual(score_criterion_2(100, 5), 7.5)  # regional, low water
        self.assertEqual(score_criterion_2(100, 500), 5.0)  # regional, high water
        self.assertEqual(score_criterion_2(5000, 5), 1.0)  # global transport alone
        self.assertEqual(score_criterion_2(10, 5000), 1.0)  # unrecycled water alone

    def test_efactor_levels(self) -> None:
        self.assertEqual(score_efactor(0.5), 10.0)
        self.assertEqual(score_efactor(1.0), 10.0)
        self.assertEqual(score_efactor(1.1), 7.5)
        self.assertEqual(score_efactor(5.0), 7.5)
        self.assertEqual(score_efactor(5.1), 4.0)
        self.assertEqual(score_efactor(25.0), 4.0)
        self.assertEqual(score_efactor(25.1), 1.0)
        with self.assertRaises(ValueError):
            score_efactor(-0.1)

    def test_pmi_matches_efactor_plus_one(self) -> None:
        for e in (0, 0.5, 1.0, 1.1, 5.0, 5.1, 25.0, 25.1, 80.0):
            self.assertEqual(score_pmi(e + 1.0), score_efactor(e), msg=f"E={e}")
        with self.assertRaises(ValueError):
            score_pmi(0.5)

    def test_compute_efactor(self) -> None:
        self.assertAlmostEqual(compute_efactor(10, 2), 5.0)
        with self.assertRaises(ValueError):
            compute_efactor(1, 0)


class TestScoringModes(unittest.TestCase):
    def test_all_na_has_no_score(self) -> None:
        result = score_route({i: CriterionInput(mode="NA") for i in range(1, 13)})
        self.assertTrue(result.all_na)
        self.assertIsNone(result.global_score)
        self.assertEqual(result.total_weight, 0.0)

    def test_blank_route_has_no_score(self) -> None:
        result = score_route({})
        self.assertFalse(result.all_na)
        self.assertIsNone(result.global_score)

        criteria = {i: CriterionInput(mode="UNANSWERED") for i in range(1, 13)}
        criteria[1] = CriterionInput(mode="VALID", score=10.0)
        result = score_route(criteria)
        self.assertAlmostEqual(result.global_score, 10.0)
        self.assertAlmostEqual(result.total_weight, 3.0)

    def test_anc_scores_half_point_and_keeps_weight(self) -> None:
        result = score_route(only(c1=CriterionInput(mode="ANC")))
        self.assertAlmostEqual(result.global_score, ANC_SCORE)
        self.assertEqual(ANC_SCORE, 0.5)
        c1 = result.criteria[0]
        self.assertEqual(c1.score, 0.5)
        self.assertEqual(c1.effective_weight, 3.0)

    def test_na_is_excluded_from_numerator_and_denominator(self) -> None:
        result = score_route(
            only(
                c1=CriterionInput(mode="VALID", score=10.0),  # W=3
                c7=CriterionInput(mode="VALID", score=1.0),  # W=1
            )
        )
        self.assertAlmostEqual(result.global_score, (10.0 * 3 + 1.0 * 1) / 4)
        self.assertAlmostEqual(result.total_weight, 4.0)

    def test_scores_stay_on_one_to_ten_scale(self) -> None:
        worst = {i: CriterionInput(mode="VALID", score=1.0) for i in range(1, 13)}
        worst[2] = CriterionInput(mode="VALID", transport_km=5000, water_l_per_kg=5000)
        worst[8] = CriterionInput(mode="VALID", e_factor=100)
        best = {i: CriterionInput(mode="VALID", score=10.0) for i in range(1, 13)}
        best[2] = CriterionInput(mode="VALID", transport_km=0, water_l_per_kg=1)
        best[8] = CriterionInput(mode="VALID", e_factor=0.5)
        self.assertAlmostEqual(score_route(worst).global_score, 1.0)
        self.assertAlmostEqual(score_route(best).global_score, 10.0)

    def test_custom_scores_are_rejected(self) -> None:
        for bad in (0.0, 9.0, 5.5, 10.5, -0.25):
            with self.assertRaises(ValueError, msg=str(bad)):
                score_route(only(c4=CriterionInput(mode="VALID", score=bad)))
        # a level of another criterion is not accepted either (7.5 is not a level of criterion 4)
        with self.assertRaises(ValueError):
            score_route(only(c4=CriterionInput(mode="VALID", score=7.5)))

    def test_every_listed_level_is_accepted(self) -> None:
        for cid, levels in LEVELS.items():
            if cid in (2, 8):
                continue
            for level in levels:
                result = score_route(only(**{f"c{cid}": CriterionInput(mode="VALID", score=level)}))
                self.assertAlmostEqual(result.global_score, level)

    def test_incomplete_valid_criterion_does_not_count(self) -> None:
        result = score_route(
            only(
                c2=CriterionInput(mode="VALID", transport_km=10),  # water missing
                c4=CriterionInput(mode="VALID", score=8.0),
            )
        )
        self.assertAlmostEqual(result.global_score, 8.0)
        self.assertAlmostEqual(result.total_weight, 3.0)

    def test_criterion_2_quantitative_path(self) -> None:
        result = score_route(only(c2=CriterionInput(mode="VALID", transport_km=0, water_l_per_kg=5)))
        self.assertAlmostEqual(result.global_score, 10.0)

    def test_criterion_8_input_modes(self) -> None:
        by_e = score_route(only(c8=CriterionInput(mode="VALID", e_factor=3.0)))
        by_pmi = score_route(only(c8=CriterionInput(mode="VALID", pmi=4.0)))
        by_mass = score_route(only(c8=CriterionInput(mode="VALID", waste_mass_kg=3.0, product_mass_kg=1.0)))
        for r in (by_e, by_pmi, by_mass):
            self.assertAlmostEqual(r.global_score, 7.5)

    def test_delta_s(self) -> None:
        self.assertAlmostEqual(delta_s(8.0, 3.0), 5.0)
        self.assertAlmostEqual(delta_s(4.0, 6.5), -2.5)
        self.assertIsNone(delta_s(None, 3.0))
        self.assertIsNone(delta_s(3.0, None))

    def test_compare_routes_extremes(self) -> None:
        proposed = {i: CriterionInput(mode="VALID", score=10.0) for i in range(1, 13)}
        proposed[2] = CriterionInput(mode="VALID", transport_km=1, water_l_per_kg=1)
        proposed[8] = CriterionInput(mode="VALID", e_factor=0.1)
        baseline = {i: CriterionInput(mode="VALID", score=1.0) for i in range(1, 13)}
        baseline[2] = CriterionInput(mode="VALID", transport_km=9999, water_l_per_kg=9999)
        baseline[8] = CriterionInput(mode="VALID", e_factor=99)
        p, b, d = compare_routes(proposed, baseline)
        self.assertAlmostEqual(p.global_score, 10.0)
        self.assertAlmostEqual(b.global_score, 1.0)
        self.assertAlmostEqual(d, 9.0)

    def test_mixed_modes_edge_case(self) -> None:
        criteria = {
            1: CriterionInput(mode="VALID", score=10.0),
            2: CriterionInput(mode="NA"),
            3: CriterionInput(mode="ANC"),
            4: CriterionInput(mode="VALID", score=5.0),
            5: CriterionInput(mode="VALID", score=1.0),
            6: CriterionInput(mode="NA"),
            7: CriterionInput(mode="VALID", score=8.0),
            8: CriterionInput(mode="VALID", e_factor=3.0),
            9: CriterionInput(mode="ANC"),
            10: CriterionInput(mode="VALID", score=10.0),
            11: CriterionInput(mode="NA"),
            12: CriterionInput(mode="VALID", score=1.0),
        }
        result = score_route(criteria)
        included = {1: 10.0, 3: 0.5, 4: 5.0, 5: 1.0, 7: 8.0, 8: 7.5, 9: 0.5, 10: 10.0, 12: 1.0}
        num = sum(s * WEIGHTS[i] for i, s in included.items())
        den = sum(WEIGHTS[i] for i in included)
        self.assertAlmostEqual(result.global_score, num / den)
        self.assertAlmostEqual(result.total_weight, den)


if __name__ == "__main__":
    unittest.main()
