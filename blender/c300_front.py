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
    if emit: p.inputs['Emission Color'].default_value = (*emit, 1); p.inputs['Emission Strength'].default_value = 6.0
    return m
PAINT = mat('paint', (0.022, 0.025, 0.03), 0.28, 0.6, coat=1.0)
BLACK = mat('blackPlastic', (0.012, 0.012, 0.013), 0.55, 0.0)
TEX = mat('texturedPlastic', (0.02, 0.021, 0.022), 0.85, 0.0)
CHROME = mat('chrome', (0.9, 0.9, 0.92), 0.08, 1.0)
APRON = mat('innerFenderPaint', (0.24, 0.25, 0.26), 0.4, 0.55, coat=0.4)
METAL = mat('ePaintMetal', (0.13, 0.135, 0.14), 0.45, 0.7)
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


HOOD_HALF = 0.80
def ytop(z):
    """Top surface height along the car: raked hood, cowl, belt, rear deck."""
    if z > 0.79: t = (z - 0.79) / (ZF - 0.79); return 1.0 - 0.05 * t - 0.06 * smooth(max(0, (t - 0.9) / 0.1))
    if z > -1.75: return 1.0 + 0.04 * (0.79 - z) / 2.54
    t = (-1.75 - z) / 0.75; return 1.04 - 0.03 * t - 0.12 * smooth(max(0, (t - 0.7) / 0.3))
def ybot(z):
    return 0.22 + 0.04 * smooth(max(0, (z - 2.2) / 0.3)) + 0.1 * smooth(max(0, (-2.2 - z) / 0.32))
def wscale(z):
    return 1 - 0.035 * smooth(max(0, (z - 2.1) / 0.42)) ** 2 - 0.06 * smooth(max(0, (-2.0 - z) / 0.52)) ** 1.5
def body_sec(a, z):
    """Closed section; a in [0,1): 0..0.2 top, 0.2..0.45 right side, 0.45..0.55 floor, 0.55..0.8 left side, 0.8..1 top."""
    yt, yb, ws = ytop(z), ybot(z), wscale(z)
    def side(t):  # t 0 top -> 1 bottom
        y = lerp(yt, yb, t)
        if y > 0.78: hw = 0.952 - 0.075 * ((y - 0.78) / max(0.05, yt - 0.78)) ** 2
        else: hw = 0.952 - 0.05 * ((0.78 - y) / 0.56) ** 2
        hw += 0.006 * math.exp(-((y - 0.82) / 0.025) ** 2)  # shoulder crease
        return hw * ws, y
    if a < 0.2 or a >= 0.8:
        u = (a if a < 0.2 else a - 1) / 0.2  # -1..1
        x = u * 0.877 * ws; return (x, yt + 0.018 * (1 - u * u), z)
    if a < 0.45: x, y = side((a - 0.2) / 0.25); return (x, y, z)
    if a < 0.55: u = (a - 0.45) / 0.1; return (lerp(0.9, -0.9, u) * ws, yb, z)
    x, y = side(1 - (a - 0.55) / 0.25); return (-x, y, z)
AXLES = [(1.52, 0.51), (-1.53, 0.51)]; AR = 0.415
NU, NV = 64, 110
bm = bmesh.new(); zs = [lerp(-2.52, 2.52, j / NV) for j in range(NV + 1)]
grid = [[bm.verts.new(V(*body_sec(i / NU, z))) for i in range(NU)] for z in zs]
for j in range(NV):
    for i in range(NU):
        i2 = (i + 1) % NU; ac = (i + 0.5) / NU; zc = (zs[j] + zs[j + 1]) / 2
        x, y, _ = body_sec(ac, zc)
        if 0.2 <= ac < 0.45 or 0.55 <= ac < 0.8:
            if any(math.hypot(zc - az, y - ay) < AR + 0.02 for az, ay in AXLES): continue
        if (ac < 0.2 or ac >= 0.8):
            if 0.79 < zc < ZF - 0.08 and abs(x) < HOOD_HALF: continue      # hood opening
            if -1.76 < zc < 0.79 and abs(x) < 0.84: continue               # cabin opening (greenhouse sits here)
        f = bm.faces.new((grid[j][i], grid[j][i2], grid[j + 1][i2], grid[j + 1][i]))
        f.material_index = 1 if 0.45 <= ac < 0.55 else 0
for ring_ in (grid[0], grid[-1]): bm.faces.new(ring_ if ring_ is grid[0] else list(reversed(ring_)))
loose = [v for v in bm.verts if not v.link_faces]; bmesh.ops.delete(bm, geom=loose, context='VERTS')
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
me = bpy.data.meshes.new('body'); bm.to_mesh(me); bm.free()
body = bpy.data.objects.new('body300', me); bpy.context.collection.objects.link(body); me.materials.append(PAINT); me.materials.append(BLACK)
md = body.modifiers.new('s', 'SOLIDIFY'); md.thickness = 0.012; md.offset = -1
md = body.modifiers.new('sub', 'SUBSURF'); md.levels = 2; md.render_levels = 2
shell = bpy.data.objects.new('shell300', None); bpy.context.collection.objects.link(shell); body.parent = shell
# ---------- GREENHOUSE: small side glass, thick C-pillar, fastback backlight ----------
ZW, ZRF, ZRR, ZBL = 0.78, 0.02, -0.82, -1.74
def yroof(z):
    if z > ZRF: return lerp(1.47, ytop(ZW) + 0.02, smooth((z - ZRF) / (ZW - ZRF)) ** 0.8)
    if z > ZRR: return 1.47 - 0.03 * ((ZRF - z) / (ZRF - ZRR)) ** 2
    t = (ZRR - z) / (ZRR - ZBL); return lerp(1.44, ytop(ZBL) + 0.02, t ** 1.35)
def gh(u, v):
    z = lerp(ZBL, ZW, v); yb = ytop(z) + 0.01; yr = max(yb + 0.001, yroof(z)); a = lerp(-1, 1, u)
    wb, wr = 0.875, 0.66
    if abs(a) > 0.55:
        t = (abs(a) - 0.55) / 0.45; return (math.copysign(lerp(wr, wb, t) + 0.015 * math.sin(math.pi * t), a), lerp(yr, yb, t), z)
    w = a / 0.55; return (w * wr, yr + 0.03 * (1 - w * w), z)
GN, GV = 32, 60
bm = bmesh.new(); gv = [[bm.verts.new(V(*gh(i / GN, j / GV))) for j in range(GV + 1)] for i in range(GN + 1)]
for i in range(GN):
    for j in range(GV):
        f = bm.faces.new((gv[i][j], gv[i + 1][j], gv[i + 1][j + 1], gv[i][j + 1]))
        a = lerp(-1, 1, (i + .5) / GN); z = lerp(ZBL, ZW, (j + .5) / GV); x, y, _ = gh((i + .5) / GN, (j + .5) / GV)
        sideband = abs(a) > 0.6 and y < 1.37 and y > ytop(z) + 0.07
        glass = (sideband and -0.98 < z < 0.42 and not (-0.34 < z < -0.24)) or (abs(a) < 0.6 and z > ZRF + 0.12) or (abs(a) < 0.55 and z < ZRR - 0.08 and y > ytop(z) + 0.05)
        f.material_index = 1 if glass else 0
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
me = bpy.data.meshes.new('gh'); bm.to_mesh(me); bm.free()
GLASS = mat('glass', (0.02, 0.03, 0.035), 0.03, 0.2, coat=1.0, alpha=0.55)
g = bpy.data.objects.new('greenhouse', me); bpy.context.collection.objects.link(g); me.materials.append(PAINT); me.materials.append(GLASS); g.parent = shell
md = g.modifiers.new('sub', 'SUBSURF'); md.levels = 1
# trim: black window surrounds, door cut lines, handles, mirrors, rocker, wheel liners
for s in (-1, 1):
    prim('box', 'beltTrim', (s * 0.885, ytop(-0.3) + 0.02, -0.28), (0.012, 0.012, 1.42), CHROME).parent = shell
    for z in (0.66, -0.29, -1.3):
        prim('box', 'doorCut', (s * 0.951, 0.62, z), (0.004, 0.66, 0.006), BLACK).parent = shell
    for z in (0.02, -0.98): prim('box', 'handle', (s * 0.958, 0.86, z), (0.014, 0.028, 0.14), CHROME, bevel=0.006).parent = shell
    prim('box', 'mirror', (s * 0.99, 1.08, 0.5), (0.13, 0.09, 0.16), PAINT, bevel=0.035).parent = shell
    prim('box', 'rocker', (s * 0.9, 0.27, 0.0), (0.06, 0.08, 2.0), BLACK, bevel=0.02).parent = shell
    for az, ay in AXLES:
        bpy.ops.mesh.primitive_torus_add(major_radius=AR + 0.012, minor_radius=0.012, major_segments=64, minor_segments=8)
        t = bpy.context.active_object; t.name = 'archLip'; t.location = V(s * 0.95, ay, az); t.rotation_euler = (0, math.pi / 2, 0); t.data.materials.append(PAINT); t.parent = shell
        bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=False, segments=48, radius=AR); me = bpy.data.meshes.new('liner'); bm.to_mesh(me); bm.free()
        li = bpy.data.objects.new('liner', me); bpy.context.collection.objects.link(li); li.data.materials.append(TEX)
        m2 = li.modifiers.new('sc', 'SCREW'); m2.angle = 0; m2.screw_offset = 0.3; m2.steps = 4; m2.render_steps = 4
        li.location = V(s * 0.63, ay, az); li.rotation_euler = (0, math.pi / 2, 0); li.parent = shell
# rear: tail lamps across corners, deck lid line, rear fascia, exhaust
RED = mat('tailLens', (0.55, 0.02, 0.02), 0.08, 0.0, coat=1.0, emit=(0.5, 0.0, 0.0))
for s in (-1, 1):
    prim('box', 'tailLamp', (s * 0.66, 0.88, -2.47), (0.48, 0.12, 0.06), RED, rot=(0, 0, -s * 0.18), bevel=0.03).parent = shell
    prim('box', 'tailLampSide', (s * 0.905, 0.88, -2.3), (0.06, 0.1, 0.3), RED, rot=(0, s * 0.25, 0), bevel=0.02).parent = shell
    prim('cyl', 'exhaust', (s * 0.55, 0.3, -2.45), (0.085, 0.12, 0.085), CHROME, rot=(math.pi / 2, 0, 0)).parent = shell
prim('box', 'deckCut', (0, 0.98, -2.3), (1.4, 0.004, 0.006), BLACK).parent = shell
prim('box', 'plateRecess', (0, 0.62, -2.5), (0.34, 0.16, 0.02), BLACK, bevel=0.01).parent = shell
# ---------- HOOD: painted outer skin, painted ribbed inner panel, insulation pad ----------
hinge = bpy.data.objects.new('hood300', None); bpy.context.collection.objects.link(hinge); hinge.location = V(0, 1.02, ZR + 0.04)
HS = ZR + 0.04
def hood_pt(u, v, drop=0.0):
    z = lerp(HS, ZF - 0.1, v); half = HOOD_HALF * wscale(z) - 0.004; x = lerp(-half, half, u)
    w = x / 0.877 / wscale(z); y = ytop(z) + 0.018 * (1 - w * w) + 0.004 - drop
    y += 0.008 * math.exp(-((abs(x) - 0.3) / 0.05) ** 2) * (1 - v)  # twin power-bulge creases
    return (x, y - 1.02, z - HS)
grid_obj('hoodSkin', 32, 44, hood_pt, PAINT, thick=0.01, parent=hinge)
HINNER = mat('hoodInnerPaint', (0.022, 0.025, 0.03), 0.4, 0.5, coat=0.5)
def hk(u, v):  # perimeter frame + X-braces with lightening holes
    if u < 0.1 or u > 0.9 or v < 0.08 or v > 0.9: return True
    d1, d2 = abs((u - 0.1) / 0.8 - (v - 0.08) / 0.82), abs((u - 0.1) / 0.8 - (0.9 - v) / 0.82)
    return d1 < 0.07 or d2 < 0.07 or abs(v - 0.5) < 0.035
grid_obj('hoodInner', 40, 48, lambda u, v: hood_pt(lerp(.02, .98, u), lerp(.02, .97, v), 0.035), HINNER, keep=hk, subd=1, thick=0.012, parent=hinge)
PAD = mat('insulationPad', (0.05, 0.05, 0.052), 0.98, 0.0)
grid_obj('hoodPad', 16, 16, lambda u, v: hood_pt(lerp(.16, .84, u), lerp(.14, .84, v), 0.028), PAD, subd=1, thick=0.015, parent=hinge)
for (u, v) in ((0.2, 0.2), (0.8, 0.2), (0.2, 0.8), (0.8, 0.8), (0.5, 0.15), (0.5, 0.85)):
    x, y, z = hood_pt(u, v, 0.045); prim('cyl', 'padClip', (x, y, z), (0.022, 0.006, 0.022), BLACK, n=12, parent=hinge)
x, y, z = hood_pt(0.5, 0.985, 0.05); prim('box', 'hoodStriker', (x, y, z), (0.05, 0.04, 0.02), METAL, parent=hinge)
GZ = ZF - 0.025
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
# ---------- 300 FRONT: square upright nose, tall flat chrome grille, wide wrap headlamps ----------
NZ = 2.52
prim('box', 'headlampBezel', (0, 0.76, NZ + 0.0), (1.82, 0.19, 0.02), BLACK, bevel=0.01).parent = shell
prim('box', 'frontFascia', (0, 0.6, NZ - 0.07), (1.84, 0.66, 0.16), PAINT, bevel=0.045).parent = shell
prim('box', 'hoodEdgeFiller', (0, 0.9, NZ - 0.12), (1.5, 0.05, 0.1), PAINT, bevel=0.02).parent = shell
GY, GW, GH = 0.69, 0.98, 0.37
ring('grilleSurround', GW, GH, 0.035, 0, CHROME, (0, GY, NZ + 0.035), tube=0.026)
prim('box', 'grilleBack', (0, GY, NZ + 0.0), (GW - 0.02, GH - 0.02, 0.03), BLACK).parent = shell
for j in range(8):
    y = GY - GH / 2 + 0.035 + j * (GH - 0.07) / 7
    prim('box', 'grilleSlat', (0, y, NZ + 0.025), (GW - 0.05, 0.014, 0.03), CHROME if j % 2 else TEX, bevel=0.004).parent = shell
for s_ in (-1, 1):
    prim('box', 'grilleMullion', (s_ * 0.16, GY, NZ + 0.022), (0.012, GH - 0.04, 0.03), TEX).parent = shell
# lower fascia: wide intake with mesh, fog pockets, chrome accent
prim('box', 'lowerIntake', (0, 0.38, NZ + 0.01), (1.02, 0.15, 0.04), TEX, bevel=0.02).parent = shell
for i in range(-9, 10): prim('box', 'liS', (i * 0.05, 0.38, NZ + 0.025), (0.008, 0.13, 0.02), BLACK).parent = shell
prim('box', 'lowerChrome', (0, 0.47, NZ + 0.03), (0.98, 0.012, 0.012), CHROME).parent = shell
prim('box', 'splitter', (0, 0.28, NZ - 0.04), (1.6, 0.03, 0.14), TEX, bevel=0.01).parent = shell
for s_ in (-1, 1):
    prim('box', 'fogPocket', (s_ * 0.7, 0.4, NZ + 0.0), (0.24, 0.13, 0.04), TEX, rot=(0, -s_ * 0.2, 0), bevel=0.03).parent = shell
    prim('cyl', 'fogLamp', (s_ * 0.7, 0.4, NZ + 0.015), (0.075, 0.02, 0.075), LENS, rot=(math.pi / 2, 0, 0)).parent = shell
    prim('cyl', 'fogReflector', (s_ * 0.7, 0.4, NZ + 0.003), (0.07, 0.01, 0.07), REFL, rot=(math.pi / 2, 0, 0)).parent = shell
    # headlamps: wide, slightly wrapping housing with twin projectors and LED strip
    hx = s_ * 0.72
    prim('box', 'headlampHousing', (hx, 0.76, NZ - 0.03), (0.4, 0.17, 0.1), REFL, rot=(0, -s_ * 0.12, 0), bevel=0.03).parent = shell
    prim('box', 'headlampWrap', (s_ * 0.9, 0.76, NZ - 0.14), (0.06, 0.15, 0.2), REFL, rot=(0, -s_ * 0.5, 0), bevel=0.025).parent = shell
    prim('box', 'headlampLens', (hx, 0.76, NZ + 0.02), (0.41, 0.17, 0.03), LENS, rot=(0, -s_ * 0.12, 0), bevel=0.012).parent = shell
    prim('box', 'headlampWrapLens', (s_ * 0.915, 0.76, NZ - 0.13), (0.03, 0.15, 0.2), LENS, rot=(0, -s_ * 0.5, 0)).parent = shell
    for k, off in enumerate((-0.09, 0.07)):
        prim('cyl', 'reflectorBowl', (hx + s_ * off, 0.77, NZ + 0.0), (0.13, 0.02, 0.13), CHROME, rot=(math.pi / 2, 0, 0)).parent = shell
        prim('sph', 'projector', (hx + s_ * off, 0.77, NZ + 0.014), (0.075, 0.075, 0.035), LENS).parent = shell
    prim('box', 'ledStrip', (hx, 0.695, NZ + 0.022), (0.37, 0.016, 0.012), LED, rot=(0, -s_ * 0.12, 0)).parent = shell
    prim('box', 'ledWrap', (s_ * 0.925, 0.695, NZ - 0.13), (0.014, 0.016, 0.18), LED, rot=(0, -s_ * 0.5, 0)).parent = shell
    prim('box', 'amber', (s_ * 0.9, 0.79, NZ - 0.16), (0.012, 0.05, 0.08), AMBER, rot=(0, -s_ * 0.5, 0)).parent = shell
# ---------- ENGINE BAY SHELL ----------
BF, BR = ZF - 0.32, ZR + 0.06
for s in (-1, 1):
    # inner fender apron: vertical inner wall + upper rail, curved over wheel
    def apron(u, v, s=s):
        z = lerp(BR, BF, u); y = lerp(0.42, 0.97, v)
        return (s * (0.72 + 0.06 * v - 0.05 * math.exp(-((z - AXZ) / 0.25) ** 2) * (1 - v)), y, z)
    grid_obj('apron', 30, 12, apron, APRON, subd=1, thick=0.008).parent = shell
    prim('box', 'upperRail', (s * 0.8, 0.93, (BR + BF) / 2), (0.1, 0.05, BF - BR), METAL, bevel=0.012).parent = shell
    # strut tower: domed cylinder with 3 stud bolts
    tz = BR + 0.45
    prim('cyl', 'strutTower', (s * 0.68, 0.86, tz), (0.19, 0.2, 0.19), METAL, n=40, bevel=0.025).parent = shell
    prim('cyl', 'strutCap', (s * 0.68, 0.965, tz), (0.11, 0.02, 0.11), RUBBER, n=32, bevel=0.005).parent = shell
    for k in range(3):
        a = k * 2 * math.pi / 3
        prim('cyl', 'stud', (s * 0.68 + 0.075 * math.cos(a), 0.975, tz + 0.075 * math.sin(a)), (0.016, 0.03, 0.016), CHROME, n=12).parent = shell
# radiator support: upper tie bar + verticals + latch + core
prim('box', 'radSupportUpper', (0, 0.8, BF + 0.13), (1.42, 0.05, 0.06), METAL, bevel=0.015).parent = shell
prim('box', 'radCover', (0, 0.84, BF + 0.1), (1.3, 0.012, 0.04), TEX, bevel=0.004).parent = shell
for s in (-1, 1): prim('box', 'radSupportV', (s * 0.62, 0.56, BF + 0.04), (0.08, 0.48, 0.08), METAL, bevel=0.01).parent = shell
prim('box', 'radiatorCore', (0, 0.56, BF - 0.0), (1.12, 0.42, 0.04), BLACK).parent = shell
prim('box', 'hoodLatch', (0, 0.83, BF + 0.13), (0.1, 0.05, 0.05), METAL, bevel=0.005).parent = shell
# cowl / plenum panel with vent slots + wiper pivots
prim('box', 'cowlPanel', (0, 1.0, ZR + 0.02), (1.72, 0.03, 0.2), TEX, rot=(0.18, 0, 0), bevel=0.012).parent = shell
for i in range(-14, 15): prim('box', 'cowlSlot', (i * 0.05, 1.018, ZR + 0.04), (0.012, 0.005, 0.1), BLACK).parent = shell
for s in (-0.45, 0.25): prim('cyl', 'wiperPivot', (s, 1.03, ZR + 0.0), (0.04, 0.03, 0.04), BLACK).parent = shell
prim('box', 'firewall', (0, 0.72, ZR + 0.04), (1.44, 0.5, 0.03), METAL, bevel=0.01).parent = shell
# hood seal along cowl
prim('cyl', 'hoodSeal', (0, 1.0, ZR + 0.1), (0.02, 1.6, 0.02), RUBBER, rot=(0, math.pi / 2, 0), n=10).parent = shell

for o in bpy.data.objects:
    if o.type == 'MESH' and o.parent is None and o.name != 'body300': o.parent = shell
for o in bpy.data.objects:
    if o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True
        if not any(m.type == 'BEVEL' for m in o.modifiers) or True:
            md = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); md.keep_sharp = True
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True, export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=6, export_yup=True)
print('EXPORTED', out)
