import importlib.util
import math
from pathlib import Path
import unittest

root = Path(__file__).resolve().parents[1]
module = importlib.util.spec_from_file_location("g07", root / "tools/g07-recovery-audit.py")
g07 = importlib.util.module_from_spec(module)
module.loader.exec_module(g07)


class G07Recovery(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.receipt = g07.run()

    def test_exact_inventory_and_original_failures(self):
        self.assertEqual(self.receipt["registryCount"], 83)
        budgets = self.receipt["budgets"]
        self.assertEqual(sum(not r["originalCountMatches"] for r in budgets), 27)
        self.assertEqual(sum(r["computedBefore"] > r["ceiling"] for r in budgets), 9)
        hold = [r["id"] for r in budgets if r["budgetGate"] == "HOLD"]
        self.assertEqual(hold, ["vm-summit-shaft-exit-pavilion", "vm-ext-contour-portal-hub"])

    def test_budget_never_removes_structural_or_increases_cap(self):
        source = g07.unique(g07.original("recipes/g07-volumetric-vignettes.json")["vignettes"], "id")
        for row in self.receipt["budgets"]:
            ref = source[row["id"]]
            self.assertEqual(ref["resourceBudget"]["maxTriangles"], row["proposedBudget"]["maxTriangles"])
            for i in row["discardedDetailIndices"]:
                self.assertEqual(ref["items"][i]["componentClass"], "decor")
                self.assertFalse(ref["items"][i]["solid"])
                self.assertNotEqual(ref["items"][i]["role"], "primary")

    def test_corrected_endpoint_candidates_and_retained_failures(self):
        routes = self.receipt["route"]
        changed = [r["id"].split("-")[0] for r in routes if r["change"]]
        self.assertEqual(changed, ["C01", "C18", "C19", "M04"])
        self.assertTrue(all(r["geometryGate"] == "PASS" for r in routes if r["change"]))
        self.assertEqual(
            [r["id"].split("-")[0] for r in routes if r["geometryGate"] == "HOLD"],
            ["C13", "C15", "E04"]
        )
        self.assertTrue(all(r["physicalTraversal"] == "NOT RUN" for r in routes))

    def test_four_anchors_and_cross_section_stay_held(self):
        rows = self.receipt["anchors"]
        self.assertEqual(len(rows), 4)
        self.assertEqual(
            [(r["anchor"], r["measuredOldFeature"]) for r in rows if not r["featureMatch"]],
            [("miners-loop-sw", "prism-atrium")]
        )
        self.assertTrue(all(r["newConnection"] == "NOT RUN" for r in rows))
        self.assertEqual(self.receipt["crossSection"]["gate"], "HOLD")
        self.assertTrue(math.isclose(self.receipt["crossSection"]["centerlineRockThicknessM"], 3.523754789272031))
        self.assertFalse(self.receipt["mayConstruct"])

    def test_no_zero_horizontal_movement_or_duplicate_id(self):
        for other in [[0, 1, 0, "L0"], [0, 0, 0, "L0"]]:
            with self.assertRaises(ValueError):
                g07.grade([[0, 0, 0, "L0"], other])
        with self.assertRaises(ValueError):
            g07.unique([{"id": "a"}, {"id": "a"}], "id")


if __name__ == "__main__":
    unittest.main()
