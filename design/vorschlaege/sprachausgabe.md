# Sprachausgabe: Figuren sprechen, Briefe werden vorgelesen

Status: zur Entscheidung (geprüft 2026-12-26, Anstoß des Auftraggebers). Es gibt noch keine Hörprobe: Der Rechenserver war aus.

## Ergebnis

Machbar, offline vorab erzeugt und mit eigener Stimme je Figur. Für die Sprüche beim Anklicken passt das ohne Umbau. Bei Briefen steht im Weg, dass fast alle zur Laufzeit Namen einsetzen.

## Was sich vorab aufnehmen lässt

Gezählt am 2026-12-26 in `packages/kern/src/spiel/daten`. „Fest“ heißt: ohne Platzhalter.

| Text | Umfang | Fest | Eignung |
|---|---|---|---|
| Sprüche beim Anklicken (`PersonFenster`, Stadtfenster, Atelier) | 17 Sätze | alle | sofort |
| Abenteuer, Ausflüge, Schatzsuchen (Erzähler) | rund 92.000 Zeichen, etwa 1¾ Stunden | 74 % der Zeichen (in ganz festen Sätzen) | gut, mit Sprechfassung |
| Abenteuerbriefe (Odila, Fritz) | 4 Briefe | 3 von 4 | gut |
| Merle (Expeditionen) | 18 Texte | 4 von 18 | mit Sprechfassung |
| Briefe der Rivalen | 55 Briefe | keiner; 55 % der Sätze | mit Sprechfassung |
| Halter, Aufträge, Berichte, Verband, Urkunden | im Code zusammengesetzt | kaum | nur zur Laufzeit |

Dazu kommt die Anrede: Alltagsbriefe beginnen mit dem Züchter- oder Gestütsnamen, den der Spieler frei wählt. Dauer geschätzt mit 14 bis 15 Zeichen je Sekunde.

## Wege für Texte mit Namen

1. **Sprechfassung:** Zum Brief gehört ein eigener Text zum Vorlesen, ohne Anrede und mit „dein Drache“ statt des Namens, wo nötig je Geschlecht. Klingt natürlich, weicht aber leicht vom gezeigten Text ab.
2. **Zur Laufzeit über den eigenen ComfyUI-Server**, wie bei der Malerin ([ADR 0010](../entscheidungen/0010-kuenstler-bilder-zur-laufzeit.md)): wörtlich, mit Namen und denselben Stimmen, aber nur bei laufendem Server.
3. **Namen in fertige Aufnahmen schneiden:** verworfen, die Satzmelodie bricht.
4. **Stimme des Browsers (`speechSynthesis`):** liest alles, klingt aber je nach Gerät anders und nicht nach Figur. Höchstens als Lesehilfe.

## Modelle

| Modell | Deutsch | Stimme aus Beschreibung | Lizenz | Urteil |
|---|---|---|---|---|
| [Qwen3-TTS 1.7B](https://github.com/QwenLM/Qwen3-TTS) | ja | ja | Apache 2.0 | erste Wahl |
| [VoxCPM2](https://github.com/OpenBMB/VoxCPM) | ja | ja | Apache 2.0, auch Gewichte | Vergleich |
| [Chatterbox Multilingual](https://github.com/resemble-ai/chatterbox) | ja | nicht angegeben | MIT (Code) | seit August 2026 eingestellt |
| [Fish Audio S2 Pro](https://huggingface.co/fishaudio/s2-pro) | ja | nicht angegeben | kommerziell nur mit eigener Lizenz | nein |

Für Qwen3-TTS empfiehlt die README genau unseren Fall: Stimme einmal aus einer Beschreibung entwerfen, den Clip als Referenz behalten und alle Sätze damit erzeugen. Es wird keine echte Person nachgeahmt. Die Beschreibungen ergeben sich aus den [Figurenstimmen](../oberflaeche/texte-und-hilfen.md#figurenstimmen).

**Unbelegt:** wie gut das Deutsch klingt (Betonung, Akzent, erfundene Namen wie „Ammerland“). Unabhängige Tests dazu haben wir nicht gefunden. Beim Grafikspeicher nennen die Quellen für Qwen 2 bis über 16 GB, VoxCPM2 gibt rund 8 GB an; ob das neben dem Bildmodell passt, ist zu messen.

## Vorschlag in Stufen

1. **Hörprobe:** Jost, Gräfin Adelheid, Drachenhändlerin Rieke und ein Erzähler, je zwei Sätze mit beiden Modellen. Danach entscheiden, ob es weitergeht.
2. **Sprüche beim Anklicken:** die 17 Sätze, auf je drei Fassungen erweitert, damit sie sich nicht abnutzen. Etwa 1 bis 2 MB.
3. **Erzähler für die Abenteuer:** etwa 25 MB als Opus mit 32 kbit/s, mit Vorleseknopf.
4. **Briefe:** Rivalen, Merle, Odila und Fritz als Sprechfassung; alles Übrige nur über Weg 2, falls gewünscht.

## Technik

- Aufträge als Tabelle in `werkzeuge/stimmen/` (Figur, Stimmbeschreibung, Satz, Fassung), Rohaufnahmen außerhalb von Git, ausgeliefert als Opus mit Herkunfts-JSON.
- Die Herkunft enthält eine Prüfsumme des Textes; ein Test meldet Aufnahmen, deren Text sich geändert hat. Erst aufnehmen, wenn die Texte feststehen.
- Abspielen über den vorhandenen `AudioContext` in `klang.ts`. Eigener Schalter „Stimmen“ neben „Ton“; Briefe und Abenteuer lesen nur auf Knopfdruck vor. Aufnahmen bei Bedarf laden, nicht vorladen.
- Der Text bleibt immer sichtbar, das Spiel ist ohne Ton vollständig.
- Vor einer Veröffentlichung die Kennzeichnung künstlicher Stimmen klären (KI-Verordnung, Artikel 50; Shops haben eigene Regeln).

## Zu entscheiden

- Darf auf dem Rechenserver ein Sprachmodell eingerichtet werden (ComfyUI-Erweiterung oder eigene Umgebung unter `/tmp/drachen/`)?
- Vor oder nach 1.0? Empfehlung: danach; die Hörprobe geht jederzeit.
- Sprechfassung für Briefe, oder nur wörtlich über den eigenen Server?
