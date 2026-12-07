# tools/

Not part of the app (the app has no build step). Used by hand to rebuild `assets/head/head.glb`.

## build_head.py — the patient's face (MakeHuman, CC0)

What it does: builds a middle-aged man with MPFB (MakeHuman for Blender), widens the eyes to IPD 63 mm,
fits the eye sockets and lids to our own eyeballs (lid rest angles from `js/lids.js` = SPEC §8),
adds per-vertex weights (`_YAW` head turn, `_LIDU` / `_LIDL` lids), finds the ear canals (head-turn axis),
cuts below the upper chest, shrinks the textures and exports a GLB with the eye midpoint at the origin.

Steps (Linux, Python 3.13; needs ~1 GB of downloads):
1. `python3 -m venv venv && venv/bin/pip install bpy` (Blender 5.3 as a Python module).
2. Download MPFB: `https://files.makehumancommunity.org/plugins/mpfb2-latest.zip` and install it once:
   `venv/bin/python -c "import bpy; bpy.ops.extensions.package_install_files(filepath='mpfb2-latest.zip', repo='user_default', enable_on_install=True); bpy.ops.wm.save_userpref()"`
3. Download the CC0 asset pack `makehuman_system_assets_cc0.zip` (files.makehumancommunity.org/asset_packs/makehuman_system_assets/),
   unzip, and copy its `skins eyebrows eyelashes eyes hair clothes` folders into
   `~/.config/blender/5.3/extensions/.user/user_default/mpfb/data/`.
4. `venv/bin/python -I tools/build_head.py assets/head/head.glb <unzipped mpfb>/mpfb/data/rigs/standard`
   The log prints the lid rest angles (should equal the targets), the ear canals and the triangle count.
