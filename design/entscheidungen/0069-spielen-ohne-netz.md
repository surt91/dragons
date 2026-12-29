# 0069 – Spielen ohne Netz

- Status: angenommen (Auftraggeber 2026-12-29: einbauen); auf echten Handys noch zu erproben
- Datum: 2026-12-29
- Betrifft: `packages/app/src/lib/offline/`, `packages/app/werkzeuge/offline-plugin.ts`, [ADR 0057](0057-zweige-und-releases-ab-1-0.md), [ADR 0066](0066-smartphones-im-querformat.md)

## Kontext

Regeln und Spielstände liegen im Browser, trotzdem startete das Spiel nur mit Netz. Ein Web-App-Manifest gab es schon, es fehlte der Service Worker. Alle Dateien zusammen sind zu groß, um sie jedem ungefragt auf das Gerät zu laden.

## Entscheidung

1. **Progressive Web App mit eigenem, kleinem Service Worker** (`sw.js`), ohne Bibliothek. Tauri und Capacitor bleiben Wege für Steam und die App-Stores.
2. **Von selbst auf das Gerät** kommen Seite, Skripte, Stile und Schriften, ganz oder gar nicht, dazu jedes Bild und jede Stimme, die einmal geladen wurde.
3. **Auf Wunsch** lädt der Spieler unter Menü → Einstellungen → „Für unterwegs“ alle Bilder und, getrennt davon, alle Stimmen.
4. **Eine neue Fassung wechselt nie mitten im Spiel.** Sie wartet und übernimmt beim nächsten Start, bevor ein Spielstand gelesen wird; spielt ein zweites Fenster noch, wartet sie weiter. Deshalb kommt die Seite immer aus der Ablage: So öffnet nie eine ältere Fassung einen neueren Spielstand.
5. **Unverändertes lädt nicht neu.** Dateien in `assets/` tragen einen Hash im Namen und liegen in einer gemeinsamen Ablage über alle Fassungen. Geänderte Bilder kommen beim Ansehen oder mit „Herunterladen“; von selbst lädt das Spiel sie nicht nach, um kein Datenvolumen zu verbrauchen.
6. **Fehlt unterwegs etwas,** bietet der Ladebildschirm neben „Erneut versuchen“ auch „Trotzdem spielen“ an. Statt eines fehlenden Raumbilds steht leeres Papier.
7. **Nur die veröffentlichte Fassung meldet den Service Worker an**, damit Prüfungen, Messungen und der Test auf Handys immer den frischen Build zeigen. Im gewöhnlichen Build geht es mit `?offline`.

## Folgen

- **`sw.js` darf nach der ersten Veröffentlichung nicht verschwinden oder umziehen.** Soll das Spiel ohne Netz wieder abgeschafft werden, muss an derselben Adresse ein Service Worker liegen, der die Ablagen löscht und sich abmeldet.
- iPhones trennen Safari und Startbildschirm: Ein in Safari begonnenes Gestüt kommt nur als Datei hinüber. Das Menü weist darauf hin.
- Eine neue Dateiart im Build bricht ihn ab, bis `teilVon` (`ablage.ts`) sie einordnet. Die Release-Prüfung vergleicht Dateiliste und Build.
- Tests: `test/offline.test.ts` (Service Worker gegen nachgebaute Ablagen), `pruefung/grafik-offline.pw.ts` (Start ohne Netz, neue Fassung, Herunterladen).
