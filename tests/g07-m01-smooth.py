import importlib.util
import math
import sys
import unittest
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("g07_smooth",ROOT/"tools/g07-m01-smooth.py")
smooth=importlib.util.module_from_spec(spec)
sys.modules[spec.name]=smooth
spec.loader.exec_module(smooth)


class SmoothM01(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.r=smooth.run()
        cls.phases=[smooth.Phase(**p) for p in cls.r["phases"]]

    def test_c2_at_internal_joins_and_flat_anchor(self):
        for a,b in zip(self.phases,self.phases[1:]):
            self.assertEqual(a.z1,b.z0)
            a_y,a_g=a.eval(a.z1)
            b_y,b_g=b.eval(b.z0)
            self.assertAlmostEqual(a_y,b_y,places=12)
            self.assertAlmostEqual(a_g,b_g,places=12)
            # Smoothstep grade derivative goes to zero at both ends.
            eps=1e-5
            left=(a_g-a.eval(a.z1-eps)[1])/eps
            right=(b.eval(b.z0+eps)[1]-b_g)/eps
            self.assertTrue(abs(left)<4e-6 and abs(right)<4e-6)
        self.assertEqual(self.phases[0].z1-self.phases[0].z0,5)
        self.assertEqual(self.phases[0].eval(-91),(-9.7,0))
        self.assertEqual(self.phases[0].eval(-86),(-9.7,0))
        self.assertAlmostEqual(self.phases[-1].eval(44)[0],10,places=12)
        self.assertEqual(self.phases[-1].eval(44)[1],0)
        self.assertEqual(len(self.r["unchangedAnchors"]),4)

    def test_nominal_and_budgeted_clearance_use_full_footprint(self):
        self.assertEqual(self.r["nominal"]["expandedFootprintXminXmaxZminZmax"],[-137,-131,-18,-14])
        self.assertAlmostEqual(self.r["nominal"]["minimumRockM"],6.7018879310344825)
        self.assertAlmostEqual(self.r["tolerance"]["minimumRockM"],6.519815517241381)
        self.assertAlmostEqual(self.r["tolerance"]["maximumGrade"],.2195)
        self.assertEqual(self.r["tolerance"]["dimensionGate"],"PASS")
        self.assertEqual(self.r["samples"]["count"],541)
        self.assertAlmostEqual(self.r["samples"]["maxGrade"],self.r["samples"]["analyticMaxGrade"])
        self.assertEqual(self.r["fernProjectedClearanceAfterPlanExpansionM"],14.9)

    def test_uncertainty_beyond_budget_is_rejected(self):
        rock,grade=self.r["refusalCases"].values()
        self.assertLess(rock["rockReserveM"],0)
        self.assertGreater(rock["gradeReserve"],0)
        self.assertGreater(grade["rockReserveM"],0)
        self.assertLess(grade["gradeReserve"],0)
        self.assertEqual(rock["dimensionGate"],"HOLD")
        self.assertEqual(grade["dimensionGate"],"HOLD")

    def test_pass_is_not_physical_pass(self):
        self.assertEqual(self.r["physicalM01Connection"],"HOLD")
        self.assertFalse(self.r["productionCutChanged"])
        self.assertFalse(self.r["formalExcavation"])
        self.assertEqual(self.r["actualRockOrCollisionOrSaveTest"],"NOT RUN")


if __name__=="__main__":
    unittest.main()
