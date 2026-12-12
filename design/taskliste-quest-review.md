# Taskliste: Quest-Review & Abenteuer-Überarbeitung vor 1.0 (2026-12-12)

Quelle: Questreihen-Review vom 2026-12-12; alle Punkte entschieden vom Auftraggeber am 2026-12-12. Konzept: [Grauschwinge-Questlinie](systeme/grauschwinge-questlinie.md), [Abenteuer](systeme/abenteuer.md#zuschnitt-für-10-horn-bannstücke-szenenbilder-adr-0032). Je Task ein Agentenauftrag, nacheinander mit `npm test`, `npm run typecheck`, Sichtprüfung am Bildschirmfoto und kleinem Commit; `design/stand.md` nach jedem Block nachziehen. Datei löschen, sobald alle Blöcke erledigt sind.

## Index

- **R1** · Hof-Gespräche (`ziel: 'gestuet'`, 0 besondere Tage), Werkbank-Spuren & Gewölbe-/Gruft-Reihenfolge im Kern
- **R2** · Abenteuerbuch & Wandkarte in der App: Drachen-Dropdown, Direktstart & Gesprächs-Porträts
- **R3** · Grauschwinge-Dramaturgie: Odila als Schlüssel, Welt-Spuren 1–5 vor Odila, Namens-Enthüllung & Materialketten
- **R4** · Gerüchte-Pool & „Mehr zu entdecken“-Bug im Kern
- **R5** · Flugfähigkeit, Flügel-Texte (Lindwurm/Himmelsdrache) & Mindest-Lebensphasen
- **R6** · Katalog-Abenteuer (`geroellEi`), aufbewahrbare Abenteuerbriefe, wählbare Beinamen & Werkbank-/Textdetails
- **R7** · Szenenbilder: 3 Alt-Fundbilder bereinigen + 6 offene 3:2-Szenenbilder nachliefern

---

- [x] **R1 · Hof-Gespräche (`ziel: 'gestuet'`), Werkbank-Spuren & Gewölbe-/Gruft-Reihenfolge (Kern).**
  - Eigener Ort `gestuet` für Szenen und Stationen am eigenen Hof: verbraucht **keinen** der 3 `besondereTage` (`besondere-tage.ts`, `ausflug.ts`, `geruecht-spur.ts`) und gibt keine freie Tages-Grundbindung, sondern nur einmalig die Wirkung der abgeschlossenen Szene/Station; eigene Seite „Gestüt“ im `abenteuerbuch(stand)` und Eintrag in `karte(stand)`, sobald am Hof etwas offen oder erlebt ist.
  - Gezielte Startmöglichkeit für `WERKBANK_SZENEN` (`ruinen-truhe`, `brunnen-magnet`), sobald ihr gefertigtes Werkzeug vorhanden und die Szene möglich ist; Buchanmerkung `ABENTEUER_TEXTE.schluesselPasst` passend zum Werkzeug formulieren (nicht „Schlüssel“ für die Magnetangel).
  - `gewoelbe-pforte` und `gewoelbe-halle` (`vergessenes-gewoelbe.ts`) auf `ziel: 'gestuet'` umstellen (kein Reiseziel „Ruinen“ mehr fürs eigene Trophäenzimmer).
  - `gruft-abstieg` (`ruhe-des-fahlen.ts`) verlangt `nachStationen: ['gewoelbe-halle']`; danach bleibt die Gruft weiterhin früh (auch vor allen 6 gelösten Bannstücken) betretbar.

- [x] **R2 · Abenteuerbuch & Wandkarte: Drachen-Auswahl, Direktstart & Porträts (App).**
  - `AbenteuerbuchFenster.svelte`: Kopfleiste auf der rechten Seite mit Drachen-Dropdown (`Aufbrechen mit: [Drache ▾] · noch X besondere Tage`); an jedem offenen Abenteuer, jeder offenen Schatzsuche und jeder offenen Werkbank-Szene ein Direktknopf **„Spur nachgehen“** (bei `ziel: 'gestuet'`: **„Am Hof nachgehen · kein besonderer Tag“**, bei ungeordneten Gruppen je offenem Teilziel), dazu am Seitenkopf jedes Reiseziels **„Freier Ausflug hierhin“** → startet und öffnet unmittelbar `AusflugFenster` (gesperrt mit Zettel-Grund, wenn Ausrüstung, Flug, Alter, Jahreszeit oder Tag fehlt).
  - `KarteFenster.svelte`: `Gestüt` (`GESTUET_LAGE`) vom statischen `<span>` zum klickbaren Ort machen (mit `?` bei offener Hof-Spur, kein neues Kartenbild nötig); Klick auf einen Ort öffnet unterhalb der Karte eine schlanke Aktionszeile (*Ort + offene Spuren + `[Drache ▾]` + „Aufbrechen“ + „Im Buch lesen“*).
  - `SZENEN_PORTRAET` in `AusflugFenster.svelte` auf alle Gesprächsszenen mit Odila (`odila-harfe`, `odila-name`, `glocke-giesshuette`, `gruft-epilog`) und Stallbursche Jost (`gewoelbe-pforte`) erweitern. Sichtprüfung am Bildschirmfoto.

- [x] **R3 · Grauschwinge-Dramaturgie: Odila als Schlüssel, Welt-Spuren & Namens-Enthüllung (Kern).**
  - **Kein Namens-Spoiler:** Bis `namensbandPolieren` gefertigt ist, heißt der Skelettdrache in allen Texten, Gerüchten und bei Odila (`odilas-einsiedelei.ts`, `odila-harfe.ts` usw.) ausschließlich **„der Fahle“** bzw. **„der alte Wächter“**.
  - **Odila kein Quest-Automat:** `odila-stube` vergibt nicht mehr `windharfe`, sondern erklärt den Frost der sieben Erinnerungsstücke, die von Odila gegossene Glocke (`glocke`) und das Gewölbe unter dem Gestüt (`gewoelbe`).
  - **Spuren 1–5 organisch in der Welt & vor Odila bergbar, Weiterverarbeitung erst ab `odila-stube`:**
    - *Laterne (Küste):* Spur aus `kueste-strandgut` + Fischer-Hinweis am Ende von `netzdieb-grotte`; vor `odila-stube` bergbar ohne „Bannstück“-Spoiler in Fund-/Lebensbuchtext; `harzoel` (`nachStationen: ['odila-stube']`) und Rezept `laterneEntzuenden` öffnen sich erst nach `odila-stube`.
    - *Windharfe (Nebelinseln):* Spur aus `nebelinseln-lied` + Hinweis am Steinkreis in `krone-nebel` (*Die Krone der Nebelinseln*); `odilaHarfe` und `windharfeStimmen` erst ab `odila-stube` (ohne dort den Handschuh anzukoppeln).
    - *Handschuh (Bergsee, parallel zu Fuß):* Spur beim *Helm des Drachenreiters* (`reiter-helm`) und am Bergsee am Ende von *Das Ei unter dem Geröll* (`geroell-spuren`); `bienenwachs` und `handschuhWaermen` erst ab `odila-stube`.
    - *Namensband (Wald, zu Fuß):* Spur aus der bestehenden Reif-Szene `wald-vogelsang` („Der Kreis ohne Vogelsang“) sowie von Imker Bode (`handschuh-schwarm`); `kreideklippe` und `namensbandPolieren` erst ab `odila-stube`.
    - *Steinei (Wolkenkamm, 6. Stück):* Neue Voraussetzung `{ art: 'bannstueckGeloest', fundstueck: 'bannstueckNamensband' }` (Compiler-vollständig in `voraussetzungen.ts`) für `odila-name`: Erst mit dem an der Werkbank polierten Schild („Grauschwinge“) findet Odila in den Reiterregistern den letzten Horst am Wolkenkamm (`steinei`); `meilerasche` und `steineiWaermen` ebenfalls ab `odila-stube`.
  - **Materialketten & Finale-Brief:** In `harzoel.ts` siedet Kapitänin Wiebke das Öl selbst am Hafen (Hanne Hollerbusch entfällt dort), `laterne-bernstein` bekommt die Brandungs-Probe (`brandung`, Schwierigkeit 38 + sicherer Saum + Geschwindigkeits-Öffner), `harfe-saiten` und/oder `namensband-kreide` nutzen Ausrüstung (`seil`), Textreste (*„frei in der Asche“* in `steinernes-ei.ts`, *„alter Herdasche“* in `werkbank.ts`, *„gespannten Saiten“* in `trophaeenzimmer.ts`) glätten, und beim Lösen des 6. Bannstücks an der Werkbank (`werkbank.ts`) schickt Odila ihren kurzen Aufbruchs-Brief zur Gruft.

- [x] **R4 · Gerüchte-Pool & „Mehr zu entdecken“-Bug (Kern).**
  - `erzaehltBekanntesGeruecht` / `waehleSzene` (`geruecht-folge.ts`, `ausflug.ts`): Freie Szenen erst dann wegen bereits bekannter Gerüchte zurückstellen, wenn **die Szene selbst schon mindestens einmal erlebt wurde** (`a.erlebt[x.id] !== undefined`), damit Zweitszenen (`wolkenkamm-horst`, `bergsee-einsiedelei`, `ruinen-dohlen`, `nebelinseln-lied`) und ihre Hortstücke erreichbar bleiben.
  - `mehrZuEntdecken` in `abenteuerbuch.ts` exakt an dieselbe Erreichbarkeit knüpfen.
  - Doppeltes `geruecht: 'netzdieb'` aus `post-poststube` (`drachenpost.ts`) entfernen.

- [ ] **R5 · Flugfähigkeit, Flügel-Texte & Mindest-Lebensphasen in Abenteuern (Kern).**
  - Nicht-Proben-Wahlen an Fuß-Zielen, die Flug voraussetzen (`post-hafen` „Im Sturmflug einholen“, `post-poststube` „Mit der Antwort vorausfliegen“, `kueste-duenen` „Auf dem Aufwind kreisen“, `handschuh-spalte` Gleiten), für flugunfähige Drachen (`!istFlugfaehig`) ausblenden bzw. sperren.
  - Unbedingte Flügel-/Flug-Formulierungen in Fuß-Szenen (`laterne-klippe`, `laterne-turm`, `steinei-meiler` Konstitutions-Öffner, `wald-vogelsang`, `ruinen-turm`, `schlitten-drache`) und Flügel-Annahmen in Flug-Szenen so fassen, dass sowohl der flügellose Lindwurm als auch der flügellose Himmelsdrache anatomisch stimmen.
  - Mindest-Lebensphase (`mindestPhase`: `halbstarker` bzw. `adult`, sauber über Voraussetzungen/Sperrgrund) für körperlich schwere Abenteuer/Stationen (`ruheDesFahlen`, `stummeGlocke` ab Bergung, `bienenwachs` Schwarm-Heben, `erlenbruch` Karren, `schlittenbahn` Schlittenzug, `post-hohlweg` Karrenziehen).

- [ ] **R6 · Katalog-Abenteuer, erinnerungswürdige Abenteuerbriefe, Beinamen-Auswahl & Details (Kern & App).**
  - `geroellEi` (`geroell-ei.ts`): In `geroell-spuren` wird das verwaiste zweite Lindwurm-Ei in jedem Abschluss gerettet (entweder fürs eigene Bruthaus `wildesEi: 'lindwurm'` oder bewusst in gute Hände vermittelt, nie im kalten Sand zurückgelassen).
  - Eigene `BriefArt` für persönliche Abenteuerbriefe (Alltagston, `ERINNERUNGSWUERDIGER_BRIEF: true` in `daten/trophaeenzimmer.ts` & `daten/post.ts`), damit Odilas Briefe und Fritz’ Drachenpost-Brief im Schubladenschrank aufbewahrt und an der Erinnerungswand gerahmt werden können.
  - Verdiente Beinamen sammeln (`Drache.beinamen?: readonly BeinameId[]`, kompatibel zu `Drache.beiname`): der erste verdiente wird aktiv gesetzt, im `SteckbriefFenster.svelte` lässt sich bei mehreren verdienten Beinamen frei wechseln (damit `der Wächterfreund` nie verloren geht).
  - `mitAusklang` (`daten/ausfluege.ts`) auch an abschließende Öffner-Wahlen ohne Probe hängen (`horn-windscharte` → `horn-scharte-heimweg`); Nordklippen-Hinweis in `wrack-ebbe` ergänzen; `REZEPTE.magnetangel` prüft vorhandenes `seil` (ohne das Gestüts-Seil zu löschen); `post-hohlweg` übergibt glaubwürdig die Posttasche mit den drei Briefen; `bruch-karren` verlangt `seil` nur an den Zieh-Wahlen; geschenktes Essen in `brunnen-schreihals`, `bruch-karren` und `drachenpost` schreibt `futter` gut; missverständliche Jahreszeiten-Signale in nicht-saisonalen Gerüchten (`gefallenerStern`, `meeresleuchten`, `geroellEi`) bereinigen.

- [ ] **R7 · Szenenbilder: 3 Alt-Fundbilder + 6 offene 3:2-Szenenbilder (App / Nano Banana).**
  - Nach Kontingent-Reset die **3 veralteten Fundbilder** (`handschuh-fund` ohne Zinnkruke, `namensband-fund` ohne Kreidesäckchen, `steinkreis-harfe` mit gerissenen Saiten) sowie die **6 noch ausstehenden neuen 3:2-Szenenbilder** (`handschuh-bode`, `handschuh-schwarm`, `namensband-kreide`, `odila-name`, `steinei-meiler`, `steinei-asche` aus `AUSFLUG_SZENEN_ERSATZBILD`) über Nano Banana in 1500 × 1000 px WebP erzeugen, `SZENENBILD_LAGE` prüfen, `AUSFLUG_SZENEN_ERSATZBILD` leeren und am Bildschirmfoto abnehmen.
