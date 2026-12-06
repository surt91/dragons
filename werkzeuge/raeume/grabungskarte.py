"""Grabungskarte (D6, 2026-12-06): 6 randlose Geländekacheln + 46 integrierte Kombi-Kacheln.

Verfahren (vom Auftraggeber am 2026-12-06 anhand von `d6-probe-v2` freigegeben):
1. Zuerst entstehen die 6 reinen Geländekacheln (`wiese`, `wald`, `fels`, `sand`, `heide`, `moos`) per Text-zu-Bild
   (512 × 512 px, ohne Rand/Vignette).
2. Danach entsteht jede der 46 in den vier Schatzsuchen (`packages/kern/src/spiel/daten/schatzsuchen.ts`) real
   vorkommenden `(Gelände, Landmarke)`-Kombinationen per **Qwen-Image 2.1 Edit** direkt auf der fertigen Geländekachel,
   damit Farbton, Papierstruktur und Beleuchtung zu 100 % mit den umgebenden Geländefeldern übereinstimmen.
3. Auslieferung nach `packages/app/src/raeume/bilder/minispiele/karte-<gelaende>.webp` bzw.
   `karte-<gelaende>-<landmarke>.webp` (256 × 256, WebP q82, `vorladen: "bedarf"`).

Aufruf:
    python3 -I werkzeuge/raeume/grabungskarte.py erzeugen
    python3 -I werkzeuge/raeume/grabungskarte.py liefern
"""

from __future__ import annotations

import json
import subprocess
import sys
import time
from pathlib import Path

from PIL import Image, ImageDraw

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
sys.path.insert(0, str(HIER.parent / "comfyui"))
from bausteine import PAPIER, PROBEBILDER, VERWEIS, WURZEL, herkunft_schreiben  # noqa: E402
import qwen  # noqa: E402

APP_BILDER = WURZEL / "packages" / "app" / "src" / "raeume" / "bilder" / "minispiele"
MANIFEST = WURZEL / "packages" / "app" / "src" / "raeume" / "bilder" / "manifest.json"
ROH = PAPIER / "grabungskarte"
ZIEL_KANTE = 256

STIL_BASIS = (
    "Hand-coloured pen drawing in warm brown ink line work with crisp fine parallel hatching and transparent "
    "watercolour washes, charming vintage fantasy cartography map tile seen from above at a slight bird-eye angle, "
    "rich hand-drawn detail, filling the ENTIRE square frame completely from edge to edge with NO margin, "
    "NO pale fade at the borders, NO vignette, NO frame, NO text, NO letters, NO numbers. "
)

GELAENDE: dict[str, str] = {
    "wiese": (
        "Lush sunlit rolling meadow with drawn green grass tufts, clover patches, tiny wildflowers and warm ochre "
        "earth hints, uniform coverage all the way to all four edges."
    ),
    "wald": (
        "Dense hand-drawn deciduous woodland canopy seen from above: layered rounded green and olive treetops with "
        "crisp brown ink outlines and hatched woodland shadows, covering all four edges evenly."
    ),
    "fels": (
        "Rugged pale grey-ochre mountain rock outcrops, terraced stone ledges and scree slopes drawn with crisp "
        "cartographic ink hachures and warm sandstone washes, covering all four edges evenly."
    ),
    "sand": (
        "Warm golden coastal sand dunes and fine rippled beach sand with scattered tiny pebbles and sparse tufts "
        "of pale sea grass, drawn with delicate brown ink stippling and sandy watercolour washes, covering all four edges evenly."
    ),
    "heide": (
        "Sweeping moorland heath with low purple-heather shrubs, dry russet-ochre grasses and small mossy patches "
        "drawn in fine brown ink and muted violet-ochre watercolour washes, covering all four edges evenly."
    ),
    "moos": (
        "Soft damp emerald and olive forest moss carpet with small ferns, tiny fallen twigs and smooth mossy stones "
        "drawn in fine brown ink and lush muted green watercolour washes, covering all four edges evenly."
    ),
}

LANDMARKEN: dict[str, str] = {
    "eiche": "a magnificent gnarled ancient oak tree with a wide leafy crown casting a soft hatched shadow",
    "quelle": "a clear bubbling natural spring pool rimmed with smooth mossy stones and a tiny winding trickle of blue water",
    "huette": "a small rustic timber forester's hut with a pitched shingled roof and stone chimney",
    "meiler": "a traditional domed charcoal burner's earth mound kiln (Meiler) with stacked wood billets and a wisp of pale smoke",
    "wrack": "the weathered broken timber hull and ribs of an old wooden shipwreck half-buried in the ground",
    "pfahl": "a weathered tall wooden mooring post and navigation stake bound with coiled rope",
    "felsnadel": "a dramatic tall slender jagged stone pinnacle spire (rock needle) rising sharply upwards",
    "turm": "a weathered round medieval stone watchtower ruin with crumbled battlements",
    "brunnen": "an old circular stone village well topped with a small pitched wooden roof and bucket winch",
    "tor": "a weathered mossy medieval stone archway gate ruin standing freely",
    "menhir": "a tall ancient standing monolith stone (menhir) weathered with subtle lichen",
    "kiefer": "a wind-sculpted solitary old Scots pine tree with a gnarled reddish trunk and tufted green needles",
}

# Alle 46 real in packages/kern/src/spiel/daten/schatzsuchen.ts vorkommenden (Gelände, Landmarke)-Paare
SCHATZSUCHEN_PAARE: list[tuple[str, str]] = sorted({
    (g, l)
    for gs, ls in (
        (("wald", "wiese", "moos"), ("huette", "eiche", "quelle", "meiler")),
        (("sand", "fels", "wiese"), ("wrack", "pfahl", "felsnadel", "kiefer")),
        (("heide", "moos", "fels"), ("turm", "tor", "brunnen", "eiche")),
        (("moos", "fels", "sand", "heide"), ("menhir", "felsnadel", "quelle", "kiefer")),
    )
    for g in gs
    for l in ls
})

KOMBI_PROMPT = (
    "{stil}{gelaende} Standing prominently in the centre of the tile, clearly visible and large enough to recognise "
    "at a glance, naturally embedded into the terrain with a soft hatched shadow: {landmarke}."
)


def _farbabgleich(im: Image.Image, ref: Image.Image) -> Image.Image:
    """Gleicht den Grundton der Kombi-Kachel sanft am Rand (äußere 15 %) an die reine Geländekachel an."""
    import numpy as np
    a = np.asarray(im, np.float32)
    r = np.asarray(ref, np.float32)
    h, w, _ = a.shape
    m = max(8, h // 7)
    rand_a = np.concatenate([a[:m].reshape(-1, 3), a[-m:].reshape(-1, 3), a[m:-m, :m].reshape(-1, 3), a[m:-m, -m:].reshape(-1, 3)])
    rand_r = np.concatenate([r[:m].reshape(-1, 3), r[-m:].reshape(-1, 3), r[m:-m, :m].reshape(-1, 3), r[m:-m, -m:].reshape(-1, 3)])
    # Sanfter 65-%-Farbtonabgleich, damit die Landmarke ihre eigene Farbe behält, der Rand aber nahtlos passt
    diff = (rand_r.mean(axis=0) - rand_a.mean(axis=0)) * 0.65
    return Image.fromarray(np.clip(a + diff[None, None, :], 0, 255).astype(np.uint8))


def _lauf(fn, *args, **kwargs) -> float:
    for v in range(4):
        try:
            return fn(*args, **kwargs)
        except Exception as err:  # noqa: BLE001
            print(f"  Versuch {v + 1}: {err}", flush=True)
            time.sleep(10)
    raise SystemExit("Bildserver antwortet nicht")


def erzeugen() -> None:
    ROH.mkdir(parents=True, exist_ok=True)
    # 1. Die 6 reinen Geländekacheln
    for g, desc in GELAENDE.items():
        ziel = ROH / f"{g}.png"
        if not ziel.exists():
            d = _lauf(qwen.erzeugen, STIL_BASIS + desc, ziel, breite=512, hoehe=512, seed=7, turbo=True)
            print(f"gelaende {g}: {d:.1f}s", flush=True)

    # 2. Alle 46 Kombi-Kacheln per t2i im exakt selben Aquarell-Stil + sanfter Rand-Farbabgleich
    for g, l in SCHATZSUCHEN_PAARE:
        ziel = ROH / f"{g}-{l}.png"
        if not ziel.exists():
            prompt = KOMBI_PROMPT.format(stil=STIL_BASIS, gelaende=GELAENDE[g], landmarke=LANDMARKEN[l])
            d = _lauf(qwen.erzeugen, prompt, ziel, breite=512, hoehe=512, seed=7, turbo=True)
            print(f"kombi {g}-{l}: {d:.1f}s", flush=True)

    # Kontaktbogen aller 52 Kacheln (8 Spalten x 7 Reihen), Kombi-Kacheln mit Rand-Farbabgleich
    refs = {g: Image.open(ROH / f"{g}.png").convert("RGB") for g in GELAENDE}
    alle = [(g, ROH / f"{g}.png", None) for g in GELAENDE] + [(f"{g}-{l}", ROH / f"{g}-{l}.png", g) for g, l in SCHATZSUCHEN_PAARE]
    T = 160
    cols = 8
    rows = (len(alle) + cols - 1) // cols
    bogen = Image.new("RGB", (cols * T, rows * (T + 22)), (242, 234, 215))
    dr = ImageDraw.Draw(bogen)
    for i, (name, pfad, g_ref) in enumerate(alle):
        c, r = i % cols, i // cols
        x0, y0 = c * T, r * (T + 22)
        im = Image.open(pfad).convert("RGB")
        if g_ref:
            im = _farbabgleich(im, refs[g_ref])
        im = im.resize((T, T), Image.LANCZOS)
        bogen.paste(im, (x0, y0))
        dr.rectangle([x0, y0, x0 + T - 1, y0 + T - 1], outline=(80, 60, 40))
        dr.text((x0 + 4, y0 + T + 3), name, fill=(35, 25, 15))
    out = PROBEBILDER / "grabungskarte-alle-52.jpg"
    out.parent.mkdir(parents=True, exist_ok=True)
    bogen.save(out, quality=88)
    print(f"Bogen gespeichert: {out} ({len(alle)} Kacheln)")


def liefern() -> None:
    APP_BILDER.mkdir(parents=True, exist_ok=True)
    refs = {g: Image.open(ROH / f"{g}.png").convert("RGB") for g in GELAENDE}
    alle = [(g, ROH / f"{g}.png", STIL_BASIS + GELAENDE[g], None) for g in GELAENDE] + [
        (f"{g}-{l}", ROH / f"{g}-{l}.png", KOMBI_PROMPT.format(stil=STIL_BASIS, gelaende=GELAENDE[g], landmarke=LANDMARKEN[l]), g)
        for g, l in SCHATZSUCHEN_PAARE
    ]
    gesamt = 0
    for name, src, prompt, g_ref in alle:
        dst = APP_BILDER / f"karte-{name}.webp"
        im = Image.open(src).convert("RGB")
        if g_ref:
            im = _farbabgleich(im, refs[g_ref])
        im = im.resize((ZIEL_KANTE, ZIEL_KANTE), Image.LANCZOS)
        im.save(dst, quality=82, method=6)
        gesamt += dst.stat().st_size
        herkunft_schreiben(dst, {
            "art": "t2i", "werkzeug": "werkzeuge/raeume/grabungskarte.py",
            "schluessel": f"minispiele/karte-{name}", "seed": 7,
            "breite": ZIEL_KANTE, "hoehe": ZIEL_KANTE, "prompt": prompt,
            "modell": "qwen_image_2.1_turbo_int8_convrot.safetensors", "stil": "papier-federaquarell",
        })
    print(f"Geliefert: {len(alle)} Kacheln, gesamt {gesamt / 1024:.0f} KB")
    subprocess.run([sys.executable, "-I", str(WURZEL / "packages/app/werkzeuge/raumbilder.py")], check=True)
    # Alle karte-* im Manifest auf vorladen: "bedarf" setzen (wie ausfluege/ und Minispiel-Kulissen)
    m = json.loads(MANIFEST.read_text(encoding="utf-8"))
    for k, v in m.items():
        if k.startswith("minispiele/karte-"):
            v["vorladen"] = "bedarf"
    MANIFEST.write_text(json.dumps(m, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print("Manifest: alle minispiele/karte-* auf vorladen='bedarf' gesetzt")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd == "erzeugen":
        erzeugen()
    elif cmd == "liefern":
        liefern()
    else:
        raise SystemExit("Befehl: erzeugen | liefern")
