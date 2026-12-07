// Eye angle convention (degrees), Fick order: horizontal, then vertical, then torsion.
//   h > 0  = eye turned to the PATIENT'S right
//   v > 0  = eye turned up
//   t > 0  = top of the iris rotates toward the PATIENT'S right ear
// Patient frame: patient faces +Z, +Y is up, patient's right is -X.
// No three.js here, so Node tests can use it directly.

const RAD = Math.PI / 180;

// Angles -> three.js Euler (radians). Use with rotation order 'YXZ'.
export function anglesToEuler(h, v, t) {
  return { x: -v * RAD, y: -h * RAD, z: t * RAD };
}

// Direction from the eye centre to a target (patient frame) -> Fick angles.
export function fickAnglesTo(dx, dy, dz) {
  return {
    h: Math.atan2(-dx, dz) / RAD,
    v: Math.atan2(dy, Math.hypot(dx, dz)) / RAD,
  };
}
