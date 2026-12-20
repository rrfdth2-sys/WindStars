// Shared by the GLB clip baker, live IK and pose inspector. The helper
// is a sibling of the shin. In the half-angle frame, a 50:50 linear
// blend multiplies BOTH sagittal axes by cos(bend/2). Keep that factor
// along the leg so ring order is unchanged. Restore depth preferentially
// behind the hinge where calf and thigh close together.
export function fitKnee(helper, pivot, bend) {
  const half = bend * 0.5;
  const c = Math.cos(half);
  const loss = Math.min(0.49, 1 - c);
  helper.rotation.set(half, 0, 0);
  helper.scale.set(1, c, c + 3 * loss);
  helper.position.copy(pivot);
  helper.position.y -= Math.sin(half) * 0.117 * loss;
  helper.position.z += c * 0.117 * loss;
}
