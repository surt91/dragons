# Spielstände zum Laden und Weiterspielen

Je ladbarer Spielstand-Version eine echte Datei dieser Version. Geladen und weitergespielt in `../eingefrorene-staende.test.ts`.

**Bis zur Veröffentlichung von 1.0 (ADR 0038)** gibt es nur `version-7.json`, und sie ist noch nicht eingefroren: Nach
jeder Änderung an der gespeicherten Form wird sie neu erzeugt. Mit 1.0 wird sie zum Anker und danach nie mehr
umgeschrieben; wer dann `SPIELSTAND_VERSION` erhöht, legt eine Datei der neuen Version dazu (der Test verlangt sie) und
trägt ihre Herkunft hier ein.

| Datei | Herkunft |
|---|---|
| `version-7.json` | `packages/app/public/spielstaende/jahr-3-fruehling.json`, erzeugt mit `node packages/kern/werkzeuge/spielstaende.ts` (Seed 3), unverändert kopiert. |
