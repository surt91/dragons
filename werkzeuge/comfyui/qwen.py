"""Workflows für Qwen-Image 2.1 über die ComfyUI-API (nach den offiziellen Vorlagen
„Qwen Image 2.1 (Turbo): Text to Image / Image Edit“, ohne Prompt-Enhancer).

Kommandozeile (aus dem Projektwurzelverzeichnis):
    python3 -I werkzeuge/comfyui/qwen.py t2i "Prompt" ausgabe.png [--basis] [--seed N] [--groesse 1024x1024] [--transparent]
    python3 -I werkzeuge/comfyui/qwen.py edit "Prompt" ausgabe.png referenz1.png [referenz2.png ...] [--basis] [--seed N]
"""

from __future__ import annotations

import argparse
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import comfy  # noqa: E402

MODELL_TURBO = "qwen_image_2.1_turbo_int8_convrot.safetensors"
MODELL_BASIS = "qwen_image_2.1_int8_convrot.safetensors"
TEXTENCODER = "qwen3vl_8b_int8_convrot.safetensors"
VAE = "qwen_image_2.1_vae_bf16.safetensors"
# Rauschplan der Turbo-Variante (8 Schritte), aus der offiziellen Vorlage
TURBO_SIGMAS = "1.0, 0.978453, 0.95418, 0.926626, 0.89508, 0.845148, 0.704534, 0.414568, 0"


def transparent(prompt: str) -> str:
    """Prompt-Hülle für RGBA-Ausgabe laut Vorlage."""
    return (f"This is an RGBA format image with transparency. {prompt} "
            "The image has an alpha channel and a transparent background.")


def workflow(prompt: str, breite: int = 1024, hoehe: int = 1024, seed: int = 0, turbo: bool = True,
             referenzen: list[str] | None = None, schritte: int = 25, negativ: str = "",
             praefix: str = "drachen") -> dict:
    """API-Workflow für Text zu Bild (ohne Referenzen) oder Bearbeitung (mit hochgeladenen Referenzen)."""
    wf: dict = {
        "unet": {"class_type": "UNETLoader", "inputs": {"unet_name": MODELL_TURBO if turbo else MODELL_BASIS,
                                                        "weight_dtype": "default"}},
        "cache": {"class_type": "QwenImage21Cache", "inputs": {"model": ["unet", 0], "device": "auto", "dtype": "default"}},
        "clip": {"class_type": "CLIPLoader", "inputs": {"clip_name": TEXTENCODER, "type": "qwen_image", "device": "default"}},
        "vae": {"class_type": "VAELoader", "inputs": {"vae_name": VAE}},
        "text": {"class_type": "TextEncodeQwenImage21",
                 "inputs": {"clip": ["clip", 0], "prompt": prompt, "negative_prompt": negativ, "resolution": 1024}},
        "latent": {"class_type": "EmptyLatentImage", "inputs": {"width": breite, "height": hoehe, "batch_size": 1}},
        "dekodieren": {"class_type": "VAEDecode", "inputs": {"samples": ["sampler", 0], "vae": ["vae", 0]}},
        "speichern": {"class_type": "SaveImage", "inputs": {"images": ["dekodieren", 0], "filename_prefix": praefix}},
    }
    if referenzen:
        wf["text"]["inputs"]["vae"] = ["vae", 0]
        for i, name in enumerate(referenzen, start=1):
            wf[f"ref{i}"] = {"class_type": "LoadImage", "inputs": {"image": name}}
            wf["text"]["inputs"][f"images.image_{i}"] = [f"ref{i}", 0]
    if turbo:
        wf.update({
            "sigmas": {"class_type": "ManualSigmas", "inputs": {"sigmas": TURBO_SIGMAS}},
            "sampler_wahl": {"class_type": "KSamplerSelect", "inputs": {"sampler_name": "euler"}},
            "rauschen": {"class_type": "RandomNoise", "inputs": {"noise_seed": seed}},
            "guider": {"class_type": "CFGGuider", "inputs": {"model": ["cache", 0], "positive": ["text", 0],
                                                             "negative": ["text", 1], "cfg": 1}},
            "sampler": {"class_type": "SamplerCustomAdvanced", "inputs": {
                "noise": ["rauschen", 0], "guider": ["guider", 0], "sampler": ["sampler_wahl", 0],
                "sigmas": ["sigmas", 0], "latent_image": ["latent", 0]}},
        })
    else:
        wf["sampler"] = {"class_type": "KSampler", "inputs": {
            "model": ["cache", 0], "positive": ["text", 0], "negative": ["text", 1], "latent_image": ["latent", 0],
            "seed": seed, "steps": schritte, "cfg": 1, "sampler_name": "euler", "scheduler": "simple", "denoise": 1}}
    return wf


def erzeugen(prompt: str, ziel: Path, *, breite: int = 1024, hoehe: int = 1024, seed: int = 0, turbo: bool = True,
             referenzen: list[Path] | None = None, schritte: int = 25) -> float:
    """Erzeugt ein Bild und speichert es; gibt die Dauer in Sekunden zurück."""
    namen = [comfy.bild_hochladen(p) for p in (referenzen or [])]
    start = time.time()
    bilder = comfy.ausfuehren(workflow(prompt, breite, hoehe, seed, turbo, namen, schritte))
    if not bilder:
        raise RuntimeError("Kein Bild zurückbekommen")
    ziel.parent.mkdir(parents=True, exist_ok=True)
    ziel.write_bytes(bilder[0])
    return time.time() - start


def _main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("modus", choices=["t2i", "edit"])
    p.add_argument("prompt")
    p.add_argument("ziel", type=Path)
    p.add_argument("referenzen", nargs="*", type=Path)
    p.add_argument("--basis", action="store_true", help="Basismodell statt Turbo (langsamer, ggf. besser)")
    p.add_argument("--seed", type=int, default=0)
    p.add_argument("--groesse", default="1024x1024")
    p.add_argument("--transparent", action="store_true")
    a = p.parse_args()
    b, h = (int(x) for x in a.groesse.split("x"))
    prompt = transparent(a.prompt) if a.transparent else a.prompt
    dauer = erzeugen(prompt, a.ziel, breite=b, hoehe=h, seed=a.seed, turbo=not a.basis,
                     referenzen=a.referenzen if a.modus == "edit" else None)
    print(f"{a.ziel}: fertig in {dauer:.1f} s")


if __name__ == "__main__":
    _main()
