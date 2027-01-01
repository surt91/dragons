# Spielstände zum Laden und Weiterspielen

Je ladbarer Spielstand-Version eine echte Datei dieser Version. Geladen und weitergespielt in `../eingefrorene-staende.test.ts`.

**Eingefroren:** Keine dieser Dateien wird je umgeschrieben. `version-7.json` ist der Anker von 1.0 (ADR 0038,
eingefroren am 2027-01-01). Wer `SPIELSTAND_VERSION` erhöht, legt eine Datei der neuen Version dazu (der Test verlangt
sie) und trägt ihre Herkunft hier ein.

| Datei | Herkunft |
|---|---|
| `version-7.json` | `packages/app/public/spielstaende/jahr-3-fruehling.json`, erzeugt mit `node packages/kern/werkzeuge/spielstaende.ts` (Seed 3), unverändert kopiert. |
