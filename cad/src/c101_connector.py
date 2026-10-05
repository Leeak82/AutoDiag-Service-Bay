"""C101 CKP sensor connector — 3-pin housing with cavities, lock tab, seal."""
from __future__ import annotations
from cadgen import build123d as bd
from cadgen import glb
from _util import style, soft_box

@glb(out="../GLB/c101_connector.glb", mesh_tolerance=1e-2, mesh_angular_tolerance=0.6)
def c101_connector():
    kids = []
    # Housing ~30x40x36 mm (X depth, Y height, Z width) matching stage local axes
    housing = soft_box(30, 40, 36, 1.2)
    kids.append(style(housing, "housing", (0.35, 0.38, 0.40)))

    # Mating face recess
    face = bd.Box(2.5, 28, 32)
    face = bd.Pos(-14.2, -2, 0) * face
    kids.append(style(face, "mating_face", (0.23, 0.25, 0.27)))

    # Three pin cavities + named pin pads (pin_C101_1/2/3 = ref/sig/gnd)
    for i, name in enumerate(["pin_C101_1", "pin_C101_2", "pin_C101_3"]):
        z = (i - 1) * 12.0
        cav = bd.Cylinder(4.2, 8)
        cav = bd.Pos(-15.5, 6, z) * bd.Rot(0, 90, 0) * cav
        kids.append(style(cav, f"cavity_{i+1}", (0.02, 0.02, 0.03)))
        pad = bd.Cylinder(2.2, 6)
        pad = bd.Pos(-18.5, 6, z) * bd.Rot(0, 90, 0) * pad
        color = [(0.79, 0.19, 0.17), (0.18, 0.50, 0.85), (0.12, 0.12, 0.12)][i]
        kids.append(style(pad, name, color))

    # Lock tab on top
    tab = soft_box(16, 6, 12, 0.6)
    tab = bd.Pos(0, 23, 0) * tab
    kids.append(style(tab, "lock_tab", (0.42, 0.44, 0.47)))
    latch = soft_box(6, 12, 20, 0.4)
    latch = bd.Pos(0, 25, 0) * latch
    kids.append(style(latch, "lock_latch", (0.82, 0.65, 0.23)))

    # CPA / secondary lock (orange)
    cpa = soft_box(4, 34, 30, 0.4)
    cpa = bd.Pos(16, 0, 0) * cpa
    kids.append(style(cpa, "cpa_lock", (0.88, 0.48, 0.16)))

    # Seal / wire boot
    seal = soft_box(20, 44, 40, 1.5)
    seal = bd.Pos(8, -1, 0) * seal
    kids.append(style(seal, "seal", (0.29, 0.31, 0.34)))

    # Short loom stub
    loom = bd.Cylinder(11, 28)
    loom = bd.Pos(28, 0, 0) * bd.Rot(0, 90, 0) * loom
    kids.append(style(loom, "loom_stub", (0.07, 0.07, 0.08)))

    return bd.Compound(children=kids, label="c101_connector")

if __name__ == "__main__":
    c101_connector()
