# 0064 – Tablets im Querformat

- Status: angenommen (Auftraggeber 2026-12-28, anhand von Bildern; der Test auf einem echten Gerät steht aus)
- Datum: 2026-12-28
- Betrifft: [Roadmap, nach 1.0](../roadmap.md#nach-10), Befund F11 im [Spiel-Review](../reviews/2026-12-23-spiel-review.md)

## Kontext

Bisher passte das Spiel ab 1280 × 720 und brauchte eine Maus. Auf dem Tablet ließ sich im Raum nichts antippen, weil ein Klick nur auslöste, worüber vorher ein Zeiger stand. Die Leiste wurde zwei bis drei Zeilen hoch und nahm den Fenstern den Platz.

## Entscheidung

1. **Kleinste geprüfte Fläche: 1024 × 680** (sichtbar im Browser), nur Querformat. Hochformat und Telefon bleiben außen vor.
2. **Dieselbe Oberfläche, kein zweites Layout.** Alles Eigene hängt an `(hover: none) and (pointer: coarse)`. Mit der Maus ändert sich nichts.
3. **Die Grundgröße schrumpft mit**, höchstens auf 14 px (`grundlagen.css`). Wer es größer braucht, hat „große Schrift“.
4. **Die Leiste bleibt eine Zeile** und nennt jeden Ort beim Namen. Mit großer Schrift dürfen es zwei werden.
5. **Im Raum:** Tippen trifft, was unter dem Finger liegt, mit etwas Umkreis für kleine Dinge. Wischen schiebt den Blick. Während des Wischens hält die Bühne die Geste fest (`preventDefault` auf `touchmove`), sonst verschluckt Chromium das nächste Tippen.
6. **Zielschießen:** Der Finger im Bild zielt nur, geladen wird am Knopf. Er kann nicht schweben, lüde also schon beim Zielen. Der Hinweis im Bild nennt deshalb den Knopf. Seit 2026-12-29 schiebt der Finger das Kreuz mit dem Steuerknüppel ([0066](0066-smartphones-im-querformat.md)).
7. **Bedienhinweise in zwei Fassungen** (`nur-tasten`, `nur-finger`), zu sehen ist immer eine.
8. **Tippflächen sind mindestens etwa 32 px hoch.** Kleine Zeichen bekommen `tippflaeche`, Verweise im Text `tippzeile` (`bausteine.css`): größere Fläche, gleiches Bild.

## Folgen

- Tests: `pruefung/oberflaeche-tablet.pw.ts` (Berührungen über das Chromium-Protokoll: Räume, jedes Minispiel, Ziehen in Trophäenzimmer und Fotomodus, Leiste in vier Größen).
- Alle Fenster wurden bei 1024 × 680 einmal mit normaler und großer Schrift angesehen. Geprüft ist bisher nur in Chromium mit nachgestellten Berührungen. Was ein echtes Gerät zeigen muss, steht in den [Beobachtungen](../beobachtungen/oberflaeche-und-texte.md#tablet).
