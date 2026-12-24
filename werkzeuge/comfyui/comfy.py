"""Minimaler Client für die ComfyUI-HTTP-API (nur Standardbibliothek).

Adresse: Umgebungsvariable COMFY_URL, sonst Eintrag COMFY_URL in der .env im Projektwurzelverzeichnis
(nicht versioniert), sonst http://127.0.0.1:8188 (z. B. über einen SSH-Tunnel
    ssh -fN -L 8188:127.0.0.1:8188 <gpu-rechner>).

Kommandozeile (aus dem Projektwurzelverzeichnis):
    python3 -I werkzeuge/comfyui/comfy.py status
    python3 -I werkzeuge/comfyui/comfy.py knoten [filter]     # verfügbare Knoten auflisten
    python3 -I werkzeuge/comfyui/comfy.py modelle             # Modelldateien je Ordner
"""

from __future__ import annotations

import hashlib
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from pathlib import Path

def _adresse() -> str:
    """COMFY_URL aus der Umgebung, sonst aus der .env (nur diese eine Zeile wird gelesen), sonst localhost."""
    if os.environ.get("COMFY_URL"):
        return os.environ["COMFY_URL"]
    env = Path(__file__).resolve().parents[2] / ".env"
    if env.is_file():
        for zeile in env.read_text().splitlines():
            schluessel, _, wert = zeile.partition("=")
            if schluessel.strip() == "COMFY_URL" and wert.strip():
                return wert.strip().strip('"\'')
    return "http://127.0.0.1:8188"


URL = _adresse().rstrip("/")
CLIENT_ID = uuid.uuid4().hex


def _get(pfad: str, timeout: float = 30) -> bytes:
    with urllib.request.urlopen(URL + pfad, timeout=timeout) as antwort:
        return antwort.read()


def _get_json(pfad: str, timeout: float = 30):
    return json.loads(_get(pfad, timeout))


def _post_json(pfad: str, daten: dict, timeout: float = 60):
    anfrage = urllib.request.Request(URL + pfad, data=json.dumps(daten).encode(),
                                     headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(anfrage, timeout=timeout) as antwort:
            return json.loads(antwort.read() or b"{}")
    except urllib.error.HTTPError as fehler:
        raise RuntimeError(f"HTTP {fehler.code}: {fehler.read().decode(errors='replace')[:2000]}") from None


def status() -> dict:
    return _get_json("/system_stats")


def knoten_info() -> dict:
    return _get_json("/object_info", timeout=120)


def modelle(ordner: str) -> list[str]:
    """Dateien eines Modellordners (z. B. 'diffusion_models', 'text_encoders', 'vae')."""
    try:
        return _get_json(f"/models/{ordner}")
    except urllib.error.HTTPError:
        return []


def bild_hochladen(pfad: Path, name: str | None = None) -> str:
    """Lädt ein Bild in den input-Ordner von ComfyUI und gibt den Dateinamen zurück.

    Der Name trägt eine Prüfsumme des Inhalts: Gleichnamige Referenzen gleichzeitiger Läufe überschrieben sich sonst auf
    dem Server, und ein Auftrag bekam die Vorlage eines anderen.
    """
    grenze = uuid.uuid4().hex
    name = f"{hashlib.sha256(pfad.read_bytes()).hexdigest()[:12]}-{name or pfad.name}"
    koerper = (
        f"--{grenze}\r\nContent-Disposition: form-data; name=\"image\"; filename=\"{name}\"\r\n"
        f"Content-Type: image/png\r\n\r\n").encode() + pfad.read_bytes() + (
        f"\r\n--{grenze}\r\nContent-Disposition: form-data; name=\"overwrite\"\r\n\r\ntrue\r\n"
        f"--{grenze}--\r\n").encode()
    anfrage = urllib.request.Request(URL + "/upload/image", data=koerper,
                                     headers={"Content-Type": f"multipart/form-data; boundary={grenze}"})
    with urllib.request.urlopen(anfrage, timeout=120) as antwort:
        return json.loads(antwort.read())["name"]


def ausfuehren(workflow: dict, timeout: float = 1800, takt: float = 2.0) -> list[bytes]:
    """Reiht einen API-Workflow ein, wartet auf das Ergebnis und gibt die Ausgabebilder zurück."""
    antwort = _post_json("/prompt", {"prompt": workflow, "client_id": CLIENT_ID})
    if antwort.get("node_errors"):
        raise RuntimeError(f"Knotenfehler: {json.dumps(antwort['node_errors'])[:2000]}")
    prompt_id = antwort["prompt_id"]
    ende = time.time() + timeout
    while time.time() < ende:
        verlauf = _get_json(f"/history/{prompt_id}")
        if prompt_id in verlauf:
            eintrag = verlauf[prompt_id]
            zustand = eintrag.get("status", {})
            if zustand.get("status_str") == "error":
                raise RuntimeError(f"Ausführung fehlgeschlagen: {json.dumps(zustand)[:2000]}")
            bilder = []
            for ausgabe in eintrag.get("outputs", {}).values():
                for bild in ausgabe.get("images", []):
                    abfrage = urllib.parse.urlencode({k: bild[k] for k in ("filename", "subfolder", "type")})
                    bilder.append(_get(f"/view?{abfrage}", timeout=120))
            if bilder or zustand.get("completed"):
                return bilder
        time.sleep(takt)
    raise TimeoutError(f"Kein Ergebnis nach {timeout} s (prompt_id {prompt_id})")


def _main() -> None:
    befehl = sys.argv[1] if len(sys.argv) > 1 else "status"
    if befehl == "status":
        print(json.dumps(status(), indent=2))
    elif befehl == "knoten":
        filt = sys.argv[2].lower() if len(sys.argv) > 2 else ""
        for name, info in sorted(knoten_info().items()):
            if filt in name.lower() or filt in info.get("category", "").lower():
                eingaben = info.get("input", {})
                pflicht = ", ".join(eingaben.get("required", {}).keys())
                optional = ", ".join(eingaben.get("optional", {}).keys())
                print(f"{name}  [{info.get('category', '')}]\n    benötigt: {pflicht}\n    optional: {optional}\n    "
                      f"liefert: {info.get('output', [])}")
    elif befehl == "modelle":
        for ordner in ("diffusion_models", "text_encoders", "vae", "model_patches", "loras", "checkpoints", "controlnet"):
            print(f"{ordner}: {modelle(ordner)}")
    else:
        sys.exit(f"Unbekannter Befehl: {befehl}")


if __name__ == "__main__":
    _main()
