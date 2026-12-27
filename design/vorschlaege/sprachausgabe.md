# Sprachausgabe: Figuren sprechen, Briefe werden vorgelesen

Status: nach 1.0 geplant. Modell, Stimmen und Aufnahmeweg sind entschieden ([ADR 0059](../entscheidungen/0059-sprachausgabe-stimmen.md)); hier stehen Umfang, Belege und die nächsten Schritte.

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

## Schritt 1: Modell-Evaluation (abgeschlossen 2026-12-27)

Vier Modelle mit Apache-2.0-Lizenz, dieselben fünf Texte, blind benotet vom Auftraggeber (1 ist am besten):

| Modell | Note Runde 1 | Fehlerrate Deutsch ([Rangliste](https://paperswithcode.co/benchmark/open-tts-leaderboard-german)) | Rechenzeit auf der CPU je Sekunde Ton |
|---|---|---|---|
| [Qwen3-TTS 1.7B](https://github.com/QwenLM/Qwen3-TTS) | **2,4** | 3,35 % | 5 bis 10 s |
| [ZONOS3-Mini](https://huggingface.co/Zyphra/ZONOS3-Mini) | 2,6 | 1,08 % | 1 bis 4 s |
| [VoxCPM2](https://huggingface.co/openbmb/VoxCPM2) | 3,2 | 2,12 % | 7 bis 8 s |
| [MOSS-TTS Local v1.5](https://github.com/OpenMOSS/MOSS-TTS) (kleine Fassung) | 3,4 | 1,4 % (Fassung nicht genannt) | 6 s |

In Runde 2 (nur noch Qwen und ZONOS3, je zwei Einstellungen) wählte er für Adelheid und den Erzähler blind beide Male Qwen3-TTS in der Standardeinstellung. In Runde 3 standen Jost, Rieke und der Erzähler fest, in Runde 4 Odila, Imker Bode und die Hörspielfassung. Runde 5 brachte Entwürfe für die übrigen 30 Figuren; ausgewählt sind sie nach Messwerten und Porträt (ADR 0059, Punkt 4).

**Was wir gelernt haben:**

- **Die Rangliste sagt wenig über den Eindruck.** Das Modell mit der schlechtesten Fehlerrate gefiel am besten. Sie misst Verständlichkeit, und verständlich waren alle vier.
- **Die Vorlage macht die Figur.** Tempo, Ausdruck und Alter kommen aus dem Clip, von dem geklont wird. Brave Vorlagen klingen auch danach brav.
- **Ruhiger einstellen half nicht.** Seltsame Betonungen kommen zufällig vor; dagegen helfen mehrere Fassungen und Auswählen.
- **ZONOS3 bleibt die Reserve,** falls es schnell gehen muss: Es hat einen Tempo-Regler und ist auf der CPU am schnellsten. Es braucht die Vorlage als Ton (Hauptfassung mit dem Kodierer ZAC-1), nicht nur als Stimmabdruck; in Runde 1 bekam es nur den Abdruck und war dadurch benachteiligt.

Ausgeschieden ohne Hörprobe: [Reverb-TTS](https://huggingface.co/software-mansion/Reverb-TTS) und [OmniVoice](https://huggingface.co/k2-fsa/OmniVoice) (nur nicht kommerziell), [Fish Audio S2 Pro und Drama 3](https://github.com/fishaudio/fish-speech) (Lizenz), [Chatterbox](https://github.com/resemble-ai/chatterbox) (eingestellt), [KugelAudio 0 Open](https://www.kugelaudio.com/en/articles/open-source-self-hosted-tts-models-2026) (kein Klonen).

Aufnahmen und Hörseiten der fünf Runden liegen lokal unter `input/stimmen-2026-12-27/`.

## Weitere Schritte

2. **Sprüche beim Anklicken:** die 17 Sätze, auf je drei Fassungen erweitert, damit sie sich nicht abnutzen. Etwa 1 bis 2 MB.
3. **Erzähler für die Abenteuer:** Aufnahmen mit Sprechfassung, etwa 25 MB als Opus mit 32 kbit/s. Wörtliche Rede spricht die Figur selbst: rund 46 der etwa 800 Texte mit gut 60 Redeteilen (grob gezählt 2026-12-27). Dafür braucht ein Text Angaben, wer welchen Teil spricht.
4. **Briefe:** Aufnahmen für Rivalen, Merle, Odila und Fritz.
5. **Server:** Texte mit Namen wörtlich, danach auch Halterbriefe, Berichte und Urkunden.

## Technik

- **Aufnahmen:** Werkzeug und Verfahren in [`werkzeuge/stimmen/`](../../werkzeuge/stimmen/README.md), Ablauf im Skill `sprachaufnahmen`. Ausgeliefert als Opus mit Herkunfts-JSON. Darin steht eine Prüfsumme des Textes; ein Test meldet veraltete Aufnahmen. Bei Bedarf laden, nicht vorladen.
- **Zuordnung:** Ein Brief speichert heute nur den fertigen Text. Er braucht zusätzlich eine optionale Kennung der Vorlage, damit das Spiel die Aufnahme findet; Rivalenbriefe haben mit Anlass und Fassung schon fast alles.
- **Server:** dieselbe Einstellung wie bei der Malerin ([ADR 0010](../entscheidungen/0010-kuenstler-bilder-zur-laufzeit.md)), eigene Prüfung der Fähigkeit. `fuehreComfyWorkflowAus` holt bisher nur Bilder ab und muss Ton lernen. Erzeugtes liegt in IndexedDB, nicht im Spielstand.
- **Abspielen:** über den `AudioContext` in `klang.ts`, eigener Schalter „Stimmen“ neben „Ton“. Briefe und Abenteuer lesen nur auf Knopfdruck vor. Der Text bleibt immer sichtbar.
- **Später denkbar:** ZONOS3-Mini läuft laut Modellkarte auch ganz im Browser (WebGPU). Der Ordner dafür ist 5,7 GB groß, für ein Webspiel heute zu viel.

## Offen

- **Vorlesedienst auf der Grafikkarte:** Platz ist da (gemessen am 2026-12-27 mit Qwen3-TTS 1.7B in bfloat16, Bilder 1920 × 576). Qwen belegt rund 5 GB und braucht 1,2 bis 1,3 s je Sekunde Ton, ein Brief von 16 s also etwa 21 s; rechnen gleichzeitig Bilder, 1,9 s (einmal gemessen; vermutlich lief dabei auch eine Abschlussprüfung auf der Karte, also eher ein schlechter Fall). Ein Bild dauert neben dem ruhenden Qwen 3,9 statt 3,7 s, neben dem rechnenden rund 5 s.
  - **Die Reihenfolge zählt:** Ist das Bildmodell schon geladen, bleiben nur 3 bis 4 GB, und Qwen scheitert beim Laden. ComfyUI macht nicht von selbst Platz. Erst `POST /free` mit `{"unload_models": true, "free_memory": true}`, dann Qwen laden; das Bildmodell lädt beim nächsten Auftrag in rund 5 s nach und kommt mit dem Rest aus. Der Auftraggeber hat das Entladen freigegeben (2026-12-27).
  - **Langsamer als Echtzeit:** Texte mit Namen vorab rechnen, sobald der Brief ankommt, nicht erst beim Klick; sonst läuft die feste Aufnahme.
  - **Offen:** Wer den Dienst startet und ob er geladen bleibt, größere Bildformate daneben, schnelleres Rechnen (FlashAttention, Übersetzen des Modells).
- Darf auf dem Rechenserver die ComfyUI-Erweiterung [TTS Audio Suite](https://github.com/diodiogod/TTS-Audio-Suite) samt Modellen eingerichtet werden (braucht einen Neustart von ComfyUI)? Die Aufnahmen brauchen sie nicht, nur der Weg zur Laufzeit.
- Vor einer Veröffentlichung: Kennzeichnung künstlicher Stimmen (KI-Verordnung, Artikel 50; Regeln der Shops) und Weitergabe der Referenzclips klären.
