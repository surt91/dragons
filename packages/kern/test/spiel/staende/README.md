# Eingefrorene Spielstände

Je ladbarer Spielstand-Version eine echte Datei dieser Version. Geladen und weitergespielt in `../eingefrorene-staende.test.ts`.

Regeln: Diese Dateien werden nie neu erzeugt oder umgeschrieben. Wer `SPIELSTAND_VERSION` erhöht, legt eine Datei der neuen Version dazu (der Test verlangt sie) und trägt ihre Herkunft hier ein.

| Datei | Herkunft |
|---|---|
| `version-2.json` | Erzeugt mit dem Kern von Commit `562ef4b` (letzter Stand mit Version 2): `neuesSpiel(3)`, 14 Wochen mit Tagewerken (pflegen, spielen, trainieren) und je Woche einem Start mit p = 0,6, danach Tagewerke geplant und ein offener Start (`J1-W15-rennen`); `serialisiere`. Kein echter Stand dieser Version in der Historie. |
| `version-3.json` | Wie `version-2.json`, mit dem Kern von Commit `8693a55` (letzter Stand mit Version 3), Seed 3. |
| `version-4.json` | `packages/app/public/spielstaende/jahr-3-fruehling.json` aus Commit `e2185b4` (Langzeit-Probe, Seed 3, Jahr 3, Frühling), unverändert. |
| `version-5.json` | `packages/app/public/spielstaende/jahr-3-fruehling.json` aus Commit `447439b` (Seed 3, Jahr 3, Frühling), unverändert. |
| `version-6.json` | `version-5.json`s Quelle (`packages/app/public/spielstaende/jahr-3-fruehling.json`, Version 5) mit dem Kern der ersten Version 6 geladen (Migration `vonVersion5`: drei erlebte Szenen aus den Lebensbüchern), danach zwei Ausflüge mit Kupferhorn (Wald, Bergsee), `serialisiere`. |
