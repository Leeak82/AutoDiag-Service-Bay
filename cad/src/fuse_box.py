"""Fuse/relay power distribution box with lid."""
from __future__ import annotations
from cadgen import build123d as bd
from cadgen import glb
from _util import style, soft_box, soft_cyl

@glb(out="../GLB/fuse_box.glb", mesh_tolerance=1.5e-2, mesh_angular_tolerance=0.65)
def fuse_box():
    kids = []
    base = soft_box(260, 140, 200, 3)
    kids.append(style(base, "base", (0.12, 0.14, 0.15)))

    # Inner deck
    deck = bd.Pos(0, 20, 0) * soft_box(230, 8, 170, 1)
    kids.append(style(deck, "deck", (0.18, 0.20, 0.22)))

    # Fuse slots (mini blade style)
    for row in range(2):
        for col in range(6):
            x = -90 + col * 36
            z = -40 + row * 50
            slot = bd.Pos(x, 35, z) * soft_box(12, 28, 22, 0.6)
            kids.append(style(slot, f"fuse_slot_{row+1}_{col+1}", (0.05, 0.55, 0.35) if (row + col) % 2 == 0 else (0.75, 0.55, 0.12)))

    # Relays
    for i, x in enumerate([-70, 0, 70]):
        rel = bd.Pos(x, 55, 70) * soft_box(40, 40, 40, 1.5)
        kids.append(style(rel, f"relay_{i+1}", (0.15, 0.16, 0.18)))
        top = bd.Pos(x, 78, 70) * soft_box(36, 6, 36, 0.5)
        kids.append(style(top, f"relay_lid_{i+1}", (0.25, 0.45, 0.55)))

    # Lid (slightly open look — separate node)
    lid = bd.Pos(0, 85, 0) * soft_box(268, 12, 208, 2)
    kids.append(style(lid, "lid", (0.10, 0.11, 0.12)))
    latch = bd.Pos(0, 78, -100) * soft_box(40, 20, 12, 1)
    kids.append(style(latch, "lid_latch", (0.55, 0.57, 0.60)))

    # Connector block on side
    plug = bd.Pos(130, 0, 0) * soft_box(20, 80, 120, 1.5)
    kids.append(style(plug, "harness_plug", (0.20, 0.22, 0.24)))

    return bd.Compound(children=kids, label="fuse_relay_box")

if __name__ == "__main__":
    fuse_box()
