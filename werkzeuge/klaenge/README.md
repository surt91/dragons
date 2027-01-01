# Klänge: Soundeffekte mit Stable Audio 3

Soundeffekte der Minispiele, erzeugt auf dem Bildserver (ComfyUI) mit `stable_audio_3_small_sfx`. Plan, Musik und offene Auswahl: [Klang und Musik](../../design/oberflaeche/klang-und-musik.md).

| Datei | Aufgabe |
|---|---|
| `klaenge.json` | Katalog und Herkunft: je Klang Zweck, Prompt, Länge und die gewählten Fassungen (`seeds`) |
| `erzeugen.py [--seeds …] [--nur …]` | erzeugt Kandidaten nach `input/klaenge/roh/` und schneidet sie nach `input/klaenge/geschnitten/` |
| `hoerprobe.py <ausgabe.html> [id,id]` | Hörseite mit allen Kandidaten zum Auswählen |
| `erzeugen.py --liefern [--nur …]` | legt die gewählten als Ogg Opus nach `packages/app/src/klaenge/` |

Ein neuer Klang: Eintrag in `klaenge.json`, erzeugen, auswählen lassen, `seeds` eintragen, liefern, Lautstärke in `packages/app/src/lib/spielklaenge.ts` und der Einsatz in `klaenge.ts` des Spiels. `packages/app/test/spielklang.test.ts` prüft, dass nichts fehlt.

## Art des Schnitts (`art`)

- `einzel`: ein Ereignis; was danach kommt, wird abgeschnitten.
- `mehrfach`: mehrere Ereignisse gehören dazu (Steine poltern, Schaufel und Erde).
- `lang`: wie `mehrfach`, klingt länger aus.
- `schleife`: Anfang und Ende werden übereinandergeblendet.

## Fallen

- Gewichte liegen auf dem Server in den ComfyUI-Ordnern `models/checkpoints` und `models/text_encoders` (Quelle: `Comfy-Org/stable-audio-3` auf Hugging Face). Der Textkodierer ist T5Gemma, im `CLIPLoader` mit Typ `stable_audio`.
- Das Modell ist auf acht Schritte mit cfg 1 destilliert: Andere Seeds klingen ähnlich. Wer etwas anderes will, ändert den Prompt.
- Das Ende einer Rohfassung setzt oft schon zum nächsten Geräusch an; der Schnitt lässt die letzten 0,2 s weg.
- Lizenz: Stability AI Community License, kommerziell frei bis 1 Mio. $ Jahresumsatz. Vor einer Veröffentlichung den Volltext lesen, ebenso die Bedingungen von T5Gemma.
