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
PLEN = mat('plenumComposite', (0.09, 0.093, 0.1), 0.6, 0.15)
LABW = mat('labelWhite', (0.85, 0.86, 0.84), 0.6, 0.0)
LABY = mat('labelYellow', (0.9, 0.72, 0.1), 0.6, 0.0)
CAST = mat('castAluminum', (0.66, 0.67, 0.68), 0.5, 0.85)
MACH = mat('machinedAluminum', (0.7, 0.71, 0.72), 0.25, 1.0)
STEEL = mat('steel', (0.35, 0.36, 0.37), 0.35, 0.95)
EPAINT = mat('bodyEcoat', (0.05, 0.055, 0.06), 0.5, 0.6)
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

# ---- layout (matches stage3d buildEngine for fullsize-sedan: y=engine base, z=engine center) ----
W = 1.9; Y = 0.42; Z = 1.485; FRONT = 2.30; REAR = 0.77; HOODY = 1.02
WIDE, DEEP = 0.78, 0.76
# ---- long block, heads, timing cover, oil pan rail ----
box((0, Y - 0.02, Z), (0.44, 0.36, DEEP * 0.95), CAST, bevel=0.03)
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
        if s == -1 and i == 0: continue
        cx, cy = s * 0.31, Y + 0.33
        box((cx, cy + 0.035, cz), (0.075, 0.04, 0.05), PLAS, rot=(0, 0, s * 0.45), bevel=0.01)
        box((cx + s * 0.05, cy + 0.035, cz), (0.035, 0.03, 0.03), CONN, rot=(0, 0, s * 0.45), bevel=0.005)
        cyl((cx - s * 0.03, cy + 0.06, cz + 0.02), 0.006, 0.012, STEEL, n=8)
    # coil harness running along each valve cover
    tube([(s * 0.36, Y + 0.38, Z + 0.33), (s * 0.37, Y + 0.385, Z), (s * 0.36, Y + 0.38, Z - 0.32), (s * 0.2, Y + 0.36, Z - 0.42)], 0.011, LOOM)
    # exhaust manifold heat shields (integrated manifold heads) down the outside
    box((s * 0.42, Y + 0.06, Z), (0.06, 0.14, DEEP * 0.7), STEEL, rot=(0, 0, s * 0.25), bevel=0.02)
# timing cover
box((0, Y + 0.05, Z + DEEP / 2 + 0.015), (0.62, 0.44, 0.04), CAST, bevel=0.025)
# ---- upper intake plenum: wide composite runner box with a raised center cover (Pentastar-style, no text) ----
PY = Y + 0.4
box((0, PY, Z - 0.02), (0.6, 0.06, DEEP * 0.84), PLEN, bevel=0.025, seg=4)        # wide flat base
for k in range(6):  # short runner lobes down to each head
    zz = Z - 0.27 + k * 0.105
    for s_ in (-1, 1): box((s_ * 0.29, PY - 0.04, zz), (0.08, 0.06, 0.075), PLEN, rot=(0, 0, s_ * 0.4), bevel=0.02)
box((0, PY + 0.04, Z - 0.03), (0.48, 0.03, DEEP * 0.7), PLEN, bevel=0.015, seg=3)   # step 1
box((0, PY + 0.065, Z - 0.05), (0.3, 0.025, 0.36), PLEN, bevel=0.012, seg=3)        # step 2 (center cover)
box((0, PY + 0.08, Z - 0.05), (0.18, 0.006, 0.2), MACH, bevel=0.003)                  # blank brushed badge plate
for zz in (-0.3, -0.2, 0.2, 0.3): box((0, PY + 0.058, Z + zz), (0.44, 0.006, 0.012), PLEN, bevel=0.002)  # ribs fore/aft
for zz in (-0.2, 0.12):
    for xx in (-0.2, 0.2): cyl((xx, PY + 0.06, Z + zz), 0.009, 0.012, STEEL, n=6)
# ---- throttle body + intake tube to airbox (passenger/front-right per sim layout) ----
TBZ = Z + DEEP * 0.42
box((0, PY, TBZ - 0.04), (0.14, 0.09, 0.06), PLAS, bevel=0.02)
cyl((0, PY, TBZ + 0.01), 0.048, 0.05, CAST, axis='z', n=28)
cyl((0, PY, TBZ + 0.037), 0.04, 0.006, MACH, axis='z', n=28)
box((0.06, PY + 0.02, TBZ + 0.01), (0.04, 0.06, 0.05), PLAS, bevel=0.01)   # ETC motor housing
box((0.085, PY + 0.04, TBZ + 0.01), (0.02, 0.025, 0.03), CONN, bevel=0.004)
AB = (-W / 2 + 0.42, Y + 0.2, FRONT - 0.32)  # driver-side front
box(AB, (0.34, 0.2, 0.36), TEXP, bevel=0.03, seg=4)
box((AB[0], AB[1] + 0.105, AB[2]), (0.3, 0.02, 0.32), PLAS, bevel=0.012)
for dx in (-0.14, 0.14):
    for dz in (-0.15, 0.15): box((AB[0] + dx, AB[1] + 0.1, AB[2] + dz), (0.03, 0.03, 0.025), PLAS, bevel=0.006)  # clips
tube([(AB[0] + 0.08, AB[1] + 0.1, AB[2] - 0.14), (-0.3, PY + 0.02, TBZ + 0.14), (-0.06, PY, TBZ + 0.1), (0, PY, TBZ + 0.05)], 0.045, RUB, res=8)
for k in range(5): torus((-0.14 - k * 0.025, PY + 0.01, TBZ + 0.13), 0.047, 0.004, RUB, axis='x')
box((AB[0], AB[1] + 0.117, AB[2]), (0.12, 0.004, 0.07), LABW, bevel=0.002)  # filter label  # bellows ribs
tube([(AB[0] + 0.05, AB[1] - 0.08, AB[2] + 0.17), (AB[0] + 0.1, AB[1] - 0.12, FRONT + 0.02)], 0.035, TEXP)  # fresh-air snorkel
# ---- accessory drive (front of engine) ----
FZ = Z + DEEP / 2 + 0.06
pul = [(0.0, Y - 0.14, 0.09), (-0.22, Y + 0.12, 0.06), (0.22, Y + 0.1, 0.05), (0.05, Y + 0.18, 0.035), (-0.08, Y + 0.02, 0.03), (0.25, Y - 0.12, 0.055)]
for k, (x, y, r) in enumerate(pul):
    cyl((x, y, FZ), r, 0.03, MACH if k else STEEL, axis='z', n=36)
    cyl((x, y, FZ + 0.017), r * 0.35, 0.006, STEEL, axis='z', n=16)
    for g in (-0.008, 0.008): torus((x, y, FZ + g), r, 0.002, CAST, axis='z', n=36)
belt_loop(pul, FZ, 0.022, BELT)
box((0.0, Y + 0.14, FZ - 0.01), (0.07, 0.12, 0.02), CAST, bevel=0.01)  # tensioner arm
cyl((-0.22, Y + 0.12, FZ - 0.08), 0.075, 0.13, CAST, axis='z', n=32)   # alternator
for k in range(8): box((-0.22, Y + 0.12, FZ - 0.08), (0.16, 0.008, 0.02), CAST, rot=(0, 0, k * math.pi / 8), bevel=0)
cyl((-0.22, Y + 0.12, FZ - 0.15), 0.06, 0.03, PLAS, axis='z')
cyl((0.25, Y - 0.12, FZ - 0.09), 0.07, 0.15, CAST, axis='z', n=32)  # A/C compressor
cyl((0.22, Y + 0.1, FZ - 0.05), 0.045, 0.08, CAST, axis='z', n=24)  # power steering pump
# ---- radiator, shroud, fans, upper support ----
RZ = FRONT - 0.06
box((0, Y + 0.08, RZ), (W - 0.44, 0.52, 0.04), CORE, bevel=0.004)
for s in (-1, 1): box((s * (W / 2 - 0.2), Y + 0.08, RZ), (0.06, 0.56, 0.06), PLAS, bevel=0.012)  # end tanks
box((0, Y + 0.08, RZ - 0.05), (W - 0.5, 0.5, 0.05), PLAS, bevel=0.03)  # fan shroud
for s in (-1, 1):
    torus((s * 0.33, Y + 0.08, RZ - 0.08), 0.19, 0.015, PLAS)
    cyl((s * 0.33, Y + 0.08, RZ - 0.09), 0.06, 0.05, PLAS, axis='z')
    for k in range(7): box((s * 0.33, Y + 0.08, RZ - 0.09), (0.03, 0.34, 0.006), PLAS, rot=(0, 0.35, k * math.pi / 7), bevel=0)
box((0, HOODY - 0.08, RZ + 0.04), (W - 0.3, 0.05, 0.12), EPAINT, bevel=0.015)  # upper rad support
box((0, HOODY - 0.05, RZ + 0.02), (W - 0.6, 0.02, 0.06), PLAS, bevel=0.008)   # plastic sight shield
cyl((0.62, Y + 0.36, RZ - 0.02), 0.03, 0.03, PLAS, axis='y')  # rad cap neck
# ---- hoses ----
tube([(0.6, Y + 0.3, RZ - 0.04), (0.45, Y + 0.32, RZ - 0.25), (0.2, Y + 0.3, FZ + 0.02), (0.1, Y + 0.28, Z + DEEP / 2 - 0.02)], 0.022, RUB)  # upper
tube([(-0.65, Y - 0.12, RZ - 0.04), (-0.45, Y - 0.2, RZ - 0.3), (-0.15, Y - 0.15, FZ - 0.02)], 0.024, RUB)  # lower
tube([(0.15, Y + 0.32, Z - DEEP / 2), (0.45, Y + 0.25, REAR + 0.06)], 0.01, RUB)  # heater hoses
tube([(0.2, Y + 0.3, Z - DEEP / 2 + 0.04), (0.5, Y + 0.22, REAR + 0.08)], 0.01, RUB)
tube([(-0.12, PY + 0.02, Z - 0.35), (-0.3, PY - 0.05, REAR + 0.12), (-0.43, Y + 0.13, REAR + 0.14)], 0.008, RUB)  # brake booster vacuum
# ---- coolant (degas) bottle, washer bottle ----
CB = (W / 2 - 0.3, Y + 0.3, Z + 0.1)
box(CB, (0.13, 0.15, 0.22), HDPE, bevel=0.04, seg=4); cyl((CB[0], CB[1] + 0.09, CB[2] + 0.05), 0.03, 0.03, CAPY)
tube([(CB[0], CB[1] - 0.06, CB[2] + 0.1), (0.45, Y + 0.3, RZ - 0.2), (0.6, Y + 0.35, RZ - 0.04)], 0.007, RUB)
WB = (W / 2 - 0.2, Y + 0.24, FRONT - 0.13)
box(WB, (0.12, 0.2, 0.18), HDPE, bevel=0.035, seg=4); cyl((WB[0], WB[1] + 0.12, WB[2] - 0.04), 0.024, 0.04, CAPB)
# ---- brake master cylinder & booster (driver rear) ----
BX = -W / 2 + 0.52
cyl((BX, Y + 0.12, REAR + 0.06), 0.14, 0.11, EPAINT, axis='z', n=40, bevel=0.02)
torus((BX, Y + 0.12, REAR + 0.115), 0.12, 0.006, EPAINT)
cyl((BX, Y + 0.12, REAR + 0.2), 0.032, 0.16, CAST, axis='z', n=24)
box((BX, Y + 0.19, REAR + 0.2), (0.08, 0.07, 0.11), HDPE, bevel=0.02)
cyl((BX, Y + 0.24, REAR + 0.2), 0.026, 0.02, CAPY)
for dx in (-0.03, 0.03): tube([(BX + dx, Y + 0.12, REAR + 0.26), (BX + dx * 3, Y + 0.05, REAR + 0.32), (BX + dx * 6, Y - 0.05, REAR + 0.2)], 0.004, STEEL)
# ---- IPM housing surround + main harness (IPM interactive fuse box itself stays procedural) ----
IP = (-W / 2 + 0.3, Y + 0.24, Z - 0.02)
box((IP[0], IP[1] - 0.07, IP[2]), (0.3, 0.06, 0.24), PLAS, bevel=0.015)  # tray
tube([(IP[0] + 0.12, IP[1] - 0.05, IP[2] - 0.05), (0.25, Y + 0.35, REAR + 0.1), (0, Y + 0.4, Z - DEEP / 2 - 0.02), (-0.25, Y + 0.38, REAR + 0.1), (BX + 0.12, Y + 0.25, REAR + 0.3)], 0.018, LOOM, res=10)
tube([(IP[0] + 0.05, IP[1] - 0.06, IP[2] + 0.12), (-0.5, Y + 0.25, Z + 0.3), (0.0, Y + 0.3, FZ + 0.05), (0.45, Y + 0.22, FRONT - 0.5)], 0.014, LOOM)
for t in (0.25, 0.5, 0.75):  # tape wraps / clips along the main run
    x = 0.25 * (1 - 2 * t); box((x, Y + 0.39, Z - DEEP / 2 - 0.02), (0.012, 0.04, 0.04), ORNG, bevel=0.005)
for (x, y, z, m) in [(0.3, Y + 0.33, REAR + 0.12, CONN), (-0.2, Y + 0.38, REAR + 0.11, CONG), (0.45, Y + 0.24, FRONT - 0.48, CONN)]:
    box((x, y, z), (0.04, 0.03, 0.035), m, bevel=0.006)
# battery cables from the procedural battery (bx=-0.43, bz=1.88)
BAT = W / 2 - 0.45
tube([(BAT - 0.09, 0.66, 1.88), (BAT - 0.25, 0.7, 1.7), (-0.1, Y + 0.12, FZ - 0.05), (-0.22, Y + 0.12, FZ - 0.14)], 0.011, REDC)
tube([(BAT + 0.09, 0.66, 1.88), (BAT + 0.18, 0.56, 1.73), (W / 2 - 0.3, 0.37, 1.58)], 0.011, RUB)
box((BAT, 0.46, 1.88), (0.3, 0.03, 0.22), PLAS, bevel=0.01)  # battery tray
# ---- strut towers with bearing caps & bolts, cowl, aprons ----
for s in (-1, 1):
    tx = s * (W / 2 - 0.25); tz = REAR + 0.32
    cyl((tx, HOODY - 0.2, tz), 0.13, 0.22, EPAINT, n=40, bevel=0.02, r2=0.11)
    cyl((tx, HOODY - 0.085, tz), 0.065, 0.025, RUB, n=32)
    cyl((tx, HOODY - 0.07, tz), 0.018, 0.03, STEEL, n=6)
    for k in range(3):
        a = k * 2 * math.pi / 3 + 0.4; cyl((tx + 0.09 * math.cos(a), HOODY - 0.085, tz + 0.09 * math.sin(a)), 0.011, 0.02, STEEL, n=6)
    box((s * (W / 2 - 0.12), HOODY - 0.17, (FRONT + REAR) / 2), (0.03, 0.24, FRONT - REAR - 0.1), EPAINT, bevel=0.01)
box((0, HOODY - 0.05, REAR - 0.02), (W - 0.2, 0.05, 0.16), TEXP, bevel=0.02)  # cowl
for s in (-1, 1): box((s * 0.35, HOODY - 0.21, Z + 0.15), (0.03, 0.12, 0.1), STEEL, rot=(0, 0, s * 0.3), bevel=0.006)  # engine-mount brackets

for s_ in (-1, 1):
    box((s_ * (W / 2 - 0.1), HOODY - 0.07, (FRONT + REAR) / 2 + 0.05), (0.16, 0.025, FRONT - REAR - 0.05), EPAINT, bevel=0.01)  # fender rail shelf
    box((s_ * (W / 2 - 0.2), HOODY - 0.3, (FRONT + REAR) / 2 + 0.1), (0.14, 0.32, FRONT - REAR - 0.3), TEXP, rot=(0, 0, s_ * -0.25), bevel=0.03)  # wheelhouse liner hump
    box((s_ * (W / 2 - 0.3), Y - 0.1, (FRONT + REAR) / 2), (0.12, 0.05, FRONT - REAR - 0.2), EPAINT, bevel=0.01)  # frame rail
    tube([(s_ * (W / 2 - 0.18), HOODY - 0.1, REAR + 0.5), (s_ * (W / 2 - 0.2), HOODY - 0.11, Z + 0.3), (s_ * (W / 2 - 0.22), HOODY - 0.14, FRONT - 0.2)], 0.012, LOOM)  # fender harness
box((0, HOODY - 0.035, RZ - 0.06), (W - 0.36, 0.022, 0.26), TEXP, bevel=0.012, seg=3)  # radiator top cover
for xx in (-0.5, -0.17, 0.17, 0.5): cyl((xx, HOODY - 0.02, RZ - 0.06), 0.012, 0.012, PLAS, n=10)  # push-pin clips
box((0.15, HOODY - 0.022, RZ - 0.08), (0.2, 0.004, 0.08), LABY, bevel=0.002)  # fan warning label
box((-0.15, HOODY - 0.022, RZ - 0.08), (0.16, 0.004, 0.07), LABW, bevel=0.002)  # emissions/VECI label
box((IP[0], IP[1] + 0.07, IP[2] + 0.14), (0.1, 0.004, 0.035), LABW, bevel=0.002)
box((CB[0], CB[1] + 0.077, CB[2] - 0.06), (0.06, 0.004, 0.05), LABY, bevel=0.002)

for o in bpy.data.objects:
    if o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True
        md = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); md.keep_sharp = True
        if o.parent is None: o.parent = root
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True, export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=6, export_yup=True)
print('EXPORTED', out)
