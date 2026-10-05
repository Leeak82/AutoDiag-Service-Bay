"""12V battery with posts, terminals and hold-down (coarse mesh)."""
from __future__ import annotations
from cadgen import build123d as bd
from cadgen import glb
from _util import style

@glb(out="../GLB/battery.glb", mesh_tolerance=2e-2, mesh_angular_tolerance=0.8)
def battery():
    kids = []
    kids.append(style(bd.Box(300, 220, 180), "case", (0.11, 0.12, 0.13)))
    kids.append(style(bd.Pos(0, 120, 0) * bd.Box(310, 30, 190), "lid", (0.17, 0.19, 0.20)))
    for i in range(6):
        kids.append(style(bd.Pos(-100 + i * 40, 138, 40) * bd.Cylinder(12, 8), f"cell_cap_{i+1}", (0.22, 0.24, 0.26)))
    kids.append(style(bd.Pos(-90, 150, 0) * bd.Cylinder(15, 30), "post_pos", (0.72, 0.65, 0.48)))
    kids.append(style(bd.Pos(90, 150, 0) * bd.Cylinder(15, 30), "post_neg", (0.72, 0.65, 0.48)))
    kids.append(style(bd.Pos(-90, 165, 0) * bd.Box(50, 30, 50), "terminal_pos", (0.72, 0.14, 0.11)))
    kids.append(style(bd.Pos(90, 165, 0) * bd.Box(45, 25, 50), "terminal_neg", (0.55, 0.56, 0.57)))
    kids.append(style(bd.Pos(0, 40, 100) * bd.Box(280, 18, 20), "hold_down", (0.45, 0.47, 0.50)))
    for sx, tag in [(-140, "l"), (140, "r")]:
        kids.append(style(bd.Pos(sx, 20, 100) * bd.Box(18, 60, 18), f"hold_down_jhook_{tag}", (0.40, 0.42, 0.45)))
    kids.append(style(bd.Pos(0, 20, 91) * bd.Box(220, 100, 2), "label_plate", (0.12, 0.13, 0.14)))
    return bd.Compound(children=kids, label="battery_12v")

if __name__ == "__main__":
    battery()
