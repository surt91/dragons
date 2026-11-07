"""Rohbilder für den Spike „Raumansichten im Stil der 90er“ mit Qwen-Image 2.1 (lokal über ComfyUI) erzeugen.

Alle Prompts stehen als Daten in BILDER. Jeder Eintrag erzeugt je Seed eine Datei roh/<name>-s<seed>.png mit
einer JSON-Datei daneben (Prompt, Seed, Größe, Referenzen). Einträge mit Referenzen sind Bearbeitungen
(Image Edit) eines bereits ausgewählten Rohbilds, z. B. für Ausbaustufen und Jahreszeiten.

Aufruf (aus dem Projektwurzelverzeichnis, SSH-Tunnel zu ComfyUI muss stehen):
    python3 -I prototypen/spikes/raumansicht/bilder_generieren.py [name ...]
Vorhandene Dateien (auch als WebP oder in roh/verworfen/) werden übersprungen.
"""

from __future__ import annotations

import json
import sys
import tempfile
from dataclasses import dataclass, field
from pathlib import Path

from PIL import Image

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER.parents[2] / "werkzeuge" / "comfyui"))
import qwen  # noqa: E402

ROH = HIER / "roh"
VERWORFEN = ROH / "verworfen"

# ---------------------------------------------------------------- gemeinsame Bausteine

STIL = ("Hand-painted 2D game art in a warm storybook illustration style with soft painterly shading and crisp "
        "detail, lit from the top-left by warm afternoon sunlight, rich but gentle colours, like a painted scene "
        "from a 1990s fantasy management game.")

HOF_BLICK = ("Seen from an elevated three-quarter bird's-eye view, about 45 degrees from above, looking straight "
             "ahead across the land, like the painted overview map of a 1990s building strategy game.")

GEBAEUDE_BLICK = ("Seen from an elevated three-quarter bird's-eye view, about 45 degrees from above, with the front "
                  "facade facing the viewer, so that the roof and the front wall are both clearly visible, like a "
                  "building sprite of a 1990s building strategy game. Only this single building with its base, "
                  "isolated, nothing else: no ground, no landscape, no trees, no people. Centered with margin.")

INNEN_BLICK = ("Frontal view like a theatre stage: the back wall runs parallel to the image plane, the floor is "
               "visible in the lower third of the image, the camera is slightly elevated and looks a little "
               "downwards. Orderly, nearly symmetric composition, no people, no animals.")

OBJEKT_BLICK = ("Seen from the front and slightly from above (camera about 20 degrees above the object), matching "
                "a frontal stage-like interior view. Only this single object, isolated, nothing else, no floor, "
                "no table, no wall. Centered with margin.")

FIGUR_BLICK = ("Full body from head to feet, standing, seen from the front and slightly from above, body turned a "
               "little to the right. Only this single person, isolated, nothing else, no floor. Centered with "
               "margin.")

TROG_BLICK = ("A sturdy rectangular wooden feeding trough on short legs, made of thick dark planks with iron bands, "
              "seen from the front and slightly from above so that the contents are visible. Only this single "
              "trough, isolated, nothing else, no floor, no straw around it. Centered with margin.")


@dataclass
class Bild:
    prompt: str
    breite: int = 1024
    hoehe: int = 1024
    transparent: bool = False
    seeds: list[int] = field(default_factory=lambda: [1, 2])
    referenzen: list[str] = field(default_factory=list)  # Dateinamen in roh/ (Bearbeitung)
    stil: bool = True  # STIL voranstellen (bei Bearbeitungen meist nicht nötig)


BREIT = dict(breite=1664, hoehe=928)  # 16:9 – Hintergründe für die Bühne 1600 × 900

BILDER: dict[str, Bild] = {
    # ------------------------------------------------------------ Gestütsübersicht
    "hof": Bild(
        f"{HOF_BLICK} A painted overview of a small dragon breeding estate in a green valley. A winding dirt road "
        "enters from the bottom edge and branches into paths leading to six empty building plots: flat, cleared "
        "patches of bare light-brown earth, each bordered by a few stones, spread over the meadow with generous "
        "space between them. No buildings at all, no houses, no huts, no fences. A small stream with a wooden "
        "bridge, scattered trees and bushes, forest at the left and right borders, rolling hills and distant "
        "mountains at the top edge. Peaceful summer day.", **BREIT, seeds=[1, 2, 3]),
    "hof-v2": Bild(
        f"{HOF_BLICK} A slightly stylized storybook painting of a small dragon breeding estate in a green valley. "
        "A winding dirt road enters from the bottom edge and branches into paths leading to six large empty "
        "building plots: flat, cleared, diamond-shaped patches of bare light-brown earth, each bordered by a few "
        "stones, spread over the meadow with generous space between them. No buildings at all, no houses, no "
        "huts, no fences. A small stream with a wooden bridge, a little pond, scattered trees, bushes and "
        "wildflowers, forest at the left and right borders, rolling hills and distant mountains at the top edge. "
        "Peaceful summer day, warm golden light.", **BREIT, seeds=[1, 2, 3]),
    # Gebäude: Ausbaustufen einmal als freie Neuerzeugung, einmal als Bearbeitung der Stufe 1 (-ref)
    "stall-1": Bild(
        f"{GEBAEUDE_BLICK} A small, simple wooden dragon stable: a long low barn of rough timber planks with a "
        "thatched straw roof, one big wooden double door, a small hay loft hatch. Modest and rustic.",
        transparent=True),
    "stall-2": Bild(
        f"{GEBAEUDE_BLICK} A medium-sized dragon stable: a long timber-framed barn on a stone foundation with a "
        "wooden shingle roof, three large arched wooden stable doors, a hay loft with a pulley, a weather vane "
        "shaped like a dragon on the ridge. Solid and well kept.", transparent=True),
    "stall-3": Bild(
        f"{GEBAEUDE_BLICK} A grand, impressive dragon stable complex: a long two-storey building of pale stone "
        "with dark slate roofs, a central gate tower with a clock and a golden dragon weather vane, five large "
        "arched stable gates with iron fittings, colourful pennants and banners, two small corner turrets.",
        transparent=True),
    "stall-2-ref": Bild(
        "Upgrade this building to the next level: the same dragon stable from the same viewpoint, with the same "
        "lighting and painting style, but larger and better built: timber-framed walls on a stone foundation, a "
        "wooden shingle roof instead of straw, an additional wing, a hay loft with a pulley and a dragon weather "
        "vane on the ridge.", transparent=True, referenzen=["stall-1-s2.png"], stil=False),
    "stall-3-ref": Bild(
        "Upgrade this building to a grand, impressive version: the same dragon stable from the same viewpoint, "
        "with the same lighting and painting style, but much larger and built of pale stone with dark slate roofs, "
        "a central gate tower with a clock and a golden dragon weather vane, arched stable gates with iron "
        "fittings, colourful banners and two small corner turrets.", transparent=True,
        referenzen=["stall-1-s2.png"], stil=False),
    "stall-1-winter": Bild(
        "The same building in winter: thick snow on the roof, icicles hanging from the eaves, a little snow at the "
        "base. Same viewpoint, same painting style.", transparent=True, referenzen=["stall-1-s2.png"], stil=False),
    "labor-1": Bild(
        f"{GEBAEUDE_BLICK} A small alchemist's laboratory: a stone cottage with a crooked chimney puffing a little "
        "green smoke, a round window, a wooden door, glass bottles on the window sill, a small brass telescope "
        "poking out of a roof hatch.", transparent=True),
    "labor-2": Bild(
        f"{GEBAEUDE_BLICK} A large, impressive laboratory of a dragon scholar: a stone building with a tall round "
        "tower topped by a brass and glass observatory dome with a telescope, several chimneys with coloured smoke, "
        "large leaded windows, brass ornaments and a lightning rod.", transparent=True),
    "labor-2-ref": Bild(
        "Upgrade this building to a large, impressive version: the same laboratory from the same viewpoint, with "
        "the same lighting and painting style, but with an added tall round stone tower topped by a brass and "
        "glass observatory dome, more chimneys with coloured smoke, large leaded windows and brass ornaments.",
        transparent=True, referenzen=["labor-1-s1.png"], stil=False),
    "bruthaus": Bild(
        f"{GEBAEUDE_BLICK} A dragon hatchery: a round domed building of warm sandstone with many glass panes like "
        "a greenhouse, a warm orange glow from inside, a chimney with a little smoke, a large stone egg ornament on "
        "top of the dome.", transparent=True),
    "kontor": Bild(
        f"{GEBAEUDE_BLICK} A cosy half-timbered manor house that serves as the estate office and home of the "
        "dragon breeder: two storeys, red tiled roof, a small porch, a hanging wooden sign with a dragon emblem "
        "above the door, flower boxes under the windows, a smoking chimney.", transparent=True),
    "bauplatz": Bild(
        f"{GEBAEUDE_BLICK.replace('building', 'object')} A small construction-site marker: a wooden signpost with "
        "a blank wooden board, four wooden stakes connected by a rope, a small stack of planks and a few stones.",
        transparent=True),
    # v2: ohne „building sprite“, das Modell malte sonst ein Haus
    "bauplatz-v2": Bild(
        "Seen from an elevated three-quarter view, about 45 degrees from above. A single wooden signpost with a "
        "blank wooden board, hammered into the ground, next to a small stack of timber planks and a wooden "
        "mallet. No house, no building, no roof, no ground patch. Only these few objects, isolated, centered.",
        transparent=True, seeds=[1, 2, 3]),
    "hof-winter": Bild(
        "Turn this scene into deep winter: the same landscape with exactly the same composition, viewpoint, paths "
        "and empty building plots, but everything covered in snow, snow-laden fir trees, the stream partly frozen, "
        "cold clear winter light. Same painting style.", **BREIT, referenzen=["hof-s2.png"], stil=False),
    "hof-herbst": Bild(
        "Turn this scene into autumn: the same landscape with exactly the same composition, viewpoint, paths and "
        "empty building plots, but with golden and red autumn foliage on the deciduous trees, yellowed grass and a "
        "few fallen leaves, warm low sunlight. Same painting style.", **BREIT, referenzen=["hof-s2.png"],
        stil=False, seeds=[1]),
    # mehr Seeds für die Trefferquote der Bearbeitung
    "stall-3-ref2": Bild(
        "Upgrade this building to a grand, impressive version: the same dragon stable from the same viewpoint, "
        "with the same lighting and painting style, but much larger and built of pale stone with dark slate roofs, "
        "a central gate tower with a clock and a golden dragon weather vane, arched stable gates with iron "
        "fittings, colourful banners and two small corner turrets.", transparent=True,
        referenzen=["stall-2-ref-s1.png"], stil=False, seeds=[1, 2, 3]),
    "labor-innen-2": Bild(
        "Upgrade this room to a richer, more impressive laboratory: exactly the same composition, viewpoint and "
        "the same two workbenches, whose tabletops stay completely empty and clear. Add tall bookshelves full of "
        "old books on the side walls, a brass chandelier with candles hanging from the ceiling, a large painted "
        "anatomical chart of a dragon skeleton on the back wall between the windows, a patterned rug on the floor "
        "in front. Same painting style and warm lighting.", **BREIT, referenzen=["labor-innen-s2.png"], stil=False),
    "labor-1-winter": Bild(
        "The same building in winter: thick snow on the roof, icicles hanging from the eaves, a little snow at the "
        "base. Same viewpoint, same painting style.", transparent=True, referenzen=["labor-1-s1.png"], stil=False,
        seeds=[1]),
    "bruthaus-winter": Bild(
        "The same building in winter: snow on the roof and the dome, icicles, a little snow at the base. Same "
        "viewpoint, same painting style.", transparent=True, referenzen=["bruthaus-s1.png"], stil=False, seeds=[1]),
    "stall-2-winter": Bild(
        "The same building in winter: thick snow on the roof, icicles hanging from the eaves, a little snow at the "
        "base. Same viewpoint, same painting style.", transparent=True, referenzen=["stall-2-ref-s1.png"],
        stil=False, seeds=[1]),
    "stall-3-winter": Bild(
        "The same building in winter: thick snow on all roofs and towers, icicles hanging from the eaves, a little "
        "snow at the base. Same viewpoint, same painting style.", transparent=True,
        referenzen=["stall-3-ref2-s2.png"], stil=False, seeds=[1]),
    "labor-2-winter": Bild(
        "The same building in winter: thick snow on the roofs and on the dome, icicles hanging from the eaves, a "
        "little snow at the base. Same viewpoint, same painting style.", transparent=True,
        referenzen=["labor-2-s1.png"], stil=False, seeds=[1]),
    "stall-3-winter-v2": Bild(
        "Winter version of this building: a thick white layer of snow covers all roofs and turrets, long icicles "
        "hang from the eaves, snow drifts around the base. Keep the building, viewpoint and painting style exactly "
        "the same.", transparent=True, referenzen=["stall-3-ref2-s3.png"], stil=False, seeds=[1, 3]),
    "labor-2-winter-v2": Bild(
        "Winter version of this building: a thick white layer of snow covers the roof, the tower and the dome, long "
        "icicles hang from the eaves, snow drifts around the base. Keep the building, viewpoint and painting style "
        "exactly the same.", transparent=True, referenzen=["labor-2-ref-s1.png"], stil=False, seeds=[1, 3]),
    "labor-1-winter-v2": Bild(
        "Winter version of this building: a thick white layer of snow covers the roof, long icicles hang from the "
        "eaves, snow drifts around the base. Keep the building, viewpoint and painting style exactly the same.",
        transparent=True, referenzen=["labor-1-s1.png"], stil=False, seeds=[1, 3]),
    "kontor-winter-v2": Bild(
        "Winter version of this building: a thick white layer of snow covers the roof, long icicles hang from the "
        "eaves, snow drifts around the base. Keep the building, viewpoint and painting style exactly the same.",
        transparent=True, referenzen=["kontor-s1.png"], stil=False, seeds=[1, 3]),
    "stall-2-winter-v2": Bild(
        "Winter version of this building: a thick white layer of snow covers the roof, long icicles hang from the "
        "eaves, snow drifts around the base. Keep the building, viewpoint and painting style exactly the same.",
        transparent=True, referenzen=["stall-2-ref-s1.png"], stil=False, seeds=[1, 3]),
    "bruthaus-winter-v2": Bild(
        "Winter version of this building: a thick white layer of snow covers the glass dome and the roof ledge, "
        "long icicles hang from the edges, snow drifts around the base. Keep the building, viewpoint and painting "
        "style exactly the same.", transparent=True, referenzen=["bruthaus-s1.png"], stil=False, seeds=[1, 3]),
    "kontor-winter": Bild(
        "The same building in winter: thick snow on the roof, icicles hanging from the eaves, a little snow at the "
        "base. Same viewpoint, same painting style.", transparent=True, referenzen=["kontor-s1.png"], stil=False,
        seeds=[1]),

    # ------------------------------------------------------------ Labor (innen)
    "labor-innen": Bild(
        f"{INNEN_BLICK} The interior of a cosy laboratory of a dragon breeder in a fantasy world. Stone back wall "
        "with two tall arched windows letting in warm light, wooden wall shelves with only a few old books and "
        "jars. Along the back wall stand two long sturdy wooden workbenches whose tabletops are completely empty "
        "and clear, nothing on the tables. A wide, empty wooden plank floor in front. Warm, inviting atmosphere.",
        **BREIT, seeds=[1, 2, 3]),
    # Geräte (design/systeme/forschung-und-wissen.md)
    "messstand": Bild(
        f"{OBJEKT_BLICK} A measuring station for dragons: a large brass platform scale with a big round dial, next "
        "to it a tall wooden measuring pole with painted markings and a coiled leather measuring tape hanging on a "
        "hook. Floor-standing.", transparent=True),
    "schierlampe": Bild(
        f"{OBJEKT_BLICK} An egg candling lamp: a brass lantern with a bright glowing lens on a small wooden stand, "
        "with a large speckled dragon egg resting in a little cradle in front of the light, the egg glowing "
        "translucent from within. Small tabletop device.", transparent=True),
    "pigmentprisma": Bild(
        f"{OBJEKT_BLICK} A pigment prism: a large clear crystal prism held in an ornate brass stand on a small "
        "wooden base, splitting a beam of light into a fan of rainbow colours. Small tabletop device.",
        transparent=True),
    "musterlinse": Bild(
        f"{OBJEKT_BLICK} A pattern lens: a large round magnifying glass on an articulated brass arm mounted on a "
        "heavy wooden base, with a small tray of coloured dragon scale samples beneath it. Small tabletop device.",
        transparent=True),
    "abakus": Bild(
        f"{OBJEKT_BLICK} An inheritance abacus: an upright wooden abacus frame with five rows of coloured glass "
        "beads and small brass labels, standing on a wooden base. Small tabletop device.", transparent=True),
    "kartentisch": Bild(
        f"{OBJEKT_BLICK} A map table: a sturdy wooden table on carved legs with a large parchment chart of lines, "
        "circles and symbols spread on top, held down by brass weights, with a pair of brass compasses. "
        "Floor-standing.", transparent=True),
    # Wissenschaftler
    "tieraerztin": Bild(
        f"{FIGUR_BLICK} A friendly veterinarian woman in her forties in a fantasy world, practical brown dress with "
        "a leather apron, rolled-up sleeves, hair tied back, holding a leather medicine bag, a brass listening horn "
        "on a cord around her neck.", breite=768, hoehe=1152, transparent=True),
    "farbkundler": Bild(
        f"{FIGUR_BLICK} A thin elderly colour scholar in a fantasy world, round spectacles and a grey goatee, a "
        "paint-stained green velvet robe, holding a fan of colour swatch cards in one hand and a small brush in the "
        "other.", breite=768, hoehe=1152, transparent=True),

    # ------------------------------------------------------------ Stall (innen)
    "stall-innen-1": Bild(
        f"{INNEN_BLICK} The interior of a simple wooden dragon stable. Along the back wall three large, "
        "open-fronted stalls side by side, separated by thick wooden partition walls, each stall with a back wall "
        "of rough wooden planks, a high wooden beam above the opening and clean straw on the floor. The stalls are "
        "completely empty: no animals, no troughs, no buckets. A wide aisle of packed earth in front. Hay bales "
        "and pitchforks only at the far left and right edges.", **BREIT, seeds=[1, 2, 3]),
    "stall-innen-3": Bild(
        f"{INNEN_BLICK} The interior of a grand dragon stable hall. Along the back wall five large open-fronted "
        "stalls side by side under stone arches, separated by polished oak partitions with brass fittings, each "
        "stall with clean golden straw on the floor, a brass lantern hanging above each arch. The stalls are "
        "completely empty: no animals, no troughs. A wide aisle with a flagstone floor in front. Banners on the "
        "pillars.", **BREIT, seeds=[1, 2, 3]),
    # v2: Drachen in Seitenansicht sind lang und niedrig – Boxen deshalb breit und niedrig
    "stall-innen-1-v2": Bild(
        f"{INNEN_BLICK} The interior of a simple wooden dragon stable. Along the back wall three very wide and "
        "low open-fronted stalls side by side, each stall about twice as wide as it is high, separated by thick "
        "wooden posts and short partition walls, each stall with a back wall of rough wooden planks and clean "
        "straw on the floor. The stalls are completely empty: no animals, no troughs, no buckets. A wide aisle of "
        "packed earth in front. A few hay bales only at the far left and right edges.", **BREIT, seeds=[1, 2, 3]),
    "stall-innen-3-v2": Bild(
        f"{INNEN_BLICK} The interior of a grand dragon stable hall. Along the back wall four very wide and low "
        "open-fronted stalls side by side under wide, flat segmental stone arches, each stall about twice as wide "
        "as it is high, separated by polished oak partitions with brass fittings, each stall with clean golden "
        "straw on the floor, a brass lantern hanging above each arch. The stalls are completely empty: no animals, "
        "no troughs. A wide aisle with a flagstone floor in front. Blue banners on the pillars.",
        **BREIT, seeds=[1, 2, 3]),
    # Ausbaustufe 2: Bearbeitung von Stufe 1 (gleiche drei Boxen, schöner)
    "stall-innen-2": Bild(
        "Upgrade this stable to a better, well-kept version: exactly the same composition, viewpoint and the same "
        "three open-fronted stalls, which stay completely empty. Replace the rough posts with polished oak posts "
        "with brass fittings, whitewashed walls, a brass lantern hanging above each stall, fresh golden straw, a "
        "clean flagstone aisle in front, a small blue banner on each post. Same painting style and warm lighting.",
        **BREIT, referenzen=["stall-innen-1-v2-s2.png"], stil=False, seeds=[1, 3]),
    # Ausbaustufe 3 als breites Panorama (Bühne scrollt waagrecht) – so bleiben die Boxen breit genug
    "stall-innen-3-pano": Bild(
        f"{INNEN_BLICK} A wide panoramic view of the interior of a grand dragon stable hall. Along the back wall "
        "five large open-fronted stalls side by side under stone arches, separated by polished oak partitions "
        "with brass fittings, each stall with clean golden straw on the floor, a brass lantern hanging above each "
        "arch, blue banners on the pillars. The stalls are completely empty: no animals, no troughs. A wide aisle "
        "with a flagstone floor in front.", breite=2688, hoehe=928, seeds=[1, 2, 3]),
    # Tröge: freie Neuerzeugung je Futtersorte (packages/kern/src/spiel/daten/aufzucht.ts)
    "trog-leer": Bild(f"{TROG_BLICK} The trough is empty.", transparent=True),
    "trog-hammel": Bild(f"{TROG_BLICK} The trough is filled with raw mutton legs and chunks of red meat.",
                        transparent=True),
    "trog-fisch": Bild(f"{TROG_BLICK} The trough is filled with fresh silvery fish.", transparent=True),
    "trog-kohle": Bild(f"{TROG_BLICK} The trough is filled with lumps of black coal and yellow sulphur crystals.",
                       transparent=True),
    "trog-beeren": Bild(f"{TROG_BLICK} The trough is filled with heaps of red and blue berries and colourful "
                        "flowers.", transparent=True),
    "trog-erz": Bild(f"{TROG_BLICK} The trough is filled with chunks of raw ore and glittering coloured crystals.",
                     transparent=True),
    # Bearbeitung: Inhalt eines vorhandenen Trogs austauschen (Form soll exakt gleich bleiben)
    "trog-leer-ref": Bild("Remove all the meat: the same wooden trough from the same viewpoint, now completely "
                          "empty, showing the bare wooden inside. Same painting style and lighting.",
                          transparent=True, referenzen=["trog-hammel-s2.png"], stil=False),
    "trog-fisch-ref": Bild("Replace the contents: the same wooden trough from the same viewpoint, now filled with "
                           "fresh silvery fish instead of meat. Same painting style and lighting.",
                           transparent=True, referenzen=["trog-hammel-s2.png"], stil=False),
    "trog-beeren-ref": Bild("Replace the contents: the same wooden trough from the same viewpoint, now filled with "
                            "heaps of red and blue berries and colourful flowers instead of meat. Same painting "
                            "style and lighting.", transparent=True, referenzen=["trog-hammel-s2.png"], stil=False),
    "trog-kohle-ref": Bild("Replace the contents: the same wooden trough from the same viewpoint, now filled with "
                           "lumps of black coal and yellow sulphur crystals instead of meat. Same painting style and "
                           "lighting.", transparent=True, referenzen=["trog-hammel-s2.png"], stil=False, seeds=[1]),
    "trog-erz-ref": Bild("Replace the contents: the same wooden trough from the same viewpoint, now filled with "
                         "chunks of raw ore and glittering coloured crystals instead of meat. Same painting style "
                         "and lighting.", transparent=True, referenzen=["trog-hammel-s2.png"], stil=False, seeds=[1]),

    # ------------------------------------------------------------ Rahmen und Fenster
    "pergament": Bild("Seamless tileable texture of old parchment paper, warm cream colour, subtle stains and "
                      "fibres, filling the whole image edge to edge, evenly lit, no text, no border, no objects.",
                      seeds=[1]),
    "holz": Bild("Seamless tileable texture of dark polished oak wood with fine grain running horizontally, filling "
                 "the whole image edge to edge, evenly lit, no planks gaps, no border, no objects.", seeds=[1]),
    # v2 ohne STIL-Vorsatz: der verlangt eine „Szene“ und Licht von oben links (Pergament wurde zur Landkarte)
    "pergament-v2": Bild("Seamless tileable texture of a plain blank sheet of old parchment paper, warm cream "
                         "colour, subtle stains and fibres, uniform brightness, filling the whole image edge to "
                         "edge, flat and evenly lit, completely empty: no text, no drawings, no border.",
                         seeds=[1, 2], stil=False),
    "holz-v2": Bild("Seamless tileable texture of dark brown oak wood with fine grain running horizontally, uniform "
                    "brightness, filling the whole image edge to edge, flat and evenly lit, no gaps, no border, no "
                    "objects.", seeds=[1, 2], stil=False),
    "ecke": Bild("An ornate gilded corner ornament for a picture frame: baroque golden filigree scrollwork with a "
                 "small dragon head, forming an L-shaped corner that points to the top-left. Only the ornament, "
                 "isolated.", transparent=True),
}


# ---------------------------------------------------------------- Nachauftrag: Verfahren B (Blickwinkel der Tische)
# Die ersten Geräte-Sprites waren fast frontal gemalt, die Tische sieht man leicht von oben. Neuer Kamera-Baustein
# und als zweite Fassung eine Bearbeitung mit einem Tischausschnitt (roh/tischblick.png) als Referenz für den Blick.

OBJEKT_BLICK_V2 = ("Seen from slightly above at about 25 degrees, like from the eye height of a standing person "
                   "looking down at a workbench, so that the top surfaces of the object are clearly visible and its "
                   "base is seen in perspective from above. Only this single object, isolated, nothing else: no "
                   "table, no floor, no shadow. Centered with margin.")
FIGUR_BLICK_V2 = ("Full body from head to feet, standing, seen from slightly above at about 20 degrees, like from "
                  "the eye height of a tall person a few steps away, body turned a little to the right. Only this "
                  "single person, isolated, nothing else, no floor, no shadow. Centered with margin.")
BLICK_REF = ("Image 1 shows a workbench in a room, seen from slightly above. Redraw the {kurz} from image 2 as it "
             "would look from exactly the same camera angle as the workbench in image 1: from slightly above, with "
             "its top surfaces and its base visible in the same perspective. Keep its design, colours and painting "
             "style. Only this single {art}, isolated on a transparent background: no table, no floor, no room, no "
             "shadow.")
GERAETE_NEU = {  # id: (Kurzname, Gerät/Figur)
    "messstand": ("measuring station with the brass scale and the measuring pole", "object"),
    "schierlampe": ("egg candling lamp with the egg", "object"),
    "pigmentprisma": ("crystal prism on its brass stand", "object"),
    "musterlinse": ("magnifying glass on its brass arm with the tray", "object"),
    "abakus": ("wooden abacus", "object"),
    "kartentisch": ("map table with the parchment chart", "object"),
    "tieraerztin": ("veterinarian woman", "person"),
    "farbkundler": ("elderly colour scholar", "person"),
}
for _gid, (_kurz, _art) in GERAETE_NEU.items():
    _alt = BILDER[_gid]
    _text = _alt.prompt.replace(OBJEKT_BLICK, OBJEKT_BLICK_V2).replace(FIGUR_BLICK, FIGUR_BLICK_V2)
    BILDER[f"neu-{_gid}"] = Bild(_text, _alt.breite, _alt.hoehe, transparent=True, seeds=[1, 2])
    BILDER[f"neu-{_gid}-ref"] = Bild(BLICK_REF.format(kurz=_kurz, art=_art), _alt.breite, _alt.hoehe, transparent=True,
                                     referenzen=["tischblick.png", f"{_gid}-s1.png"], stil=False, seeds=[1, 3])


# v3: „von oben“ allein drehte manche Geräte schräg (Abakus) – frontal ausgerichtet, nur die Kamera erhöht
OBJEKT_BLICK_V3 = ("Seen straight from the front, not rotated: the front side of the object is parallel to the image "
                   "plane, exactly like a frontal stage view. The camera is elevated and looks down at about 25 "
                   "degrees, like a standing person looking at a workbench, so the top surfaces are visible and the "
                   "base is seen from above in perspective. Only this single object, isolated, nothing else: no "
                   "table, no floor, no shadow. Centered with margin.")
FIGUR_BLICK_V3 = ("Full body from head to feet, standing, facing the viewer, the camera elevated and looking down at "
                  "about 20 degrees, like a tall person a few steps away, so the tops of the shoulders and the feet "
                  "on the ground are seen from slightly above. Only this single person, isolated, nothing else, no "
                  "floor, no shadow. Centered with margin.")
for _gid in GERAETE_NEU:
    _alt = BILDER[_gid]
    _text = _alt.prompt.replace(OBJEKT_BLICK, OBJEKT_BLICK_V3).replace(FIGUR_BLICK, FIGUR_BLICK_V3)
    BILDER[f"neu2-{_gid}"] = Bild(_text, _alt.breite, _alt.hoehe, transparent=True, seeds=[1, 2])


def _flach(pfad: Path) -> Path:
    """Referenzbild ohne Alpha (auf hellem Grau), weil LoadImage den Alphakanal sonst verwirft."""
    bild = Image.open(pfad)
    if bild.mode != "RGBA":
        return pfad
    grund = Image.new("RGBA", bild.size, (235, 235, 235, 255))
    grund.alpha_composite(bild)
    ziel = Path(tempfile.gettempdir()) / f"ref-{pfad.stem}.png"
    grund.convert("RGB").save(ziel)
    return ziel


def _finde(name: str) -> Path:
    for pfad in (ROH / name, ROH / Path(name).with_suffix(".webp"), VERWORFEN / name):
        if pfad.exists():
            return pfad
    raise FileNotFoundError(f"Referenz {name} nicht gefunden")


def main() -> None:
    ROH.mkdir(parents=True, exist_ok=True)
    auswahl = sys.argv[1:] or list(BILDER)
    for name in auswahl:
        b = BILDER[name]
        voll = f"{STIL} {b.prompt}" if b.stil else b.prompt
        if b.transparent:
            voll = qwen.transparent(voll)
        refs = [_flach(_finde(r)) for r in b.referenzen]
        for seed in b.seeds:
            ziel = ROH / f"{name}-s{seed}.png"
            if ziel.exists() or ziel.with_suffix(".webp").exists() or (VERWORFEN / ziel.name).exists():
                print(f"{ziel.name}: übersprungen", flush=True)
                continue
            try:
                dauer = qwen.erzeugen(voll, ziel, breite=b.breite, hoehe=b.hoehe, seed=seed, turbo=True,
                                      referenzen=refs or None)
            except Exception as fehler:  # noqa: BLE001 – weiter mit dem nächsten Bild
                print(f"{ziel.name}: FEHLER {fehler}", flush=True)
                continue
            ziel.with_suffix(".json").write_text(json.dumps(
                {"bild": name, "seed": seed, "breite": b.breite, "hoehe": b.hoehe, "transparent": b.transparent,
                 "referenzen": b.referenzen, "modell": qwen.MODELL_TURBO, "prompt": voll},
                indent=2, ensure_ascii=False))
            print(f"{ziel.name}: {dauer:.0f} s", flush=True)


if __name__ == "__main__":
    main()
