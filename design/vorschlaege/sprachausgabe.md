# Sprachausgabe: Figuren sprechen, Briefe werden vorgelesen

Status: nach 1.0 geplant (Auftraggeber 2026-12-26: feste Aufnahmen als Grundlage, der eigene Server spricht Texte mit Namen). Modell offen bis zur Evaluation; die Entscheidung kommt danach in ein ADR. Der erste Durchlauf mit allen vier Modellen ist gemacht (2026-12-27), nach der blinden Hörprobe bleiben Qwen3-TTS und ZONOS3-Mini im Rennen.

## Konzept

Jede Figur hat eine eigene Stimme, Abenteuer liest ein Erzähler. Für jeden Text gilt diese Reihenfolge:

1. **Text ohne Namen:** immer die mitgelieferte Aufnahme.
2. **Text mit Namen, Server bereit:** Der eigene ComfyUI-Server spricht den gezeigten Text wörtlich, mit derselben Stimme.
3. **Text mit Namen, kein Server (oder noch nicht fertig):** die mitgelieferte Aufnahme der Sprechfassung mit „dein Drache“.
4. **Weder Aufnahme noch Server** (Berichte, Halterbriefe, Urkunden): kein Vorleseknopf.

Festlegungen dazu, vorgeschlagen und abzunehmen:

- **Ganzer Text aus einer Quelle.** Aufnahme und frisch Erzeugtes werden nicht innerhalb eines Briefs gemischt.
- **Die Anrede zählt nicht als Name.** Alltagsbriefe beginnen mit dem frei gewählten Züchter- oder Gestütsnamen; Aufnahmen lassen die Anrede weg. Sonst gäbe es fast keinen Brief ohne Namen.
- **Eine Sprechfassung je Text genügt.** „Dein Drache … er“ stimmt grammatisch auch für Weibchen. Wo das Einsetzen kein gutes Deutsch ergibt, steht eine eigene Sprechfassung in den Daten.
- **Nicht warten lassen.** Der Server erzeugt den Text, wenn der Brief ankommt. Ist er beim Klick nicht fertig, spielt die Aufnahme.
- **Gleiche Stimme auf beiden Wegen.** Die Referenzclips der Stimmen liegen dem Spiel bei. Der Server braucht dasselbe Modell wie die Aufnahmen; fehlt es, bleibt es bei den Aufnahmen.

Verworfen: Namen in fertige Aufnahmen schneiden (die Satzmelodie bricht) und die Stimme des Browsers (`speechSynthesis`: je nach Gerät anders, nicht nach Figur).

## Umfang

Gezählt am 2026-12-26 in `packages/kern/src/spiel/daten`; „fest“ heißt ohne Platzhalter. Dauer geschätzt mit 14 bis 15 Zeichen je Sekunde.

| Text | Umfang | Fest |
|---|---|---|
| Sprüche beim Anklicken (`PersonFenster`, Stadtfenster, Atelier) | 17 Sätze | alle |
| Abenteuer, Ausflüge, Schatzsuchen (Erzähler) | rund 92.000 Zeichen, etwa 1¾ Stunden | 74 % der Zeichen (in ganz festen Sätzen) |
| Abenteuerbriefe (Odila, Fritz) | 4 Briefe | 3 von 4 |
| Merle (Expeditionen) | 18 Texte | 4 von 18 |
| Briefe der Rivalen | 55 Briefe | keiner; 55 % der Sätze |
| Halter, Aufträge, Berichte, Verband, Urkunden | im Code zusammengesetzt | kaum, nur über den Server |

## Schritt 1: Modell-Evaluation

Recherche vom 2026-12-26; vor dem Start auffrischen, das Feld ändert sich monatlich. Fehlerrate: [Open TTS Leaderboard, Deutsch](https://paperswithcode.co/benchmark/open-tts-leaderboard-german), Wortfehler beim Zurückschreiben durch eine Spracherkennung, ohne Klonen gemessen. Sie misst Verständlichkeit, nicht Natürlichkeit.

| Kandidat | Fehlerrate Deutsch | Stimme aus Beschreibung | Klonen | Lizenz | Speicher |
|---|---|---|---|---|---|
| [ZONOS3-Mini](https://huggingface.co/Zyphra/ZONOS3-Mini) (November 2026) | 1,08 % | nicht klar angegeben | ja | Apache 2.0 | etwa 9 GB (CUDA); die Fassung für Transformers ist 2,4 GB groß |
| [MOSS-TTS v1.5](https://github.com/OpenMOSS/MOSS-TTS) (Mai 2026) | 1,4 % (Fassung nicht genannt) | über MOSS-VoiceGenerator | ja | Apache 2.0 | ab 8 GB im Sparmodus |
| [VoxCPM2](https://huggingface.co/openbmb/VoxCPM2) (April 2026) | 2,12 % | ja | ja | Apache 2.0 | etwa 8 GB |
| [Qwen3-TTS 1.7B](https://github.com/QwenLM/Qwen3-TTS) (Januar 2026) | 3,35 % (CustomVoice) | ja | ja | Apache 2.0 | Quellen uneinig, 2 bis über 16 GB |

Alle vier stecken in der ComfyUI-Erweiterung [TTS Audio Suite](https://github.com/diodiogod/TTS-Audio-Suite). Damit laufen Evaluation, Aufnahmen und Server über denselben Weg. Der Kern von ComfyUI hat laut [Changelog](https://docs.comfy.org/changelog) nur Sprachknoten, die fremde Bezahldienste ansprechen.

**Entwurf und Sprechen lassen sich trennen:** Stimme mit einem Modell aus der Beschreibung entwerfen, den Clip als Referenz behalten, alle Sätze mit dem besten Sprecher erzeugen. So kommt auch ein Modell ohne Stimmentwurf infrage. Keine echte Person wird nachgeahmt.

Ausgeschieden:

- [Reverb-TTS](https://huggingface.co/software-mansion/Reverb-TTS) (0,98 %) und [OmniVoice](https://huggingface.co/k2-fsa/OmniVoice) (1,16 %): Gewichte nur nicht kommerziell (CC BY-NC). Bleibt das Spiel dauerhaft privat, wären sie wieder möglich.
- [Fish Audio S2 Pro und Drama 3](https://github.com/fishaudio/fish-speech): eigene Lizenzen mit Einschränkungen für kommerzielle Nutzung.
- [Chatterbox](https://github.com/resemble-ai/chatterbox): seit August 2026 eingestellt.
- [KugelAudio 0 Open](https://www.kugelaudio.com/en/articles/open-source-self-hosted-tts-models-2026): kein Klonen eigener Stimmen, rund 19 GB.

**Ablauf:** Jost, Gräfin Adelheid, Drachenhändlerin Rieke und ein Erzähler, dieselben Sätze mit allen vier Modellen, dem Auftraggeber blind vorgelegt. Geprüft wird:

- Klang: Natürlichkeit, Betonung, passt die Stimme zur [Figur](../oberflaeche/texte-und-hilfen.md#figurenstimmen)?
- Aussprache erfundener Namen und Orte (Ammerland, Heiligenbronn, Rufnamen), Zahlen, wörtliche Rede
- Bleibt die Stimme über zehn Sätze und einen ganzen Brief gleich?
- Rechenzeit je Brief und Speicherbedarf neben dem Bildmodell

Überzeugt keines, endet das Vorhaben hier.

**Erster Durchlauf (2026-12-27):** Fünf Texte, vier Stimmen, jedes Modell spricht mit derselben Vorlage. Die Vorlagen hat Qwen3-TTS VoiceDesign aus Beschreibungen entworfen; das kann Qwen beim Klonen bevorteilen. Gerechnet auf der CPU des Rechenservers neben der Bilderzeugung (höchstens 12 Kerne), die Zeiten gelten also nicht für die Grafikkarte.

| Modell | Eigene Versprecher (Whisper medium) | Ähnlichkeit zur Vorlage (ECAPA, Mittel) | Rechenzeit je Sekunde Ton |
|---|---|---|---|
| Qwen3-TTS 1.7B Base | keine | 0,84 | 6 bis 10 s |
| VoxCPM2 | keine | 0,84 | 7 bis 8 s |
| ZONOS3-Mini | drei („Funkenade“, „Wildfänger“, „erstaaten“) | 0,79 | 1 bis 2 s |
| MOSS-TTS Local v1.5 | zwei bis drei („Funk Nadel“, „Heiligenbrunn“, „Bohrkapelle“) | 0,79 | 6 s |

Nicht gezählt sind Hörfehler der Spracherkennung, die bei allen vier gleich auftreten, und reine Schreibweisen. Eine einzige Fassung je Text ist wenig: Die Zahlen ordnen grob, den Klang beurteilt nur das Ohr. MOSS lief in der kleineren Fassung (9 statt 17 GB), weil beide Teile in den Speicher passen mussten.

**Noten des Auftraggebers (2026-12-27, blind, Schnitt aus fünf Texten, 1 ist am besten):** Qwen3-TTS 2,4, ZONOS3-Mini 2,6, VoxCPM2 3,2, MOSS-TTS Local 3,4. Zwischen den ersten beiden liegt insgesamt nur ein Notenpunkt, das ist kein Sieger. Vorschlag, abzunehmen: Die zweite Runde läuft nur noch mit diesen beiden.

**Wünsche des Auftraggebers (2026-12-27):** Tempo und Stärke der Betonung sollen je Figur verschieden sein und ihren Charakter zeigen. Der Erzähler bekommt eine tiefere „Märchenonkel“-Stimme. Qwen klang weniger monoton, betonte aber manchmal seltsam.

**Zweite Runde (2026-12-27):** nur Qwen3-TTS und ZONOS3-Mini, neue Vorlagen je Figur (Jost gemütlich, Rieke schnell und kräftig betont, Adelheid langsam und sparsam betont, Erzähler tief und langsam), dazu fünf Märchenonkel zur Auswahl. Gelernt:

- **Die Vorlage bestimmt Tempo und Ausdruck.** Sie muss so gesprochen sein, wie die Figur klingen soll; eine beschleunigte Vorlage macht auch die Figur schneller.
- **ZONOS3 braucht die Vorlage als Ton, nicht nur als Stimmabdruck.** In Runde 1 bekam es nur den Abdruck, daher war der Vergleich zu seinen Ungunsten. Der volle Weg geht mit der Hauptfassung in Transformers und dem Kodierer ZAC-1 (zusammen rund 7 GB) und kostet auf der CPU 1,5 bis 4 s je Sekunde Ton.
- **ZONOS3 hat einen Regler für das Sprechtempo,** Qwen beim Klonen nicht. Gemessen spricht Rieke mit ZONOS3 5,1 und der Erzähler 3,1 Silben je Sekunde; mit Qwen sind es 4,4 und 4,4.

**Urteil des Auftraggebers zu Runde 2 (2026-12-27, blind):** Gräfin Adelheid ist gut (Vorlage `entwurf_adelheid_2`). Der Erzähler bekommt die Stimme `maerchen_v1` (Entwurf von VoxCPM2) im Stil von `qwen_erzaehler_a`. Beide gewählten Aufnahmen stammen von Qwen3-TTS in der Standardeinstellung. Jost soll jünger klingen, Rieke weniger quietschig.

**Dritte Runde (2026-12-27, Urteil steht aus):** nur Qwen3-TTS, Standardeinstellung: vier jüngere Vorlagen für Jost, drei tiefere für Rieke, der Erzähler mit der gewählten Stimme in drei Fassungen und an einem längeren Text. Entscheidet der Auftraggeber sich für Qwen, spricht der Server Texte mit Namen auf der Grafikkarte; auf der CPU braucht es 6 bis 8 s je Sekunde Ton.

Hörseite (blind, mit Auflösung), Aufnahmen und Skripte liegen lokal unter `input/stimmen-2026-12-27/`. Runde 2 und 3 in den Unterordnern `runde2/` und `runde3/`; die Vorlagen der gewählten Stimmen liegen dort unter `roh/` und werden für die Aufnahmen gebraucht. Noch offen: ein Brief über viele Sätze, mehrere Fassungen je Satz mit automatischer Auswahl, Zeit und Speicher auf der Grafikkarte.

## Weitere Schritte

2. **Sprüche beim Anklicken:** die 17 Sätze, auf je drei Fassungen erweitert, damit sie sich nicht abnutzen. Etwa 1 bis 2 MB.
3. **Erzähler für die Abenteuer:** Aufnahmen mit Sprechfassung, etwa 25 MB als Opus mit 32 kbit/s.
4. **Briefe:** Aufnahmen für Rivalen, Merle, Odila und Fritz.
5. **Server:** Texte mit Namen wörtlich, danach auch Halterbriefe, Berichte und Urkunden.

## Technik

- **Aufnahmen:** Aufträge als Tabelle in `werkzeuge/stimmen/`, Rohaufnahmen außerhalb von Git, ausgeliefert als Opus mit Herkunfts-JSON. Darin steht eine Prüfsumme des Textes; ein Test meldet veraltete Aufnahmen. Bei Bedarf laden, nicht vorladen.
- **Zuordnung:** Ein Brief speichert heute nur den fertigen Text. Er braucht zusätzlich eine optionale Kennung der Vorlage, damit das Spiel die Aufnahme findet; Rivalenbriefe haben mit Anlass und Fassung schon fast alles.
- **Server:** dieselbe Einstellung wie bei der Malerin ([ADR 0010](../entscheidungen/0010-kuenstler-bilder-zur-laufzeit.md)), eigene Prüfung der Fähigkeit. `fuehreComfyWorkflowAus` holt bisher nur Bilder ab und muss Ton lernen. Erzeugtes liegt in IndexedDB, nicht im Spielstand.
- **Abspielen:** über den `AudioContext` in `klang.ts`, eigener Schalter „Stimmen“ neben „Ton“. Briefe und Abenteuer lesen nur auf Knopfdruck vor. Der Text bleibt immer sichtbar.
- **Später denkbar:** ZONOS3-Mini läuft laut Modellkarte auch ganz im Browser (WebGPU). Der Ordner dafür ist 5,7 GB groß, für ein Webspiel heute zu viel.

## Offen

- Darf auf dem Rechenserver die TTS Audio Suite samt Modellen eingerichtet werden? Das braucht einen Neustart von ComfyUI und Platz auf der Grafikkarte: Das Bildmodell belegt bis zu 15 von 16 GB. Der Testlauf ging ohne, in einer eigenen Umgebung unter `/tmp/drachen/` (dort gilt ein Kontingent von rund 25 GB).
- Vor einer Veröffentlichung: Kennzeichnung künstlicher Stimmen (KI-Verordnung, Artikel 50; Regeln der Shops) und Weitergabe der Referenzclips klären.
