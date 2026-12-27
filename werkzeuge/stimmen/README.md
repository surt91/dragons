# Stimmen: Sprachaufnahmen mit Qwen3-TTS

Entscheidungen: [ADR 0059](../../design/entscheidungen/0059-sprachausgabe-stimmen.md). Ablauf mit Hörprobe und Auswahl: Skill `sprachaufnahmen`. Hier steht die Technik.

| Datei | Aufgabe |
|---|---|
| `stimmen.json`, `vorlagen/` | die gewählten Stimmen: Vorlage, ihr genauer Wortlaut, Beschreibung, Seed, Herkunft |
| `auftrag.ts <auftrag.json> [--alle]` | schreibt den Auftrag für alle Texte des Spiels, die noch keine Aufnahme haben |
| `rollen.json` | wer die wörtliche Rede in einem Text spricht; `auftrag.ts` verlangt einen Eintrag je Text mit Anführungszeichen |
| `stimmen.sh [--karte] <auftrag.json> <ziel>` | richtet den Rechenserver ein, entwirft, spricht, prüft, holt zurück, räumt auf |
| `ausliefern.py <auftrag.json> <aufnahmen>` | gleicht die Lautstärke an, setzt die wörtliche Rede ein, schreibt Ogg Opus und Herkunft nach `packages/app/src/stimmen/` |
| `rechnen.py`, `pruefen.py`, `schluss.py` | laufen dort: Qwen3-TTS, Whisper, sauberes Ende der Aufnahmen |
| `szene.py <szene.json> <ausgabe.wav>` | schneidet Erzähler und Figuren zu einer Hörspielszene |
| `hoerseite.py <seite.json> <ausgabe.html>` | Hörseite zum Auswählen, auf Wunsch blind |

## Ein Text hat sich geändert

Der Test `packages/app/test/stimmen.test.ts` nennt die Texte ohne Aufnahme und die Aufnahmen ohne Text.

```bash
node werkzeuge/stimmen/auftrag.ts input/stimmen-neu.auftrag.json
werkzeuge/stimmen/stimmen.sh input/stimmen-neu.auftrag.json input/stimmen-neu
python3 werkzeuge/stimmen/ausliefern.py input/stimmen-neu.auftrag.json input/stimmen-neu
node werkzeuge/stimmen/auftrag.ts input/stimmen-alle.auftrag.json --alle
python3 werkzeuge/stimmen/ausliefern.py input/stimmen-alle.auftrag.json input/stimmen-neu --aufraeumen
```

Vor dem Ausliefern `pruefung.json` ansehen: Aufnahmen mit vielen Wortfehlern, abgeschnittenem Ende oder einem Grundton weit neben dem der übrigen Aufnahmen dieser Stimme mit anderem `seed` im Auftrag wiederholen (im ersten Lauf 7 von 963). Ein Wort, das die Stimme mal so, mal so ausspricht, bekommt in `auftrag.ts` (`zumSprechen`) eine Schreibung nach Gehör, etwa „Wiwern“ für „Wyvern“; die Kennung der Aufnahme ändert sich dadurch nicht. Die letzten beiden Zeilen löschen, was kein Text mehr braucht. Einen einzelnen Text neu sprechen: seine Datei löschen, dann von vorn.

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

**Viele Aufnahmen: `--karte`.** Auf der Grafikkarte spricht Qwen bis zu acht Texte einer Stimme auf einmal und braucht je Sekunde Ton etwa eine halbe Sekunde statt 6 bis 10. Dafür bittet das Skript den Bildserver, seine Modelle freizugeben (vom Auftraggeber freigegeben, 2026-12-27); ein laufendes Bild wird fertig, das nächste lädt sein Modell neu. Einmalig kommen rund fünf Minuten für die CUDA-Fassung von torch dazu.

## Fallen

- **Ohne `--karte` nur CPU.** `CUDA_VISIBLE_DEVICES` bleibt leer, sonst fehlt der Bilderzeugung der Speicher.
- **Mit `--karte` ist der Speicher knapp,** solange nebenher Bilder entstehen. Auf der vollen Karte scheitert schon die Anmeldung bei CUDA; `rechnen.py` fragt deshalb `nvidia-smi`, bis Platz ist, belegt ihn dann am Stück und lädt alle Rechenkerne sofort (`CUDA_MODULE_LOADING=EAGER`). Bricht es trotzdem ab, spricht der nächste Versuch nur, was fehlt.
- **Kontingent:** `/tmp` fasst je Nutzer rund 25 GB, für alle Prozesse zusammen. Deshalb liegen die Gewichte (rund 11 GB) in `~/drachen-sprachmodelle` auf der Platte (Auftraggeber, 2026-12-27) und nicht dort. Ist `/tmp` voll, kann auch ComfyUI dort nicht mehr schreiben.
- **Speicher:** Der Lauf hat eine Grenze von 18 GB. Andere Modelle brauchen beim Laden oft doppelt so viel wie ihre Datei (VoxCPM2: 8 GB statt 5).
- **Whisper und torch** nicht im selben Prozess, und `librosa.yin` meiden: Beides stürzt ab.
- **Whisper verhört sich auch.** Taucht derselbe Fehler in allen Fassungen auf („Staats“ für „Starts“, „Adelheit“), liegt es am Hörer. Betonung prüft es gar nicht.
- **Qwen hört sehr knapp auf.** Nach dem letzten Laut bleiben beim Klonen im Mittel 50 ms, und in Runde 5 brachen 23 von 102 Aufnahmen im Ausklang ab. Endet die Vorlage mit langer Stille, geschieht es häufiger (über 0,6 s: 5 von 14, sonst 18 von 88). `rechnen.py` kürzt sie deshalb auf 0,1 s (im Versuch 4 von 16 statt 8 von 14 abgeschnitten) und spricht eine abgeschnittene Aufnahme bis zu dreimal neu, mit Seed + 100, 200, 300; der benutzte Seed steht in `pruefung.json`. `pruefen.py` hängt 0,4 s Stille an und meldet, was trotzdem abbricht. Ein „…“ am Textende half weniger.
- **Schneiden in der Sprechpause,** nicht an den Wortzeiten: Sie liegen bis zu 0,2 s daneben. Pausen findet `ffmpeg -af silencedetect=noise=-42dB:d=0.12`.
- **Die Vorlage braucht ihren genauen Wortlaut** (`text`), sonst klont Qwen schlechter.
