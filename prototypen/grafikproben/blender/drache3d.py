"""Prozedurale 3D-Drachen für Grafikprobe E.

Baut Drachen aus einem Parameter-Dict ("Gene") mit Skin-Modifier-Skeletten,
Membranflügeln und prozeduralen Materialien und rendert sie mit EEVEE.

Aufruf:
  blender -b --factory-startup -P drache3d.py -- --art glutdrache --out ../bilder/e-glutdrache.png
  blender -b --factory-startup -P drache3d.py -- --art variation  --out ../bilder/e-variation.png
  blender -b --factory-startup -P drache3d.py -- --art glutdrache --glb glutdrache.glb
"""

import bpy
import math
import os
import random
import sys
import time

import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector

UP = Vector((0, 0, 1))


# ---------------------------------------------------------------------------
# Hilfsfunktionen: Splines
# ---------------------------------------------------------------------------

def _cr(p0, p1, p2, p3, t):
    t2, t3 = t * t, t * t * t
    return tuple(
        0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
        for a, b, c, d in zip(p0, p1, p2, p3)
    )


def spline(keys, dens=16):
    """Catmull-Rom durch Schlüsselpunkte (x, y, z, r) -> dichte Polylinie."""
    keys = [tuple(k) for k in keys]
    pts = [keys[0]] + keys + [keys[-1]]
    out = []
    for i in range(1, len(pts) - 2):
        for s in range(dens):
            out.append(_cr(pts[i - 1], pts[i], pts[i + 1], pts[i + 2], s / dens))
    out.append(keys[-1])
    return out


def resample(poly, step):
    """Gleichmäßige Abstände entlang der 3D-Bogenlänge."""
    cum = [0.0]
    for a, b in zip(poly, poly[1:]):
        cum.append(cum[-1] + math.dist(a[:3], b[:3]))
    total = cum[-1]
    n = max(2, int(total / step) + 1)
    out, j = [], 0
    for i in range(n):
        d = total * i / (n - 1)
        while j < len(cum) - 2 and cum[j + 1] < d:
            j += 1
        seg = cum[j + 1] - cum[j] or 1e-9
        t = (d - cum[j]) / seg
        out.append(tuple(a + (b - a) * t for a, b in zip(poly[j], poly[j + 1])))
    return out


def smooth_chain(keys, step=0.05, dens=16):
    return resample(spline(keys, dens), step)


# ---------------------------------------------------------------------------
# Geometrie-Bausteine
# ---------------------------------------------------------------------------

class Drache:
    def __init__(self, name, offset=Vector((0, 0, 0))):
        self.name = name
        self.coll = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(self.coll)
        self.objs = []
        self.offset = Vector(offset)
        self.anchor = bpy.data.objects.new(name + "_anker", None)
        self.anchor.location = self.offset
        self.coll.objects.link(self.anchor)

    def _link(self, ob):
        ob.location = self.offset
        self.coll.objects.link(ob)
        self.objs.append(ob)
        return ob

    def skin(self, pts, mat, name="teil", subsurf=2):
        """Skin-Kette aus Punkten (x, y, z, r)."""
        me = bpy.data.meshes.new(name)
        me.from_pydata([p[:3] for p in pts], [(i, i + 1) for i in range(len(pts) - 1)], [])
        ob = bpy.data.objects.new(name, me)
        mod = ob.modifiers.new("Skin", 'SKIN')
        mod.use_smooth_shade = True
        if len(me.skin_vertices) == 0:
            me.skin_vertices.new()
        sv = me.skin_vertices[0].data
        for i, p in enumerate(pts):
            r = max(p[3], 0.003)
            sv[i].radius = (r, r)
            sv[i].use_root = (i == 0)
        if subsurf:
            sub = ob.modifiers.new("Glatt", 'SUBSURF')
            sub.levels = subsurf
            sub.render_levels = subsurf
        me.materials.append(mat)
        return self._link(ob)

    def tube(self, keys, mat, name="teil", step=0.03, subsurf=2):
        return self.skin(smooth_chain(keys, step), mat, name, subsurf)

    def sphere(self, center, radius, mat, scale=(1, 1, 1), name="kugel", rot=None):
        me = bpy.data.meshes.new(name)
        import bmesh
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=16, radius=radius)
        bm.to_mesh(me)
        bm.free()
        for p in me.polygons:
            p.use_smooth = True
        me.materials.append(mat)
        ob = bpy.data.objects.new(name, me)
        self._link(ob)
        ob.location = self.offset + Vector(center)
        ob.scale = scale
        if rot is not None:
            ob.rotation_euler = rot
        return ob

    def mesh(self, verts, faces, mat, name="flaeche", smooth=True, subsurf=0, origin=None):
        me = bpy.data.meshes.new(name)
        o = Vector(origin) if origin is not None else Vector((0, 0, 0))
        me.from_pydata([tuple(Vector(v) - o) for v in verts], [], faces)
        me.validate()
        for p in me.polygons:
            p.use_smooth = smooth
        me.materials.append(mat)
        ob = bpy.data.objects.new(name, me)
        if subsurf:
            sub = ob.modifiers.new("Glatt", 'SUBSURF')
            sub.levels = subsurf
            sub.render_levels = subsurf
        self._link(ob)
        ob.location = self.offset + o
        return ob


def frame_at(pts, i):
    """Tangente, Seitenvektor, Oben-Vektor an Kettenpunkt i."""
    a = Vector(pts[max(i - 1, 0)][:3])
    b = Vector(pts[min(i + 1, len(pts) - 1)][:3])
    t = (b - a).normalized()
    side = UP.cross(t)
    if side.length < 1e-4:
        side = Vector((0, 1, 0))
    side.normalize()
    up = t.cross(side).normalized()
    return t, side, up


def nearest_index(pts, target):
    target = Vector(target)
    return min(range(len(pts)), key=lambda i: (Vector(pts[i][:3]) - target).length)


# ---------------------------------------------------------------------------
# Materialien
# ---------------------------------------------------------------------------

def _rgba(c):
    return (c[0], c[1], c[2], 1.0)


def _mix(nt, fac, a, b):
    n = nt.nodes.new('ShaderNodeMix')
    n.data_type = 'RGBA'
    ins = [s for s in n.inputs if s.type == 'RGBA']
    fin = [s for s in n.inputs if s.name == 'Factor' and s.type == 'VALUE'][0]
    for sock, val in ((fin, fac), (ins[0], a), (ins[1], b)):
        if isinstance(val, bpy.types.NodeSocket):
            nt.links.new(val, sock)
        elif sock.type == 'VALUE':
            sock.default_value = val
        else:
            sock.default_value = _rgba(val)
    return [s for s in n.outputs if s.type == 'RGBA'][0]


def _math(nt, op, a, b=None, clamp=False):
    n = nt.nodes.new('ShaderNodeMath')
    n.operation = op
    n.use_clamp = clamp
    for sock, val in zip(n.inputs, (a, b)):
        if val is None:
            continue
        if isinstance(val, bpy.types.NodeSocket):
            nt.links.new(val, sock)
        else:
            sock.default_value = val
    return n.outputs[0]


def _maprange(nt, val, fmin, fmax, tmin=0.0, tmax=1.0, smooth=True):
    n = nt.nodes.new('ShaderNodeMapRange')
    if smooth:
        n.interpolation_type = 'SMOOTHSTEP'
    nt.links.new(val, n.inputs['Value'])
    n.inputs['From Min'].default_value = fmin
    n.inputs['From Max'].default_value = fmax
    n.inputs['To Min'].default_value = tmin
    n.inputs['To Max'].default_value = tmax
    return n.outputs[0]


def new_material(name):
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(bsdf.outputs[0], out.inputs['Surface'])
    return m, nt, bsdf


def skin_material(name, g, anchor):
    """Haut: dunkler Rücken, heller Bauch, prozedurales Muster, Schuppen-Bump."""
    m, nt, bsdf = new_material(name)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    tc.object = anchor
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(geo.outputs['Normal'], sep.inputs[0])
    # 0 = Bauch (Normale nach unten), 1 = Rücken
    backness = _maprange(nt, sep.outputs['Z'], -0.55, 0.25)
    col = _mix(nt, backness, g['bauch'], g['ruecken'])

    # Muster
    pattern = g.get('muster', 'keins')
    ps = g.get('muster_groesse', 1.0)
    mask = None
    if pattern == 'flecken':
        vor = nt.nodes.new('ShaderNodeTexVoronoi')
        vor.inputs['Scale'].default_value = 3.2 / ps
        vor.inputs['Randomness'].default_value = 0.9
        nt.links.new(tc.outputs['Object'], vor.inputs['Vector'])
        mask = _maprange(nt, vor.outputs['Distance'], 0.34, 0.26)
    elif pattern == 'streifen':
        wave = nt.nodes.new('ShaderNodeTexWave')
        wave.wave_type = 'BANDS'
        wave.bands_direction = 'X'
        wave.inputs['Scale'].default_value = 1.1 / ps
        wave.inputs['Distortion'].default_value = 4.0
        wave.inputs['Detail'].default_value = 1.5
        nt.links.new(tc.outputs['Object'], wave.inputs['Vector'])
        mask = _maprange(nt, wave.outputs['Fac'], 0.62, 0.78)
    elif pattern == 'baender':
        wave = nt.nodes.new('ShaderNodeTexWave')
        wave.wave_type = 'BANDS'
        wave.bands_direction = 'X'
        wave.inputs['Scale'].default_value = 0.9 / ps
        wave.inputs['Distortion'].default_value = 1.0
        nt.links.new(tc.outputs['Object'], wave.inputs['Vector'])
        mask = _maprange(nt, wave.outputs['Fac'], 0.55, 0.65)
    if mask is not None:
        dorsal = _maprange(nt, sep.outputs['Z'], -0.25, 0.35)
        mask = _math(nt, 'MULTIPLY', mask, dorsal)
        mask = _math(nt, 'MULTIPLY', mask, g.get('muster_kontrast', 0.9))
        col = _mix(nt, mask, col, g['musterfarbe'])

    nt.links.new(col, bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = g.get('rauheit', 0.42)
    bsdf.inputs['Coat Weight'].default_value = g.get('glanz', 0.25)
    bsdf.inputs['Coat Roughness'].default_value = 0.25
    bsdf.inputs['Subsurface Weight'].default_value = 0.08
    bsdf.inputs['Subsurface Radius'].default_value = (0.3, 0.15, 0.1)
    bsdf.inputs['Subsurface Scale'].default_value = 0.05
    if g.get('perlmutt'):
        bsdf.inputs['Thin Film Thickness'].default_value = 520.0
        bsdf.inputs['Thin Film IOR'].default_value = 1.6
        bsdf.inputs['Coat Weight'].default_value = 0.6

    # Schuppen als Bump
    sc = nt.nodes.new('ShaderNodeTexVoronoi')
    sc.inputs['Scale'].default_value = g.get('schuppen', 26.0)
    nt.links.new(tc.outputs['Object'], sc.inputs['Vector'])
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.35
    bump.inputs['Distance'].default_value = 0.02
    nt.links.new(sc.outputs['Distance'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return m


def flat_material(name, color, rough=0.4, coat=0.0, emission=0.0, thin_film=0.0):
    m, nt, bsdf = new_material(name)
    bsdf.inputs['Base Color'].default_value = _rgba(color)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Coat Weight'].default_value = coat
    if emission:
        bsdf.inputs['Emission Color'].default_value = _rgba(color)
        bsdf.inputs['Emission Strength'].default_value = emission
    if thin_film:
        bsdf.inputs['Thin Film Thickness'].default_value = thin_film
    return m


def membrane_material(name, color, edge_color):
    """Flughaut: leicht durchscheinend, zum Rand hin dunkler."""
    m, nt, bsdf = new_material(name)
    bsdf.inputs['Base Color'].default_value = _rgba(color)
    bsdf.inputs['Roughness'].default_value = 0.55
    bsdf.inputs['Subsurface Weight'].default_value = 0.0
    out = [n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'][0]
    tc = nt.nodes.new('ShaderNodeTexCoord')
    vl = nt.nodes.new('ShaderNodeVectorMath')
    vl.operation = 'LENGTH'
    nt.links.new(tc.outputs['Object'], vl.inputs[0])
    fac = _maprange(nt, vl.outputs['Value'], 0.15, 2.0)
    inner = tuple(min(1.0, c * 1.35 + 0.06) for c in color)
    outer = tuple(c * 0.45 for c in color)
    col = _mix(nt, fac, inner, outer)
    nt.links.new(col, bsdf.inputs['Base Color'])
    trans = nt.nodes.new('ShaderNodeBsdfTranslucent')
    trans.inputs['Color'].default_value = _rgba(tuple(min(1.0, c * 1.4) for c in color))
    mix = nt.nodes.new('ShaderNodeMixShader')
    mix.inputs[0].default_value = 0.35
    nt.links.new(bsdf.outputs[0], mix.inputs[1])
    nt.links.new(trans.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs['Surface'])
    return m


# ---------------------------------------------------------------------------
# Körperteile
# ---------------------------------------------------------------------------

def add_spikes(d, body, mat, i_from, i_to, every, size, lean=0.5, flat=False):
    for i in range(i_from, i_to, every):
        p = Vector(body[i][:3])
        r = body[i][3]
        t, side, up = frame_at(body, i)
        s = size * (0.45 + 0.55 * min(1.0, r / 0.3))
        base = p + up * r * 0.8
        tip = base + (up * (1 - lean) - t * lean).normalized() * s * (1.0 if not flat else 0.6)
        mid = base.lerp(tip, 0.45)
        rb = s * (0.38 if not flat else 0.55)
        d.skin([(*base, rb), (*mid, rb * 0.55), (*tip, 0.004)], mat, "stachel", subsurf=1)


def add_leg(d, hip, knee, ankle, foot, r, mat_skin, mat_claw, toe_dir, side_sign, n_claws=3):
    """Bein als Skin-Kette mit Pfote und Krallen."""
    toe_dir = Vector(toe_dir).normalized()
    side = UP.cross(toe_dir).normalized()
    foot = Vector(foot)
    toe = foot + toe_dir * r * 1.3
    toe.z = foot.z - r * 0.1
    pts = [(*hip, r * 1.9), (*knee, r * 1.15), (*ankle, r * 0.85), (*foot, r * 1.0), (*toe, r * 0.8)]
    d.tube(pts, mat_skin, "bein", step=0.03)
    for k in range(n_claws):
        a = (k - (n_claws - 1) / 2) * 0.5
        dirk = (toe_dir * math.cos(a) + side * math.sin(a)).normalized()
        base = toe + dirk * r * 0.35 + side * math.sin(a) * r * 0.3
        mid = base + dirk * r * 0.55 + Vector((0, 0, -r * 0.05))
        tip = mid + dirk * r * 0.45 + Vector((0, 0, -r * 0.4))
        d.skin([(*base, r * 0.3), (*mid, r * 0.2), (*tip, 0.004)], mat_claw, "kralle", subsurf=1)


def add_wing(d, root, elbow, wrist, fingers, attach, mat_bone, mat_mem, bone_r=0.06, thumb=True, mat_claw=None, root_in=None):
    """Flügel: Knochen als Skin-Ketten, Membran als Fächer mit gebogenen Rändern."""
    root, elbow, wrist, attach = map(Vector, (root, elbow, wrist, attach))
    root_in = Vector(root_in) if root_in is not None else root
    fingers = [Vector(f) for f in fingers]
    d.tube([(*root, bone_r * 1.4), (*elbow, bone_r), (*wrist, bone_r * 0.85)], mat_bone, "fluegelarm", step=0.03)
    for f in fingers:
        mid = wrist.lerp(f, 0.5) + (f - wrist).cross(UP).normalized() * 0.0
        d.tube([(*wrist, bone_r * 0.6), (*mid, bone_r * 0.4), (*f, 0.006)], mat_bone, "finger", step=0.03)
    if thumb and mat_claw is not None:
        tdir = (wrist - elbow).normalized()
        tip = wrist + tdir * 0.18 + Vector((0, 0, 0.05))
        d.skin([(*wrist, bone_r * 0.5), (*tip, 0.004)], mat_claw, "daumen", subsurf=1)

    # Membran: Fächer vom Handgelenk aus, Ränder zwischen den Fingern nach innen gewölbt
    rim = []
    chain = fingers + [attach]
    for a, b in zip(chain, chain[1:]):
        rim.append(a)
        for s in (0.25, 0.5, 0.75):
            p = a.lerp(b, s)
            sag = math.sin(s * math.pi) * 0.28
            rim.append(p.lerp(wrist, sag))
    rim.append(attach)
    # Körperseite: von attach zurück über root und elbow
    # Körperkante liegt im Rumpf versteckt, damit die Membran nicht durch die Haut schimmert
    body_edge = [attach.lerp(root_in, s) for s in (0.33, 0.66)] + [root_in, root, root.lerp(elbow, 0.5), elbow, elbow.lerp(wrist, 0.5)]
    ring = rim + body_edge
    # Zentrum etwas in Richtung Flügelmitte versetzt, damit der Fächer nicht degeneriert
    center = wrist.lerp(sum(ring, Vector()) / len(ring), 0.35)
    verts = [center] + ring
    faces = []
    n = len(ring)
    for i in range(n):
        faces.append((0, 1 + i, 1 + (i + 1) % n))
    # Membran leicht wölben (Wind im Segel)
    normal = (fingers[0] - wrist).cross(attach - wrist).normalized()
    for k in range(1, len(verts)):
        dist = (verts[k] - wrist).length
        verts[k] = verts[k] + normal * 0.06 * math.sin(min(dist / 2.0, 1.0) * math.pi)
    d.mesh(verts, faces, mat_mem, "membran", smooth=True, subsurf=2, origin=wrist)


def add_head(d, body, g, mats):
    """Kopfdetails: Kiefer, Brauen, Augen, Nüstern, Hörner."""
    skin, horn, eye, pupil = mats['haut'], mats['horn'], mats['auge'], mats['pupille']
    tip = Vector(body[0][:3])
    hb_i = nearest_index(body, g['_kopf_hinten'])
    back = Vector(body[hb_i][:3])
    hr = g['kopf_r']
    fwd = (tip - back).normalized()
    side = UP.cross(fwd).normalized()
    up = fwd.cross(side).normalized()
    L = (tip - back).length

    # Unterkiefer
    j0 = back - up * hr * 0.45 + fwd * L * 0.05
    j1 = back.lerp(tip, 0.65) - up * hr * 0.55
    j2 = tip - up * hr * 0.25 - fwd * L * 0.04
    d.tube([(*j0, hr * 0.62), (*j1, hr * 0.42), (*j2, hr * 0.24)], skin, "kiefer")
    # Wangen
    for s in (-1, 1):
        c0 = back + side * s * hr * 0.45 - up * hr * 0.15
        c1 = back.lerp(tip, 0.35) + side * s * hr * 0.35 - up * hr * 0.25
        d.tube([(*c0, hr * 0.42), (*c1, hr * 0.28)], skin, "wange")
    # Augen + Brauen
    eye_c = back.lerp(tip, 0.3)
    for s in (-1, 1):
        ec = eye_c + side * s * hr * 0.62 + up * hr * 0.32
        er = hr * 0.24 * g.get('auge', 1.0)
        d.sphere(ec, er, eye, name="auge")
        pc = ec + side * s * er * 0.86 + fwd * er * 0.18
        rot = Matrix((fwd, side, up)).transposed().to_euler()
        d.sphere(pc, er * 0.62, pupil, scale=(0.32, 0.22, 0.95), name="pupille", rot=rot)
        b0 = ec - fwd * er * 1.2 + up * er * 0.9 - side * s * er * 0.2
        b1 = ec + fwd * er * 1.3 + up * er * 0.55 + side * s * er * 0.1
        d.tube([(*b0, er * 0.55), (*b1, er * 0.35)], skin, "braue")
        # Nüstern
        nc = tip - fwd * L * 0.12 + side * s * hr * 0.18 + up * hr * 0.12
        d.sphere(nc, hr * 0.07, pupil, scale=(1.4, 1.0, 0.7), name="nuester")

    # Fangzähne
    if g.get('zaehne', True):
        for s in (-1, 1):
            for k, f in enumerate((0.22, 0.42)):
                zb = tip - fwd * L * f + side * s * hr * (0.26 + 0.1 * k) - up * hr * 0.28
                zt = zb - up * hr * (0.28 - 0.08 * k) + fwd * hr * 0.03
                d.skin([(*zb, hr * 0.07), (*zt, 0.003)], mats['zahn'], "zahn", subsurf=1)

    # Hörner
    for pair in range(g.get('horn_paare', 1)):
        hl = g['horn_laenge'] * (1.0 - 0.45 * pair)
        hc = g['horn_kruemmung']
        for s in (-1, 1):
            base = back + side * s * hr * (0.5 + 0.15 * pair) + up * hr * (0.55 - 0.35 * pair) - fwd * hr * (0.1 + 0.25 * pair)
            pts = []
            n = 7
            for k in range(n):
                u = k / (n - 1)
                ang = u * hc * math.pi * 0.75
                # zuerst nach hinten, dann nach oben gekrümmt
                dirv = (-fwd * math.cos(ang) + up * math.sin(ang) * 0.9 + up * 0.35 + side * s * 0.25).normalized()
                if k == 0:
                    p = base
                else:
                    p = pts[-1][0] + dirv * (hl / (n - 1))
                pts.append((p, g.get('horn_r', 0.07) * (1 - u) * (1.0 - 0.3 * pair) + 0.004))
            d.tube([(*p, r) for p, r in pts], horn, "horn", step=0.02)
    return fwd, side, up, tip, back


# ---------------------------------------------------------------------------
# Arten
# ---------------------------------------------------------------------------

def make_mats(d, g):
    mats = {
        'haut': skin_material(d.name + "_haut", g, d.anchor),
        'horn': flat_material(d.name + "_horn", g.get('hornfarbe', (0.86, 0.79, 0.62)), rough=0.35, coat=0.3),
        'kralle': flat_material(d.name + "_kralle", g.get('krallenfarbe', (0.12, 0.1, 0.09)), rough=0.3, coat=0.4),
        'auge': flat_material(d.name + "_auge", g.get('augenfarbe', (1.0, 0.72, 0.08)), rough=0.08, coat=1.0, emission=0.25),
        'pupille': flat_material(d.name + "_pupille", (0.01, 0.01, 0.01), rough=0.05, coat=1.0),
        'zahn': flat_material(d.name + "_zahn", (0.95, 0.93, 0.85), rough=0.3, coat=0.3),
        'stachel': flat_material(d.name + "_stachel", g.get('stachelfarbe', g['musterfarbe']), rough=0.35, coat=0.3),
    }
    mem = g.get('membranfarbe', tuple(c * 0.85 for c in g['ruecken']))
    mats['membran'] = membrane_material(d.name + "_membran", mem, g['musterfarbe'])
    mats['knochen'] = flat_material(d.name + "_knochen", g.get('knochenfarbe', tuple(c * 0.75 for c in g['ruecken'])), rough=0.45, coat=0.2)
    return mats


def build_quadruped(d, g):
    """Glutdrache-Bauplan: vier Beine, zwei Flügel."""
    H = g['bein_laenge']
    br = g['koerper_r']
    bl = g['koerper_laenge']
    chest = Vector((bl / 2, 0, H + 0.08))
    mid = Vector((0, 0, H))
    hips = Vector((-bl / 2, 0, H - 0.02))
    a = math.radians(g['hals_winkel'])
    ndir = Vector((math.cos(a), 0, math.sin(a)))
    nbase = chest + Vector((br * 0.55, 0, br * 0.35))
    ntop = nbase + ndir * g['hals_laenge']
    hdir_a = math.radians(-g.get('kopf_neigung', 12))
    hdir = Vector((math.cos(hdir_a), 0, math.sin(hdir_a)))
    hr = g['kopf_r']
    hback = ntop + Vector((hr * 0.4, 0, hr * 0.5))
    hl = g['kopf_laenge']
    tl = g['schwanz_laenge']
    curl = g.get('schwanz_kringel', 0.6)
    keys = [
        (*(hback + hdir * hl), hr * 0.38),
        (*(hback + hdir * hl * 0.72), hr * 0.62),
        (*(hback + hdir * hl * 0.3), hr * 0.95),
        (*hback, hr * 0.9),
        (*ntop, g['hals_r'] * 0.85),
        (*nbase.lerp(ntop, 0.5), g['hals_r']),
        (*nbase, br * 0.62),
        (*chest, br),
        (*mid, br * 0.94),
        (*hips, br * 0.8),
        (hips.x - tl * 0.18, 0.0, H - 0.18, br * 0.55),
        (hips.x - tl * 0.42, -curl * 0.25, H * 0.42, br * 0.36),
        (hips.x - tl * 0.66, -curl * 0.55, 0.16, br * 0.22),
        (hips.x - tl * 0.86, -curl * 0.35, 0.12, br * 0.12),
        (hips.x - tl, curl * 0.2, 0.14, 0.02),
    ]
    g['_kopf_hinten'] = hback
    body = smooth_chain(keys, 0.04)
    mats = make_mats(d, g)
    d.skin(body, mats['haut'], "koerper", subsurf=3)
    add_head(d, body, g, mats)

    # Rückenstacheln: vom Hinterkopf bis zur Schwanzspitze
    i0 = nearest_index(body, ntop)
    add_spikes(d, body, mats['stachel'], i0, len(body) - 6, g.get('stachel_abstand', 4), g.get('stachel', 0.16))

    # Beine
    lr = g['bein_r']
    for s in (-1, 1):
        y = s * br * 0.62
        sh = Vector((chest.x - 0.05, y, H - br * 0.15))
        add_leg(d, sh, sh + Vector((-0.12, s * 0.06, -H * 0.45)), Vector((sh.x + 0.02, y + s * 0.05, 0.16)),
                Vector((sh.x + 0.14, y + s * 0.05, 0.07)), lr, mats['haut'], mats['kralle'], (1, 0, -0.1), s)
        hp = Vector((hips.x + 0.08, s * br * 0.6, H - br * 0.05))
        add_leg(d, hp, hp + Vector((0.28, s * 0.08, -H * 0.42)), Vector((hp.x - 0.12, s * (br * 0.62 + 0.06), 0.22)),
                Vector((hp.x + 0.06, s * (br * 0.62 + 0.06), 0.07)), lr * 1.15, mats['haut'], mats['kralle'], (1, 0, -0.1), s)

    # Flügel
    if g.get('fluegel', True):
        ws = g['spannweite']
        for s in (-1, 1):
            root = Vector((chest.x - 0.05, s * br * 0.45, H + br * 0.72))
            elbow = root + Vector((-0.35, s * 0.55, 0.55)) * ws
            wrist = elbow + Vector((0.3, s * 0.45, 0.7)) * ws
            fingers = [
                wrist + Vector((-0.35, s * 0.85, 0.45)) * ws,
                wrist + Vector((-0.95, s * 0.9, 0.05)) * ws,
                wrist + Vector((-1.45, s * 0.65, -0.5)) * ws,
                wrist + Vector((-1.75, s * 0.25, -1.0)) * ws,
            ]
            attach = Vector((hips.x + 0.15, s * br * 0.15, H + br * 0.25))
            root_in = Vector((root.x - 0.05, s * br * 0.15, H + br * 0.3))
            add_wing(d, root, elbow, wrist, fingers, attach, mats['knochen'], mats['membran'], 0.055 * ws,
                     mat_claw=mats['kralle'], root_in=root_in)
    return body


def build_wyvern(d, g):
    """Wyvern: zwei Beine, Flügel als Arme, Giftstachel."""
    br = g['koerper_r']
    hr = g['kopf_r']
    hips = Vector((-0.25, 0, 1.12))
    belly = Vector((0.2, 0, 1.28))
    chest = Vector((0.62, 0, 1.52))
    nbase = Vector((0.88, 0, 1.82))
    nmid = Vector((1.02, 0, 2.2))
    ntop = Vector((1.0, 0, 2.55))
    hback = ntop + Vector((0.12, 0, 0.1))
    hdir = Vector((math.cos(math.radians(-18)), 0, math.sin(math.radians(-18))))
    hl = g['kopf_laenge']
    keys = [
        (*(hback + hdir * hl), hr * 0.32),
        (*(hback + hdir * hl * 0.72), hr * 0.58),
        (*(hback + hdir * hl * 0.3), hr * 0.92),
        (*hback, hr * 0.85),
        (*ntop, 0.11),
        (*nmid, 0.13),
        (*nbase, 0.19),
        (*chest, br),
        (*belly, br * 1.02),
        (*hips, br * 0.85),
        (-0.85, 0.0, 0.92, br * 0.55),
        (-1.55, -0.25, 0.6, br * 0.36),
        (-2.35, -0.55, 0.38, br * 0.22),
        (-3.05, -0.35, 0.32, br * 0.12),
        (-3.55, 0.15, 0.4, 0.03),
    ]
    g['_kopf_hinten'] = hback
    body = smooth_chain(keys, 0.035)
    mats = make_mats(d, g)
    d.skin(body, mats['haut'], "koerper", subsurf=3)
    add_head(d, body, g, mats)
    i0 = nearest_index(body, ntop)
    add_spikes(d, body, mats['stachel'], i0, len(body) - 8, 4, g.get('stachel', 0.1))

    # Giftstachel: Pfeilspitze am Schwanzende
    t, side, up = frame_at(body, len(body) - 1)
    tipb = Vector(body[-1][:3])
    for s in (-1, 1):
        barb = tipb - t * 0.12 + side * s * 0.13 - up * 0.02
        d.skin([(*(tipb - t * 0.02), 0.045), (*barb, 0.004)], mats['kralle'], "widerhaken", subsurf=1)
    d.skin([(*(tipb - t * 0.05), 0.06), (*(tipb + t * 0.18), 0.035), (*(tipb + t * 0.42), 0.003)], mats['kralle'], "giftstachel", subsurf=1)

    # Hinterbeine (kräftig, vogelartig)
    lr = g['bein_r']
    for s in (-1, 1):
        hp = Vector((-0.15, s * br * 0.72, 1.12))
        add_leg(d, hp, Vector((0.18, s * (br * 0.85), 0.68)), Vector((-0.12, s * (br * 0.85), 0.28)),
                Vector((0.06, s * (br * 0.85), 0.07)), lr, mats['haut'], mats['kralle'], (1, 0, -0.1), s, n_claws=3)
    # Flügel als Arme
    ws = g['spannweite']
    for s in (-1, 1):
        root = Vector((0.66, s * br * 0.6, 1.66))
        elbow = root + Vector((-0.3, s * 0.45, 0.72)) * ws
        wrist = elbow + Vector((0.32, s * 0.38, 0.78)) * ws
        fingers = [
            wrist + Vector((-0.3, s * 0.72, 0.5)) * ws,
            wrist + Vector((-0.95, s * 0.78, 0.05)) * ws,
            wrist + Vector((-1.45, s * 0.55, -0.6)) * ws,
            wrist + Vector((-1.6, s * 0.22, -1.2)) * ws,
        ]
        attach = Vector((-0.4, s * br * 0.15, 1.15))
        root_in = Vector((0.6, s * br * 0.15, 1.58))
        add_wing(d, root, elbow, wrist, fingers, attach, mats['knochen'], mats['membran'], 0.06 * ws,
                 mat_claw=mats['kralle'], root_in=root_in)
    return body


def build_lindwurm(d, g):
    """Lindwurm: Schlangenleib, kurze Vorderbeine, Panzerplatten, keine Flügel."""
    br = g['koerper_r']
    hr = g['kopf_r']
    hback = Vector((1.98, -0.12, 1.72))
    hdir = Vector((math.cos(math.radians(-14)), -0.15, math.sin(math.radians(-14)))).normalized()
    hl = g['kopf_laenge']
    keys = [
        (*(hback + hdir * hl), hr * 0.42),
        (*(hback + hdir * hl * 0.7), hr * 0.66),
        (*(hback + hdir * hl * 0.3), hr * 0.98),
        (*hback, hr * 0.92),
        (1.78, -0.06, 1.45, br * 0.6),
        (1.58, 0.04, 1.0, br * 0.68),
        (1.32, 0.2, 0.55, br * 0.85),
        (0.9, 0.4, br, br),
        (0.25, 0.7, br * 0.98, br * 1.02),
        (-0.55, 0.45, br * 0.95, br),
        (-1.2, -0.25, br * 0.9, br * 0.92),
        (-1.85, -0.75, br * 0.8, br * 0.8),
        (-2.6, -0.6, br * 0.62, br * 0.62),
        (-3.15, 0.05, br * 0.45, br * 0.45),
        (-3.35, 0.75, 0.2, br * 0.28),
        (-3.1, 1.25, 0.12, 0.03),
    ]
    g['_kopf_hinten'] = hback
    body = smooth_chain(keys, 0.04)
    mats = make_mats(d, g)
    mats['platte'] = flat_material(d.name + "_platte", g['musterfarbe'], rough=0.5, coat=0.2)
    d.skin(body, mats['haut'], "koerper", subsurf=3)
    add_head(d, body, g, mats)
    # Panzerplatten: breite, flache Rückenschilde
    i0 = nearest_index(body, (1.5, 0, 0.9))
    add_spikes(d, body, mats['stachel'], i0, len(body) - 5, 3, g.get('stachel', 0.24), lean=0.55, flat=True)
    # Kurze, kräftige Vorderbeine
    li = nearest_index(body, (0.75, 0.48, br))
    p = Vector(body[li][:3])
    t, side, up = frame_at(body, li)
    lr = g['bein_r']
    for s in (-1, 1):
        sh = p + side * s * br * 0.6
        foot = sh + side * s * 0.42 + t * 0.22
        foot.z = 0.08
        knee = sh.lerp(foot, 0.5) + side * s * 0.12 + Vector((0, 0, 0.14))
        add_leg(d, sh, knee, foot + Vector((0, 0, 0.08)) - t * 0.05, foot, lr, mats['haut'], mats['kralle'],
                t + side * s * 0.3, s, n_claws=4)
    return body


def build_himmelsdrache(d, g):
    """Himmelsdrache: sehr lang, schwebend, ohne Flügel, Mähne und Barthaare."""
    br = g['koerper_r']
    hr = g['kopf_r']
    hback = Vector((2.25, 0.0, 2.55))
    hdir = Vector((math.cos(math.radians(-8)), 0.05, math.sin(math.radians(-8)))).normalized()
    hl = g['kopf_laenge']
    keys = [
        (*(hback + hdir * hl), hr * 0.4),
        (*(hback + hdir * hl * 0.72), hr * 0.6),
        (*(hback + hdir * hl * 0.3), hr * 0.92),
        (*hback, hr * 0.85),
        (1.9, 0.0, 2.25, br * 0.85),
        (1.4, 0.35, 1.75, br),
        (0.7, 0.75, 1.55, br),
        (0.0, 0.55, 2.05, br),
        (-0.55, -0.15, 2.45, br * 0.97),
        (-1.2, -0.75, 2.1, br * 0.93),
        (-1.75, -0.6, 1.45, br * 0.86),
        (-2.35, 0.1, 1.2, br * 0.76),
        (-2.95, 0.7, 1.5, br * 0.6),
        (-3.45, 0.55, 2.05, br * 0.42),
        (-3.7, -0.05, 2.3, br * 0.25),
        (-3.95, -0.45, 2.15, 0.02),
    ]
    g['_kopf_hinten'] = hback
    body = smooth_chain(keys, 0.04)
    mats = make_mats(d, g)
    mats['maehne'] = flat_material(d.name + "_maehne", g['maehnenfarbe'], rough=0.6, coat=0.0, thin_film=380)
    d.skin(body, mats['haut'], "koerper", subsurf=3)
    fwd, side, up, tip, back = add_head(d, body, g, mats)

    # Barthaare: lang, geschwungen
    for s in (-1, 1):
        base = tip - fwd * 0.12 + side * s * hr * 0.25
        pts = []
        p = base
        for k in range(9):
            u = k / 8
            dirv = (side * s * (0.8 - 0.4 * u) - fwd * (0.35 + 0.9 * u) + up * (0.05 - 0.8 * u + 0.25 * math.sin(u * 7.0))).normalized()
            pts.append((*p, 0.02 * (1 - u) + 0.004))
            p = p + dirv * 0.14
        d.tube(pts, mats['maehne'], "barthaar", step=0.02)
    # Mähne: Büschel entlang Hals und Rücken
    i_end = nearest_index(body, (0.0, 0.55, 2.05))
    for i in range(nearest_index(body, hback) + 2, i_end, 2):
        p = Vector(body[i][:3])
        r = body[i][3]
        t, sd, upv = frame_at(body, i)
        for s in (-1, 0, 1):
            base = p + upv * r * 0.7 + sd * s * r * 0.35
            dirv = (upv * 0.6 - t * 1.0 + sd * s * 0.5).normalized()
            mid = base + dirv * 0.18
            tipm = mid + (dirv - upv * 0.4).normalized() * 0.18
            d.skin([(*base, 0.05), (*mid, 0.03), (*tipm, 0.004)], mats['maehne'], "maehne", subsurf=1)
    # Schwanzquaste
    tt = Vector(body[-1][:3])
    for k in range(7):
        a = k / 7 * math.tau
        dirv = (Vector((-1, 0, 0)) + Vector((0, math.cos(a), math.sin(a))) * 0.6).normalized()
        b = Vector(body[-6][:3])
        d.skin([(*b, 0.06), (*(b + dirv * 0.25), 0.035), (*(b + dirv * 0.5 + Vector((0, 0, -0.08))), 0.004)],
               mats['maehne'], "quaste", subsurf=1)
    # Rückenkamm (kleine Flossen)
    add_spikes(d, body, mats['stachel'], i_end, len(body) - 8, 4, g.get('stachel', 0.09), lean=0.6)
    # Geweihartige Hörner werden in add_head erzeugt; zusätzliche Verzweigung
    # Kleine Beine im Flug
    lr = g['bein_r']
    for frac_pt in ((1.2, 0.45, 1.68), (-1.65, -0.65, 1.55)):
        i = nearest_index(body, frac_pt)
        p = Vector(body[i][:3])
        t, sd, upv = frame_at(body, i)
        for s in (-1, 1):
            sh = p + sd * s * br * 0.7 - upv * br * 0.2
            knee = sh + sd * s * 0.12 - upv * 0.18 + t * 0.1
            ankle = knee - upv * 0.16 - t * 0.12
            foot = ankle - upv * 0.05 + t * 0.06
            add_leg(d, sh, knee, ankle, foot, lr, mats['haut'], mats['kralle'], t - upv * 0.4, s, n_claws=4)
    return body


# ---------------------------------------------------------------------------
# Gene der Beispielarten
# ---------------------------------------------------------------------------

ARTEN = {
    'glutdrache': dict(
        bauplan='vierbeiner', koerper_r=0.47, koerper_laenge=1.35, bein_laenge=1.0, bein_r=0.125,
        hals_laenge=0.95, hals_r=0.21, hals_winkel=52, kopf_laenge=0.7, kopf_r=0.235, kopf_neigung=12, auge=1.15,
        schwanz_laenge=2.8, schwanz_kringel=0.7, horn_laenge=0.55, horn_kruemmung=0.65, horn_paare=2, horn_r=0.07,
        spannweite=1.0, stachel=0.17,
        ruecken=(0.62, 0.07, 0.03), bauch=(1.0, 0.62, 0.22), musterfarbe=(0.22, 0.02, 0.02),
        muster='streifen', muster_groesse=1.0, hornfarbe=(0.2, 0.14, 0.11), stachelfarbe=(0.28, 0.04, 0.03),
        augenfarbe=(1.0, 0.8, 0.1), membranfarbe=(0.85, 0.28, 0.08),
    ),
    'wyvern': dict(
        bauplan='wyvern', koerper_r=0.3, bein_r=0.1, kopf_laenge=0.58, kopf_r=0.16,
        horn_laenge=0.42, horn_kruemmung=0.25, horn_paare=1, horn_r=0.05, spannweite=1.15, stachel=0.1,
        ruecken=(0.05, 0.38, 0.32), bauch=(0.7, 0.85, 0.45), musterfarbe=(0.02, 0.15, 0.13),
        muster='flecken', muster_groesse=0.6, hornfarbe=(0.88, 0.84, 0.7), stachelfarbe=(0.04, 0.2, 0.17),
        augenfarbe=(0.85, 1.0, 0.2), membranfarbe=(0.15, 0.55, 0.45), krallenfarbe=(0.18, 0.08, 0.2),
    ),
    'lindwurm': dict(
        bauplan='lindwurm', koerper_r=0.38, bein_r=0.15, kopf_laenge=0.66, kopf_r=0.25, auge=1.1,
        horn_laenge=0.38, horn_kruemmung=0.15, horn_paare=2, horn_r=0.07, stachel=0.2,
        ruecken=(0.36, 0.22, 0.09), bauch=(0.88, 0.7, 0.38), musterfarbe=(0.16, 0.09, 0.04),
        muster='baender', muster_groesse=0.8, muster_kontrast=0.75, zaehne=True, hornfarbe=(0.75, 0.66, 0.5), stachelfarbe=(0.55, 0.4, 0.2),
        augenfarbe=(1.0, 0.55, 0.05), rauheit=0.6, glanz=0.1, schuppen=18.0,
    ),
    'himmelsdrache': dict(
        bauplan='himmelsdrache', koerper_r=0.25, bein_r=0.075, kopf_laenge=0.66, kopf_r=0.19, auge=1.15,
        horn_laenge=0.5, horn_kruemmung=0.9, horn_paare=1, horn_r=0.045, stachel=0.09,
        ruecken=(0.12, 0.36, 0.9), bauch=(0.9, 0.93, 0.98), musterfarbe=(0.05, 0.14, 0.55),
        muster='flecken', muster_groesse=0.45, muster_kontrast=0.6, hornfarbe=(0.95, 0.88, 0.7),
        stachelfarbe=(0.85, 0.9, 1.0), maehnenfarbe=(0.97, 0.97, 1.0), augenfarbe=(0.3, 0.9, 1.0),
        perlmutt=True, schuppen=34.0,
    ),
}

# Kamerawinkel (Azimut, Elevation) je Art
KAMERA = {
    'glutdrache': (-48, 14),
    'wyvern': (-45, 12),
    'lindwurm': (-72, 22),
    'himmelsdrache': (-62, 16),
}

BAUER = {
    'vierbeiner': build_quadruped,
    'wyvern': build_wyvern,
    'lindwurm': build_lindwurm,
    'himmelsdrache': build_himmelsdrache,
}


def geschwister(n, seed=7):
    """Glutdrachen-Geschwister: stufenlose Variation einzelner Gene."""
    rng = random.Random(seed)
    base = ARTEN['glutdrache']
    out = []
    for i in range(n):
        g = dict(base)

        def j(key, spread):
            g[key] = base[key] * (1 + rng.uniform(-spread, spread))
        j('koerper_r', 0.15)
        j('koerper_laenge', 0.15)
        j('hals_laenge', 0.35)
        j('kopf_laenge', 0.12)
        j('schwanz_laenge', 0.2)
        j('horn_laenge', 0.55)
        j('spannweite', 0.18)
        j('stachel', 0.4)
        g['hals_winkel'] = base['hals_winkel'] + rng.uniform(-12, 12)
        g['horn_kruemmung'] = rng.uniform(0.2, 1.0)
        g['horn_paare'] = rng.choice([1, 2, 2])
        # Farbe: Rot-Orange-Spektrum, Helligkeit variiert
        hue_shift = rng.uniform(-0.06, 0.1)
        lum = rng.uniform(0.75, 1.25)
        g['ruecken'] = tuple(min(1, max(0, c * lum + d)) for c, d in zip(base['ruecken'], (0, hue_shift * 2.5, 0)))
        g['membranfarbe'] = tuple(min(1, max(0, c * lum + d)) for c, d in zip(base['membranfarbe'], (0, hue_shift * 2.0, 0)))
        g['muster'] = rng.choice(['streifen', 'flecken', 'streifen', 'keins'])
        g['muster_groesse'] = rng.uniform(0.6, 1.4)
        g['muster_kontrast'] = rng.uniform(0.5, 1.0)
        out.append(g)
    return out


# ---------------------------------------------------------------------------
# Szene, Licht, Kamera
# ---------------------------------------------------------------------------

def setup_scene(res=(1024, 768), samples=48):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE'
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = False
    sc.render.image_settings.file_format = 'PNG'
    ee = sc.eevee
    ee.taa_render_samples = samples
    for attr, val in (('use_raytracing', True), ('use_shadows', True), ('use_gtao', True),
                      ('shadow_ray_count', 2), ('shadow_step_count', 8)):
        if hasattr(ee, attr):
            try:
                setattr(ee, attr, val)
            except Exception:
                pass
    sc.view_settings.view_transform = 'AgX'
    looks = [l.identifier for l in sc.view_settings.bl_rna.properties['look'].enum_items]
    for cand in ('AgX - Punchy', 'Punchy'):
        if cand in looks:
            sc.view_settings.look = cand
            break
    sc.view_settings.exposure = -0.1
    print('LOOK', sc.view_settings.look, looks)

    world = bpy.data.worlds.new("Welt")
    sc.world = world
    try:
        world.use_nodes = True
    except Exception:
        pass
    bg = world.node_tree.nodes.get("Background") or world.node_tree.nodes.new('ShaderNodeBackground')
    if not bg.outputs[0].is_linked:
        out = world.node_tree.nodes.get("World Output") or world.node_tree.nodes.new('ShaderNodeOutputWorld')
        world.node_tree.links.new(bg.outputs[0], out.inputs['Surface'])
    bg.inputs['Color'].default_value = (0.82, 0.84, 0.88, 1)
    bg.inputs['Strength'].default_value = 0.35
    return sc


def add_backdrop(center, az, dist_back=6.0):
    """Hohlkehle (Studio-Hintergrund), gegenüber der Kamera ausgerichtet."""
    import bmesh
    bm = bmesh.new()
    W, R, Hh = 40.0, 5.0, 25.0
    prof = [(-40.0, 0.0), (dist_back, 0.0)]
    for k in range(1, 13):
        a = k / 12 * math.pi / 2
        prof.append((dist_back + R * math.sin(a), R * (1 - math.cos(a))))
    prof.append((dist_back + R, Hh))
    rows = []
    for y, z in prof:
        rows.append([bm.verts.new((x, y, z)) for x in (-W, W)])
    for r0, r1 in zip(rows, rows[1:]):
        bm.faces.new((r0[0], r0[1], r1[1], r1[0]))
    me = bpy.data.meshes.new("hintergrund")
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new("hintergrund", me)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = (center.x, center.y, 0)
    ob.rotation_euler = (0, 0, az + math.pi / 2)
    m = flat_material("boden", (0.62, 0.64, 0.68), rough=0.85)
    me.materials.append(m)
    return ob


def add_lights(center, az):
    def area(name, energy, size, az_off, el, dist, color=(1, 1, 1)):
        ld = bpy.data.lights.new(name, 'AREA')
        ld.energy = energy
        ld.size = size
        ld.color = color
        ob = bpy.data.objects.new(name, ld)
        bpy.context.scene.collection.objects.link(ob)
        a = az + math.radians(az_off)
        e = math.radians(el)
        ob.location = center + Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))) * dist
        ob.rotation_euler = (center - ob.location).to_track_quat('-Z', 'Y').to_euler()
        return ob
    area("Hauptlicht", 1300, 5, 35, 50, 9, (1.0, 0.95, 0.88))
    area("Fuelllicht", 350, 8, -70, 20, 10, (0.8, 0.88, 1.0))
    area("Kantenlicht", 1100, 4, 165, 35, 8, (1.0, 0.93, 0.85))
    sun = bpy.data.lights.new("Sonne", 'SUN')
    sun.energy = 0.5
    sun.angle = math.radians(8)
    so = bpy.data.objects.new("Sonne", sun)
    bpy.context.scene.collection.objects.link(so)
    so.rotation_euler = (math.radians(35), 0, az + math.radians(40))


def world_points(objs):
    dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for ob in objs:
        obe = ob.evaluated_get(dg)
        mw = obe.matrix_world
        for c in obe.bound_box:
            pts.append(mw @ Vector(c))
    return pts


def place_camera(pts, az, el, lens=50, margin=0.06):
    sc = bpy.context.scene
    cd = bpy.data.cameras.new("Kamera")
    cd.lens = lens
    cam = bpy.data.objects.new("Kamera", cd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    center = (lo + hi) / 2
    dirv = Vector((math.cos(az) * math.cos(el), math.sin(az) * math.cos(el), math.sin(el)))
    aspect = sc.render.resolution_y / sc.render.resolution_x

    def project(dist):
        cam.location = center + dirv * dist
        cam.rotation_euler = (center - cam.location).to_track_quat('-Z', 'Y').to_euler()
        bpy.context.view_layer.update()
        return [world_to_camera_view(sc, cam, p) for p in pts]

    def fits(dist):
        for v in project(dist):
            if v.z <= 0 or not (margin <= v.x <= 1 - margin and margin <= v.y <= 1 - margin):
                return False
        return True

    for _ in range(3):
        lo_d, hi_d = 0.5, 200.0
        for _ in range(30):
            m = (lo_d + hi_d) / 2
            if fits(m):
                hi_d = m
            else:
                lo_d = m
        vs = project(hi_d)
        cx = (min(v.x for v in vs) + max(v.x for v in vs)) / 2
        cy = (min(v.y for v in vs) + max(v.y for v in vs)) / 2
        cd.shift_x += (cx - 0.5)
        cd.shift_y += (cy - 0.5) * aspect
    project(hi_d)
    return cam, center, hi_d


# ---------------------------------------------------------------------------
# Ablauf
# ---------------------------------------------------------------------------

def build(name, g, offset=Vector((0, 0, 0))):
    d = Drache(name, offset)
    BAUER[g['bauplan']](d, dict(g))
    return d


def render_single(art, out, res=(1024, 768), az_deg=-48, el_deg=14, samples=48):
    sc = setup_scene(res, samples)
    d = build(art, ARTEN[art])
    az, el = math.radians(az_deg), math.radians(el_deg)
    pts = world_points(d.objs)
    cam, center, dist = place_camera(pts, az, el, margin=0.07)
    add_backdrop(center, az, dist_back=max(4.0, (max(p.x for p in pts) - min(p.x for p in pts)) * 0.6))
    add_lights(center, az)
    sc.render.filepath = out
    t0 = time.time()
    bpy.ops.render.render(write_still=True)
    print(f"RENDER {art}: {time.time() - t0:.1f}s -> {out}")
    return d


def render_variation(out, n=6, cols=3, tile=(600, 450), samples=32):
    sibs = geschwister(n)
    tiles = []
    tmpdir = os.path.join(os.path.dirname(out), ".tmp_variation")
    os.makedirs(tmpdir, exist_ok=True)
    fixed = None
    for i, g in enumerate(sibs):
        sc = setup_scene(tile, samples)
        d = build(f"geschwister{i}", g)
        az, el = math.radians(-48), math.radians(14)
        if fixed is None:
            # Kamera am ersten Geschwister ausrichten (mit Reserve), dann für alle gleich lassen,
            # damit Größenunterschiede sichtbar bleiben
            pts = world_points(d.objs)
            cam, center, dist = place_camera(pts, az, el, margin=0.13)
            fixed = (center.copy(), dist, cam.data.shift_x, cam.data.shift_y)
        else:
            center, dist, sx, sy = fixed
            cd = bpy.data.cameras.new("Kamera")
            cd.lens = 50
            cd.shift_x, cd.shift_y = sx, sy
            cam = bpy.data.objects.new("Kamera", cd)
            sc.collection.objects.link(cam)
            sc.camera = cam
            dirv = Vector((math.cos(az) * math.cos(el), math.sin(az) * math.cos(el), math.sin(el)))
            cam.location = center + dirv * dist
            cam.rotation_euler = (center - cam.location).to_track_quat('-Z', 'Y').to_euler()
        add_backdrop(fixed[0], az, 4.5)
        add_lights(fixed[0], az)
        path = os.path.join(tmpdir, f"g{i}.png")
        sc.render.filepath = path
        t0 = time.time()
        bpy.ops.render.render(write_still=True)
        print(f"RENDER geschwister{i}: {time.time() - t0:.1f}s")
        tiles.append(path)
    # Kacheln zusammensetzen
    rows = math.ceil(n / cols)
    W, H = tile
    gap = 6
    BW, BH = cols * W + (cols - 1) * gap, rows * H + (rows - 1) * gap
    big = np.ones((BH, BW, 4), dtype=np.float32)
    for i, p in enumerate(tiles):
        img = bpy.data.images.load(p)
        arr = np.empty(W * H * 4, dtype=np.float32)
        img.pixels.foreach_get(arr)
        arr = arr.reshape(H, W, 4)
        r, c = divmod(i, cols)
        # Blender-Bilder beginnen unten links
        y0 = (rows - 1 - r) * (H + gap)
        x0 = c * (W + gap)
        big[y0:y0 + H, x0:x0 + W] = arr
    outimg = bpy.data.images.new("variation", BW, BH, alpha=True)
    outimg.pixels.foreach_set(big.ravel())
    outimg.filepath_raw = out
    outimg.file_format = 'PNG'
    outimg.save()
    for p in tiles:
        os.remove(p)
    os.rmdir(tmpdir)
    print(f"VARIATION -> {out}")


def export_glb(art, path):
    setup_scene()
    d = build(art, ARTEN[art])
    bpy.ops.object.select_all(action='DESELECT')
    for ob in d.objs:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = d.objs[0]
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_apply=True, export_format='GLB')
    print(f"GLB -> {path}")


def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    args = {}
    k = 0
    while k < len(argv):
        if argv[k].startswith('--'):
            args[argv[k][2:]] = argv[k + 1] if k + 1 < len(argv) else ''
            k += 2
        else:
            k += 1
    art = args.get('art', 'glutdrache')
    samples = int(args.get('samples', 48))
    if 'glb' in args:
        export_glb(art, os.path.abspath(args['glb']))
        return
    out = os.path.abspath(args.get('out', f'e-{art}.png'))
    if art == 'variation':
        render_variation(out, samples=min(samples, 32))
    else:
        az0, el0 = KAMERA.get(art, (-48, 14))
        render_single(art, out, samples=samples, az_deg=float(args.get('az', az0)), el_deg=float(args.get('el', el0)))


if __name__ == "__main__":
    main()
