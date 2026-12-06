# Bildaufträge Block C (Szenenbilder)

Der Auftraggeber erzeugt diese Bilder selbst (Entscheidung 2026-12-04) und legt sie bereit; der Agent baut sie danach
ein (Nachbearbeitung, Herkunfts-JSON, Manifest). Bis dahin zeigen die Stationen das hier genannte Ersatzbild.
Format und Stil wie die übrigen Abenteuer-Szenenbilder (3:2, Darstellung `ganz` | `nah` | `ohne` nach ADR 0032).
Erledigte Aufträge löschen; ist die Liste leer, die Datei löschen.

**Einbau:** Zieldatei `packages/app/src/raeume/bilder/ausfluege/<id>.webp` samt `<id>.herkunft.json` und Manifest-Eintrag;
danach den Eintrag in `AUSFLUG_SZENEN_ERSATZBILD` (`packages/app/src/raeume/ausfluege.ts`) löschen (ein Test meldet
Ersatz neben eigenem Bild).

**Prompt = Präfix + Motiv + Schluss je Darstellung.** Als Stilvorlage zwei, drei bestehende Szenenbilder anhängen.

- **Präfix:** A hand-coloured pen drawing like a naturalist's study, filling the whole image from edge to edge, 3:2 horizontal landscape composition: firm, lively line work in warm brown ink with fine parallel hatching in the shadows, washed over with transparent watercolour in natural colours so that the ink lines show through everywhere, on cream paper that is left open for the lights. Everything is washed in clear, light watercolour colours – bright and airy with the paper showing through, no dark heavy areas, no opaque paint, no smooth digital shading, no painted light effects, no white borders, no frame and no text. Match the exact pen-and-watercolour style of the attached reference images. Subject:
- **Schluss `ganz`:** Leave the entire LEFT third and the entire lower foreground strip open and unobstructed. Seen from a slightly elevated frontal view like a flat paper-theatre backdrop; keep the entire lower foreground strip clear as a stage floor. Strictly no dragons, no people unless described, no other animals.
- **Schluss `nah`:** Close-up composition, the subject in the right and centre; leave the lower left corner open for a large dragon head and neck entering from the bottom left. Strictly no dragons, no people.

| Station (Zieldatei `<id>.webp`) | Darstellung | Ersatzbild bis dahin | Motiv |
|---|---|---|---|
| *(derzeit keine offenen Aufträge – die 8 Schlussstations-Bilder aus C1/C3 wurden am 2026-12-06 eingebaut)* | | | |
