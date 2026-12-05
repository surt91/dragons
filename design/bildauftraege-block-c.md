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
| `post-poststube` | ganz | `post-hohlweg` | A small half-timbered village post office in late evening light, a yellow-painted door standing open with warm lamplight inside, a brass post horn sign above it; a stout elderly postmaster with cap and spectacles waits in the doorway holding a folded letter; an empty leather mail satchel with brass buckles hangs on a peg by the door. |
| `laterne-heimweg` | ganz | `laterne-klippe` | The foot of an old stone lighthouse on a grassy headland above a calm sea in soft late-afternoon light; on a flat rock in the right-centre middle ground lies an old brass storm lantern, its glass clear, a few melting drops of ice on the rim; a small fishing boat sails home far out on the water. |
| `stern-abend` | nah | `stern-krater` | A fist-sized black meteorite resting freed on clear blue ice at the rim of a small crater high on a snowy mountain ridge, faintly steaming; beside it a small glittering metallic splinter; the low evening sun sinks behind the ridge and the first star appears in a pale violet sky. |
| `netzdieb-klippe` | ganz | `netzdieb-brandung` | Rising tide at the foot of dark coastal cliffs in morning light; the narrow entrance of a sea grotto behind a rock nose is half under foaming water; a single green glass fishing float drifts out of the grotto mouth; three flat stones stacked as a small marker on the rock above the entrance. (Erst nach C7 erzeugen, falls sich die Kette ändert.) |
| `koehlerin-kaestchen` | ganz | `koehlerin-meiler` | A forest clearing at an old charcoal-burner's site, dark charred soil and a freshly dug pit in the right-centre middle ground; beside it an opened small soot-blackened wooden box lined with dry moss, holding a tiny carved wooden dragon; a spade leans against a stump. |
| `wrack-kompass` | ganz | `wrack-sandbank` | A sandbank in a bay at turning tide, shallow water already running over the wet sand; in the right-centre a freshly dug hole filling with seawater, and on its edge a green-tarnished brass compass with its lid open; the old shipwreck lies tilted in the distance. |
| `reiter-helm` | ganz | `reiter-graben` | An overgrown castle moat with heather and moss below ruined walls; in the right-centre middle ground beside a freshly dug pit lies an old iron helmet with a bent winged crest, rust-streaked; jackdaws circle above the crumbling tower. |
| `krone-nebel` | ganz | `krone-steinkreis` | A circle of standing stones in thick still mist on a moorland isle; a lit storm lantern stands on the moss in the right-centre beside an open flat wooden chest holding a delicate crown, light and translucent like frost on glass, casting tiny reflected lights onto the stones. |
