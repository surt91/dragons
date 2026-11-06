# ComfyUI-Werkzeuge

Lokale Bildgenerierung mit **Qwen-Image 2.1** über ComfyUI auf dem GPU-Rechner (RTX 5070 Ti) im Heimnetz ([ADR 0005](../../design/entscheidungen/0005-grafik-bemalte-teile.md)).

## Verbindung

ComfyUI läuft auf `192.168.23.185:8188`. Die Firewall dort lässt nur SSH durch, deshalb läuft der Zugriff über einen Tunnel:

```bash
ssh -fN -L 8188:127.0.0.1:8188 192.168.23.185
```

Die Werkzeuge sprechen standardmäßig `http://127.0.0.1:8188` an; eine andere Adresse lässt sich über `COMFY_URL` setzen.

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
