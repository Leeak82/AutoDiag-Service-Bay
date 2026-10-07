# Original Chrysler-300-proportioned front end + engine bay shell (no logos, no third-party assets).
# Authored in three.js vehicle coords (x right, y up, z forward; front bumper z~2.52) and converted to Blender Z-up.
# Run: blender -b -P blender/c300_front.py -- out.glb
import bpy, bmesh, math, sys
from mathutils import Vector
out = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'c300_front.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
def V(x, y, z): return Vector((x, -z, y))
def mat(name, color, rough, metal, coat=0.0, alpha=1.0, emit=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*color, 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    p.inputs['Coat Weight'].default_value = coat; p.inputs['Coat Roughness'].default_value = 0.05
    if alpha < 1: p.inputs['Alpha'].default_value = alpha; m.blend_method = 'BLEND'
    if emit: p.inputs['Emission Color'].default_value = (*emit, 1); p.inputs['Emission Strength'].default_value = 2.0
    return m
PAINT = mat('paint', (0.022, 0.025, 0.03), 0.28, 0.6, coat=1.0)
BLACK = mat('blackPlastic', (0.012, 0.012, 0.013), 0.55, 0.0)
TEX = mat('texturedPlastic', (0.02, 0.021, 0.022), 0.85, 0.0)
CHROME = mat('chrome', (0.9, 0.9, 0.92), 0.08, 1.0)
METAL = mat('ePaintMetal', (0.05, 0.055, 0.06), 0.5, 0.7)
RUBBER = mat('rubber', (0.008, 0.008, 0.008), 0.9, 0.0)
LENS = mat('lens', (0.85, 0.9, 0.95), 0.02, 0.0, coat=1.0, alpha=0.25)
REFL = mat('reflector', (0.8, 0.82, 0.85), 0.15, 1.0)
LED = mat('led', (1, 1, 1), 0.2, 0.0, emit=(0.9, 0.95, 1.0))
AMBER = mat('amber', (0.9, 0.45, 0.05), 0.2, 0.0)

def grid_obj(name, nu, nv, fn, m, keep=None, subd=2, thick=0.0, parent=None):
    """Surface from fn(u,v)->(x,y,z) three coords; keep(u,v) filters faces; optional solidify."""
    bm = bmesh.new(); vs = [[bm.verts.new(V(*fn(i / nu, j / nv))) for j in range(nv + 1)] for i in range(nu + 1)]
    for i in range(nu):
        for j in range(nv):
            if keep and not keep((i + .5) / nu, (j + .5) / nv): continue
            bm.faces.new((vs[i][j], vs[i + 1][j], vs[i + 1][j + 1], vs[i][j + 1]))
    loose = [v for v in bm.verts if not v.link_faces]; bmesh.ops.delete(bm, geom=loose, context='VERTS')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.materials.append(m)
    if thick: md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = thick; md.offset = -1
    if subd: md = o.modifiers.new('sub', 'SUBSURF'); md.levels = subd; md.render_levels = subd
    if parent: o.parent = parent
    return o
def prim(kind, name, loc, size, m, rot=(0, 0, 0), bevel=0.0, parent=None, **kw):
    if kind == 'box': bpy.ops.mesh.primitive_cube_add(size=1)
    elif kind == 'cyl': bpy.ops.mesh.primitive_cylinder_add(vertices=kw.get('n', 32), radius=0.5, depth=1)
    elif kind == 'sph': bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=0.5)
    o = bpy.context.active_object; o.name = name; o.location = V(*loc); o.scale = (size[0], size[2], size[1]); o.rotation_euler = rot
    o.data.materials.append(m)
    if bevel: md = o.modifiers.new('b', 'BEVEL'); md.width = bevel; md.segments = 3; md.limit_method = 'ANGLE'
    if parent: o.parent = parent
    return o
def lerp(a, b, t): return a + (b - a) * t
def smooth(t): return t * t * (3 - 2 * t)

ZR, ZF = 0.79, 2.50     # windshield base -> bumper face
HW = 0.955              # half width at fenders
AXZ, AXY, AR = 1.52, 0.53, 0.43  # front axle / arch radius

# ---------- HOOD (its own node; origin at hinge so the app can rotate it) ----------
hinge = bpy.data.objects.new('hood300', None); bpy.context.collection.objects.link(hinge); hinge.location = V(0, 1.02, ZR + 0.04)
def hood_y(z, x):  # long flat hood, gentle crown, nose drop
    t = min(1.0, max(0.0, (z - ZR) / (ZF - 0.12 - ZR)))
    return 1.025 - 0.07 * t ** 1.6 - 0.05 * smooth(max(0, (t - 0.82) / 0.18)) - 0.035 * (x / 0.8) ** 2 + 0.012 * math.exp(-((abs(x) - 0.28) / 0.06) ** 2) * (1 - t)
def hood_xy(u, v):
    z = lerp(ZR + 0.04, ZF - 0.1, v); half = lerp(0.80, 0.72, smooth(v)) - 0.06 * smooth(max(0, (v - .85) / .15)); x = lerp(-half, half, u)
    return (x, hood_y(z, x) - 1.02, z - (ZR + 0.04))
h = grid_obj('hoodSkin', 32, 40, hood_xy, PAINT, thick=0.012, parent=hinge)
def inner_xy(u, v):
    x, y, z = hood_xy(lerp(.04, .96, u), lerp(.03, .96, v)); return (x, y - 0.045, z)
hi = grid_obj('hoodInner', 24, 30, inner_xy, METAL, keep=lambda u, v: not (0.18 < u < 0.82 and 0.15 < v < 0.85 and (int(u * 24) % 6 != 0) and (int(v * 30) % 7 != 0)), subd=1, thick=0.01, parent=hinge)
prim('box', 'hoodInsulator', (0, -0.04, 0.75), (1.1, 0.012, 1.0), TEX, bevel=0.02, parent=hinge)

# ---------- SHELL ----------
shell = bpy.data.objects.new('shell300', None); bpy.context.collection.objects.link(shell)
# Front fenders: side sheet with tumblehome, shoulder line and wheel-arch cutout.
for s in (-1, 1):
    def fen(u, v, s=s):
        z = lerp(ZR - 0.02, ZF - 0.16, u); y = lerp(0.36, 1.0, v)
        shoulder = 0.96 - 0.06 * u
        y = min(y, hood_y(z, 0.82) - 0.005) if v > 0.97 else min(y, shoulder + (hood_y(z, .82) - shoulder) * max(0, (v - .9) / .1))
        bulge = 0.02 * math.sin(math.pi * min(1, max(0, (y - 0.4) / 0.55)))
        tuck = 0.07 * max(0, (y - 0.85) / 0.17) ** 2 + 0.05 * smooth(max(0, (u - 0.8) / 0.2))
        return (s * (HW + bulge - tuck), y, z)
    def keep(u, v):
        z = lerp(ZR - 0.02, ZF - 0.16, u); y = lerp(0.36, 1.0, v); return math.hypot(z - AXZ, y - AXY) > AR + 0.005
    grid_obj(f'fender{"L" if s < 0 else "R"}', 56, 30, fen, PAINT, keep=keep, subd=2, thick=0.01).parent = shell
    # arch lip flare + black liner
    bpy.ops.mesh.primitive_torus_add(major_radius=AR + 0.012, minor_radius=0.014, major_segments=64, minor_segments=8)
    t = bpy.context.active_object; t.name = 'archLip'; t.location = V(s * (HW + 0.004), AXY, AXZ); t.rotation_euler = (0, math.pi / 2, 0); t.data.materials.append(PAINT); t.parent = shell
    bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=False, segments=48, radius=AR - 0.01)
    me = bpy.data.meshes.new('liner'); bm.to_mesh(me); bm.free()
    li = bpy.data.objects.new('liner', me); bpy.context.collection.objects.link(li); li.data.materials.append(TEX)
    md = li.modifiers.new('sc', 'SCREW'); md.angle = 0; md.screw_offset = 0.32; md.steps = 4; md.render_steps = 4
    li.location = V(s * (HW - 0.33), AXY, AXZ); li.rotation_euler = (0, math.pi / 2, 0); li.parent = shell
# Fascia / bumper cover: wraps around corners; grille + lower intake openings cut out.
def fas(u, v):
    a = lerp(-1, 1, u); y = lerp(0.2, 0.93, v)
    x = a * (HW - 0.01) * (1 - 0.06 * (1 - v) ** 2)
    wrap = smooth(max(0, (abs(a) - 0.72) / 0.28))
    zf = ZF - 0.03 * a * a - 0.04 * (v - 0.55) ** 2 * 4 - 0.05 * max(0, v - 0.85) / 0.15
    z = zf - wrap * 0.36
    return (x * (1 - 0.02 * wrap), y, z)
def fas_keep(u, v):
    a = lerp(-1, 1, u); y = lerp(0.2, 0.93, v)
    grille = abs(a) < 0.46 and 0.52 < y < 0.86
    lower = abs(a) < 0.58 and 0.27 < y < 0.40
    lamp = 0.5 < abs(a) < 0.92 and y > 0.74
    fog = 0.66 < abs(a) < 0.8 and 0.3 < y < 0.42
    return not (grille or lower or lamp or fog)
grid_obj('fascia', 72, 40, fas, PAINT, keep=fas_keep, subd=1, thick=0.012).parent = shell
# Signature tall grille: rounded chrome surround + black egg-crate.
def ring(name, w, hgt, r, depth, m, loc, tube=0.016):
    bpy.ops.curve.primitive_bezier_curve_add(); c = bpy.context.active_object; c.name = name
    sp = c.data.splines[0]; c.data.splines.remove(sp); sp = c.data.splines.new('POLY')
    pts = []
    for k in range(4):
        cx, cy = (w / 2 - r) * (1 if k in (0, 3) else -1), (hgt / 2 - r) * (1 if k in (0, 1) else -1)
        for q in range(9):
            ang = math.pi / 2 * k + math.pi / 2 * q / 8; pts.append((cx + r * math.cos(ang), cy + r * math.sin(ang)))
    sp.points.add(len(pts) - 1)
    for p, (x, y) in zip(sp.points, pts): p.co = (x, 0, y, 1)
    sp.use_cyclic_u = True; c.data.dimensions = '3D'; c.data.bevel_depth = tube; c.data.bevel_resolution = 3
    c.location = V(*loc); c.data.materials.append(m); c.parent = shell
    bpy.ops.object.convert(target='MESH'); return bpy.context.active_object
GZ = ZF - 0.03
ring('grilleSurround', 0.92, 0.36, 0.07, 0, CHROME, (0, 0.69, GZ + 0.012), tube=0.02)
prim('box', 'grilleBack', (0, 0.69, GZ - 0.06), (0.9, 0.34, 0.01), BLACK)
for i in range(-10, 11):
    prim('box', 'gV', (i * 0.042, 0.69, GZ - 0.02), (0.008, 0.33, 0.07), TEX).parent = shell
for j in range(-3, 4):
    prim('box', 'gH', (0, 0.69 + j * 0.045, GZ - 0.02), (0.88, 0.006, 0.07), TEX).parent = shell
prim('box', 'grilleBar', (0, 0.69, GZ + 0.006), (0.86, 0.02, 0.02), CHROME, bevel=0.006).parent = shell
# Lower intake
prim('box', 'lowerIntake', (0, 0.335, ZF - 0.11), (1.08, 0.12, 0.05), TEX, bevel=0.02).parent = shell
for i in range(-6, 7): prim('box', 'liS', (i * 0.08, 0.335, ZF - 0.085), (0.01, 0.11, 0.03), BLACK).parent = shell
prim('box', 'splitter', (0, 0.215, ZF - 0.1), (1.5, 0.025, 0.12), TEX, bevel=0.01).parent = shell
# Headlamps: long swept housings with projector + reflector + LED strip
for s in (-1, 1):
    hx = s * 0.68
    hz = ZF - 0.06 - 0.06 * abs(hx) ** 2
    housing = prim('box', 'headlampHousing', (hx, 0.82, hz - 0.08), (0.42, 0.13, 0.2), BLACK, rot=(0, 0, s * 0.22), bevel=0.04); housing.parent = shell
    lens = prim('sph', 'headlampLens', (hx, 0.82, hz - 0.01), (0.44, 0.15, 0.1), LENS, rot=(0, 0, s * 0.22)); lens.parent = shell
    for k, off in enumerate((-0.09, 0.09)):
        r = prim('sph', 'reflector', (hx + s * off, 0.82, hz - 0.03), (0.13, 0.1, 0.05), REFL); r.parent = shell
    prim('sph', 'projector', (hx - s * 0.09, 0.82, hz + 0.005), (0.07, 0.07, 0.05), CHROME).parent = shell
    prim('box', 'ledStrip', (hx + s * 0.04, 0.765, hz - 0.005), (0.3, 0.008, 0.008), LED, rot=(0, 0, s * 0.2)).parent = shell
    prim('box', 'amber', (hx + s * 0.18, 0.8, hz - 0.06), (0.05, 0.05, 0.01), AMBER, rot=(0, s * 0.9, 0)).parent = shell
    prim('cyl', 'fogLamp', (s * 0.73, 0.36, ZF - 0.14), (0.08, 0.02, 0.08), LENS, rot=(math.pi / 2, 0, 0)).parent = shell
# ---------- ENGINE BAY SHELL ----------
BF, BR = ZF - 0.32, ZR + 0.06
for s in (-1, 1):
    # inner fender apron: vertical inner wall + upper rail, curved over wheel
    def apron(u, v, s=s):
        z = lerp(BR, BF, u); y = lerp(0.42, 0.97, v)
        return (s * (0.72 + 0.06 * v - 0.05 * math.exp(-((z - AXZ) / 0.25) ** 2) * (1 - v)), y, z)
    grid_obj('apron', 30, 12, apron, METAL, subd=1, thick=0.008).parent = shell
    prim('box', 'upperRail', (s * 0.8, 0.96, (BR + BF) / 2), (0.1, 0.05, BF - BR), METAL, bevel=0.012).parent = shell
    # strut tower: domed cylinder with 3 stud bolts
    tz = BR + 0.45
    prim('cyl', 'strutTower', (s * 0.66, 0.84, tz), (0.26, 0.24, 0.26), METAL, n=40, bevel=0.03).parent = shell
    prim('cyl', 'strutCap', (s * 0.66, 0.965, tz), (0.13, 0.02, 0.13), RUBBER, n=32, bevel=0.005).parent = shell
    for k in range(3):
        a = k * 2 * math.pi / 3
        prim('cyl', 'stud', (s * 0.66 + 0.09 * math.cos(a), 0.975, tz + 0.09 * math.sin(a)), (0.016, 0.03, 0.016), CHROME, n=12).parent = shell
# radiator support: upper tie bar + verticals + latch + core
prim('box', 'radSupportUpper', (0, 0.9, BF + 0.04), (1.42, 0.06, 0.1), METAL, bevel=0.015).parent = shell
prim('box', 'radCover', (0, 0.94, BF + 0.02), (1.3, 0.012, 0.2), TEX, bevel=0.005).parent = shell
for s in (-1, 1): prim('box', 'radSupportV', (s * 0.62, 0.62, BF + 0.04), (0.08, 0.6, 0.08), METAL, bevel=0.01).parent = shell
prim('box', 'radiatorCore', (0, 0.62, BF - 0.0), (1.12, 0.5, 0.04), BLACK).parent = shell
prim('box', 'hoodLatch', (0, 0.93, BF + 0.05), (0.1, 0.05, 0.05), METAL, bevel=0.005).parent = shell
# cowl / plenum panel with vent slots + wiper pivots
prim('box', 'cowlPanel', (0, 1.0, ZR + 0.02), (1.72, 0.03, 0.2), TEX, rot=(0.18, 0, 0), bevel=0.012).parent = shell
for i in range(-14, 15): prim('box', 'cowlSlot', (i * 0.05, 1.018, ZR + 0.04), (0.012, 0.005, 0.1), BLACK).parent = shell
for s in (-0.45, 0.25): prim('cyl', 'wiperPivot', (s, 1.03, ZR + 0.0), (0.04, 0.03, 0.04), BLACK).parent = shell
prim('box', 'firewall', (0, 0.72, ZR + 0.04), (1.44, 0.5, 0.03), METAL, bevel=0.01).parent = shell
# hood seal along cowl
prim('cyl', 'hoodSeal', (0, 1.0, ZR + 0.1), (0.02, 1.6, 0.02), RUBBER, rot=(0, math.pi / 2, 0), n=10).parent = shell

for o in bpy.data.objects:
    if o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True
        if not any(m.type == 'BEVEL' for m in o.modifiers) or True:
            md = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); md.keep_sharp = True
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True, export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=6, export_yup=True)
print('EXPORTED', out)
