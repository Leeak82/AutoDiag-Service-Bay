"""Generic V6 engine top sized to stage meters (mm units)."""
from __future__ import annotations
from cadgen import build123d as bd
from cadgen import glb
from _util import style

@glb(out="../GLB/v6_engine_top.glb", mesh_tolerance=2e-2, mesh_angular_tolerance=0.8)
def v6_engine_top():
    kids = []
    wide, deep = 780, 760
    kids.append(style(bd.Box(wide, 420, deep), "upper_block", (0.43, 0.45, 0.47)))
    for side, name in [(-1, "valve_cover_l"), (1, "valve_cover_r")]:
        kids.append(style(bd.Pos(side * wide * 0.33, 270, 0) * bd.Box(220, 100, deep * 0.92), name, (0.64, 0.66, 0.68)))
        if side < 0:
            kids.append(style(bd.Pos(side * wide * 0.33, 340, -deep * 0.3) * bd.Cylinder(28, 25), "oil_cap", (0.05, 0.05, 0.05)))
    kids.append(style(bd.Pos(0, 380, -20) * bd.Box(360, 120, deep * 0.8), "intake_plenum", (0.18, 0.20, 0.22)))
    kids.append(style(bd.Pos(0, 380, deep * 0.42) * bd.Rot(90, 0, 0) * bd.Cylinder(50, 80), "throttle_body", (0.64, 0.66, 0.68)))
    for bank, side in enumerate([-1, 1]):
        for i in range(3):
            z = deep * 0.35 - i * (deep * 0.7) / 2
            idx = bank * 3 + i + 1
            kids.append(style(bd.Pos(side * wide * 0.36, 300, z) * bd.Cylinder(26, 110), f"coil_pack_{idx}", (0.11, 0.12, 0.13)))
            kids.append(style(bd.Pos(side * wide * 0.36, 370, z) * bd.Box(70, 45, 50), f"coil_head_{idx}", (0.11, 0.12, 0.13)))
            kids.append(style(bd.Pos(side * wide * 0.36 + side * 45, 370, z) * bd.Box(35, 30, 30), f"coil_connector_{idx}", (0.23, 0.25, 0.27)))
    kids.append(style(bd.Pos(0, 20, deep / 2 + 20) * bd.Box(wide * 0.9, 380, 50), "front_cover", (0.64, 0.66, 0.68)))
    return bd.Compound(children=kids, label="v6_engine_top")

if __name__ == "__main__":
    v6_engine_top()
