"""Erzeugt die GenAI-Grafikproben (Stil C und D2) über die OpenAI Images API.

Aufruf (aus dem Projektwurzelverzeichnis):
    python3 -I prototypen/grafikproben/genai/generieren.py [job-id ...]

Liest OPENAI_KEY aus der .env im Projektwurzelverzeichnis. Bereits vorhandene
Rohbilder werden übersprungen (zum Neuerzeugen die Datei in roh/ löschen).
"""

import base64
import json
import re
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HIER = Path(__file__).resolve().parent
WURZEL = HIER.parents[2]
ROH = HIER / "roh"
MODELL = "gpt-image-2"

STIL_C = (
    "Hand-painted 2D game illustration in a warm storybook style: clean readable silhouette, "
    "soft painterly shading, subtle rim light, rich but harmonious colors, high detail on scales. "
    "Full body, strict side view (profile) facing right, the whole creature visible including the "
    "tail tip, centered with generous margin, on a plain flat solid light grey background (#ECE9E4) without any checkerboard pattern, no ground, "
    "no shadow, no text, no border."
)

STIL_D = (
    "Pixel art game sprite: crisp hard-edged square pixels on a coarse pixel grid (the sprite is "
    "about 96 pixels wide, shown upscaled), limited palette of about 16 colors, 1-pixel dark "
    "outline, simple shading with 2-3 tones per color, no anti-aliasing, no gradients. "
    "Full body, strict side view facing right, whole creature visible including the tail tip, "
    "centered, on a plain flat solid light grey background (#ECE9E4) without any checkerboard pattern, no ground, no text."
)

ARTEN = {
    "glutdrache": (
        "a sturdy fire dragon with four legs and two large bat-like wings half raised, red-orange "
        "scales fading to a golden plated belly, two backward-curving horns, ember glow at the "
        "nostrils, thick muscular tail ending in a spade"
    ),
    "wyvern": (
        "a slender wyvern with only two hind legs, its wings double as front arms with a small "
        "claw at the wrist, teal-green scales with darker stripes along the back, pale mint belly, "
        "narrow head with a small crest, long whip-like tail ending in a barbed venom stinger"
    ),
    "lindwurm": (
        "a wingless serpentine lindworm: very long snake-like body in a gentle S-curve, only two "
        "short powerful front legs, earthy ochre and umber armored scales with rocky plates along "
        "the spine, blunt heavy head with short stubby horns"
    ),
    "himmelsdrache": (
        "a long wingless sky dragon: very long sinuous body floating in elegant curves, four small "
        "legs with delicate claws, pearly white and pale blue scales with an iridescent sheen, "
        "flowing whiskers and a soft cloud-like mane along the spine"
    ),
}

JOBS = {}
for art, beschreibung in ARTEN.items():
    JOBS[f"c-{art}"] = {"prompt": f"{STIL_C} Subject: {beschreibung}.", "quality": "high"}
    JOBS[f"d2-{art}"] = {"prompt": f"{STIL_D} Subject: {beschreibung}.", "quality": "medium"}

JOBS["c-teile"] = {
    "prompt": (
        "A game asset sheet of separate dragon body parts for a modular character system, all in "
        "the same hand-painted storybook style with soft painterly shading, neatly arranged in a "
        "grid with clear spacing, on a plain flat solid light grey background (#ECE9E4) without any checkerboard pattern: four different horn pairs "
        "(curved, straight, spiral, branched), three dragon heads in side view (blunt, slender, "
        "beaked), three wings (bat wing, wide sail wing, small stubby wing), three tail tips "
        "(spade, club, barbed stinger), two legs (clawed hind leg, slender foreleg). All parts in "
        "neutral light-to-dark grayscale so they can be recolored in the game. No text, no labels."
    ),
    "quality": "high",
}


def api_key() -> str:
    for zeile in (WURZEL / ".env").read_text().splitlines():
        m = re.match(r'\s*OPENAI_KEY\s*=\s*"?([^"\s]+)"?', zeile)
        if m:
            return m.group(1)
    raise SystemExit("OPENAI_KEY nicht in .env gefunden")


def erzeugen(job_id: str, job: dict, key: str) -> str:
    ziel = ROH / f"{job_id}.png"
    if ziel.exists():
        return f"{job_id}: übersprungen (existiert)"
    nutzlast = {
        "model": MODELL,
        "prompt": job["prompt"],
        "size": "1536x1024",
        "quality": job["quality"],
        "output_format": "png",
        "n": 1,
    }
    for versuch in range(3):
        anfrage = urllib.request.Request(
            "https://api.openai.com/v1/images/generations",
            data=json.dumps(nutzlast).encode(),
            headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
        )
        start = time.time()
        try:
            antwort = json.load(urllib.request.urlopen(anfrage, timeout=600))
        except urllib.error.HTTPError as fehler:
            text = fehler.read().decode(errors="replace")[:500]
            if fehler.code == 400 and "background" in text and "background" in nutzlast:
                nutzlast.pop("background")  # Modell kann keinen transparenten Hintergrund
                continue
            if versuch == 2:
                return f"{job_id}: FEHLER {fehler.code}: {text}"
            time.sleep(5)
            continue
        ziel.write_bytes(base64.b64decode(antwort["data"][0]["b64_json"]))
        meta = {k: v for k, v in nutzlast.items()}
        meta["usage"] = antwort.get("usage")
        (ROH / f"{job_id}.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False))
        return f"{job_id}: ok in {time.time() - start:.0f}s"
    return f"{job_id}: FEHLER nach 3 Versuchen"


def main() -> None:
    ROH.mkdir(exist_ok=True)
    auswahl = sys.argv[1:] or list(JOBS)
    key = api_key()
    with ThreadPoolExecutor(max_workers=5) as pool:
        for meldung in pool.map(lambda j: erzeugen(j, JOBS[j], key), auswahl):
            print(meldung, flush=True)


if __name__ == "__main__":
    main()
