# Spikes: Gemalter Look mit individuellen Drachen

Zwei Experimente zu [design/grafik/gemalt-und-individuell.md](../../design/grafik/gemalt-und-individuell.md). Einstieg: **[index.html](index.html)** im Browser öffnen (ohne Server).

| Spike | Idee | Dateien |
|---|---|---|
| 1 · Übermalen | Der prozedurale Drache (Stil A) dient als Vorlage, gpt-image-2 übermalt ihn; die Formtreue wird als IoU der Silhouetten gemessen | `uebermalen/` |
| 2 · Bemalte Teile | KI-gemalte Graustufen-Teile werden in WebGL auf das prozedurale Skelett gelegt, verformt und per Farbverlauf eingefärbt | `bemalte-teile/` |

Beide nutzen den Generator aus `../grafikproben/prozedural/` (`drache.js`, `seite.js`).

## Reproduzieren (aus diesem Ordner)

```bash
# Spike 1
for w in g0 g1 g2 g3 g4 g5 hybrid glutdrache wyvern lindwurm himmelsdrache; do
  ./aufnehmen.sh "uebermalen/vorlage.html?wer=$w" "uebermalen/vorlagen/$w.png" 1536 1024
  ./aufnehmen.sh "uebermalen/vorlage.html?wer=$w&maske=1" "uebermalen/masken/$w.png" 1536 1024
done
python3 -I uebermalen/uebermalen.py            # braucht OPENAI_KEY in ../../.env, überspringt vorhandene Ergebnisse
python3 -I uebermalen/treue_messen.py          # IoU und Differenzbilder

# Spike 2
python3 -I bemalte-teile/teile_generieren.py   # Rohteile (überspringt vorhandene)
python3 -I bemalte-teile/teile_aufbereiten.py  # freistellen, nahtlos machen → teile-daten.js (--kontrolle für Rasterbilder)
./aufnehmen.sh "bemalte-teile/index.html?nur=variation" bemalte-teile/bilder/variation.png 1500 760
```

`bemalte-teile/index.html` kennt `?nur=<art>`, `?nur=variation` und `?nur=reihe`.

## Hinweise

- Die Teile werden in `teile-daten.js` als Data-URLs eingebettet, weil Chrome Bilder aus `file://` nicht als WebGL-Textur akzeptiert. Der Ordner `teile/` enthält nur Zwischenstände und ist nicht versioniert.
- Die Rohbilder in `uebermalen/ergebnisse/` und `bemalte-teile/roh/` sind versioniert, weil sie sich nicht identisch neu erzeugen lassen.
- Die freiere Übermal-Variante (`g0-frei`, `g4-frei`, `hybrid-frei`) ist in `uebermalen.py` vorbereitet, konnte aber nicht laufen, weil das OpenAI-Guthaben aufgebraucht war.

## Weitere Spikes

- [`raumansicht/`](raumansicht/README.md) – Raumansichten im Stil der 90er: gemalte Gestütsübersicht, Labor und Stall, die sich dynamisch an den Spielzustand anpassen (Qwen-Image 2.1 lokal, Drachen aus `packages/darstellung`). Seite über HTTP öffnen, siehe README dort.
