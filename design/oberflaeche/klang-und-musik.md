# Klang und Musik

Anlass: Spieltest 2027-01-01, Kampf und Rennen waren stumm, Musik fehlte. Das Verfahren steht in [werkzeuge/klaenge](../../werkzeuge/klaenge/README.md), die Liste aller Klänge mit Zweck und Prompt in `werkzeuge/klaenge/klaenge.json`, die Lautstärken in `packages/app/src/lib/spielklaenge.ts`.

## Soundeffekte

Entschieden (Auftraggeber 2027-01-01): lokal mit Stable Audio, und zwar für alle Minispiele.

- Ein Klang sagt nie allein etwas aus: Alles, was zählt, ist auch zu sehen. Der Ton-Schalter im Menü gilt für alles.
- Im Rennen klingt nur der eigene Drache. Was oft kommt (Flügelschlag, Tritt, Wind), ist leise; was zählt (Tor, Treffer), lauter.
- Der K.-o.-Kampf behält seine Töne aus WebAudio (`klang.ts`): Sie kündigen Angriffe an, daran hängt das Spiel (ADR 0061).
- Der Takt der Schau bleibt ein Ton aus WebAudio, weil er auf die Zehntelsekunde geplant wird.
- Alle Fassungen abgenommen (Auftraggeber 2027-01-01). Geräusche haben vier Fassungen, das Spiel zieht zufällig eine, nie zweimal hintereinander dieselbe. Signale (Start, Tor, Glocke, Gong) klingen immer gleich, damit man sie wiedererkennt; der Fahrtwind ist eine Schleife.

Passt Stable Audio für einen Klang nicht, in dieser Reihenfolge: anderer Prompt, freie Aufnahme (CC0, etwa Freesound), ElevenLabs (kostenpflichtig, nur nach Rückfrage).

## Musik

Entschieden (Auftraggeber 2027-01-01): zuerst mit Lyria im Gemini-Abo testen. Der Auftraggeber erzeugt und wählt aus. Zuordnung, Lautstärke und Pausen abgenommen (Auftraggeber 2027-01-01).

**Nutzungsrechte** (nachgelesen 2027-01-01, keine Rechtsberatung): Google beansprucht kein Eigentum an erzeugten Inhalten ([Nutzungsbedingungen](https://policies.google.com/terms?hl=de)), sagt eine kommerzielle Nutzung aber nicht ausdrücklich zu und verbietet, KI-Inhalte als Menschenwerk auszugeben. Vor einer Veröffentlichung: Bedingungen erneut lesen, die Stücke auf Ähnlichkeit mit bekannten Werken prüfen. Genannt ist die Herkunft im Menü unter „Über das Spiel“ (`packages/app/src/lib/mitwirkung.ts`). Die Stücke tragen ein unhörbares Wasserzeichen (SynthID).

Gemeinsam für alle Stücke: nur Instrumente, kein Gesang; ruhig genug, um stundenlang darunter zu lesen; Anfang und Ende leise, damit die Schleife nicht auffällt. Erst Nummer 1 erzeugen. Trifft sie den Ton, die übrigen im selben Gespräch mit „same instruments and recording style as the first piece“.

| Nr. | Wofür | Prompt |
|---|---|---|
| 1 | Hof und Stall | Instrumental only, no vocals. Calm, warm folk chamber music for a cozy dragon stud farm in an old European village. Nylon guitar, soft wooden flute, cello and light hammered dulcimer. 76 bpm, major key with a touch of melancholy, simple memorable melody, lots of space, intimate dry room recording. Gentle start and gentle ending, steady energy, no drums, no build-up. Two to three minutes. |
| 2 | Bruthaus, Labor, Kontor | Instrumental only, no vocals. Quiet, curious music for reading and planning by candlelight. Celesta, plucked harp, muted viola and soft clarinet. 66 bpm, sparse, slightly mysterious but safe, no percussion, steady low energy, gentle start and ending. Two to three minutes. |
| 3 | Stadt und Händlerhof | Instrumental only, no vocals. Friendly market morning in a small old European town. Accordion, fiddle, acoustic guitar, pizzicato double bass and a light hand drum. 96 bpm, cheerful but relaxed, never loud, gentle start and ending. Two to three minutes. |
| 4 | Festtag und Wettbewerbe | Instrumental only, no vocals. Festive outdoor tournament music for a village fair with dragons. Natural horns, shawm, fiddle, frame drum and tambourine. 116 bpm, proud and playful, clear rhythm, medium energy throughout, no epic movie trailer sound. Two minutes. |
| 5 | Abenteuer und Reisen | Instrumental only, no vocals. Travelling through misty forest and mountains in an old storybook. Low strings, wooden flute, harp and distant horn. 72 bpm, sense of wonder with a little tension, no percussion hits, gentle start and ending. Two to three minutes. |
| 6 | Winter | Instrumental only, no vocals. Winter variation of calm folk chamber music: snow on a dragon stud farm. Music box, harp, soft cello and a few sleigh bells far away. 68 bpm, quiet, warm inside and cold outside, gentle start and ending. Two to three minutes. |

Geliefert und eingebaut (2027-01-01). Die Originale (MP3, 192 kbit/s) liegen unverändert in `input/`; welches Stück aus welcher Datei kommt, steht in `werkzeuge/musik/musik.json`. `python3 werkzeuge/musik/ausliefern.py` gleicht die Lautheit an (die Originale sind auf Anschlag gemischt), schneidet Stille ab und schreibt Ogg Opus.

- **Wo was spielt:** `packages/app/src/lib/musikwahl.ts`. Im Winter bekommen Hof, Stall, Box und Trainingsplatz das Winterstück; Anschlagbrett, Ergebnis, Preisverleihung, Rennen und Zielschießen das Festtagsstück.
- **Stille** in Schau und Kampf: Dort geben Takt und Töne den Einsatz. Ebenso in den kurzen Proben.
- **Ablauf:** zwei Sekunden Überblendung, leiser unter einer Stimme, nach jedem Durchgang eine Pause statt einer Schleife ohne Ende (die Stücke haben einen eigenen Schluss). Kommt man zurück, läuft ein Stück dort weiter, wo es aufgehört hat.
- **Menü:** eigener Schalter mit Regler, von Anfang an an. Geladen wird ein Stück erst, wenn es spielt; für unterwegs gibt es ein eigenes Paket (ADR 0069).
