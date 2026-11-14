# ComfyUI-Werkzeuge

Lokale Bildgenerierung mit **Qwen-Image 2.1** über ComfyUI auf dem GPU-Rechner (RTX 5070 Ti) im Heimnetz ([ADR 0005](../../design/entscheidungen/0005-grafik-bemalte-teile.md)).

## Voraussetzungen

Python-Pakete der Bild-Werkzeuge: `python -m pip install -r werkzeuge/requirements.txt` (numpy, Pillow, scipy).

## Verbindung

ComfyUI läuft auf `192.168.23.185:8188` und ist im Heimnetz direkt erreichbar. Die Adresse steht als `COMFY_URL=http://192.168.23.185:8188` in der nicht versionierten `.env` im Projektwurzelverzeichnis.

Reihenfolge, in der die Werkzeuge die Adresse suchen:
1. Umgebungsvariable `COMFY_URL`
2. Eintrag `COMFY_URL` in der `.env`
3. `http://127.0.0.1:8188`

Ohne direkten Zugang (z. B. unterwegs) geht es über einen SSH-Tunnel:

```bash
ssh -fN -L 8188:127.0.0.1:8188 192.168.23.185
COMFY_URL=http://127.0.0.1:8188 python3 -I werkzeuge/comfyui/comfy.py status
```

## Werkzeuge

| Datei | Zweck |
|---|---|
| `comfy.py` | minimaler API-Client: `status`, `knoten [filter]`, `modelle`; Hochladen, Ausführen, Ergebnis abholen |
| `qwen.py` | Workflows nach den offiziellen Qwen-Image-2.1-Vorlagen: Text zu Bild und Bearbeitung mit Referenzbildern, jeweils Turbo (8 Schritte) oder Basis |

```bash
python3 -I werkzeuge/comfyui/qwen.py t2i "Prompt" ziel.png --transparent --seed 1
python3 -I werkzeuge/comfyui/qwen.py edit "Prompt" ziel.png referenz.png
```

## Erfahrungswerte

- Turbo, 1024 × 1024: etwa 10 s pro Bild.
- Transparente Ausgabe (RGBA) funktioniert über die Prompt-Hülle aus der Vorlage (`--transparent`). Freistellen per Chroma-Key ist damit nicht mehr nötig.
- Lizenz des Modells: `qwen-research`, nicht-kommerziell.
