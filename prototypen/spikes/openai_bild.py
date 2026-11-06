"""Kleine Hilfsbibliothek für die OpenAI Images API (Generieren und Bearbeiten).

Liest OPENAI_KEY aus der .env im Projektwurzelverzeichnis.
"""

import base64
import json
import re
import time
import urllib.error
import urllib.request
import uuid
from pathlib import Path

WURZEL = Path(__file__).resolve().parents[2]
MODELL = "gpt-image-2"


def api_key() -> str:
    for zeile in (WURZEL / ".env").read_text().splitlines():
        m = re.match(r'\s*OPENAI_KEY\s*=\s*"?([^"\s]+)"?', zeile)
        if m:
            return m.group(1)
    raise SystemExit("OPENAI_KEY nicht in .env gefunden")


def _senden(anfrage: urllib.request.Request) -> dict:
    letzter = None
    for versuch in range(3):
        try:
            return json.load(urllib.request.urlopen(anfrage, timeout=600))
        except urllib.error.HTTPError as fehler:
            text = fehler.read().decode(errors="replace")[:600]
            letzter = RuntimeError(f"HTTP {fehler.code}: {text}")
            if fehler.code == 400:
                raise letzter
            time.sleep(5 * (versuch + 1))
        except (urllib.error.URLError, TimeoutError) as fehler:
            letzter = RuntimeError(str(fehler))
            time.sleep(5 * (versuch + 1))
    raise letzter


def generieren(prompt: str, ziel: Path, quality: str = "high", size: str = "1536x1024") -> dict:
    nutzlast = {"model": MODELL, "prompt": prompt, "size": size, "quality": quality, "output_format": "png", "n": 1}
    anfrage = urllib.request.Request(
        "https://api.openai.com/v1/images/generations",
        data=json.dumps(nutzlast).encode(),
        headers={"Authorization": f"Bearer {api_key()}", "Content-Type": "application/json"},
    )
    antwort = _senden(anfrage)
    ziel.write_bytes(base64.b64decode(antwort["data"][0]["b64_json"]))
    meta = dict(nutzlast, usage=antwort.get("usage"))
    ziel.with_suffix(".json").write_text(json.dumps(meta, indent=2, ensure_ascii=False))
    return meta


def bearbeiten(bilder: list[Path], prompt: str, ziel: Path, quality: str = "high",
               size: str = "1536x1024", input_fidelity: str | None = "high") -> dict:
    felder = {"model": MODELL, "prompt": prompt, "size": size, "quality": quality, "n": "1"}
    if input_fidelity:
        felder["input_fidelity"] = input_fidelity
    grenze = uuid.uuid4().hex
    teile = []
    for name, wert in felder.items():
        teile.append(f'--{grenze}\r\nContent-Disposition: form-data; name="{name}"\r\n\r\n{wert}\r\n'.encode())
    for bild in bilder:
        teile.append(
            f'--{grenze}\r\nContent-Disposition: form-data; name="image[]"; filename="{bild.name}"\r\n'
            f"Content-Type: image/png\r\n\r\n".encode() + bild.read_bytes() + b"\r\n"
        )
    teile.append(f"--{grenze}--\r\n".encode())
    anfrage = urllib.request.Request(
        "https://api.openai.com/v1/images/edits",
        data=b"".join(teile),
        headers={"Authorization": f"Bearer {api_key()}", "Content-Type": f"multipart/form-data; boundary={grenze}"},
    )
    try:
        antwort = _senden(anfrage)
    except RuntimeError as fehler:
        if input_fidelity and "input_fidelity" in str(fehler):
            return bearbeiten(bilder, prompt, ziel, quality, size, None)
        raise
    ziel.write_bytes(base64.b64decode(antwort["data"][0]["b64_json"]))
    meta = dict(felder, bilder=[b.name for b in bilder], prompt=prompt, usage=antwort.get("usage"))
    ziel.with_suffix(".json").write_text(json.dumps(meta, indent=2, ensure_ascii=False))
    return meta
