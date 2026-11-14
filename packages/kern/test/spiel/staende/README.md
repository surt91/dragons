# Eingefrorene Spielstände

Je ladbarer Spielstand-Version eine echte Datei dieser Version. Geladen und weitergespielt in `../eingefrorene-staende.test.ts`.

Regeln: Diese Dateien werden nie neu erzeugt oder umgeschrieben. Wer `SPIELSTAND_VERSION` erhöht, legt eine Datei der neuen Version dazu (der Test verlangt sie) und trägt ihre Herkunft hier ein.

| Datei | Herkunft |
|---|---|
| `version-2.json` | Erzeugt mit dem Kern von Commit `b95556f` (letzter Stand mit Version 2): `neuesSpiel(3)`, 14 Wochen mit Tagewerken (pflegen, spielen, trainieren) und je Woche einem Start mit p = 0,6, danach Tagewerke geplant und ein offener Start (`J1-W15-rennen`); `serialisiere`. Kein echter Stand dieser Version in der Historie. |
| `version-3.json` | Wie `version-2.json`, mit dem Kern von Commit `053c779` (letzter Stand mit Version 3), Seed 3. |
| `version-4.json` | `packages/app/public/spielstaende/jahr-3-fruehling.json` aus Commit `b77af3e` (Langzeit-Probe, Seed 3, Jahr 3, Frühling), unverändert. |
| `version-5.json` | `packages/app/public/spielstaende/jahr-3-fruehling.json` aus Commit `007114a` (Seed 3, Jahr 3, Frühling), unverändert. |
