# 0005 – Grafik: bemalte Teile mit prozeduraler Verformung

- Status: angenommen
- Datum: 2026-11-06
- Grundlage: [Grafikproben](../../prototypen/grafikproben/index.html), [Spikes](../../prototypen/spikes/index.html), [gemalt-und-individuell.md](../grafik/gemalt-und-individuell.md). Der Auftraggeber hat die Umsetzung der Roadmap auf dieser Basis beauftragt.

## Kontext

Gewünscht ist ein gemalter Look (wie Stil C). Gleichzeitig soll jeder Drache ein Individuum sein, dessen Aussehen aus seinen Genen folgt, inklusive sichtbarer Hybride. Der Spike „Bemalte Teile“ hat gezeigt, dass beides zusammen geht.

## Entscheidung

- **Spielgrafik:** KI-gemalte Teile in Graustufen werden in WebGL auf das prozedurale Skelett gelegt, verformt (Textur entlang der Kurve, Gitterverformung, Sprites) und per Farbverlauf aus den Genen eingefärbt. Die Muster kommen als Turing-Maske dazu.
- **Erzeugung neuer Teile:** lokal über ComfyUI mit Qwen-Image 2.1 auf einer RTX 5070 Ti im Netz des Auftraggebers. Die OpenAI-API wird vorerst nicht genutzt.
- **KI-Porträts einzelner Drachen** (Spike „Übermalen“) sind eine optionale Ebene. Seit [ADR 0010](0010-kuenstler-bilder-zur-laufzeit.md) entstehen sie über den optionalen Künstler mit eigenem ComfyUI-Server; der Grundumfang gehört zum Kern-1.0.

## Konsequenzen

- Positiv: gemalter Look bei voller Gen-Kontrolle; deterministisch; animierbar über dieselbe Verformung; keine laufenden Kosten zur Laufzeit.
- Für jede neue Art oder jeden neuen Bauplan braucht es passende Teile, die in einheitlicher Seitenansicht und mit gleicher Lichtrichtung erzeugt sein müssen.
- **Lizenz:** Qwen-Image 2.1 steht unter einer nicht-kommerziellen Forschungslizenz („qwen-research“). Das ist für das Projekt in seiner jetzigen Form akzeptiert. Für eine kommerzielle Veröffentlichung müssten die Teile mit kommerziell nutzbaren Modellen neu erzeugt oder von Hand erstellt werden. Die Pipeline ist deshalb so angelegt, dass sich das Modell austauschen lässt.
