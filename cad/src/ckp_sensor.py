"""CKP sensor body with flange and o-ring."""
from __future__ import annotations
from cadgen import build123d as bd
from cadgen import glb
from _util import style, soft_box, soft_cyl

@glb(out="../GLB/ckp_sensor.glb", mesh_tolerance=1e-2, mesh_angular_tolerance=0.6)
def ckp_sensor():
    kids = []
    tip = bd.Pos(28, 0, 0) * bd.Rot(0, 90, 0) * soft_cyl(14, 18, 0.5)
    kids.append(style(tip, "sensing_tip", (0.08, 0.09, 0.10)))

    body = bd.Pos(0, 0, 0) * bd.Rot(0, 90, 0) * soft_cyl(16, 52, 0.6)
    kids.append(style(body, "sensor_body", (0.10, 0.11, 0.13)))

    flange = bd.Pos(-12, 0, 0) * bd.Rot(0, 90, 0) * soft_cyl(22, 4, 0.3)
    kids.append(style(flange, "flange", (0.55, 0.57, 0.59)))

    ear = bd.Pos(-20, 0, 30) * soft_box(12, 30, 60, 1.0)
    kids.append(style(ear, "bolt_ear", (0.16, 0.18, 0.20)))

    boss = bd.Pos(-20, 0, 45) * bd.Rot(0, 90, 0) * soft_cyl(6, 8, 0.3)
    kids.append(style(boss, "bolt_boss", (0.78, 0.80, 0.82)))

    conn = bd.Pos(-45, 0, 0) * soft_box(30, 34, 30, 1.0)
    kids.append(style(conn, "connector_end", (0.14, 0.16, 0.17)))

    ring = bd.Pos(20, 0, 0) * bd.Rot(0, 90, 0) * bd.Torus(16.5, 2.5)
    kids.append(style(ring, "o_ring", (0.17, 0.29, 0.55)))

    return bd.Compound(children=kids, label="ckp_sensor")

if __name__ == "__main__":
    ckp_sensor()
