# Original 3.6 Pentastar-style engine bay dressing for the Chrysler 300 (no logos, no third-party assets).
# Authored in three.js vehicle coords (x right, y up, z forward) like c300_front.py; exported as one root node 'bay300'.
# Interactive parts (coil1, battery, IPM fuses, C101, CKP, MAP, CMP, ECT, fuel port) stay procedural in stage3d.js,
# so this file only adds non-interactive geometry around their positions.
# Run: blender -b -P blender/c300_bay.py -- out.glb
import bpy, math, sys
from mathutils import Vector
out = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'c300_bay.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
def V(x, y, z): return Vector((x, -z, y))
def mat(name, color, rough, metal, alpha=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*color, 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    if alpha < 1: p.inputs['Alpha'].default_value = alpha; m.blend_method = 'BLEND'
    return m
PLAS = mat('blackPlastic', (0.018, 0.019, 0.02), 0.5, 0.0)
TEXP = mat('texturedPlastic', (0.045, 0.047, 0.05), 0.85, 0.0)
PLEN = mat('plenumComposite', (0.014, 0.015, 0.017), 0.55, 0.03)  # charcoal satin (ref1)
PLEN.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = 0.25
PLEN.node_tree.nodes['Principled BSDF'].inputs['Coat Roughness'].default_value = 0.35
PLENC = mat('plenumCover', (0.042, 0.044, 0.048), 0.32, 0.05)   # oval cover: slightly lighter, smoother molded finish
PLENC.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = 0.4
PLENN = mat('plenumRunner', (0.026, 0.027, 0.029), 0.55, 0.0)   # runner necks: rougher, darker
LABW = mat('labelWhite', (0.85, 0.86, 0.84), 0.6, 0.0)
LABY = mat('labelYellow', (0.9, 0.72, 0.1), 0.6, 0.0)
CAST = mat('castAluminum', (0.66, 0.67, 0.68), 0.5, 0.85)
MACH = mat('machinedAluminum', (0.7, 0.71, 0.72), 0.25, 1.0)
STEEL = mat('steel', (0.35, 0.36, 0.37), 0.35, 0.95)
EPAINT = mat('bodyEcoat', (0.45, 0.46, 0.47), 0.4, 0.8)
RUB = mat('rubber', (0.01, 0.01, 0.01), 0.9, 0.0)
BELT = mat('belt', (0.015, 0.015, 0.015), 0.75, 0.0)
CORE = mat('radCore', (0.08, 0.085, 0.09), 0.7, 0.6)
HDPE = mat('reservoirHDPE', (0.78, 0.76, 0.68), 0.45, 0.0, alpha=0.9)
CAPY = mat('capYellow', (1.0, 0.75, 0.0), 0.45, 0.0)
CAPB = mat('capBlue', (0.05, 0.3, 0.95), 0.45, 0.0)
LOOM = mat('loom', (0.02, 0.02, 0.022), 0.8, 0.0)
CONN = mat('connGrey', (0.22, 0.23, 0.24), 0.55, 0.0)
CONG = mat('connGreen', (0.15, 0.35, 0.18), 0.55, 0.0)
ORNG = mat('tapeOrange', (0.8, 0.35, 0.05), 0.6, 0.0)
REDC = mat('redCable', (0.45, 0.04, 0.03), 0.55, 0.0)
INK = mat('labelInk', (0.05, 0.05, 0.05), 0.7, 0.0)
INKR = mat('labelInkRed', (0.6, 0.06, 0.04), 0.7, 0.0)
root = bpy.data.objects.new('bay300', None); bpy.context.collection.objects.link(root)

def fin(o, m, bevel=0.0, seg=3, parent=None):
    o.data.materials.clear(); o.data.materials.append(m); o.parent = parent or root
    if bevel: md = o.modifiers.new('b', 'BEVEL'); md.width = bevel; md.segments = seg; md.limit_method = 'ANGLE'
    return o
def box(loc, size, m, rot=(0, 0, 0), bevel=0.008, seg=3):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.active_object
    o.location = V(*loc); o.scale = (size[0], size[2], size[1]); o.rotation_euler = (rot[0], -rot[2], rot[1])
    return fin(o, m, bevel, seg)
# rot is three-style (rx about x, ry about y-up, rz about z-fwd); blender axes: X=x, Y=-z, Z=y
def cyl(loc, r, depth, m, axis='y', n=24, bevel=0.003, r2=None):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=depth); o = bpy.context.active_object
    o.location = V(*loc)
    if axis == 'x': o.rotation_euler = (0, math.pi / 2, 0)
    elif axis == 'z': o.rotation_euler = (math.pi / 2, 0, 0)
    return fin(o, m, bevel, 2)
def torus(loc, R, r, m, axis='z', n=40):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=n, minor_segments=10); o = bpy.context.active_object
    o.location = V(*loc)
    if axis == 'z': o.rotation_euler = (math.pi / 2, 0, 0)
    elif axis == 'x': o.rotation_euler = (0, math.pi / 2, 0)
    return fin(o, m)
def tube(pts, r, m, res=6, closed=False):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 2; c.resolution_u = res
    sp = c.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts): bp.co = V(*p); bp.handle_left_type = bp.handle_right_type = 'AUTO'
    sp.use_cyclic_u = closed; c.use_fill_caps = True
    o = bpy.data.objects.new('tube', c); bpy.context.collection.objects.link(o); c.materials.append(m)
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH'); o = bpy.context.active_object; o.parent = root
    return o
def belt_loop(pulleys, z, w, m):
    # flat belt drawn as a ribbon tube around pulley tangents (approximation: path through outer points)
    pts = []
    for (x, y, r) in pulleys: pts.append((x, y + r, z))
    c = bpy.data.curves.new('belt', 'CURVE'); c.dimensions = '3D'; c.extrude = w / 2; c.bevel_depth = 0.0025
    sp = c.splines.new('POLY'); 
    import itertools
    ring = []
    cx = sum(p[0] for p in pulleys) / len(pulleys); cy = sum(p[1] for p in pulleys) / len(pulleys)
    for (x, y, r) in sorted(pulleys, key=lambda p: math.atan2(p[1] - cy, p[0] - cx)):
        a0 = math.atan2(y - cy, x - cx)
        for k in range(-6, 7): a = a0 + k * 0.22; ring.append((x + r * math.cos(a), y + r * math.sin(a)))
    sp.points.add(len(ring) - 1)
    for p, (x, y) in zip(sp.points, ring): p.co = (*V(x, y, z), 1)
    sp.use_cyclic_u = True
    o = bpy.data.objects.new('serpentineBelt', c); bpy.context.collection.objects.link(o); c.materials.append(m)
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH'); o = bpy.context.active_object; o.parent = root
    return o

def label(loc, w, d, m, rows=3, warn=False, rot=0.0):
    """Decal-style label: shallow recess, thin plate with rounded edges sitting flush, printed rows + header band."""
    x, y, z = loc
    box((x, y - 0.0015, z), (w + 0.008, 0.003, d + 0.008), TEXP, rot=(0, rot, 0), bevel=0.0015, seg=2)  # recess lip
    box((x, y, z), (w, 0.0012, d), m, rot=(0, rot, 0), bevel=0.0005, seg=2)
    box((x, y + 0.0008, z + d * 0.36), (w * 0.92, 0.0004, d * 0.14), INKR if warn else INK, rot=(0, rot, 0), bevel=0)
    for k in range(rows):
        ww = w * (0.8 if k % 2 == 0 else 0.6)
        box((x - (w * 0.82 - ww) / 2, y + 0.0008, z + d * (0.12 - k * 0.22)), (ww, 0.0004, d * 0.07), INK, rot=(0, rot, 0), bevel=0)
def group(name):
    g = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(g); g.parent = root; return g
def adopt(before, g):
    for o in bpy.data.objects:
        if o not in before and o is not g and o.parent is root: o.parent = g
# ---- layout (matches stage3d buildEngine for fullsize-sedan: y=engine base, z=engine center) ----
W = 1.9; Y = 0.42; Z = 1.485; FRONT = 2.30; REAR = 0.77; HOODY = 1.02
WIDE, DEEP = 0.78, 0.76
# ---- long block, heads, timing cover, oil pan rail ----
box((0, Y - 0.02, Z), (0.44, 0.36, DEEP * 0.95), CAST, bevel=0.03)
_b = set(bpy.data.objects); UNDER = group('underCover300')
for s in (-1, 1):
    # cylinder heads leaning out 30deg
    box((s * 0.22, Y + 0.17, Z), (0.2, 0.14, DEEP * 0.96), CAST, rot=(0, 0, s * 0.52), bevel=0.02)
    # valve covers: black composite with ribs, oil-fill on passenger side
    vx, vy = s * 0.285, Y + 0.27
    box((vx, vy, Z), (0.2, 0.07, DEEP * 0.94), PLAS, rot=(0, 0, s * 0.52), bevel=0.028, seg=4)
    for k in range(5):
        box((vx + s * 0.045, vy + 0.03, Z - 0.3 + k * 0.15), (0.07, 0.012, 0.012), PLAS, rot=(0, 0, s * 0.52), bevel=0.004)
    # 3 coil-on-plug packs per bank (driver-bank front coil is the interactive procedural coil1 -> skip)
    for i in range(3):
        cz = Z + DEEP * 0.35 - i * DEEP * 0.35
        if s == 1 and i == 0: continue  # (mirrored to -x at export) interactive procedural coil1 sits here
        cx, cy = s * 0.31, Y + 0.33
        box((cx, cy + 0.035, cz), (0.075, 0.04, 0.05), PLAS, rot=(0, 0, s * 0.45), bevel=0.01)
        box((cx + s * 0.05, cy + 0.035, cz), (0.035, 0.03, 0.03), CONN, rot=(0, 0, s * 0.45), bevel=0.005)
        cyl((cx - s * 0.03, cy + 0.06, cz + 0.02), 0.006, 0.012, STEEL, n=8)
    # coil harness running along each valve cover
    tube([(s * 0.36, Y + 0.38, Z + 0.33), (s * 0.37, Y + 0.385, Z), (s * 0.36, Y + 0.38, Z - 0.32), (s * 0.2, Y + 0.36, Z - 0.42)], 0.011, LOOM)
    # exhaust manifold heat shields (integrated manifold heads) down the outside
    box((s * 0.42, Y + 0.06, Z), (0.06, 0.14, DEEP * 0.7), STEEL, rot=(0, 0, s * 0.25), bevel=0.02)
adopt(_b, UNDER)
# timing cover
box((0, Y + 0.05, Z + DEEP / 2 + 0.015), (0.62, 0.44, 0.04), CAST, bevel=0.025)
# ---- upper intake plenum: wide composite runner box with a raised center cover (Pentastar-style, no text) ----
PY = Y + 0.4
import bmesh
def surf(name, nu, nv, fn, m, thick=0.006, subd=1):
    bm = bmesh.new(); vs = [[bm.verts.new(V(*fn(i / nu, j / nv))) for j in range(nv + 1)] for i in range(nu + 1)]
    for i in range(nu):
        for j in range(nv): bm.faces.new((vs[i][j], vs[i + 1][j], vs[i + 1][j + 1], vs[i][j + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.materials.append(m); o.parent = root
    if thick: md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = thick; md.offset = -1
    if subd: md = o.modifiers.new('sub', 'SUBSURF'); md.levels = subd; md.render_levels = subd
    return o
_c = set(bpy.data.objects); COVERG = group('engineCover300')
# One-piece engine cover (ref1): raised flat-topped rear block with stacked slot ribs each half, big rounded front lobe
# sloping down to the passenger front, intake tube entering under the front-center. Hides plenum and coils as on the car.
def lerp(a, b, t): return a + (b - a) * t
def smooth(t): return t * t * (3 - 2 * t)
CX0, CX1, CZ0, CZ1 = -0.47, 0.47, 0.9, 2.06
def cover(u, v):
    # One smooth broad shell: low rounded front lobe + raised rear tier joined by a soft (not stepped) ramp.
    # The slot rows are NOT carved here; they are separate crisp inserts below.
    x = lerp(CX0, CX1, u); z = lerp(CZ0, CZ1, v)
    zf = 2.06 if x > -0.02 else 1.86 - 0.1 * smooth(min(1, (-0.02 - x) / 0.36))
    ex = min(1, abs(x) / 0.47); fz = (z - CZ0) / max(0.05, zf - CZ0)
    if fz > 1: return (x, Y + 0.3, min(z, zf + 0.002))
    edge = (1 - ex ** 4) ** 0.7 * (1 - max(0, fz) ** 6) * (1 - max(0, (0.06 - fz) / 0.06) ** 2 if fz < 0.06 else 1)
    rear = smooth(max(0, min(1, (0.6 - fz) / 0.16)))   # broad soft ramp between the two tiers
    crown = 0.012 * (1 - (x / 0.47) ** 2)               # gentle cross crown
    h = 0.3 + edge * (0.15 + crown + 0.08 * rear - 0.05 * fz * (1 - rear) * (0.5 + 0.5 * max(0, x) / 0.47))
    return (x, Y + h, z)
o_cov = surf('engineCover', 110, 130, cover, PLEN, thick=0.006, subd=0)
for p_ in o_cov.data.polygons: p_.use_smooth = True
def cover_y(x, z):
    u = (x - CX0) / (CX1 - CX0); v = (z - CZ0) / (CZ1 - CZ0); return cover(u, v)[1]
SLOT = mat('coverSlot', (0.004, 0.004, 0.005), 0.9, 0.0)
SLOTRIM = mat('coverSlotRim', (0.34, 0.35, 0.36), 0.28, 0.55)
for s_ in (-1, 1):                     # crisp separately modelled slot inserts, 3 rows per side on the rear tier
    for k in range(3):
        xc, zc = s_ * 0.25, 1.0 + k * 0.11
        yc = min(cover_y(xc - 0.12, zc), cover_y(xc + 0.12, zc), cover_y(xc, zc))
        box((xc, yc + 0.008, zc), (0.26, 0.018, 0.042), SLOTRIM, bevel=0.002, seg=2)    # raised bezel
        box((xc, yc + 0.0125, zc), (0.236, 0.006, 0.024), SLOT, bevel=0.0006, seg=1)  # recessed ~1.5 mm below the rim     # dark slot
box((-0.22, cover_y(-0.22, 1.58) + 0.004, 1.58), (0.15, 0.006, 0.055), PLENC, rot=(0.25, 0, 0), bevel=0.003)  # badge pad
adopt(_c, COVERG)
# ---- throttle body + intake tube to airbox (passenger/front-right per sim layout) ----
TBZ = Z + DEEP * 0.42
box((0, PY, TBZ - 0.04), (0.14, 0.09, 0.06), PLAS, bevel=0.02)
cyl((0, PY, TBZ + 0.01), 0.048, 0.05, CAST, axis='z', n=28)
cyl((0, PY, TBZ + 0.037), 0.04, 0.006, MACH, axis='z', n=28)
box((0.06, PY + 0.02, TBZ + 0.01), (0.04, 0.06, 0.05), PLAS, bevel=0.01)   # ETC motor housing
box((0.085, PY + 0.04, TBZ + 0.01), (0.02, 0.025, 0.03), CONN, bevel=0.004)
AB = (-0.5, Y + 0.26, 1.98)  # ref1: driver-front corner, X 0.7-0.97, Z 0.55-1.0
box(AB, (0.48, 0.28, 0.62), TEXP, bevel=0.035, seg=4)
for k in range(14): box((AB[0], AB[1] + 0.146 - k * 0.0015, AB[2] - 0.25 + k * 0.038), (0.38, 0.006, 0.012), PLAS, rot=(0.08, 0, 0), bevel=0.002)  # fine lid ribs
for dx in (-0.18, 0.18):
    for dz in (-0.24, 0.24): box((AB[0] + dx, AB[1] + 0.09, AB[2] + dz), (0.03, 0.04, 0.03), PLAS, bevel=0.006)  # clips
INTK = [(-0.04, Y + 0.38, 1.9), (-0.12, Y + 0.33, 2.02), (-0.24, Y + 0.3, 2.06), (AB[0] + 0.2, AB[1] + 0.03, AB[2] + 0.04)]
tube(INTK, 0.06, RUB, res=10)    # big corrugated intake tube, cover front-center -> airbox
for k in range(16):              # corrugations
    t = k / 15; px = (1 - t) * -0.06 + t * (AB[0] + 0.2); pz = 1.92 + 0.13 * math.sin(t * math.pi * 0.9); py = Y + 0.37 - 0.1 * t
    torus((px, py, pz), 0.062, 0.006, RUB, axis='x' if t > 0.35 else 'z')
tube([(AB[0] - 0.1, AB[1] - 0.1, AB[2] + 0.28), (AB[0] - 0.1, AB[1] - 0.12, FRONT + 0.05)], 0.04, TEXP)  # fresh-air snorkel
# ---- accessory drive (front of engine) ----
FZ = Z + DEEP / 2 + 0.06
DY = 0.05  # accessory drive raised so it reads from the bumper-side bay camera
pul = [(0.0, Y + DY - 0.14, 0.09), (-0.22, Y + DY + 0.12, 0.06), (0.22, Y + DY + 0.1, 0.05), (0.05, Y + DY + 0.18, 0.035), (-0.08, Y + DY + 0.02, 0.03), (0.25, Y + DY - 0.12, 0.055)]
for k, (x, y, r) in enumerate(pul):
    cyl((x, y, FZ), r, 0.03, MACH if k else STEEL, axis='z', n=36)
    cyl((x, y, FZ + 0.017), r * 0.35, 0.006, STEEL, axis='z', n=16)
    for g in (-0.008, 0.008): torus((x, y, FZ + g), r, 0.002, CAST, axis='z', n=36)
belt_loop(pul, FZ, 0.022, BELT)
box((0.0, Y + DY + 0.14, FZ - 0.01), (0.07, 0.12, 0.02), CAST, bevel=0.01)  # tensioner arm
cyl((-0.22, Y + DY + 0.12, FZ - 0.08), 0.075, 0.13, CAST, axis='z', n=32)   # alternator
for k in range(8): box((-0.22, Y + DY + 0.12, FZ - 0.08), (0.16, 0.008, 0.02), CAST, rot=(0, 0, k * math.pi / 8), bevel=0)
cyl((-0.22, Y + DY + 0.12, FZ - 0.15), 0.06, 0.03, PLAS, axis='z')
cyl((0.25, Y + DY - 0.12, FZ - 0.09), 0.07, 0.15, CAST, axis='z', n=32)  # A/C compressor
cyl((0.22, Y + DY + 0.1, FZ - 0.05), 0.045, 0.08, CAST, axis='z', n=24)  # power steering pump
# ---- radiator, shroud, fans, upper support ----
RZ = FRONT - 0.06
box((0, Y + 0.08, RZ), (W - 0.44, 0.52, 0.04), CORE, bevel=0.004)
for s in (-1, 1): box((s * (W / 2 - 0.2), Y + 0.08, RZ), (0.06, 0.56, 0.06), PLAS, bevel=0.012)  # end tanks
SHR = mat('shroudPP', (0.075, 0.078, 0.082), 0.7, 0.0)
FANB = mat('fanBlade', (0.11, 0.115, 0.12), 0.55, 0.0)
box((0, Y + 0.12, RZ - 0.04), (W - 0.5, 0.5, 0.03), SHR, bevel=0.02)  # fan shroud (molded PP, lighter than trim)
for k in range(5): box((0, Y - 0.1 + k * 0.11, RZ - 0.058), (W - 0.56, 0.008, 0.008), SHR, bevel=0.002)   # molded ribs
for s_ in (-1, 1): box((s_ * 0.33, Y + 0.33, RZ - 0.07), (0.1, 0.05, 0.03), CONN, bevel=0.008)  # fan motor connector housings
for s in (-1, 1):
    torus((s * 0.33, Y + 0.12, RZ - 0.08), 0.2, 0.018, SHR)
    torus((s * 0.33, Y + 0.12, RZ - 0.095), 0.07, 0.008, STEEL)  # motor retaining ring
    cyl((s * 0.33, Y + 0.12, RZ - 0.1), 0.065, 0.06, CAST, axis='z', n=28)  # motor can
    for k in range(7): box((s * 0.33, Y + 0.12, RZ - 0.09), (0.05, 0.36, 0.006), FANB, rot=(0, 0.35, k * math.pi / 7), bevel=0.002)
box((0, HOODY - 0.2, RZ + 0.1), (W - 0.3, 0.05, 0.06), EPAINT, bevel=0.015)  # upper rad support
box((0, HOODY - 0.17, RZ + 0.12), (W - 0.6, 0.02, 0.03), PLAS, bevel=0.008)   # plastic sight shield
cyl((0.62, Y + 0.36, RZ - 0.02), 0.03, 0.03, PLAS, axis='y')  # rad cap neck
# ---- hoses ----
tube([(0.6, Y + 0.3, RZ - 0.04), (0.45, Y + 0.32, RZ - 0.25), (0.2, Y + 0.3, FZ + 0.02), (0.1, Y + 0.28, Z + DEEP / 2 - 0.02)], 0.022, RUB)  # upper
tube([(-0.65, Y - 0.12, RZ - 0.04), (-0.45, Y - 0.2, RZ - 0.3), (-0.15, Y - 0.15, FZ - 0.02)], 0.024, RUB)  # lower
tube([(0.15, Y + 0.32, Z - DEEP / 2), (0.45, Y + 0.25, REAR + 0.06)], 0.01, RUB)  # heater hoses
tube([(0.2, Y + 0.3, Z - DEEP / 2 + 0.04), (0.5, Y + 0.22, REAR + 0.08)], 0.01, RUB)
tube([(-0.12, PY + 0.02, Z - 0.35), (-0.3, PY - 0.05, REAR + 0.12), (-0.43, Y + 0.13, REAR + 0.14)], 0.008, RUB)  # brake booster vacuum
# ---- coolant (degas) bottle, washer bottle ----
CB = (-0.47, Y + 0.33, 1.45)  # ref1: driver side behind airbox
COOL = mat('coolantOrange', (0.85, 0.4, 0.08), 0.3, 0.0, alpha=0.85)
box(CB, (0.15, 0.15, 0.26), HDPE, bevel=0.04, seg=4); box((CB[0], CB[1] - 0.03, CB[2]), (0.152, 0.07, 0.262), COOL, bevel=0.03)
cyl((CB[0], CB[1] + 0.09, CB[2] + 0.06), 0.034, 0.03, STEEL, n=24)  # pressure cap (silver/black per ref1)
cyl((CB[0], CB[1] + 0.107, CB[2] + 0.06), 0.03, 0.006, PLAS, n=24)
tube([(CB[0], CB[1] - 0.06, CB[2] + 0.1), (-0.5, Y + 0.2, RZ - 0.3), (-0.6, Y + 0.35, RZ - 0.04)], 0.007, RUB)
WB = (0.66, Y + 0.24, 2.15)  # ref1: passenger-front corner
# Real 300: the reservoir body sits low behind the bumper; only its top shoulder, the filler neck and the yellow cap show.
box((WB[0], WB[1] - 0.06, WB[2]), (0.2, 0.06, 0.16), HDPE, bevel=0.02, seg=3)                        # reservoir shoulder
cyl((WB[0] - 0.02, WB[1] + 0.05, WB[2] - 0.03), 0.042, 0.16, HDPE, n=28)                              # filler neck
cyl((WB[0] - 0.02, WB[1] + 0.15, WB[2] - 0.03), 0.066, 0.045, CAPY, n=32)                               # yellow washer cap (ref1)
box((WB[0] + 0.07, WB[1] - 0.02, WB[2] + 0.04), (0.025, 0.02, 0.02), CONN, bevel=0.003)               # pump connector
# ---- brake master cylinder & booster (driver rear) ----
BX = -W / 2 + 0.52
cyl((BX, Y + 0.12, REAR + 0.06), 0.14, 0.11, EPAINT, axis='z', n=40, bevel=0.02)
torus((BX, Y + 0.12, REAR + 0.115), 0.12, 0.006, EPAINT)
cyl((BX, Y + 0.12, REAR + 0.2), 0.032, 0.16, CAST, axis='z', n=24)
box((BX, Y + 0.2, REAR + 0.2), (0.12, 0.09, 0.14), HDPE, bevel=0.03, seg=4)   # brake fluid reservoir (translucent)
box((BX, Y + 0.17, REAR + 0.2), (0.125, 0.004, 0.145), INK, bevel=0)                    # fluid line seen through the wall
cyl((BX, Y + 0.255, REAR + 0.19), 0.03, 0.025, CAPY, n=24)                               # yellow cap
for k in range(10): box((BX + 0.03 * math.cos(k * 0.628), Y + 0.258, REAR + 0.19 + 0.03 * math.sin(k * 0.628)), (0.006, 0.02, 0.006), CAPY, bevel=0)  # cap grip ribs
box((BX + 0.065, Y + 0.19, REAR + 0.2), (0.02, 0.025, 0.03), CONN, bevel=0.004)            # level sensor connector
tube([(BX + 0.075, Y + 0.19, REAR + 0.2), (BX + 0.2, Y + 0.24, REAR + 0.3), (-0.6, HOODY - 0.14, REAR + 0.5)], 0.005, LOOM)
for dx in (-0.03, 0.03): tube([(BX + dx, Y + 0.12, REAR + 0.26), (BX + dx * 3, Y + 0.05, REAR + 0.32), (BX + dx * 6, Y - 0.05, REAR + 0.2)], 0.004, STEEL)
# ---- floor fill (ref1): the low apron around the engine is full of lines, trays and shields, not bare grey ----
SPL = mat('splash', (0.05, 0.052, 0.055), 0.85, 0.0)
ACAL = mat('acLine', (0.62, 0.64, 0.66), 0.35, 0.85)
for s_ in (-1, 1):
    box((s_ * 0.66, Y - 0.04, 1.6), (0.26, 0.02, 0.9), SPL, bevel=0.01)                                # inner splash shield / floor liner
    for k in range(6): box((s_ * 0.66, Y - 0.025, 1.22 + k * 0.15), (0.24, 0.01, 0.012), SPL, bevel=0.002)  # moulded ribs
    tube([(s_ * 0.55, Y + 0.02, REAR + 0.15), (s_ * 0.6, Y + 0.0, 1.3), (s_ * 0.58, Y + 0.02, 1.9), (s_ * 0.5, Y - 0.02, FRONT - 0.12)], 0.016, LOOM, res=8)  # floor harness run
    for k in range(4): box((s_ * (0.56 + 0.01 * k), Y + 0.03, 1.15 + k * 0.25), (0.035, 0.03, 0.03), CONN if k % 2 else CONG, bevel=0.005)  # harness clips/connectors
tube([(0.42, Y + 0.05, REAR + 0.1), (0.5, Y + 0.02, 1.2), (0.48, Y + 0.0, 1.9), (0.3, Y - 0.05, FRONT - 0.1)], 0.011, ACAL, res=8)     # A/C suction line
tube([(0.46, Y + 0.08, REAR + 0.12), (0.54, Y + 0.05, 1.25), (0.52, Y + 0.03, 1.95), (0.36, Y - 0.04, FRONT - 0.1)], 0.007, ACAL, res=8)  # A/C liquid line
for z_ in (1.35, 1.75): box((0.5, Y + 0.05, z_), (0.06, 0.03, 0.03), PLAS, bevel=0.006)                 # A/C line brackets
cyl((-0.42, Y + 0.02, FRONT - 0.2), 0.045, 0.03, PLAS, axis='z', n=24)                                 # horn
box((-0.7, Y + 0.06, 1.15), (0.16, 0.1, 0.13), CAST, bevel=0.02)                                       # ABS/ESC hydraulic unit
for dx in (-0.04, 0.0, 0.04): tube([(-0.7 + dx, Y + 0.11, 1.15), (-0.66 + dx, Y + 0.13, 0.98), (BX + dx, Y + 0.1, REAR + 0.2)], 0.004, STEEL)  # brake lines
box((-0.7, Y + 0.13, 1.21), (0.06, 0.03, 0.04), CONN, bevel=0.004)                                     # ABS connector
tube([(0.2, Y - 0.02, 1.0), (0.35, Y - 0.05, 1.2), (0.62, Y - 0.03, 1.25)], 0.009, RUB)                  # PS return / cooler hose
box((0.62, Y - 0.01, 1.25), (0.05, 0.05, 0.05), STEEL, bevel=0.008)                                    # ground strap stud block
# ---- IPM housing surround + main harness (IPM interactive fuse box itself stays procedural) ----
IP = (0.6, Y + 0.24, 1.58)  # ref1/manual: passenger side, jump posts either side
box((IP[0], IP[1] - 0.07, IP[2]), (0.34, 0.06, 0.26), PLAS, bevel=0.015)  # tray
tube([(IP[0] + 0.12, IP[1] - 0.05, IP[2] - 0.05), (0.25, Y + 0.35, REAR + 0.1), (0, Y + 0.4, Z - DEEP / 2 - 0.02), (-0.25, Y + 0.38, REAR + 0.1), (BX + 0.12, Y + 0.25, REAR + 0.3)], 0.018, LOOM, res=10)
tube([(IP[0] + 0.05, IP[1] - 0.06, IP[2] + 0.12), (-0.5, Y + 0.25, Z + 0.3), (0.0, Y + 0.3, FZ + 0.05), (0.45, Y + 0.22, FRONT - 0.5)], 0.014, LOOM)
for t in (0.25, 0.5, 0.75):  # tape wraps / clips along the main run
    x = 0.25 * (1 - 2 * t); box((x, Y + 0.39, Z - DEEP / 2 - 0.02), (0.012, 0.04, 0.04), ORNG, bevel=0.005)
for (x, y, z, m) in [(0.3, Y + 0.33, REAR + 0.12, CONN), (-0.2, Y + 0.38, REAR + 0.11, CONG), (0.45, Y + 0.24, FRONT - 0.48, CONN)]:
    box((x, y, z), (0.04, 0.03, 0.035), m, bevel=0.006)
# battery cables from the procedural battery (bx=-0.43, bz=1.88)
BAT = W / 2 - 0.45
# remote jump posts (battery is in the trunk per owner's manual): + under red cap inboard-front of IPM, - stud behind IPM
JP, JN = (0.6, Y + 0.3, 1.86), (0.62, Y + 0.3, 1.34)
box((JP[0], JP[1] - 0.03, JP[2]), (0.06, 0.05, 0.06), PLAS, bevel=0.01)            # + post insulator base
tube([(JP[0], JP[1] - 0.05, JP[2]), (0.5, Y + 0.05, 1.7), (0.3, Y - 0.15, 1.2)], 0.012, REDC)   # cable to trunk run
cyl((JN[0], JN[1] - 0.04, JN[2]), 0.03, 0.02, STEEL, n=6)                            # - stud weld nut
# (no under-hood battery on the 300)
# strut towers + inner aprons come from c300_front.py (single slim set); bay adds only cowl + mount brackets
box((0, HOODY - 0.05, REAR - 0.02), (W - 0.2, 0.05, 0.16), TEXP, bevel=0.02)  # cowl
for s in (-1, 1): box((s * 0.35, HOODY - 0.21, Z + 0.15), (0.03, 0.12, 0.1), STEEL, rot=(0, 0, s * 0.3), bevel=0.006)  # engine-mount brackets

for s_ in (-1, 1):   # inner-fender detail: mid-height harness with P-clips, splash-shield bolts, ABS line
    tube([(s_ * 0.71, Y + 0.3, REAR + 0.45), (s_ * 0.715, Y + 0.33, Z), (s_ * 0.7, Y + 0.28, FRONT - 0.3), (s_ * 0.62, Y + 0.25, FRONT - 0.15)], 0.009, LOOM)
    for k in range(4): box((s_ * 0.712, Y + 0.31 + 0.01 * (k % 2), REAR + 0.6 + k * 0.3), (0.014, 0.022, 0.016), PLAS, bevel=0.004)
    for k in range(5): cyl((s_ * 0.72, Y + 0.12, REAR + 0.5 + k * 0.25), 0.009, 0.008, STEEL, axis='x', n=8)
    tube([(s_ * 0.7, Y + 0.2, REAR + 0.4), (s_ * 0.69, Y + 0.18, Z + 0.1), (s_ * 0.66, Y + 0.05, FRONT - 0.4)], 0.004, STEEL)
for s_ in (-1, 1):
    box((s_ * (W / 2 - 0.3), Y - 0.1, (FRONT + REAR) / 2), (0.1, 0.05, FRONT - REAR - 0.2), EPAINT, bevel=0.01)  # frame rail
    tube([(s_ * 0.74, HOODY - 0.1, REAR + 0.5), (s_ * 0.73, HOODY - 0.11, Z + 0.3), (s_ * 0.7, HOODY - 0.14, FRONT - 0.2)], 0.012, LOOM)  # fender harness
box((0, HOODY - 0.165, RZ + 0.1), (W - 0.36, 0.018, 0.035), TEXP, bevel=0.006, seg=3)  # radiator cover cut back to a narrow strip at the support
for xx in (-0.5, -0.17, 0.17, 0.5): cyl((xx, HOODY - 0.153, RZ + 0.1), 0.01, 0.01, PLAS, n=10)  # push-pin clips
# fan warning label dropped with the full-width cover
label((-0.55, HOODY - 0.173, RZ + 0.1), 0.1, 0.04, LABW, rows=3)  # emissions/VECI label on the upper support
label((IP[0], IP[1] + 0.07, IP[2] + 0.14), 0.1, 0.035, LABW, rows=1)
label((CB[0], CB[1] + 0.077, CB[2] - 0.06), 0.06, 0.05, LABY, rows=2, warn=True)

# ---- small parts: brackets, harness clips, studs, grommets on aprons, firewall, rad support ----
import random; random.seed(300)
for s_ in (-1, 1):
    ax = s_ * 0.73
    for k in range(6):
        zz = REAR + 0.45 + k * 0.22
        box((ax, HOODY - 0.13, zz), (0.012, 0.03, 0.022), PLAS, bevel=0.004)                 # push-in harness clip
        if k % 2: cyl((ax - s_ * 0.004, HOODY - 0.26 - 0.04 * (k % 3), zz + 0.05), 0.008, 0.01, STEEL, axis='x', n=6)  # weld stud
    box((ax, Y + 0.32, Z + 0.32), (0.02, 0.08, 0.1), STEEL, bevel=0.006)                    # relay/ABS bracket
    box((ax - s_ * 0.03, Y + 0.33, Z + 0.32), (0.04, 0.05, 0.06), CONN, bevel=0.008)
    cyl((ax, Y + 0.18, REAR + 0.6), 0.02, 0.012, RUB, axis='x', n=16)                           # grommet
    tube([(ax - s_ * 0.01, HOODY - 0.13, REAR + 0.45), (ax - s_ * 0.06, Y + 0.28, Z + 0.32)], 0.006, LOOM)  # branch to bracket
for k in range(7):   # firewall: grommets, studs, wiper-motor/HVAC bits
    x = -0.6 + k * 0.2
    cyl((x, Y + 0.3 + 0.08 * (k % 2), REAR + 0.065), 0.016 + 0.006 * (k % 3), 0.01, RUB if k % 2 else STEEL, axis='z', n=14)
box((0.32, Y + 0.38, REAR + 0.1), (0.18, 0.1, 0.07), PLAS, bevel=0.02)                     # HVAC/wiper cover
cyl((0.32, Y + 0.38, REAR + 0.15), 0.035, 0.03, STEEL, axis='z', n=16)
tube([(-0.2, Y + 0.32, REAR + 0.07), (0.0, Y + 0.36, REAR + 0.1), (0.25, Y + 0.33, REAR + 0.08)], 0.009, LOOM)
for x in (-0.55, -0.25, 0.25, 0.55):  # radiator support: latch, brackets, clips
    box((x, HOODY - 0.2, RZ - 0.02), (0.04, 0.04, 0.02), STEEL, bevel=0.005)
box((0, HOODY - 0.17, RZ + 0.1), (0.1, 0.04, 0.04), STEEL, bevel=0.008)                   # hood latch
tube([(-0.6, HOODY - 0.2, RZ - 0.04), (0, HOODY - 0.23, RZ - 0.05), (0.6, HOODY - 0.2, RZ - 0.04)], 0.008, LOOM)  # front lamp harness
for x in (-0.5, -0.1, 0.3): box((x, HOODY - 0.215, RZ - 0.05), (0.015, 0.025, 0.02), PLAS, bevel=0.004)
tube([(0.33, Y + 0.3, RZ - 0.12), (0.1, Y + 0.32, RZ - 0.14), (-0.33, Y + 0.3, RZ - 0.12)], 0.006, LOOM)   # fan motor feed
for s_ in (-1, 1): box((s_ * 0.33, Y + 0.3, RZ - 0.12), (0.035, 0.03, 0.025), CONN, bevel=0.005)
tube([(BX + 0.05, Y + 0.24, REAR + 0.2), (BX + 0.2, Y + 0.3, REAR + 0.3), (BX + 0.35, Y + 0.25, REAR + 0.35)], 0.004, STEEL)  # brake line
cyl((-0.15, Y + 0.25, Z - DEEP / 2 - 0.03), 0.02, 0.05, CAST, axis='y', n=12)   # PCV/oil fill neck
cyl((-0.15, Y + 0.28, Z - DEEP / 2 - 0.03), 0.028, 0.012, LABY, n=16)            # yellow oil cap

for o in bpy.data.objects:
    if o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True
        md = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); md.keep_sharp = True
        if o.parent is None: o.parent = root
root.scale = (-1, 1, 1)  # authored RHD; 300 is LHD (driver = +x)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True, export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=6, export_yup=True)
print('EXPORTED', out)
