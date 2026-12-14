import importlib.util
from pathlib import Path
import unittest

root=Path(__file__).resolve().parents[1]
loader=importlib.util.spec_from_file_location("m01",root/"tools/g07-m01-envelope.py")
m01=importlib.util.module_from_spec(loader)
loader.loader.exec_module(m01)


class M01Envelope(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.result=m01.run()

    def test_original_footprint_is_stricter_than_centerline(self):
        r=self.result
        self.assertEqual(r["crossFootprintXminXmaxZminZmax"],[-137,-131,-18,-14])
        self.assertAlmostEqual(r["archived"]["minimumNominalRockM"],2.6267305236270744)
        self.assertEqual(r["archived"]["dimensionGate"],"HOLD")

    def test_proposed_vertical_only_preserves_old_anchor_and_endpoints(self):
        r=self.result
        old,new=r["archived"]["points"],r["proposed"]["points"]
        self.assertEqual(new[0],old[0])
        self.assertEqual(new[-2:],old[-2:])
        self.assertTrue(all(p[0]==-134 and -91<=p[2]<=44 for p in new[:-1]))
        self.assertEqual(new[1][1],new[0][1])
        self.assertEqual(new[1][2]-new[0][2],5)
        self.assertEqual(new[0],[-134,-9.7,-91,"L-1"])
        self.assertEqual(len(r["unchangedAnchors"]),4)
        self.assertEqual(r["physicalM01Connection"],"HOLD")
        self.assertFalse(r["formalExcavation"])

    def test_nominal_crossing_and_fern_projection(self):
        r=self.result
        self.assertAlmostEqual(r["proposed"]["minimumNominalRockM"],6.854137931034481)
        self.assertAlmostEqual(r["proposed"]["maxSegmentGrade"],.2188235294117647)
        self.assertEqual(r["proposed"]["dimensionGate"],"PASS")
        self.assertEqual(r["fernPlanSideClearanceM"],15)

    def test_independent_negatives(self):
        controls=self.result["controls"]
        self.assertEqual(controls["tooLowCrest"]["dimensionGate"],"HOLD")
        self.assertTrue(controls["tooLowCrest"]["validGrade"])
        self.assertFalse(controls["tooLowCrest"]["validNominalRock"])
        self.assertEqual(controls["sixMeterFlatTooSteep"]["dimensionGate"],"HOLD")
        self.assertFalse(controls["sixMeterFlatTooSteep"]["validGrade"])
        self.assertTrue(controls["sixMeterFlatTooSteep"]["validNominalRock"])


if __name__=="__main__":
    unittest.main()
