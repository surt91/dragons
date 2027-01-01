# 0023 – Trophäenzimmer im Kern: Verweise statt Kopien, abgeleitetes Lager, Raster für Schrank und Vitrine

- Status: angenommen (alle Wahlen unter „Vorläufig, abzunehmen“ vom Auftraggeber am 2026-12-07 abgenommen; was spätere ADRs ändern, gilt dort. Vorher: Kern umgesetzt; die Richtung hat der Auftraggeber am 2026-11-15 im [Entwurf](../systeme/trophaeenzimmer.md) entschieden, die Einzelheiten unter „Vorläufig, abzunehmen“ warten auf ihn)
- Datum: 2026-11-16
- Geändert durch: [ADR 0026](0026-trophaeenzimmer-abschnitte-ehrenplaetze.md), [ADR 0030](0030-kontor-arbeitswand-pinnwand-aktenschrank.md), [ADR 0037](0037-mechanik-entschlackung-vor-1-0.md), [ADR 0072](0072-champion-nach-drei-meisterschaften.md) (Championtitel) – was dort entschieden ist, gilt vor diesem ADR
- Ergänzt und in einzelnen Punkten geändert durch: [ADR 0026](0026-trophaeenzimmer-abschnitte-ehrenplaetze.md) (mehrere Ehrenplätze statt des einen auf dem Schubladenschrank, Plätze unsichtbar, Raum aus Abschnitten, Rahmen der Stufe 3: 8)
- Ergänzt: [ADR 0007](0007-wenige-drachen-tiefe-bindung.md) (Bindung, Lebensbuch, Ahnengalerie), [ADR 0013](0013-zeit-im-fluss-saisonkalender-und-halte.md) (Jahreswertung, Bindungsmomente)
- Betrifft: [Trophäenzimmer](../systeme/trophaeenzimmer.md), [Abenteuer](../systeme/abenteuer.md) (besondere Fundstücke), [Drachenleben](../systeme/drachenleben.md#alter-abschied-und-vermächtnis) (Ahnengalerie an der Erinnerungswand), [Künstler](../systeme/kuenstler.md) (Malerin), [Roadmap](../roadmap.md) Phase 5 „Abenteuer im vollen Umfang“, Teil 1

## Kontext

Das Trophäenzimmer bringt viele Stücke an einen Ort: Trophäen, besondere Fundstücke, Bildnisse, Gedenktafeln, Momente, Schleifen, Zuchterfolge, Briefe, Jahresbilder. Fast alles davon gibt es im Spielstand schon (Ergebnisse, Ehrungen, Farbschläge, Lebensbücher, Bindungsmomente, Post, Ahnengalerie). Kopien dieser Daten ins Zimmer würden zwei Wahrheiten schaffen. Zugleich verlangt der Entwurf freies Anordnen in Rastern mit Stücken verschiedener Größe, Wachstum mit dem Kontor, „nichts geht verloren“, und dass bestehende Spielstände alles Errungene sofort im Lager zeigen.

## Entscheidung

1. **Verweise statt Kopien.** Ein ausstellbares Stück ist ein Verweis: Trophäe (Schlüssel aus `trophaeen`) oder besonderes Fundstück (`FundstueckId`). Eine Erinnerung ist ein Verweis auf einen Drachen, einen Bindungsmoment, einen Ausflug im Lebensbuch, ein Ergebnis, einen Farbschlag, einen Brief oder ein Jahr. Name, Bild und Erfolge entstehen beim Lesen.
2. **Gespeichert wird nur, was der Spieler entscheidet**, dazu die besonderen Fundstücke (sie gehören dem Gestüt und stehen nirgends sonst): `stand.trophaeenzimmer` mit den Stellen in Pokalschrank und Vitrine, dem Ehrenplatz, den Rahmen, gewidmeten Gedenktafeln, aufbewahrten Briefen und gemalten Erinnerungen.
3. **Das Lager wird abgeleitet.** Truhe (Gegenständliches) und Schubladenschrank (Flaches) enthalten alles, was das Gestüt besitzt und nicht ausgestellt bzw. aufgehängt ist. Neue Trophäen und Fundstücke liegen so von selbst im Lager, und alte Spielstände brauchen nichts nachzutragen.
4. **Ein Raster für Pokalschrank und Vitrine** (`raster.ts`): Stücke mit Breite und Höhe, eine Stelle je Stück, Sperrgründe „außerhalb“, „belegt“, „nur oben“. Gespeicherte Stellen, die nicht (mehr) passen, zählen beim Lesen nicht; das Stück liegt dann im Lager. Die Raster wachsen mit dem Kontor nur nach rechts und unten (Test), also bleibt beim Ausbau alles stehen. Sinken kann eine Stufe nicht.
5. **Der Pokalschrank bleibt automatisch, bis der Spieler eine Trophäe selbst einräumt** (Feld `pokalschrank: null`): die wertvollsten Stücke, große zuerst ins oberste Fach. Mit der ersten Handlung an einer Trophäe wird die automatische Belegung seine eigene; danach kommen neue Trophäen in die Truhe. Die Wahl aus dem bisherigen Regal im Kontor gilt im automatischen Schrank weiter.
6. **Gedenktafeln sind Bildnisse verstorbener Drachen.** Ob ein Rahmen Bildnis oder Gedenktafel zeigt, folgt aus dem Status des Drachen; ein aufgehängtes Bildnis wird so beim Abschied von selbst zur Tafel (und bleibt sie nach dem Abnehmen). Meister und Champions haben ihre Tafel von selbst (aus den Ergebnissen abgeleitet), andere bekommen sie durch Widmung.
7. **Kein Versionssprung.** `stand.trophaeenzimmer` ist optional; fehlt es, ist das Zimmer leer und der Pokalschrank automatisch (Kern-Regel 5, Ausnahme). Neue Aufzählungswerte (`championpokal`) brauchen keinen Sprung.
8. **Briefe sind die einzige vergängliche Quelle:** Ein aufgehängter Brief wird aufbewahrt und fällt nicht mehr aus dem Poststapel (höchstens `ERINNERUNGSWAND.briefeHoechstens`, Sperrgrund „Schublade voll“, Freigabe mit `gibBriefFrei`).

### Vorläufig, abzunehmen

- Größen je Kontor-Stufe (`TROPHAEENZIMMER_STUFEN`): Pokalschrank 4×2, 4×3, 5×4 Plätze; Vitrine 4×2, 5×3, 6×4 Felder; 4, 6, 9 Rahmen.
- Die Seltenheitsgrößen „1×1, 1×2, 2×2, 2×3“ sind als Höhe × Breite gelesen (selten 2 breit, sagenhaft 3 breit und 2 hoch).
- Der Championtitel wird eine eigene Trophäe (`championpokal`), groß wie der Meistertitel. *Geändert am 2026-12-11 (Auftraggeber):* groß nur, wenn alle drei Siege mindestens in der Regionalliga errungen wurden.
- Die Urkunde eines Farbschlags ist flach: Sie steht nicht im Pokalschrank, sondern ist die Erinnerung „Zuchterfolg“; jeder Farbschlag ist ein Zuchterfolg, nicht nur der erste.
- Aufhängbare Briefe: nur der Halterbrief. Bildnisse gibt es von jedem benannten Drachen, der im Gestüt gelebt hat und lebt (auch verkauft oder vermittelt).
- Erste Schleifen: der erste Sieg des Gestüts, jedes Drachen und je Disziplin.
- Ein besonderes Fundstück vergibt die Szene (`AusflugErgebnisDef.besonderesFundstueck`), nicht der Spieler.
- Das einzige Wandstück ist die Urkunde des ersten Meistertitels; Fundstück-Katalog: nur das Horn eines uralten Wilddrachen (kostbar).

## Konsequenzen

- Das Zimmer kann nie aus dem Tritt geraten: Was es nicht mehr gibt oder nicht mehr passt, liegt im Lager. Kein Aufräumen beim Laden, keine Migration.
- Jede Abfrage rechnet die Einrichtung aus dem Stand neu; bei der heutigen Zahl der Stücke ist das billig. Wird es teuer, kann die App das Ergebnis je Stand zwischenspeichern.
- Die Schlüssel der Trophäen sind gespeicherte IDs (Kern-Regel 5): Ihr Aufbau ändert sich nur mit einer Migration.
- Das alte Regal im Kontor und der Pokalschrank bestehen nebeneinander, bis der App-Teil das Regal ablöst.
- Die Malerin ist nur als Zustand „gemalt“ vorbereitet; wie ein Gemälde entsteht, entscheidet ihr eigenes System.
