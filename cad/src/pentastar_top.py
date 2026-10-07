"""3.6L DOHC V6 (Pentastar-style) upper engine: composite upper intake plenum,
engine cover, valve covers and coil-on-plug packs. Original geometry from public
reference proportions; no logos. Engine-local mm, y up, +z toward the front.
Valve covers sit at x = +/-257, y = 270, tilted 25.8 deg outboard (matches stage)."""
from __future__ import annotations
import math
from cadgen import build123d as bd
from cadgen import glb
from _util import style, soft_box, soft_cyl

TILT = math.degrees(0.45)
CHAR = (0.085, 0.09, 0.095)
COVER = (0.035, 0.037, 0.04)
COIL = (0.05, 0.052, 0.055)
ALU = (0.62, 0.64, 0.66)

def bank(s):
    """Valve cover + coils for bank side s (-1 left/driver, +1 right)."""
    kids = []
    loc = bd.Pos(s * 257, 270, 0) * bd.Rot(0, 0, -s * TILT)
    vc = soft_box(205, 80, 690, 14)
    # raised center spine with three coil wells
    spine = bd.Pos(18 * s, 48, 0) * soft_box(92, 22, 640, 8)
    for z in (266, 0, -266):
        spine = spine - bd.Pos(18 * s, 52, z) * bd.Cylinder(30, 40, rotation=(90, 0, 0))
    kids.append(style(loc * vc, f"valve_cover_{s}", CHAR))
    kids.append(style(loc * spine, f"vc_spine_{s}", CHAR))
    # cast ribs along the outboard face
    for i in range(7):
        rib = bd.Pos(-s * 70, 42, -270 + i * 90) * soft_box(40, 8, 10, 2)
        kids.append(style(loc * rib, f"vc_rib_{s}_{i}", CHAR))
    # bolt bosses around the rail
    for z in (-320, -160, 0, 160, 320):
        for x in (-92, 92):
            kids.append(style(loc * bd.Pos(x, 42, z) * bd.Cylinder(7, 8, rotation=(90, 0, 0)), f"vc_bolt_{s}_{x}_{z}", ALU))
    # oil fill cap on the right bank, rear
    if s > 0:
        cap = bd.Pos(-40, 52, -200) * bd.Cylinder(30, 20, rotation=(90, 0, 0))
        kids.append(style(loc * cap, "oil_cap", (0.02, 0.02, 0.02)))
    # coil-on-plug packs (front left coil is the stage's interactive coil, skipped here)
    for i, z in enumerate((266, 0, -266)):
        if s < 0 and i == 0:
            continue
        cl = bd.Pos(18 * s, 60, z)
        boot = cl * bd.Pos(0, 10, 0) * bd.Cylinder(25, 40, rotation=(90, 0, 0))
        head = cl * bd.Pos(0, 46, 0) * soft_box(64, 34, 52, 8)
        conn = cl * bd.Pos(-s * 44, 46, 0) * soft_box(30, 26, 30, 5)
        kids.append(style(loc * boot, f"coil_boot_{s}_{i}", COIL))
        kids.append(style(loc * head, f"coil_head_{s}_{i}", COIL))
        kids.append(style(loc * conn, f"coil_conn_{s}_{i}", (0.25, 0.27, 0.28)))
    return kids

@glb(out="../GLB/pentastar_top.glb", mesh_tolerance=1.0e-2, mesh_angular_tolerance=0.4)
def pentastar_top():
    kids = []
    for s in (-1, 1):
        kids += bank(s)
    # upper intake plenum: long body on a pedestal between the banks
    ped = bd.Pos(0, 330, -20) * soft_box(250, 120, 560, 20)
    kids.append(style(ped, "lower_intake_neck", CHAR))
    plen = bd.Pos(0, 430, -30) * soft_box(330, 120, 620, 46)
    kids.append(style(plen, "upper_plenum", CHAR))
    # six transverse runner bulges across the plenum top (the recognizable ribbed look)
    for i in range(6):
        z = -270 + i * 104
        r = bd.Pos(0, 470, z) * bd.Cylinder(30, 300, rotation=(0, 90, 0))
        try:
            r = r.fillet(6, r.edges())
        except Exception:
            pass
        kids.append(style(r, f"runner_{i}", CHAR))
    # engine cover over the rear two thirds: wide flat-topped shell with a raised center bar
    cov = bd.Pos(0, 520, -90) * soft_box(420, 36, 470, 16)
    kids.append(style(cov, "engine_cover", COVER))
    bar = bd.Pos(0, 542, -90) * soft_box(150, 14, 400, 6)
    kids.append(style(bar, "cover_center_bar", (0.06, 0.063, 0.068)))
    for s in (-1, 1):
        pad = bd.Pos(s * 140, 540, -90) * soft_box(70, 6, 360, 3)
        kids.append(style(pad, f"cover_pad_{s}", (0.05, 0.052, 0.055)))
        grom = bd.Pos(s * 180, 530, 120) * bd.Cylinder(14, 12, rotation=(90, 0, 0))
        kids.append(style(grom, f"cover_grommet_{s}", (0.02, 0.02, 0.02)))
    # throttle body on the front of the plenum, driver side, with its flange and motor housing
    tb = bd.Pos(-50, 440, 300) * bd.Cylinder(50, 70)
    kids.append(style(tb, "throttle_body", ALU))
    bore = bd.Pos(-50, 440, 336) * bd.Cylinder(40, 4)
    kids.append(style(bore, "throttle_bore", (0.02, 0.02, 0.02)))
    flange = bd.Pos(-50, 440, 262) * soft_box(130, 130, 10, 6)
    kids.append(style(flange, "tb_flange", ALU))
    motor = bd.Pos(20, 410, 300) * soft_box(70, 60, 60, 10)
    kids.append(style(motor, "tb_motor", (0.12, 0.13, 0.14)))
    # PCV / brake booster nipple and a fuel-rail cover strip on each side
    nip = bd.Pos(120, 470, -330) * bd.Cylinder(9, 50)
    kids.append(style(nip, "booster_nipple", (0.05, 0.05, 0.05)))
    return bd.Compound(children=kids, label="pentastar_top")

@glb(out="../GLB/strut_tower.glb", mesh_tolerance=1.0e-2, mesh_angular_tolerance=0.4)
def strut_tower():
    """Stamped strut tower (right side; mirror for left). Origin at top-cap center."""
    kids = []
    dome = bd.Pos(0, -160, 0) * bd.Cylinder(150, 320, rotation=(90, 0, 0))
    dome = dome.fillet(40, dome.edges().sort_by(bd.Axis.Y)[-1:])
    kids.append(style(dome, "tower_body", (0.10, 0.11, 0.12)))
    cap = bd.Pos(0, 4, 0) * bd.Cylinder(95, 10, rotation=(90, 0, 0))
    kids.append(style(cap, "mount_cap", (0.14, 0.15, 0.16)))
    for i in range(3):
        a = math.radians(90 + i * 120)
        st = bd.Pos(70 * math.cos(a), 18, 70 * math.sin(a)) * bd.Cylinder(7, 26, rotation=(90, 0, 0))
        nut = bd.Pos(70 * math.cos(a), 12, 70 * math.sin(a)) * bd.Cylinder(11, 9, rotation=(90, 0, 0))
        kids.append(style(st, f"stud_{i}", (0.6, 0.6, 0.58)))
        kids.append(style(nut, f"nut_{i}", (0.45, 0.46, 0.47)))
    rod = bd.Pos(0, 20, 0) * bd.Cylinder(16, 30, rotation=(90, 0, 0))
    kids.append(style(rod, "strut_rod_nut", (0.4, 0.4, 0.4)))
    # inner fender apron flange running fore/aft, out to the fender rail
    apron = bd.Pos(110, -60, 0) * soft_box(80, 14, 520, 4)
    kids.append(style(apron, "apron_flange", (0.10, 0.11, 0.12)))
    return bd.Compound(children=kids, label="strut_tower")

@glb(out="../GLB/rad_support.glb", mesh_tolerance=1.0e-2, mesh_angular_tolerance=0.4)
def rad_support():
    """Upper radiator support / tie bar with hood latch, plastic shroud and headlamp mounts. Origin at center."""
    kids = []
    bar = soft_box(1500, 60, 90, 8)
    bar = bar - bd.Pos(0, 20, -10) * bd.Box(1440, 30, 60)
    kids.append(style(bar, "tie_bar", (0.10, 0.11, 0.12)))
    shroud = bd.Pos(0, 34, 30) * soft_box(1300, 8, 140, 3)
    for i in range(14):
        shroud = shroud - bd.Pos(-520 + i * 80, 38, 40) * bd.Box(40, 10, 60)
    kids.append(style(shroud, "top_shroud", (0.05, 0.052, 0.055)))
    latch = bd.Pos(0, 10, 50) * soft_box(90, 60, 50, 6)
    kids.append(style(latch, "hood_latch", (0.3, 0.31, 0.32)))
    for s in (-1, 1):
        mnt = bd.Pos(s * 700, -60, 0) * soft_box(90, 160, 80, 8)
        kids.append(style(mnt, f"post_{s}", (0.10, 0.11, 0.12)))
        bump = bd.Pos(s * 350, 40, 30) * bd.Cylinder(16, 20, rotation=(90, 0, 0))
        kids.append(style(bump, f"hood_bumper_{s}", (0.02, 0.02, 0.02)))
    return bd.Compound(children=kids, label="rad_support")

if __name__ == "__main__":
    pentastar_top(); strut_tower(); rad_support()
