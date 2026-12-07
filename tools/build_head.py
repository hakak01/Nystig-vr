# Builds assets/head/head.glb from MakeHuman CC0 assets with MPFB in Blender (bpy).
# Not part of the app (no build step for the app); run by hand, see tools/README.md.
# Run: python build_head.py <out.glb> <mpfb rig dir>
# Blender frame here: character faces -Y, left = +X, up = +Z. glTF export turns this into
# the app frame (faces +Z, left = +X, up = +Y); the eye midpoint becomes the origin.
import bpy, addon_utils, bmesh, sys, json, math
import mathutils
from mathutils import Vector
from mathutils.bvhtree import BVHTree

OUT, RIGDIR = sys.argv[-2], sys.argv[-1]
MPFB = 'bl_ext.user_default.mpfb'
bpy.ops.wm.read_factory_settings(use_empty=True)
addon_utils.enable(MPFB, default_set=True)
from bl_ext.user_default.mpfb.services.humanservice import HumanService

# ---- App numbers (SPEC 8 via js/anatomy.js, js/lids.js, js/lid-mesh.js) ----
IPD = 0.063                                  # Dodgson 2004
LID_R = 0.012 + 0.00135                      # lid sphere, lid-mesh.js
MRD1, FISS = 0.00415, 0.0106                 # Eze 2013
UP_T = math.degrees(math.asin(MRD1 / LID_R))             # upper margin elevation at rest
LO_T = -math.degrees(math.asin((FISS - MRD1) / LID_R))   # lower margin elevation (fixed)
CORNEA_CLEAR = 0.0132                        # upper lid back edge stays outside the corneal apex (13.1 mm)

# ---- 1. MakeHuman character: middle-aged man (MH age 0.69 ~ 50 years) ----
info = HumanService._create_default_human_info_dict()
info['phenotype'].update({'gender': 1.0, 'age': 0.69, 'muscle': 0.5, 'weight': 0.55,
                          'race': {'asian': 0.0, 'caucasian': 1.0, 'african': 0.0}})
info['targets'] = [{'target': s + 'eye-trans-out', 'value': 0.467} for s in ('r-', 'l-')]  # IPD -> 63 mm
info.update({'eyes': 'high-poly.mhclo', 'eyebrows': 'eyebrow001.mhclo', 'eyelashes': 'eyelashes02.mhclo',
             'hair': 'short02.mhclo', 'clothes': ['male_casualsuit01.mhclo'],
             'skin_mhmat': 'middleage_caucasian_male.mhmat', 'skin_material_type': 'GAMEENGINE',
             'clothes_material_type': 'MAKESKIN'})
st = HumanService.get_default_deserialization_settings()
st.update({'mask_helpers': False, 'subdiv_levels': 0, 'feet_on_ground': False, 'scale': 0.1})
base = HumanService.deserialize_from_dict(info, st)

# ---- 2. Head-turn weight from the default rig: head = 1, neck 0.75 / 0.5 / 0.25 (display choice) ----
rig = json.load(open(RIGDIR + '/rig.default.json'))
W = json.load(open(RIGDIR + '/weights.default.json'))['weights']
def under_head(b):
    while b:
        if b == 'head': return True
        b = rig.get(b, {}).get('parent')
    return False
NECK = {'neck01': 0.25, 'neck02': 0.5, 'neck03': 0.75}
n = len(base.data.vertices)
yaw = [0.0] * n
for bone, lst in W.items():
    f = 1.0 if under_head(bone) else NECK.get(bone, 0.0)
    for vi, w in lst:
        if vi < n: yaw[vi] += w * f
dele = [0.0] * n                              # body under the shirt (MPFB's mask group)
for m in base.modifiers:
    if m.type == 'MASK':
        g = base.vertex_groups[m.vertex_group].index
        for v in base.data.vertices:
            if any(ge.group == g and ge.weight > 0.5 for ge in v.groups): dele[v.index] = 1.0
        m.show_viewport = False
for name, vals in (('_YAW', [min(1.0, y) for y in yaw]), ('_IDX', [float(i) for i in range(n)]), ('_DEL', dele)):
    base.data.attributes.new(name, 'FLOAT', 'POINT').data.foreach_set('value', vals)

# ---- 3. Plain meshes (shape keys and modifiers applied) ----
dg = bpy.context.evaluated_depsgraph_get()
objs = [o for o in bpy.data.objects if o.type == 'MESH']
plain = {}
for o in objs:
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    me.transform(o.matrix_world)
    p = bpy.data.objects.new(o.name.replace('Human.', '').replace('Human', 'skin'), me)
    bpy.context.scene.collection.objects.link(p)
    plain[p.name] = p
for o in list(bpy.data.objects):
    if o.name not in plain: bpy.data.objects.remove(o)
body, eyes = plain['skin'], plain['high-poly']

# Eye centres = MakeHuman eye joint cubes (base-mesh vertices 13606-13621).
idx = body.data.attributes['_IDX'].data
J = {'L': range(13606, 13614), 'R': range(13614, 13622)}
cs = {}
for side in J:
    jc = [body.data.vertices[i].co for i in range(len(idx)) if int(round(idx[i].value)) in J[side]]
    cs[side] = sum(jc, Vector()) / len(jc)
mid = (cs['R'] + cs['L']) / 2
print('IPD', round((cs['L'] - cs['R']).length * 1000, 2), 'mm')
bpy.data.objects.remove(eyes)

bm = bmesh.new(); bm.from_mesh(body.data)
li, ld = bm.verts.layers.float['_IDX'], bm.verts.layers.float['_DEL']
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v[li] > 13379.5 or v[ld] > 0.5], context='VERTS')
bm.to_mesh(body.data); bm.free()
for o in bpy.data.objects:
    for nm in ('_IDX', '_DEL'):
        a = o.data.attributes.get(nm)
        if a: o.data.attributes.remove(a)

# ---- 4. Lid margins on the pupil line: (elevation deg, radius m) of the lowest upper-lid / highest lower-lid point ----
def margins(c):
    bm = bmesh.new(); bm.from_mesh(body.data); tree = BVHTree.FromBMesh(bm); bm.free()
    prof = []
    for i in range(-120, 121):
        dz = i / 10000.0
        hit = tree.ray_cast(Vector((c.x, c.y - 0.06, c.z + dz)), Vector((0, 1, 0)))
        prof.append((dz, None if hit[0] is None else c.y - hit[0].y))
    opn = [i for i, (dz, f) in enumerate(prof) if f is not None and f < 0]
    el = lambda p: (math.degrees(math.atan2(p[0], p[1])), math.hypot(p[0], p[1]))
    return el(prof[opn[-1] + 1]), el(prof[opn[0] - 1])

def sph(d, side):
    """elevation, azimuth (deg, + = temporal), radius of offset d from an eye centre."""
    fwd, lat = -d.y, d.x * (1 if side == 'L' else -1)
    return math.degrees(math.atan2(d.z, math.hypot(fwd, lat))), math.degrees(math.atan2(lat, fwd)), d.length

def ramp(x, a, b):                             # 1 at a, 0 at b, smooth
    t = min(1.0, max(0.0, (x - a) / (b - a))); return 1 - t * t * (3 - 2 * t)

# ---- 5. Fit the orbit to our smaller eye: radial pull toward each eye centre ----
A, B = 0.018, 0.032
AZ0, AZ1 = 30, 75                             # lid weight full within AZ0 deg of straight ahead, 0 beyond AZ1
for side, c in cs.items():
    (ue, ur), _ = margins(c)
    k = LID_R / ur
    for o in bpy.data.objects:
        for v in o.data.vertices:
            d = v.co - c; r = d.length
            if 1e-9 < r < B: v.co = c + d * (1 - ramp(r, A, B) * (1 - k))

# ---- 6. Lid weights by zone (display choice): each lid moves as one piece near the margin ----
#   elevation: full from the lid split to margin+10 deg, fading to 0 at margin+60 (upper) / margin-50 (lower)
#   azimuth: full within 30 deg of straight ahead, 0 beyond 75 deg (canthi stay put); radius: 0 beyond 24 mm
for o in bpy.data.objects:
    for nm in ('_LIDU', '_LIDL'): o.data.attributes.new(nm, 'FLOAT', 'POINT')
M = {}
for side, c in cs.items():
    (ue, ur), (le, lr) = margins(c)
    M[side] = (ue, le)
    split = (ue + le) / 2
    bm = bmesh.new(); bm.from_mesh(body.data); tree = BVHTree.FromBMesh(bm); bm.free()
    for o in bpy.data.objects:
        if 'eyebrow' in o.name or 'short' in o.name or 'suit' in o.name: continue
        wu, wl = o.data.attributes['_LIDU'].data, o.data.attributes['_LIDL'].data
        for v in o.data.vertices:
            d = v.co - c
            el, az, r = sph(d, side)
            if r > 0.03 or r < 1e-9 or -d.y < -0.004: continue
            # Radius of the outer skin in this direction, so skin and the layers under it get the same weight.
            hit = tree.ray_cast(c + d.normalized() * 0.035, -d.normalized())
            rs = 0.035 - hit[3] if hit[0] is not None else r
            g = ramp(abs(az), AZ0, AZ1) * ramp(max(r, rs), 0.017, 0.024)
            if el >= split: wu[v.index].value = max(wu[v.index].value, g * ramp(el, ue + 10, ue + 60))
            else: wl[v.index].value = max(wl[v.index].value, g * ramp(-el, -le + 10, -le + 50))
    print('MARGINS', side, 'upper', round(ue, 2), 'lower', round(le, 2))

# Each lash strip moves as one piece with its lid.
lash = next(o for o in bpy.data.objects if 'eyelash' in o.name)
bm = bmesh.new(); bm.from_mesh(lash.data); seen = set(); STRIPS = []
wu, wl = lash.data.attributes['_LIDU'].data, lash.data.attributes['_LIDL'].data
for v0 in bm.verts:
    if v0.index in seen: continue
    isl, stack = [], [v0]
    while stack:
        v = stack.pop()
        if v.index in seen: continue
        seen.add(v.index); isl.append(v.index); stack.extend(e.other_vert(v) for e in v.link_edges)
    cen = sum((lash.data.vertices[i].co for i in isl), Vector()) / len(isl)
    side = min(cs, key=lambda k: (cs[k] - cen).length); c = cs[side]
    up = cen.z > c.z - 0.001
    for i in isl: wu[i].value, wl[i].value = (1.0, 0.0) if up else (0.0, 1.0)
    root = min(isl, key=lambda i: (lash.data.vertices[i].co - c).length)
    STRIPS.append((side, up, isl, root))
bm.free()

# Shorter lashes (display choice for a middle-aged man): pull each lash tip toward its root on the lid.
bm = bmesh.new(); bm.from_mesh(body.data); tree = BVHTree.FromBMesh(bm); bm.free()
dist = [tree.find_nearest(v.co)[3] for v in lash.data.vertices]
roots = [i for i, dd in enumerate(dist) if dd < 0.0004]
kr = mathutils.kdtree.KDTree(len(roots))
for i in roots: kr.insert(lash.data.vertices[i].co, i)
kr.balance()
for v in lash.data.vertices:
    if dist[v.index] >= 0.0004:
        p0 = kr.find(v.co)[0]
        v.co = p0 + (v.co - p0) * 0.6
print('LASH roots', len(roots), 'of', len(lash.data.vertices))

# ---- 7. Rest pose: rotate lids to the app's rest angles, then keep the upper lid clear of the cornea ----
def rotate_lids(c, du, dl):
    for o in bpy.data.objects:
        wu, wl = o.data.attributes['_LIDU'].data, o.data.attributes['_LIDL'].data
        for v in o.data.vertices:
            if (v.co - c).length > 0.025: continue
            ang = du * wu[v.index].value + dl * wl[v.index].value
            if ang: v.co = c + mathutils.Matrix.Rotation(math.radians(-ang), 3, 'X') @ (v.co - c)
def unrotate_lashes(side, du, dl):
    # Lashes keep their direction at rest: turn each strip back about its root after the lid turn.
    for sd, up, isl, root in STRIPS:
        if sd != side: continue
        a = math.radians(du if up else dl)
        p0 = lash.data.vertices[root].co.copy()
        R = mathutils.Matrix.Rotation(a, 3, 'X')
        for i in isl: lash.data.vertices[i].co = p0 + R @ (lash.data.vertices[i].co - p0)
for side, c in cs.items():
    ue, le = M[side]
    rotate_lids(c, UP_T - ue, LO_T - le)
    unrotate_lashes(side, UP_T - ue, LO_T - le)
    wu = body.data.attributes['_LIDU'].data
    rs = [(v.co - c).length for v in body.data.vertices if wu[v.index].value > 0.99 and -(v.co - c).y > 0.5 * (v.co - c).length]
    dl = max(0.0, CORNEA_CLEAR - min(rs))
    for o in bpy.data.objects:
        w = o.data.attributes['_LIDU'].data
        for v in o.data.vertices:
            d = v.co - c; r = d.length
            if w[v.index].value and 1e-9 < r < 0.025: v.co = c + d * ((r + w[v.index].value * dl) / r)
    (ue2, _), (le2, _) = margins(c)
    rotate_lids(c, UP_T - ue2, LO_T - le2)             # small final correction after the push
    unrotate_lashes(side, UP_T - ue2, LO_T - le2)
    (ue2, ur2), (le2, lr2) = margins(c)
    print('REST', side, 'upper', round(ue2, 2), 'deg r', round(ur2 * 1000, 2), 'lower', round(le2, 2),
          'deg; push', round(dl * 1000, 2), 'mm; targets', round(UP_T, 2), round(LO_T, 2))

# Copy head-turn weight to the extra meshes from the nearest skin vertex.
kd = mathutils.kdtree.KDTree(len(body.data.vertices))
for v in body.data.vertices: kd.insert(v.co, v.index)
kd.balance()
src = body.data.attributes['_YAW'].data
for o in bpy.data.objects:
    if o == body: continue
    a = o.data.attributes.get('_YAW') or o.data.attributes.new('_YAW', 'FLOAT', 'POINT')
    a.data.foreach_set('value', [src[kd.find(v.co)[1]].value for v in o.data.vertices])

# ---- 8. Cut below the upper chest, drop unused parts, move the eye midpoint to the origin ----
CUT = mid.z - 0.30
for o in list(bpy.data.objects):
    if any(s in o.name for s in ('tongue', 'teeth')): bpy.data.objects.remove(o); continue
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < CUT], context='VERTS')
    bm.to_mesh(o.data); bm.free()
    if not o.data.vertices: bpy.data.objects.remove(o); continue
    o.data.transform(mathutils.Matrix.Translation(-mid))
# Ear canals (for the head-turn axis, SPEC 8 Medendorp 1998): the deepest point of each concha,
# i.e. the most medial skin vertex inside the ear outline. App frame: forward = -y here.
EAR = {}
for sgn, side in ((1, 'L'), (-1, 'R')):
    hv = [v.co for v in body.data.vertices if -0.07 < v.co.z < 0.03 and v.co.y > 0.0]
    xmax = max(v.x * sgn for v in hv)
    ear = [v for v in hv if v.x * sgn > xmax - 0.016]
    y0, y1 = min(v.y for v in ear), max(v.y for v in ear); z0, z1 = min(v.z for v in ear), max(v.z for v in ear)
    core = [v for v in ear if y0 + 0.3 * (y1 - y0) < v.y < y0 + 0.7 * (y1 - y0) and z0 + 0.25 * (z1 - z0) < v.z < z0 + 0.6 * (z1 - z0)]
    deep = min(core, key=lambda v: v.x * sgn)
    EAR[side] = deep.copy()
    print('EAR', side, 'bbox y', round(y0, 4), round(y1, 4), 'z', round(z0, 4), round(z1, 4), 'canal', [round(c, 4) for c in deep])
em = (EAR['L'] + EAR['R']) / 2
body['earMid'] = [0.0, em.z, -em.y]            # app frame (x, y up, z forward)
body['lidRest'] = [UP_T, LO_T]
tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects}
print('TRIS', tris, 'TOTAL', sum(tris.values()))
# Skin and shirt are opaque: cut the alpha link so the export marks them OPAQUE and can use JPEG.
for o in bpy.data.objects:
    if o.name not in ('skin', 'male_casualsuit01'): continue
    for slot in o.material_slots:
        nt = slot.material.node_tree
        for node in nt.nodes:
            if node.type == 'BSDF_PRINCIPLED':
                for l in list(node.inputs['Alpha'].links): nt.links.remove(l)
                node.inputs['Alpha'].default_value = 1.0

# ---- 9. Smaller textures: skin 2048 JPEG; shirt 1024 JPEG; hair 1024 PNG (needs alpha); normal maps 512 ----
import os, tempfile
tmp = tempfile.mkdtemp()                       # resized textures (embedded in the GLB, not kept)
for img in list(bpy.data.images):
    if not img.has_data and img.source != 'FILE': continue
    nm = img.name.lower(); w, h = img.size
    if 'normal' in nm: size, fmt = 512, 'PNG'
    elif 'skinned' in nm or 'skin' in nm: size, fmt = 2048, 'JPEG'
    elif 'suit' in nm: size, fmt = 1024, 'JPEG'
    elif 'short' in nm: size, fmt = 1024, 'PNG'
    else: continue
    if max(w, h) > size: img.scale(size, size)
    path = os.path.join(tmp, nm.replace('.png', '') + ('.jpg' if fmt == 'JPEG' else '.png'))
    img.filepath_raw = path; img.file_format = fmt
    bpy.context.scene.render.image_settings.quality = 85
    img.save(filepath=path, quality=85) if fmt == 'JPEG' else img.save(filepath=path)
    img.filepath = path; img.reload()
    print('TEX', nm, (w, h), '->', img.size[:], fmt, os.path.getsize(path))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_attributes=True, export_extras=True, export_yup=True,
                          export_image_format='JPEG', export_jpeg_quality=85)  # alpha images stay PNG
