"""Shared helpers for AutoDiag CAD parts (mm)."""
from __future__ import annotations
from cadgen import build123d as bd

def style(shape, label, color=None):
    shape.label = label
    if color is not None:
        shape.color = bd.Color(*color) if not isinstance(color, bd.Color) else color
    return shape

def soft_box(x, y, z, r=0.8):
    b = bd.Box(x, y, z)
    try:
        rr = min(r, min(x, y, z) * 0.2)
        if rr > 0.05:
            return b.fillet(rr, b.edges())
    except Exception:
        pass
    return b

def soft_cyl(r, h, fr=0.4):
    c = bd.Cylinder(r, h)
    try:
        if fr > 0.05:
            return c.fillet(min(fr, r * 0.3, h * 0.2), c.edges())
    except Exception:
        pass
    return c
