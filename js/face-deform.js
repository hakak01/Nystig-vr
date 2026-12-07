// Face model movement (pure logic, no browser). Display only.
// - Upper/lower lids turn about the left-right axis through their eye centre (weights _lidu/_lidl).
// - The head turn (yaw) fades into the neck (weight _yaw: 1 = head, 0 = chest).
// Patient frame: +Z forward, +Y up, patient's left = +X; eye centres at (±eyeX, 0, 0).
// Lid angles are changes from the model's rest pose in degrees (+ = up); yaw + = head to patient's right.
const RAD = Math.PI / 180;

// out: optional { pos, nrm } arrays to write into (e.g. the mesh's own buffers); the rest pose is copied first.
// index: optional triangle list; with it, normals of moved lid vertices are rebuilt from their triangles
// (turning the old normals leaves the stretched lid crease dark in down gaze).
export function createFaceDeform({ pos: pos0, nrm: nrm0 = null, yawW = null, lidU = null, lidL = null, eyeX, pivot, out = null, index = null }) {
  const pos = Float32Array.from(pos0), nrm = nrm0 ? Float32Array.from(nrm0) : null;
  const n = pos.length / 3;
  const outP = out?.pos ?? Float32Array.from(pos), outN = nrm ? (out?.nrm ?? Float32Array.from(nrm)) : null;
  const lidIdx = [], yawIdx = [];
  for (let i = 0; i < n; i++) {
    if ((lidU && lidU[i]) || (lidL && lidL[i])) lidIdx.push(i);
    else if (yawW && yawW[i]) yawIdx.push(i);
  }
  let lastYaw = 0;
  const groups = index && nrm && lidIdx.length ? lidGroups(pos, index, lidIdx) : null;

  function one(i, yaw, s, a) {
    const k = 3 * i;
    let x = pos[k], y = pos[k + 1], z = pos[k + 2];
    let nx = nrm ? nrm[k] : 0, ny = nrm ? nrm[k + 1] : 0, nz = nrm ? nrm[k + 2] : 0;
    const left = x > 0;
    const ang = (lidU ? lidU[i] * (left ? a.upL : a.upR) : 0) + (lidL ? lidL[i] * (left ? a.loL : a.loR) : 0);
    if (ang) {                                   // turn about the x axis through the eye centre
      const c = Math.cos(ang * RAD), sn = Math.sin(ang * RAD);
      [y, z] = [y * c + z * sn, -y * sn + z * c];
      [ny, nz] = [ny * c + nz * sn, -ny * sn + nz * c];
    }
    const w = yawW ? yawW[i] : 0;
    if (yaw && w) {                              // turn about the vertical axis through the pivot
      const b = -yaw * w * RAD, c = w === 1 ? s.c : Math.cos(b), sn = w === 1 ? s.s : Math.sin(b);
      const dx = x - pivot.x, dz = z - pivot.z;
      x = pivot.x + dx * c + dz * sn; z = pivot.z - dx * sn + dz * c;
      [nx, nz] = [nx * c + nz * sn, -nx * sn + nz * c];
    }
    outP[k] = x; outP[k + 1] = y; outP[k + 2] = z;
    if (outN) { outN[k] = nx; outN[k + 1] = ny; outN[k + 2] = nz; }
  }

  // Returns true if any vertex moved (the caller then re-uploads the buffers).
  function apply({ yaw = 0, upR = 0, upL = 0, loR = 0, loL = 0 } = {}) {
    const a = { upR, upL, loR, loL };
    const s = { c: Math.cos(-yaw * RAD), s: Math.sin(-yaw * RAD) };
    for (const i of lidIdx) one(i, yaw, s, a);
    if (groups) rebuildNormals(groups, outP, outN, index);
    const turned = yaw !== lastYaw;
    if (turned) { for (const i of yawIdx) one(i, yaw, s, a); lastYaw = yaw; }
    return lidIdx.length > 0 || (turned && yawIdx.length > 0);
  }
  return { pos: outP, nrm: outN, apply, count: { lid: lidIdx.length, yaw: yawIdx.length } };
}

// Lid vertices grouped by rest position (copies at texture seams share one normal), each with its triangles.
function lidGroups(pos, index, lidIdx) {
  const key = (i) => `${pos[3 * i]},${pos[3 * i + 1]},${pos[3 * i + 2]}`;
  const byKey = new Map();
  for (const i of lidIdx) if (!byKey.has(key(i))) byKey.set(key(i), { verts: [], tris: [] });
  const of = new Int32Array(pos.length / 3).fill(-1), list = [...byKey.values()];
  const id = new Map([...byKey.keys()].map((k, g) => [k, g]));
  for (let i = 0; i < of.length; i++) {
    const g = id.get(key(i));
    if (g !== undefined) { of[i] = g; list[g].verts.push(i); }
  }
  for (let t = 0; t < index.length; t += 3) {
    for (let c = 0; c < 3; c++) {
      const g = of[index[t + c]];
      if (g >= 0 && list[g].tris.at(-1) !== t) list[g].tris.push(t);
    }
  }
  return list;
}

function rebuildNormals(groups, p, nOut, index) {
  for (const { verts, tris } of groups) {
    let x = 0, y = 0, z = 0;
    for (const t of tris) {                      // area-weighted face normals (counter-clockwise = front)
      const a = 3 * index[t], b = 3 * index[t + 1], c = 3 * index[t + 2];
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
      const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      x += uy * vz - uz * vy; y += uz * vx - ux * vz; z += ux * vy - uy * vx;
    }
    const l = Math.hypot(x, y, z) || 1;
    for (const i of verts) { nOut[3 * i] = x / l; nOut[3 * i + 1] = y / l; nOut[3 * i + 2] = z / l; }
  }
}
