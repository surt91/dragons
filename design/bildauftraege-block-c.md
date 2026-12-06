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
| `glocke-mittag` | ganz | `glocke-kapelle` | A ruined castle chapel in quiet bright midday light; under a weathered oak beam in the right-centre hangs a green bronze bell without a clapper, covered in glittering white frost; through an arched opening onto the sunlit courtyard, a pale skeletal dragon lies dozing atop the crumbling outer wall in the distance with its skull resting on its claws. |
| `glocke-heimweg` | ganz | `glocke-schlucht` | Sunlit grassy meadows just beyond the mouth of a narrow sandstone gorge; resting on a flat rock in the right-centre middle ground lies a heavy green-patinated bronze bell without a clapper, a few melting drops of frost glistening on its rim; warm afternoon light across the grass. |
| `gruft-ruhe` | ganz | `gruft-begegnung` | A vast quiet vaulted stone crypt beneath castle ruins, completely free of frost now; a warm shaft of daylight slants down through a crack in the ceiling onto the flagstones; in the right-centre middle ground lies a small worn wooden ball resting on the stone floor. |
| `gruft-epilog` | ganz | `gruft-begegnung` | An ancient stone vault chamber illuminated by warm candlelight; in the right-centre stands an elderly woman with grey hair in a simple woollen cloak with a black jackdaw perched on her shoulder, before a row of seven low stone pedestals and an empty stone dais; peaceful warm atmosphere. |

### Trophäen (C8, Rennpokale – Einzelstücke im Stil der Turnierpokale, freigestellt auf hellem Papier)

| Zieldatei (`packages/app/src/raeume/bilder/trophaeenzimmer/`) | Ersatzbild bis dahin | Motiv |
|---|---|---|
| `trophaee-rennpokal-dorf.webp` | `trophaee-meisterpokal-dorf-rennen` | A small, slender pewter racing trophy cup on a wooden base, handles shaped like swept-back dragon wings, subtle wind-ribbon engraving on the bowl, hand-coloured pen and watercolour illustration on plain cream paper, centred, no frame, no text. |
| `trophaee-rennpokal-regional.webp` | `trophaee-meisterpokal` | A tall, graceful silver racing trophy chalice with sweeping winged-dragon handles and a fine wind-swirl relief band, resting on a dark stepped plinth, hand-coloured pen and watercolour illustration on plain cream paper, centred, no frame, no text. |
| `trophaee-rennpokal-koeniglich.webp` | `trophaee-meisterpokal-koeniglich` | A grand golden royal racing trophy cup crowned with a small heraldic crest, sculpted twin dragon-wing handles sweeping upward like flight, engraved laurel and wind motif on the goblet, hand-coloured pen and watercolour illustration on plain cream paper, centred, no frame, no text. |
