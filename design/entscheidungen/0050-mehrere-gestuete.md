# 0050 – Mehrere Gestüte nebeneinander: benannte Plätze für Spielstände

- Status: angenommen (Feature vom Auftraggeber am 2026-12-24 festgelegt, ursprünglich nach 1.0; am 2026-12-26 vorgezogen: „Ja, vor 1.0“); Einzelheiten am 2026-12-26 abgenommen
- Datum: 2026-12-24
- Geändert durch: [ADR 0070](0070-stand-in-der-datenbank.md) (auch das offene Gestüt und die Porträts liegen in IndexedDB; betrifft Punkt 3, Punkt 4 und die Tabelle)
- Betrifft: Speichern in der App (`packages/app/src/lib/plaetze.ts`), [ADR 0031](0031-spielstart-gruendung-werkstatt-markt.md), [ADR 0010](0010-kuenstler-bilder-zur-laufzeit.md)

## Kontext

Es gab genau einen laufenden Stand im Browserspeicher (`localStorage`). Ein neues Spiel oder ein geladener Stand ersetzte ihn. Ein Stand wächst auf bis zu 1,6 MB, der Browserspeicher fasst etwa 5 MB: Mehrere alte Gestüte passen dort nicht nebeneinander hinein.

## Entscheidung

1. **Ein Platz ist ein Gestüt mit allem, was dazugehört.** Die Platzverwaltung gehört zur App; der Spielstand und der Kern wissen nichts davon.
2. **Der erste Platz behält die bisherigen Schlüssel.** Die Übernahme des alten Einzelstands verschiebt also nichts und kann nicht mittendrin abbrechen. Weitere Plätze hängen ihre Kennung an dieselben Schlüssel (`platz-schluessel.ts`).
3. **Das offene Gestüt liegt im `localStorage`, ruhende in IndexedDB** (`platz-ablage.ts`). Liegt ein Stand an beiden Orten, gilt der im `localStorage`: Er ist nie älter.
4. **Wechseln schreibt erst, prüft und schaltet dann um:**
   1. laufenden Stand speichern,
   2. das gewählte Gestüt in den `localStorage` schreiben und zurücklesen,
   3. im Verzeichnis umschalten,
   4. die übrigen in IndexedDB ablegen, zurücklesen und erst dann aus dem `localStorage` nehmen,
   5. Seite neu laden, damit nichts vom alten Gestüt in der Oberfläche bleibt.

   Scheitert Schritt 1 bis 3, wird zurückgenommen, was geschrieben war, und der Spieler bekommt eine Meldung. Scheitert Schritt 4, bleibt das alte Gestüt im `localStorage`.
5. **Das Verzeichnis ist nur ein Register** (offenes Gestüt, eigene Namen, Aufschrift für die Liste). Fehlt es oder ist es kaputt, entsteht es aus den vorhandenen Ständen neu; verloren gehen dann höchstens die eigenen Namen.
6. **„Neues Spiel“ überschreibt nichts mehr**, es legt ein weiteres Gestüt an. Ein Stand aus einer Datei oder Sicherung ersetzt den laufenden oder kommt als weiteres Gestüt dazu.
7. **Ein Stand, der sich nicht laden lässt, bleibt an seinem Platz.** Das Spiel öffnet dafür einen neuen. Auch die Notfallanzeige legt den Stand nicht mehr um, sondern öffnet ein anderes oder ein neues Gestüt.
8. **Fehlen Stand und Verzeichnis im `localStorage`, sucht der Start zuerst in der Ablage** und öffnet, was dort ruht. Der erste Platz wird nur dann neu bespielt, wenn die Ablage geantwortet hat und dort nichts unter ihm ruht. Sonst (Stand nicht ladbar, Ablage antwortet nicht) beginnt das neue Spiel an einem anderen Platz, damit es den ruhenden Stand nie überschreibt. Die Seite lädt dafür neu und behält die Angaben der Adresse (`?seed=`, `?gruenden=`).

### Was getrennt ist und was gemeinsam

| Sache | Ort | je Gestüt? |
|---|---|---|
| Spielstand, letzter Bericht, Einstieg gesehen, Lehrjahr, gemalte Porträts | `localStorage`, ruhend als Bündel in IndexedDB | ja |
| Umdekorierte Räume und Musterbuch | eigene IndexedDB je Platz | ja |
| Automatische Sicherungen | eine IndexedDB, Feld `platz`; die Höchstzahl gilt je Gestüt und Anlass | ja |
| Letzte Fassung gelöschter Gestüte | dieselbe IndexedDB, Anlass `geloescht` | in jedem Gestüt sichtbar |
| Verzeichnis, Tabwache, Einstellungen, Bildserver | `localStorage` | gemeinsam |

Die Tabwache bleibt gemeinsam: Es schreibt immer nur ein Tab, auch wenn zwei Tabs verschiedene Gestüte zeigen. „Hier weiterspielen“ öffnet das zuletzt gewählte.

### Einzelheiten (abgenommen 2026-12-26)

- Höchstens acht Gestüte (`PLAETZE_HOECHSTENS`).
- Der Platz heißt wie das Gestüt; ein eigener Name (bis 40 Zeichen) ändert nur die Liste, nicht das Gestüt.
- Das offene Gestüt lässt sich nicht löschen.
- Beim Löschen bleibt der letzte Stand als automatische Sicherung (die letzten drei Gestüte, ohne Atelier-Bilder). Geht das nicht, wird erst gelöscht, wenn das Gestüt als Datei gesichert ist.

## Verworfen

- *Alle Stände im `localStorage`:* Drei späte Gestüte füllen ihn, dann ließe sich keines mehr speichern.
- *Alle Stände in IndexedDB:* Der Start liest den Stand synchron, und beim Schließen der Seite ist nur der `localStorage` sicher beschreibbar.
- *Wechseln ohne Neuladen:* Bilder und Merker hängen an Drachen-IDs, die in jedem Gestüt gleich lauten.
- *Zwei Gestüte gleichzeitig in zwei Tabs:* zwei Schreiber am selben Verzeichnis, ohne dass jemand danach gefragt hat.

## Folgen

- Eine ältere Fassung des Spiels findet weiter den ersten Platz, solange er offen ist; ruhende kennt sie nicht.
- „Als Datei speichern“ sichert ein Gestüt, nicht alle.
- Löscht der Browser die Daten der Seite, sind alle Gestüte weg. Dagegen hilft nur die Datei.
