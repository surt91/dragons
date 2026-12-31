# Offene Bilder

Bilder, die gebraucht werden, aber noch nicht fertig sind, meist weil das enge Kontingent von Nano Banana erschöpft war. Das Wichtigste steht oben. Ein geliefertes Bild wird hier gelöscht.

**Über `agy`** (Skill `bilder-erzeugen`), nur bestimmte oder alle: `python3 werkzeuge/nano_banana.py design/grafik/bilder-offen.md --aus input/offen [--nur gruft-abstieg,gruft-ruhe]`

**Von Hand** (Auftraggeber, Gemini-App): Prompt kopieren, die Referenzbilder in der genannten Reihenfolge anhängen, das Ergebnis als `<Schlüssel>.png` oder `.jpg` in `input/offen/` ablegen.

**Szenenbilder ausliefern** (nach dem Ansehen; der Ordner darf nur Szenenbilder enthalten, das Werkzeug liefert alles darin als Ausflugsbild aus): `python3 werkzeuge/raeume/szenen_nachliefern.py --neu input/offen`, dann `python3 packages/app/werkzeuge/raumbilder.py`. Für neue Schlüssel einen Eintrag in `SZENENBILD_LAGE` setzen, außer bei Winterfassungen: Sie erben die Lage des Grundbilds und erscheinen im Winter von selbst.

**Aufbau eines Eintrags** (das Werkzeug liest ihn): Überschrift dritter Stufe, die drei Zeilen, dann der Prompt als Codeblock. Stehen mehrere Schlüssel in einem Eintrag, gilt der Prompt für jeden; `{grund}` ist der Schlüssel ohne `-winter`.

## Regionen der Wildfang-Reisen (ADR 0051)

Bildwunsch, noch ohne Prompt und ohne Platz in der App: Das Planungsfenster zeigt bisher nur Merle. Je Region ein Szenenbild (3:2, 1500 × 1000 px) mit wilden Drachen der Art in der Ferne: Funkenlichtung (Wald, Dämmerung, Funkendrachen), Glutklüfte (warme Felsspalten, Glutdrachen), ferne Weiden (Inseln im Nebel, Wyvern), Steinmoor (Moor am Bergsee, Lindwürmer), Wolkenterrassen (Nebelstufen im Hochgebirge, Himmelsdrachen).

## Szenarien (ADR 0056)

Bildwunsch, noch ohne Prompt und ohne Platz in der App: Auswahl und Schlussfenster kommen ohne eigenes Bild aus. Je Szenario eine kleine Vignette (3:2) für die Karte in der Auswahl. Sie darf nur zeigen, was das Ziel ohnehin nennt.
