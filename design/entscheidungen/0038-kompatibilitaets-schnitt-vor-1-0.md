# 0038 – Kompatibilitäts-Schnitt vor 1.0

- Status: angenommen (Entscheidung des Auftraggebers am 2026-12-03)
- Datum: 2026-12-04
- Ändert: Kern-Regel 5 (`packages/kern/AGENTS.md`) bis zur Veröffentlichung von 1.0; [ADR 0037](0037-mechanik-entschlackung-vor-1-0.md) (Abschnitt Abwärtskompatibilität)
- Grundlage: [Taskliste Notizen 10](../taskliste-notes-10/e-kompatibilitaet.md), Task E1

## Kontext

Bisher galt Kern-Regel 5 voll: jede Änderung an der gespeicherten Form mit Versionssprung, eingefrorener Migration und
eingefrorenem Teststand. Bis Version 6 hat das fünf Migrationen, gut ein Dutzend Normalisierungen beim Laden
(`ergaenzeAufzaehlungen`) und rund 60 Sonderfälle „für ältere Stände“ in Kern und App angesammelt. Kein Spieler außer
dem Auftraggeber hat bisher einen Stand; vor 1.0 stehen noch mehrere Umbauten der gespeicherten Form an (Taskliste 10:
C1, C4, C8, C9, D1). Gleichzeitig speichert der Stand an zwei Stellen Text statt Bedeutung (Meistertitel,
Hort-Stücke im Lebensbuch), was spätere Umbenennungen erschwert (Kern-Regel 8).

## Entscheidung

1. **Bis zur Veröffentlichung von 1.0 dürfen Spielstände kaputtgehen.** Änderungen an der gespeicherten Form brauchen
   bis dahin keine Migration und keinen neuen eingefrorenen Stand. Die Version bleibt bis 1.0 bei **7**; Stände
   älterer Versionen laden mit dem vorhandenen Hinweis „Bitte beginne ein neues Spiel“ (`veralteterSpielstand`).
   Ein Version-7-Stand, der vor 1.0 entstanden ist, darf nach einer späteren Änderung ebenfalls nicht mehr laden.
2. **Schnitt:** `SPIELSTAND_VERSION = AELTESTE_LADBARE_VERSION = 7`. Die Migrationen 2 → 6, die Normalisierungen alter
   Formen beim Laden und die Sonderfälle für fehlende Felder entfallen. Felder, die nur wegen alter Stände optional
   waren, werden Pflichtfelder; optional bleiben Felder, deren Fehlen eine festgelegte Bedeutung hat.
   Der **Mechanismus** bleibt: `migriere`, `MIGRATIONEN` (vorerst leer), Hülle mit Genschema, Auffüllen wachsender
   Aufzählungen (`ergaenzeAufzaehlungen`).
3. **Bedeutung statt Text:** Titel eines Drachen werden als Kennung gespeichert (`DrachenTitel`: Sieger einer
   Veranstaltungsart ohne Jahr – Festtag, Liga, Disziplin, Rennklasse –, Meister einer Liga und Disziplin, Champion einer
   Disziplin), der Text wird beim Anzeigen abgeleitet (`titelName`). Hort-Stücke stehen in einem
   Katalog mit fester ID (`HORTSTUECKE` für die einfachen Andenken aus Ausflügen, Abenteuern und Expeditionen); der
   Lebensbuch-Eintrag eines Fundes trägt die Quelle als Feld (`LebensbuchEintrag.hort`). Übrige Lebensbuch-Texte,
   Briefe und Erinnerungen bleiben bewusst eingefrorener, „geschriebener“ Text: Sie werden nur angezeigt, nie
   ausgewertet.
4. **Regel für Unbekanntes beim Laden** (an einer Stelle, `speichern.ts`):
   - *Fehler* (Stand lädt nicht): Genome, Wappen, Schwierigkeitsgrad, Startweg – ohne sie ist der Stand nicht spielbar
     bzw. würde still verfälscht.
   - *Stilles Weglassen*: IDs aus gewachsenen und wieder gekürzten Katalogen, die nur Erinnerung sind (erlebte Szenen
     im Abenteuerbuch, Gerüchte, Gegenstände, Hort-Stücke, Fundstücke, Trophäen-Lagen).
5. **Mit 1.0 wird der Stand als Anker eingefroren** (`test/spiel/staende/version-7.json` neu aus dem 1.0-Code), danach
   gilt Regel 5 wieder voll. Vorsorge dafür: Ein Test prüft, dass jede im Anker-Stand gespeicherte ID im heutigen
   Katalog existiert (Umbenennen fällt sofort auf). Vor einer Migration legt die App eine Sicherung des alten Stands
   an (darf bis kurz vor 1.0 warten).

## Konsequenzen

- Eigene Spielstände des Auftraggebers aus der Zeit vor dem Schnitt laden nicht mehr; die vorbereiteten Stände unter
  `packages/app/public/spielstaende/` werden mit dem Werkzeug `spielstaende.ts` neu erzeugt.
- Deutlich weniger Code in `speichern.ts` und weniger Sonderfälle in Kern und App; die nächsten Umbauten vor 1.0
  brauchen keine Migration.
- Der Teststand `version-7.json` ist bis 1.0 kein eingefrorener Beleg, sondern wird bei jeder Formänderung neu erzeugt
  (Herkunft in `test/spiel/staende/README.md`).
- Nach 1.0 kommen wieder Migrationen dazu – dann auf einem aufgeräumten Anker.
