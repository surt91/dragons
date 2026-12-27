# Stimmen: Sprachaufnahmen mit Qwen3-TTS

Entscheidungen: [ADR 0059](../../design/entscheidungen/0059-sprachausgabe-stimmen.md). Ablauf mit Hörprobe und Auswahl: Skill `sprachaufnahmen`. Hier steht die Technik.

| Datei | Aufgabe |
|---|---|
| `stimmen.json`, `vorlagen/` | die gewählten Stimmen: Vorlage, ihr genauer Wortlaut, Beschreibung, Seed, Herkunft |
| `stimmen.sh <auftrag.json> <ziel>` | richtet den Rechenserver ein, entwirft, spricht, prüft, holt zurück, räumt auf |
| `rechnen.py`, `pruefen.py`, `schluss.py` | laufen dort: Qwen3-TTS, Whisper, sauberes Ende der Aufnahmen |
| `szene.py <szene.json> <ausgabe.wav>` | schneidet Erzähler und Figuren zu einer Hörspielszene |
| `hoerseite.py <seite.json> <ausgabe.html>` | Hörseite zum Auswählen, auf Wunsch blind |

## Auftrag

```json
{
  "entwuerfe": [
    { "name": "bode1", "seed": 5, "text": "Grüß dich! …", "beschreibung": "A German village beekeeper, man around sixty, …, native German speaker." }
  ],
  "aufnahmen": [
    { "name": "bode-erzaehler", "stimme": "erzaehler", "seed": 1, "text": "Am sonnigen Waldrand …" },
    { "name": "bode-rede", "stimme": "bode1", "seed": 1, "text": "Mein Bienenwachs-Sattelfett …" }
  ]
}
```

`stimme` ist ein Eintrag aus `stimmen.json` oder ein Entwurf aus demselben Auftrag. Mehrere Fassungen eines Satzes sind Einträge mit verschiedenem `seed`. Beide Listen dürfen fehlen. Im Zielordner liegen danach die WAV-Dateien, der Auftrag und `pruefung.json` (Wortfehler, Tempo, Grundton, Schlusspegel, Seed, Wortzeiten).

Dauer: rund eine Minute Vorlauf und Prüfung (fehlen die Modelle, einmalig fünf Minuten mehr), dazu 6 bis 10 Sekunden je Sekunde Ton und Prozess; drei Prozesse laufen gleichzeitig. `--behalten` lässt die Umgebung für den nächsten Lauf liegen. Danach einmal ohne `--behalten` laufen lassen, denn `/tmp` liegt im Arbeitsspeicher.

## Fallen

- **Nur CPU, neben ComfyUI.** Auf der Grafikkarte wäre es gegenüber den drei Prozessen zusammen etwa doppelt so schnell, dafür müsste das Bildmodell vorher entladen werden (Messung in `design/vorschlaege/sprachausgabe.md`). `CUDA_VISIBLE_DEVICES` bleibt leer, sonst fehlt der Bilderzeugung der Speicher.
- **Kontingent:** `/tmp` fasst je Nutzer rund 25 GB, für alle Prozesse zusammen. Deshalb liegen die Gewichte (rund 11 GB) in `~/drachen-sprachmodelle` auf der Platte (Auftraggeber, 2026-12-27) und nicht dort. Ist `/tmp` voll, kann auch ComfyUI dort nicht mehr schreiben.
- **Speicher:** Der Lauf hat eine Grenze von 18 GB. Andere Modelle brauchen beim Laden oft doppelt so viel wie ihre Datei (VoxCPM2: 8 GB statt 5).
- **Whisper und torch** nicht im selben Prozess, und `librosa.yin` meiden: Beides stürzt ab.
- **Whisper verhört sich auch.** Taucht derselbe Fehler in allen Fassungen auf („Staats“ für „Starts“, „Adelheit“), liegt es am Hörer. Betonung prüft es gar nicht.
- **Qwen hört sehr knapp auf.** Nach dem letzten Laut bleiben beim Klonen im Mittel 50 ms, und in Runde 5 brachen 23 von 102 Aufnahmen im Ausklang ab. Endet die Vorlage mit langer Stille, geschieht es häufiger (über 0,6 s: 5 von 14, sonst 18 von 88). `rechnen.py` kürzt sie deshalb auf 0,1 s (im Versuch 4 von 16 statt 8 von 14 abgeschnitten) und spricht eine abgeschnittene Aufnahme bis zu dreimal neu, mit Seed + 100, 200, 300; der benutzte Seed steht in `pruefung.json`. `pruefen.py` hängt 0,4 s Stille an und meldet, was trotzdem abbricht. Ein „…“ am Textende half weniger.
- **Schneiden in der Sprechpause,** nicht an den Wortzeiten: Sie liegen bis zu 0,2 s daneben. Pausen findet `ffmpeg -af silencedetect=noise=-42dB:d=0.12`.
- **Die Vorlage braucht ihren genauen Wortlaut** (`text`), sonst klont Qwen schlechter.
