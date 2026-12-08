"""Alle Prompts der Raum-Pipeline als Daten, geordnet nach Raum.

Jeder Eintrag erzeugt je Seed `roh/<name>-s<seed>.png` mit JSON daneben (erzeugen.py). `ziel` ist die
Export-Kennung (Ordner/Name); die Auswahl je Ziel steht in auswahl.json. Varianten (Ausbaustufe, Jahreszeit,
Flammenstärke, Inhalt) sind immer Bearbeitungen der gewählten Basis („@ziel“), gestuft 1 → 2 → 3.

Was der Spike schon hat, wird nicht neu erzeugt, sondern in auswahl.json als „spike:<stem>“ übernommen
(Hof Sommer/Herbst/Winter, Stall 1–3 samt Winter, Labor 1–2 samt Winter, Kontor 1, Bruthaus, Tröge, Geräte,
Tierärztin, Rahmen). Die Ziele mit Art und Kantenlänge stehen in ZIELE.

Stil (ADR 0015): Neu-Prompts bekommen ihren Stil-Satz in bausteine.Bild.voll() nach der Kamera; Bearbeitungen enden mit
dem Verweis des Stils (bausteine.VERWEIS). Einträge, die den Stil selbst nennen (Skizzen, Ausschnitte, Platzhalter),
nehmen die Sätze aus bausteine.SATZ – kein Eintrag trägt mehr einen festen Stil-Satz. Die Einträge sind die Rezepte der
alten Bilder; die Referenzen „@ziel“ und Rohbild-Stems zeigen auf Bilder im alten Malstil. Für den neuen Stil gilt:
vorhandene Bilder mit umzeichnen.py übertragen; neu aufzubauende Räume und neue Varianten als neue Einträge, deren
Referenzen schon im Stil sind (Skizze, umgezeichnetes Bild, „papier/…“-Stem).
"""

from __future__ import annotations

from bausteine import (AUSBAU_GEBAEUDE, AUSBAU_INNEN, BREIT, FIGUR, INHALT, JAHRESZEIT_HOF, PANORAMA, PORTRAET,
                       RUECKBAU_GEBAEUDE, SATZ, VARIANTE, VERWEIS, WINTER_GEBAEUDE, Bild)

# Stil-Sätze für Einträge, die den Stil selbst im Text tragen (Bearbeitungen nach Skizze oder Ausschnitt)
_STIL_INNEN = SATZ["szene"]      # Innenräume: Papierbühne
_STIL_AUSSEN = SATZ["aussen"]    # Übersicht, Straße, Außenräume: nur das Druckbild

# ---------------------------------------------------------------- Ziele: Art und Größe im Export
# Art: "hintergrund" (1600 × 900) | "panorama" (Höhe 900) | "sprite" (auf Umriss zugeschnitten) | "textur"
# Kante: größte Kante des Sprites in Pixeln (≈ 1,3–1,6 × der größten Anzeigegröße auf der Bühne); bei Panoramen die
# Zielbreite (0: wie erzeugt)

ZIELE: dict[str, tuple[str, int]] = {}


def _ziele(art: str, kante: int, *namen: str) -> None:
    for n in namen:
        ZIELE[n] = (art, kante)


# Gestütsübersicht
_ziele("hintergrund", 0, "hof/hof-fruehling", "hof/hof-sommer", "hof/hof-herbst", "hof/hof-winter")
for _g, _k in (("stall", (0, 420, 460, 540)), ("bruthaus", (0, 400, 420, 460)), ("labor", (0, 380, 440, 500)),
               ("kontor", (0, 400, 420, 460))):
    for _s in (1, 2, 3):
        _ziele("sprite", _k[_s], f"hof/{_g}-{_s}", f"hof/{_g}-{_s}-winter")
_ziele("sprite", 440, "hof/sonnenwiese-1", "hof/sonnenwiese-1-winter", "hof/sonnenwiese-2", "hof/sonnenwiese-2-winter")
_ziele("sprite", 300, "hof/tor", "hof/tor-winter")
_ziele("sprite", 220, "hof/bauplatz", "hof/bauplatz-winter")
# Stall (aus dem Spike) und Boxansicht
_ziele("hintergrund", 0, "stall/stall-1", "stall/stall-2", "box/box-1", "box/box-2", "box/box-3")
_ziele("panorama", 0, "stall/stall-3", "stall/stall-2-fuenf", "stall/stall-3-acht")
_ziele("sprite", 300, *(f"gemeinsam/trog-{f}" for f in ("leer", "hammel", "fisch", "kohle", "erz", "beeren")))
_ziele("sprite", 260, "box/buerste", "box/spielzeug", "box/leckerbissen")
_ziele("sprite", 380, "box/sattel")
# Bruthaus
_ziele("hintergrund", 0, "bruthaus/bruthaus-1", "bruthaus/bruthaus-2", "bruthaus/bruthaus-3")
_ziele("sprite", 380, "bruthaus/nest")
_ziele("sprite", 380, *(f"bruthaus/feuerbecken-{s}" for s in ("schwach", "mittel", "stark")))
_ziele("sprite", 460, *(f"bruthaus/ofen-{s}" for s in ("schwach", "mittel", "stark")))
_ziele("sprite", 360, "bruthaus/thermometer")
_ziele("sprite", 300, "bruthaus/schierlampe")
# Labor
_ziele("hintergrund", 0, "labor/labor-1", "labor/labor-2", "labor/labor-3")
_ziele("sprite", 460, "labor/messstand")
_ziele("sprite", 300, "labor/pigmentprisma", "labor/blutprobenkasten", "labor/erbfolgeAbakus")
# Kontor
_ziele("hintergrund", 0, "kontor/kontor-1", "kontor/kontor-2", "kontor/kontor-3")
_ziele("sprite", 220, *(f"kontor/post-{s}" for s in ("wenig", "mittel", "viel")))
_ziele("sprite", 200, *(f"kontor/pokal-{s}" for s in ("gold", "silber", "bronze")))
_ziele("sprite", 160, *(f"kontor/rosette-{s}" for s in ("blau", "rot", "gelb")))
_ziele("sprite", 260, "kontor/kalender")
# Stadt
_ziele("panorama", 0, "stadt/markt")
# Figuren (Figur in Raum-Perspektive + Porträt für Dialoge)
FIGUREN = ("jost", "rudi", "marga", "hella", "ammerland", "wendel", "drachenhaendler", "geraetehaendler")
for _f in FIGUREN:
    _ziele("sprite", 620, f"figuren/{_f}")
    _ziele("sprite", 560, f"figuren/{_f}-portraet")
# Rahmen (Spike)
_ziele("sprite", 200, "ui/ecke")
_ziele("textur", 512, "ui/holz")
_ziele("textur", 600, "ui/pergament")


# ---------------------------------------------------------------- Bausteine je Raum

def _gebaeude_ausbau(ziel: str, ref: str, was: str, wie: str, seeds=(1, 2, 3)) -> Bild:
    return Bild(ziel, AUSBAU_GEBAEUDE.format(was=was, wie=wie), transparent=True, referenzen=[ref], seeds=list(seeds),
               )


def _winter(ziel: str, ref: str, was: str, dach: str = "the roof", seeds=(1, 3)) -> Bild:
    wie = (f"a thick white layer of snow covers {dach}, long icicles hang from the eaves, snow drifts around the "
           "base.")
    return Bild(ziel, WINTER_GEBAEUDE.format(was=was, wie=wie), transparent=True, referenzen=[ref], seeds=list(seeds),
                form_halten=True)


BILDER: dict[str, Bild] = {}


def _add(name: str, bild: Bild) -> None:
    assert name not in BILDER, name
    BILDER[name] = bild


# ================================================================ Gestütsübersicht

_add("hof-fruehling", Bild(
    "hof/hof-fruehling", JAHRESZEIT_HOF.format(
        zeit="early spring", wie="with fresh light-green grass, blossoming fruit trees and bushes with white and "
        "pink flowers, patches of yellow and white wildflowers in the meadows, the forest in tender young green, "
        "soft clear morning light."), **BREIT, referenzen=["spike:hof-s2"], seeds=[1, 2, 3],
    form_halten=False))

# Bruthaus: Das Spike-Bruthaus (Kuppel aus Sandstein und Glas) ist zu prächtig für den „Brutschuppen“ der Stufe 1.
# Es wird Stufe 2; Stufe 1 entsteht als Rückbau, Stufe 3 als Ausbau – alle aus derselben Basis.
_add("bruthaus-1", Bild(
    "hof/bruthaus-1", RUECKBAU_GEBAEUDE.format(
        was="dragon hatchery", wie="much smaller and humbler: a small round wooden shed with a thatched straw roof, "
        "only a few small glass panes in the roof, a crooked stone chimney with a little smoke, a plain wooden "
        "door and a warm orange glow from inside. Modest and rustic."),
    transparent=True, referenzen=["spike:bruthaus-s1"], seeds=[1, 2, 3]))
_add("bruthaus-3", _gebaeude_ausbau(
    "hof/bruthaus-3", "spike:bruthaus-s1", "dragon hatchery",
    "larger and grander: a second, lower glass-domed wing attached at the side, a pale stone base with arched "
    "windows, brass ribs and a golden egg ornament on the main dome, copper steam pipes and two colourful "
    "banners at the entrance."))
_add("labor-3", _gebaeude_ausbau(
    "hof/labor-3", "spike:labor-2-ref-s1", "laboratory",
    "much grander: the building is extended by a second storey of pale stone with large leaded windows, the round "
    "tower is taller with a bigger brass observatory dome and a large telescope, a small glass conservatory wing "
    "at the side, copper lightning rods and colourful banners."))
_add("kontor-2", _gebaeude_ausbau(
    "hof/kontor-2", "spike:kontor-s1", "half-timbered manor house",
    "larger and more prosperous: an added side wing with a bay window, a stone ground floor, a covered porch with "
    "carved posts, a brass dragon sign above the door and neat flower boxes."))
_add("kontor-3", _gebaeude_ausbau(
    "hof/kontor-3", "@hof/kontor-2", "manor house",
    "much grander: a round library tower with a pointed slate roof and tall arched windows is added at the side, "
    "the walls are of pale dressed stone with timber framing above, a balcony, and a colourful banner with a "
    "dragon coat of arms."))

_add("sonnenwiese-1", Bild(
    "hof/sonnenwiese-1", "A small fenced sunny meadow where old dragons rest: a diamond-shaped patch of lush green "
    "grass with clover and a few wildflowers, enclosed by a low rustic wooden rail fence with a small open gate at "
    "the front, one large flat sun-warmed rock and a small wooden water trough. Lots of free open grass inside. No "
    "animals, no buildings.", kamera="hof-objekt", transparent=True, seeds=[1, 2, 3]))
_add("sonnenwiese-2", Bild(
    "hof/sonnenwiese-2", "Upgrade this meadow to a larger, nicer version: the same fenced sunny meadow from the same "
    "viewpoint, but bigger, with an open wooden shelter with a shingle roof at the back corner, two flat sun-warmed "
    "rocks, a little pond and flower beds along the fence. Lots of free open grass inside. No animals. " + VERWEIS,
    transparent=True, referenzen=["@hof/sonnenwiese-1"], seeds=[1, 2, 3],
   ))
_add("tor", Bild(
    "hof/tor", "A rustic wooden estate gate: two sturdy timber posts with a crossbeam and a small shingled roof on "
    "top, a hanging wooden sign with a painted dragon, the two gate wings standing wide open, a short piece of "
    "wooden fence on each side, and a signpost with an arrow-shaped board. The gate faces the viewer. No road, no "
    "ground patch, no grass.", kamera="hof-objekt", transparent=True, seeds=[1, 2, 3]))

_add("bruthaus-1-winter", _winter("hof/bruthaus-1-winter", "@hof/bruthaus-1", "building"))
_add("bruthaus-3-winter", _winter("hof/bruthaus-3-winter", "@hof/bruthaus-3", "building", "the domes and the roofs"))
_add("labor-3-winter", _winter("hof/labor-3-winter", "@hof/labor-3", "building", "the roofs, the tower and the dome"))
_add("kontor-2-winter", _winter("hof/kontor-2-winter", "@hof/kontor-2", "building", "all roofs"))
_add("kontor-3-winter", _winter("hof/kontor-3-winter", "@hof/kontor-3", "building", "all roofs and the tower"))
_add("sonnenwiese-1-winter", Bild(
    "hof/sonnenwiese-1-winter", VARIANTE.format(
        was="meadow", wie="Winter version of this fenced meadow: the grass is covered by a thick layer of snow, "
        "snow lies on the fence rails and on the rock, the water trough is frozen."),
    transparent=True, referenzen=["@hof/sonnenwiese-1"], seeds=[1, 3], form_halten=True))
_add("sonnenwiese-2-winter", Bild(
    "hof/sonnenwiese-2-winter", VARIANTE.format(
        was="meadow", wie="Winter version of this fenced meadow: the grass is covered by a thick layer of snow, "
        "snow lies on the shelter roof, the fence rails and the rocks, the pond is frozen."),
    transparent=True, referenzen=["@hof/sonnenwiese-2"], seeds=[1, 3], form_halten=True))
_add("tor-winter", _winter("hof/tor-winter", "@hof/tor", "gate", "the little roof and the crossbeam"))
_add("bauplatz-winter", Bild(
    "hof/bauplatz-winter", VARIANTE.format(
        was="objects", wie="Winter version: a layer of snow lies on the signboard, on top of the stacked planks and "
        "on the mallet, and the small patch of ground is covered in snow instead of grass."),
    transparent=True, referenzen=["spike:bauplatz-v2-s2"], seeds=[1, 2, 3], form_halten=True))

# ================================================================ Stall (Ergänzung) und Boxansicht
# Der Kern hat 3/5/8 Boxen, der Spike 3/3/5. Versuch: Stufe 2 mit fünf Boxen als Rückbau des Prachtstall-Panoramas,
# Stufe 3 mit acht Boxen als breites Panorama.
_add("stall-2-fuenf", Bild(
    "stall/stall-2-fuenf", AUSBAU_INNEN.replace("Upgrade this room to", "Turn this room into").format(
        ziel="a simpler, well-kept half-timbered stable",
        leer="the same five open-fronted stalls stay completely empty (no animals, no troughs).",
        wie="Replace the stone arches and stone pillars by heavy oak posts and timber-framed walls with "
        "whitewashed plaster between the beams, a wooden beam ceiling, simple iron lanterns above the stalls, clean "
        "golden straw in the stalls and a packed earth aisle with a few flagstones in front."),
    **PANORAMA, referenzen=["spike:stall-innen-3-pano-s3"], seeds=[1, 2, 3]))
_add("stall-3-acht", Bild(
    "stall/stall-3-acht", "A very wide panoramic view of the interior of a grand stone dragon stable hall. Along "
    "the back wall eight large open-fronted stalls side by side under stone arches, separated by polished oak "
    "partitions with brass fittings, each stall with clean golden straw on the floor, a brass lantern hanging above "
    "each arch, blue banners on the pillars. The stalls are completely empty: no animals, no troughs. A wide aisle "
    "with a flagstone floor in front.", kamera="innen", breite=3328, hoehe=928, seeds=[1, 2]))

# Fassung 1 lieferte sechs statt acht Bögen – v2 über eine Blockout-Skizze mit acht Boxen (skizzen.py)
_add("stall-3-acht-skizze", Bild(
    "stall/stall-3-acht", "Turn this rough blockout sketch into a detailed drawing with exactly the same layout and "
    "proportions: a wide panoramic view of the interior of a grand stone dragon stable hall with eight open-fronted "
    "stalls side by side under round stone arches, pale dressed stone pillars between them with blue banners, low "
    "polished oak half-doors with brass fittings at the sides of each opening, clean golden straw on the floor of "
    "each stall, a brass lantern hanging in each arch, and a wide flagstone aisle in front. The stalls are "
    "completely empty: no animals, no troughs. " + _STIL_INNEN, breite=3328, hoehe=928, referenzen=["skizze-stall-acht"],
    seeds=[1, 2, 3], diff_max=999))
_BOX_LEER = ("The box is completely empty: no animals, no trough, no buckets, no tools, nothing on the shelf.")
_add("box-1", Bild(
    "box/box-1", "A close-up view into a single large dragon stable box made of rough wooden planks, seen from its "
    "open front so that the box fills the whole picture: a plank back wall with a small window letting in warm "
    "light, thick wooden side walls with a heavy post on each side, a wooden hay rack on the back wall, a short "
    "empty wooden shelf on the left side wall, clean golden straw covering the whole floor. " + _BOX_LEER,
    kamera="innen", **BREIT, seeds=[1, 2, 3]))
# v2: Fassung 1 malte die Box als freistehendes Modell vor hellem Grund („close-up view into a single box“)
_add("box-1-v2", Bild(
    "box/box-1", "The interior of one single large dragon stable box, seen from the stable aisle through its wide "
    "open front. The box fills the entire picture from edge to edge, this is a full scene and not an isolated "
    "object: its back wall of rough horizontal wooden planks with a small window letting in warm light and a "
    "wooden hay rack, its thick plank side walls reaching to the left and right edges of the image, a heavy wooden "
    "beam across the top edge, and clean golden straw covering the whole floor in the lower part of the image. A "
    "short empty wooden shelf is fixed to the left side wall. " + _BOX_LEER, kamera="innen", **BREIT,
    seeds=[1, 2, 3]))
# v3: Komposition über ein Referenzbild erzwingen – (a) Ausschnitt der mittleren Box aus dem Stall der jeweiligen
# Stufe, schärfer und ausführlicher nachgemalt (gleiche Box wie im Stall); (b) Blockout-Skizze einer breiten Box
_BOX_NAH = ("This image is a blurry enlarged crop of a picture that shows one stall of a dragon stable. Redraw it "
            "as a sharp, richly detailed close-up with exactly the same composition, viewpoint and materials: the "
            "single open-fronted stable box in the middle fills most of the picture, with clean golden straw on its "
            "floor. The box is completely empty: no animals, no trough, no buckets. " + _STIL_INNEN)
for _s, _box in ((1, "stall/stall-1:440,262,1144,658"), (2, "stall/stall-2:456,262,1160,658"),
                 (3, "stall/stall-3:1000,400,1606,741")):
    _add(f"box-{_s}-nah", Bild(f"box/box-{_s}", _BOX_NAH, **BREIT, referenzen=[f"ausschnitt:{_box}"], geaendert_min=0,
                               seeds=[1, 2, 3], diff_max=40))
_add("box-1-skizze", Bild(
    "box/box-1", "Turn this rough blockout sketch into a detailed drawing with exactly the same layout and "
    "proportions: the interior of one wide wooden dragon stable box seen from the aisle through its open front, a "
    "back wall of rough horizontal planks with a small window letting in warm light and a wooden hay rack, plank "
    "side walls, heavy wooden posts at the left and right edges and a beam across the top, a short empty shelf on "
    "the left wall, clean golden straw covering the floor. " + _BOX_LEER + " " + _STIL_INNEN,
    **BREIT, referenzen=["skizze-box"], seeds=[1, 2, 3], diff_max=999))
_add("box-2", Bild(
    "box/box-2", AUSBAU_INNEN.format(
        ziel="a better, well-kept stable box", leer="the box, the shelf and the floor stay completely empty.",
        wie="Replace the rough planks by polished oak boards with brass fittings, whitewashed upper walls, a brass "
        "lantern hanging above, fresh golden straw and a small blue banner on the post."),
    **BREIT, referenzen=["@box/box-1"], seeds=[1, 2, 3]))
_add("box-3", Bild(
    "box/box-3", AUSBAU_INNEN.format(
        ziel="a grand, luxurious stable box in a stone stable", leer="the box, the shelf and the floor stay "
        "completely empty.", wie="The back wall becomes pale dressed stone under a stone arch, polished oak "
        "partitions with brass fittings, an ornate brass lantern, a blue banner with a golden dragon on the "
        "post, thick clean golden straw."),
    **BREIT, referenzen=["@box/box-2"], seeds=[1, 2, 3]))
_add("buerste", Bild("box/buerste", "A large oval grooming brush for dragon scales with a polished wooden back, a "
                     "leather hand strap and stiff dark bristles. Small object.", kamera="objekt", transparent=True))
_add("spielzeug", Bild("box/spielzeug", "A big stitched leather play ball for a young dragon, with patches in red "
                       "and ochre, a bit scuffed and chewed, with a thick knotted rope through it. Small object.",
                       kamera="objekt", transparent=True))
_add("leckerbissen", Bild("box/leckerbissen", "A small round wicker basket full of treats for a dragon: smoked "
                          "sausages, a few glowing red coal nuggets and dark berries. Small object.",
                          kamera="objekt", transparent=True))
_add("sattel", Bild("box/sattel", "A light racing saddle for a dragon made of dark brown leather with brass buckles "
                    "and stirrups, resting on a simple wooden saddle stand. Floor-standing.", kamera="objekt",
                    transparent=True))

# ================================================================ Bruthaus (innen)
_BRUT_LEER = ("The round stone hearth and the whole straw floor are completely empty: no nests, no eggs, no fire, "
              "no animals.")
_add("bruthaus-innen-1", Bild(
    "bruthaus/bruthaus-1", "The interior of a small, warm wooden hatchery shed for dragon eggs. Rough timber walls "
    "and a low beamed ceiling, a small window on the left letting in warm light, a wooden shelf with a few clay "
    "jars on the back wall. In front of the middle of the back wall a low, round, flat stone hearth platform. A "
    "small, empty wooden side table stands against the right wall. A wide floor of packed earth covered with clean "
    "straw. " + _BRUT_LEER, kamera="innen", **BREIT, seeds=[1, 2, 3]))
_add("bruthaus-innen-2", Bild(
    "bruthaus/bruthaus-2", AUSBAU_INNEN.format(
        ziel="a larger, better built hatchery", leer="the same round stone hearth, the same side table and the "
        "wide straw floor stay completely empty (no nests, no eggs, no fire).",
        wie="Whitewashed walls between timber beams, glass panes in the roof letting in light, copper pipes with "
        "a small brass humidity regulator with a dial on the right wall, warm lanterns on the posts."),
    **BREIT, referenzen=["@bruthaus/bruthaus-1"], seeds=[1, 2, 3]))
_add("bruthaus-innen-3", Bild(
    "bruthaus/bruthaus-3", AUSBAU_INNEN.format(
        ziel="a grand vaulted hatchery", leer="the same round stone hearth, the same side table and the wide straw "
        "floor stay completely empty (no nests, no eggs, no fire).",
        wie="Warm sandstone walls with a high vaulted ceiling and arched niches, ornate brass lamps, copper pipes "
        "along the walls, a colourful mosaic border around the straw floor."),
    **BREIT, referenzen=["@bruthaus/bruthaus-2"], seeds=[1, 2, 3]))
_add("nest", Bild("bruthaus/nest", "A wide, round dragon egg nest on the floor: a thick ring of woven straw and "
                  "twigs lined with soft hay, with a deep empty hollow in the middle. No eggs. Floor-standing.",
                  kamera="objekt", transparent=True, seeds=[1, 2, 3]))
_add("feuerbecken-mittel", Bild(
    "bruthaus/feuerbecken-mittel", "A wrought-iron fire basin on three short curved legs: a wide shallow iron bowl "
    "filled with glowing coals and a lively medium-sized fire with orange flames. Floor-standing.", kamera="objekt",
    transparent=True, seeds=[1, 2, 3]))
_add("feuerbecken-schwach", Bild(
    "bruthaus/feuerbecken-schwach", INHALT.format(
        was="fire basin", wie="but the fire is almost out: only dark red glowing embers and two or three tiny "
        "flames."), transparent=True, referenzen=["@bruthaus/feuerbecken-mittel"], seeds=[1, 2, 3]))
_add("feuerbecken-stark", Bild(
    "bruthaus/feuerbecken-stark", INHALT.format(
        was="fire basin", wie="but with a big roaring fire: tall bright yellow and orange flames twice as high, and "
        "a few sparks."), transparent=True, referenzen=["@bruthaus/feuerbecken-mittel"], seeds=[1, 2, 3]))
_add("ofen-mittel", Bild(
    "bruthaus/ofen-mittel", "A squat round hatchery stove of warm red bricks with green glazed tiles and brass "
    "bands, with a wide arched iron fire door standing open that shows a lively medium-sized fire inside, a short "
    "brass chimney pipe on top. Floor-standing.", kamera="objekt", transparent=True, seeds=[1, 2, 3]))
_add("ofen-schwach", Bild(
    "bruthaus/ofen-schwach", INHALT.format(
        was="stove", wie="but the fire behind the open door is almost out: only dark red glowing embers."),
    transparent=True, referenzen=["@bruthaus/ofen-mittel"], seeds=[1, 2, 3]))
_add("ofen-stark", Bild(
    "bruthaus/ofen-stark", INHALT.format(
        was="stove", wie="but with a roaring fire: bright yellow flames fill the open door and lick out of it, the "
        "bricks around the door glow."), transparent=True, referenzen=["@bruthaus/ofen-mittel"], seeds=[1, 2, 3],
   ))
_add("thermometer", Bild(
    "bruthaus/thermometer", "A large ornate brass wall thermometer for a hatchery: a tall narrow dark wooden board "
    "with brass corner ornaments, a long glass tube with a red liquid column reaching about half way up, small "
    "painted scale marks without numbers, a little brass flame emblem at the top.", kamera="wand", transparent=True,
    breite=768, hoehe=1152))

# ================================================================ Labor
_add("labor-innen-3", Bild(
    "labor/labor-3", AUSBAU_INNEN.format(
        ziel="a grand tower laboratory", leer="the same two workbenches, whose tabletops stay completely empty and "
        "clear, and the same empty wooden floor in front.",
        wie="Add a wooden gallery with a carved railing running along the upper part of the back wall, reached by "
        "a narrow wrought-iron spiral staircase at the far left edge, a large brass telescope pointing out of a "
        "high round window, a brass orrery hanging from the ceiling and stained glass in the upper window panes."),
    **BREIT, referenzen=["spike:labor-innen-2-s1"], seeds=[1, 2, 3]))
_add("blutprobenkasten", Bild(
    "labor/blutprobenkasten", "A blood sample case: an open wooden box with brass corners and a dark red velvet "
    "lining, holding a row of small glass vials with dark red liquid in a rack, a brass lancet and a small "
    "magnifying lens. The lid stands open at the back. Small tabletop device.", kamera="objekt", transparent=True,
    seeds=[1, 2, 3]))

# ================================================================ Kontor (innen)
_KONTOR_LEER = ("The desktop is completely empty and clear, the shelves of the trophy cabinet are empty, the felt "
                "board is empty.")
_add("kontor-innen-1", Bild(
    "kontor/kontor-1", "The interior of a cosy small study in a half-timbered house, the home office of a dragon "
    "breeder. In the middle stands a sturdy wooden writing desk facing the viewer. On the back wall from left to "
    "right: a large framed wall map of a fantasy country, a window with a view of green hills, a big paper wall "
    "calendar with a grid of days, and an empty green felt board for prize rosettes. At the left wall a tall "
    "wooden bookshelf with only a few books; at the right wall an open wooden trophy cabinet with three empty "
    "shelves and no glass doors. A heavy iron-bound wooden chest stands on the floor at the front left. Wooden "
    "floorboards and a small rug. " + _KONTOR_LEER, kamera="innen", **BREIT, seeds=[1, 2, 3]))
_add("kontor-innen-2", Bild(
    "kontor/kontor-2", AUSBAU_INNEN.format(
        ziel="a more prosperous study", leer="the same desk with a completely empty desktop, the same open trophy "
        "cabinet with empty shelves, the same chest, wall calendar, felt board and wall map.",
        wie="Add dark wooden wall panelling, more books in the bookshelf, a patterned rug, curtains at the window "
        "and a small brass chandelier."),
    **BREIT, referenzen=["@kontor/kontor-1"], seeds=[1, 2, 3]))
_add("kontor-innen-3", Bild(
    "kontor/kontor-3", AUSBAU_INNEN.format(
        ziel="a grand library study", leer="the same desk with a completely empty desktop, the same open trophy "
        "cabinet with empty shelves, the same chest, wall calendar, felt board and wall map.",
        wie="The bookshelf becomes a tall library wall full of books reaching up to the ceiling with a rolling "
        "ladder, a large globe stands beside it, a big ornate chandelier, rich red curtains."),
    **BREIT, referenzen=["@kontor/kontor-2"], seeds=[1, 2, 3]))
_add("post-mittel", Bild(
    "kontor/post-mittel", "A neat pile of about ten letters and envelopes with red wax seals, tied with a string, "
    "and one rolled parchment, lying flat on a desk. Small tabletop object.", kamera="objekt", transparent=True))
_add("post-wenig", Bild(
    "kontor/post-wenig", INHALT.format(was="letters", wie="but only two envelopes with red wax seals lie there, "
                                       "one on top of the other, no string, no parchment."),
    transparent=True, referenzen=["@kontor/post-mittel"], seeds=[1, 2, 3]))
_add("post-viel", Bild(
    "kontor/post-viel", INHALT.format(was="letters", wie="but now a tall, messy pile of about forty letters, "
                                      "envelopes, parcels and parchment rolls, twice as high."),
    transparent=True, referenzen=["@kontor/post-mittel"], seeds=[1, 2, 3]))
_add("pokal-gold", Bild("kontor/pokal-gold", "A shiny golden trophy cup with two curved handles on a small dark "
                        "wooden base, engraved with a dragon emblem. Small tabletop object.", kamera="objekt",
                        transparent=True))
_add("pokal-silber", Bild("kontor/pokal-silber", VARIANTE.format(
    was="trophy", wie="Make this trophy cup of shiny polished silver instead of gold."), transparent=True,
    referenzen=["@kontor/pokal-gold"], seeds=[1, 2, 3], form_halten=True))
_add("pokal-bronze", Bild("kontor/pokal-bronze", VARIANTE.format(
    was="trophy", wie="Make this trophy cup of warm brown bronze instead of gold."), transparent=True,
    referenzen=["@kontor/pokal-gold"], seeds=[1, 2, 3], form_halten=True))
_add("rosette-blau", Bild("kontor/rosette-blau", "A prize rosette: a round pleated royal-blue satin rosette with a "
                          "golden centre button and two blue ribbon tails hanging down.", kamera="wand",
                          transparent=True))
_add("rosette-rot", Bild("kontor/rosette-rot", VARIANTE.format(
    was="rosette", wie="Make this prize rosette red with a golden centre instead of blue."), transparent=True,
    referenzen=["@kontor/rosette-blau"], seeds=[1, 2, 3], form_halten=True))
_add("rosette-gelb", Bild("kontor/rosette-gelb", VARIANTE.format(
    was="rosette", wie="Make this prize rosette golden yellow with a white centre instead of blue."),
    transparent=True, referenzen=["@kontor/rosette-blau"], seeds=[1, 2, 3], form_halten=True))
_add("kalender", Bild("kontor/kalender", "A large paper wall calendar of a fantasy world hanging on a nail: a sheet "
                      "with a painted seasonal picture at the top and a grid of day squares below, a few days "
                      "crossed out, a small red ribbon marker.", kamera="wand", transparent=True, breite=896,
                      hoehe=1152))

# ================================================================ Stadt / Markt
_add("markt", Bild(
    "stadt/markt", "A wide panoramic view of the market square of a small medieval fantasy town on a sunny day. "
    "From left to right along the back of the large cobbled square: a dragon dealer's yard with a barn bearing a "
    "painted dragon sign, and in front of it a large, completely empty paddock enclosed by a sturdy wooden rail "
    "fence; a precision mechanic's shop with a big bay shop window whose display shelves are empty; a hiring hall "
    "for farmhands and servants with a covered porch and an empty wooden bench; a large wooden notice board with "
    "pinned papers and posters standing free on the square; and at the right a dignified stone guild hall of the "
    "dragon breeders' association with columns, a flag and a dragon coat of arms above the door. No people, no "
    "animals.", kamera="strasse", **PANORAMA, seeds=[1, 2, 3]))
# Seed 2 hat das schönste Schaufenster, aber Buchstabensalat über den Säulen des Verbandshauses
_add("markt-ohne-schrift", Bild(
    "stadt/markt", "Remove the lettering from the sign band above the columns of the guild hall, so that it is a "
    "plain carved stone band without any letters. Keep everything else in the image exactly unchanged.",
    **PANORAMA, referenzen=["markt-s2"], seeds=[1, 2], diff_max=12))

# ================================================================ Figuren (Figur + Porträt)
_FIGUR = {
    "jost": "A cheerful young stable boy of about sixteen in a fantasy world, freckles, messy straw-blond hair, a "
            "patched linen shirt with rolled-up sleeves, brown trousers, a leather work apron and boots, holding a "
            "wooden pitchfork upright beside him.",
    "rudi": "A young, eager talent scout for racing and show dragons, about twenty-five, slim, wearing a green "
            "waistcoat over a white shirt, a flat cap, a measuring tape around his neck, holding a small notebook "
            "and a pencil.",
    "marga": "An experienced talent scout woman in her fifties in a fantasy world, grey hair in a neat bun, sharp "
             "eyes, a long dark-blue coat with many pockets, a brass spyglass on her belt, holding a clipboard with "
             "notes.",
    "ammerland": "An elegant dragon show handler woman in her thirties, a fitted burgundy riding jacket with brass "
                 "buttons, white gloves, polished tall boots, hair in a neat braid, holding a slim presentation "
                 "cane.",
    "wendel": "A small, wiry flight jockey for racing dragons, about thirty, wearing a leather flying cap with "
              "goggles pushed up on the forehead, a quilted racing vest in red and yellow, leather gloves and riding "
              "boots, holding a short riding crop.",
    "drachenhaendler": "A stout, jovial dragon dealer in his fifties with a bushy brown beard, a wide-brimmed hat "
                       "with a feather, a long brown leather coat over a striped waistcoat, a coin purse on his "
                       "belt, holding a coiled leather lead rope.",
    "geraetehaendler": "A thin, elderly precision mechanic and instrument dealer, about sixty, with a magnifying "
                       "monocle on a leather headband, a leather work apron full of small tools over a grey "
                       "waistcoat and white shirt, holding a small brass instrument with dials.",
}
for _id, _text in _FIGUR.items():
    _add(_id, Bild(f"figuren/{_id}", _text, kamera="figur", transparent=True, **FIGUR, seeds=[1, 2]))
for _id in FIGUREN:
    _add(f"{_id}-portraet", Bild(f"figuren/{_id}-portraet", PORTRAET, transparent=True,
                                 referenzen=[f"@figuren/{_id}"], seeds=[1, 2], diff_max=999))

# ================================================================ Ergänzungen für die App (packages/app/src/raeume)
# Bruthaus im Aufbau der App-Platzhalter (Nahansicht, Weltmaßstab 1,5): die gerenderten Skizzen aus
# packages/app/src/raeume/bilder/platzhalter/bruthaus/ dienen als Blockout (roh/skizze-app-bruthaus-<stufe>.png).
_ZIELE_APP = {"bruthaus/app-bruthaus-1": "hintergrund", "bruthaus/app-bruthaus-2": "hintergrund",
              "bruthaus/app-bruthaus-3": "hintergrund"}
for _z, _a in _ZIELE_APP.items():
    ZIELE[_z] = (_a, 0)
_APP_BRUT = ("Turn this rough placeholder sketch into a detailed drawing with exactly the same layout, proportions and "
             "camera: the interior of {wie}. Keep every piece of furniture where the sketch puts it: a low empty wall "
             "shelf on the left wall, a wide shallow stone fire basin standing on the floor in front of the middle of "
             "the back wall with only a bed of dark glowing embers in it and no flames, a plain empty stretch of wall "
             "above and to the right of the basin, a sturdy wooden crate filled with clean straw at the front left, "
             "and a small wooden lectern at the front right with a closed leather-bound book lying on it. The floor is "
             "covered with clean golden straw and is completely empty: no nests, no eggs, no animals. Remove all text "
             "labels, the label box in the top left corner and all dashed outlines. " + _STIL_INNEN)
for _s, _wie in ((1, "a small, rustic wooden hatchery shed with walls of vertical rough timber planks and dark wooden "
                     "posts"),
                 (2, "a well-built hatchery with red brick walls, sturdy wooden posts and a beamed ceiling"),
                 (3, "a grand hatchery vault with walls of pale dressed stone and three round stone arches")):
    _add(f"app-bruthaus-{_s}", Bild(f"bruthaus/app-bruthaus-{_s}", _APP_BRUT.format(wie=_wie), **BREIT,
                                    referenzen=[f"skizze-app-bruthaus-{_s}"], seeds=[1, 2, 3], geaendert_min=0,
                                    diff_max=999))

# Figuren, die die App außerdem erwartet (PERSONAL_KANDIDATEN, Händlerin Rieke, Vermittlerin der Gesindebörse)
for _id, _text in {
    "ilka": "An experienced flight jockey woman of about thirty-five for racing dragons, slim and athletic, wearing a "
            "leather flying cap with brass goggles, a quilted racing vest in blue and white, leather gloves, riding "
            "breeches and tall boots, a confident smile.",
    "haendlerin": "A shrewd, cheerful dragon dealer woman in her fifties named Rieke, sturdy, with rosy cheeks and "
                  "grey-streaked red hair under a green felt hat with a feather, a long brown leather coat over a "
                  "striped dress, a coin purse at her belt, holding a coiled leather lead rope.",
    "vermittlerin": "A friendly, well-organised employment agent woman in her forties at a hiring hall, hair in a "
                    "neat bun, a dark-green dress with a white collar, small spectacles, holding a ledger and a quill.",
}.items():
    ZIELE[f"figuren/{_id}"] = ("sprite", 620)
    ZIELE[f"figuren/{_id}-portraet"] = ("sprite", 560)
    _add(_id, Bild(f"figuren/{_id}", _text, kamera="figur", transparent=True, **FIGUR, seeds=[1, 2]))
    _add(f"{_id}-portraet", Bild(f"figuren/{_id}-portraet", PORTRAET, transparent=True,
                                 referenzen=[f"@figuren/{_id}"], seeds=[1, 2], geaendert_min=0))

# Figuren ohne Vorlage im alten Stil (2026-11-16): neu im Papierstil gemalt (Stil-Satz `objekt` nach der Kamera), auf
# Papiergrund statt RGBA – figuren_freistellen.py stellt sie mit Grün frei (Stem „papier/<name>-s<seed>“). Richter und
# Richterin der Ringvorführung, Schießmeister Konrad (Coach Zielschießen), die Schreiberin des Verbands (nur Porträt).
_OHNE_SCHRIFT = " Nothing in the picture carries letters, numbers or writing."
for _id, _text in {
    "richter": "A dignified dragon show judge, a man of about sixty with grey side-whiskers and round brass-rimmed "
               "spectacles, a dark-green frock coat with a white cravat, a black top hat with a narrow red band, "
               "holding a small wooden writing board against his chest.",
    "richterin": "A dignified dragon show judge, a woman of about fifty-five with grey hair pinned up and round "
                 "brass-rimmed spectacles, a dark-green fitted riding coat with a white lace jabot, a small black top "
                 "hat with a narrow red band, holding a small wooden writing board against her chest.",
    "schiessmeister-konrad": "A sturdy target-shooting master for fire-breathing dragons, a man in his fifties with a "
                             "short grey beard and a weathered, calm face, a dark-green wool coat under a scorched "
                             "leather apron, thick leather gauntlets, a brass spyglass on his belt, holding a small "
                             "round wooden target board with painted rings under his arm.",
    "schreiberin": "A precise, kindly clerk of the dragon breeders' association, a woman in her sixties with grey "
                   "hair in a neat bun and half-moon spectacles on a chain, a dark slate-blue dress with a white "
                   "collar and black sleeve protectors, holding a thick closed ledger and a quill pen.",
}.items():
    ZIELE[f"figuren/{_id}"] = ("sprite", 700)
    _add(f"neu-{_id}", Bild(f"figuren/{_id}", _text + _OHNE_SCHRIFT, kamera="figur", **FIGUR, seeds=[3, 4, 5, 6]))
# Porträt der Schreiberin (App: portraets/verband) als Bearbeitung der gewählten Figur
# (auswahl.json: figuren/schreiberin)
ZIELE["portraets/verband"] = ("sprite", 600)
_add("neu-schreiberin-portraet", Bild("portraets/verband", PORTRAET.replace(" Only this person, isolated, nothing "
                                      "else.", " Only this person, isolated on the same plain paper, nothing else."),
                                      referenzen=["@figuren/schreiberin"], seeds=[3, 4, 5], geaendert_min=0,
                                      diff_max=999))
# Porträt des Schießmeisters (2026-11-16) als Bearbeitung der gelieferten Figur (das Rohbild der Figur liegt nicht
# mehr vor; die App-Fassung ist schon im Stil). Ohne Porträt zeigte das Personenfenster einen Ausschnitt der Figur.
ZIELE["portraets/schiessmeister-konrad"] = ("sprite", 600)
_add("neu-schiessmeister-konrad-portraet", Bild(
    "portraets/schiessmeister-konrad", PORTRAET.replace(" Only this person, isolated, nothing else.",
                                                        " Only this person, isolated on plain cream paper, nothing "
                                                        "else."),
    referenzen=["app:figuren/schiessmeister-konrad"], seeds=[3, 4, 5], geaendert_min=0, diff_max=999))

# Porträts der fünf Rivalen-Züchter (ADR 0027), App: portraets/zuechter-<rivale>. Keine Figur im Spiel;
# gemalt als Bearbeitung eines älteren, umgezeichneten Porträts als Stil- und Ausschnittvorbild (Wärme, runde
# Gesichter, Brustbild, Kopfgröße), nicht über eine neue Ganzfigur – die neuen Figuren wurden kühler. Freistellen
# und liefern mit figuren_freistellen.py (Stem „papier/zuechter-<rivale>-s<seed>“). Geliefert (2026-11-16): Ammerland
# s3, Glutgrund s7, Kaltfurt s5, Silberquell s5, Wolkenweid s3 – je mit dem Prompt, wie er hier steht.
_ZUECHTER_PORTRAET = (
    "Draw a completely different person as a new head-and-shoulders portrait, in exactly the same drawing technique "
    "as this portrait: the same warm brown ink lines, fine hatching and transparent watercolour washes, the same "
    "soft, rounded and warm way of drawing the face, the same framing from the middle of the chest upwards, the same "
    "size of the head in the picture, the same soft light from the upper left, on the same plain light background. "
    "Not the same person, not the same clothes: {wer} Facing the viewer and turned very slightly to the right, eyes "
    "looking at the viewer. Only this person, isolated, nothing else. Nothing in the picture carries letters, numbers "
    "or writing. " + VERWEIS)
_ZUECHTER = {
    # (Vorbild, Beschreibung) – Vorbild: ein älteres Porträt der App mit passendem Geschlecht und Alter
    "ammerland": ("portraets/haendlerin",
                  "A proud, aristocratic countess of about fifty, heiress of the oldest dragon stud in the land. A "
                  "slim, long, fine-boned face with high cheekbones and a straight nose, an upright, composed bearing "
                  "with the chin slightly raised so that she looks at the viewer a little from above, cool grey eyes "
                  "under calm, slightly raised eyebrows, thin lips closed in a faint, polite, reserved smile that "
                  "does not reach the eyes. Dark hair with silver streaks pinned up high in an elegant chignon, small "
                  "pearl earrings, a high-collared riding habit of muted dark plum wool with fine silver braid, a "
                  "white lace jabot and a small silver brooch in the shape of a tiny dragon at the throat."),
    "glutgrund": ("portraets/feinmechaniker",
                  "An old master dragon breeder of about seventy who has tended the hatching fires for fifty years, "
                  "built like an old arena master: very broad, heavy shoulders and a thick neck, a weathered, ruddy "
                  "face with deep lines and clean, unmarked skin, bushy white eyebrows, a bald crown with "
                  "short white hair at the sides and a short, thick white beard, a stern, steady, unsmiling gaze. A "
                  "heavy soot-darkened leather apron over a rust-red wool shirt with an open collar."),
    "kaltfurt": ("portraets/haendlerin",
                 "An ambitious young woman of about twenty-eight who races sky dragons, lean and sharp-featured, "
                 "keen, determined, appraising eyes looking straight at the viewer, one eyebrow a little raised, a "
                 "confident, challenging, tight-lipped smile, as if she were already counting her next win. "
                 "Ash-blonde hair pulled back tightly into a low knot, a few strands blown loose. An old-fashioned, "
                 "double-breasted riding coat of matte, heavy sky-blue wool with a high brown leather collar and "
                 "brown leather straps buckled across the chest, a white shirt, a pair of old brass flying goggles "
                 "hanging around her neck, no hat."),
    "silberquell": ("portraets/haendlerin",
                    "A learned woman doctor and dragon breeder of about fifty-five, a scholar who breeds by tables: "
                    "curious, attentive eyes behind small round spectacles, the head tilted a little as if about to "
                    "ask a question, a thoughtful half-smile, greying chestnut hair in a loose bun with a pencil "
                    "stuck through it, a mustard-ochre waistcoat over a white blouse with a narrow dark ribbon tie "
                    "and a dark brown tweed jacket, a small magnifying glass on a chain."),
    "wolkenweid": ("portraets/stallbursche",
                   "A cheerful, kind-hearted farmer of about forty-five who keeps dragons for the joy of it: a round, "
                   "sun-tanned face with rosy cheeks and a broad, warm smile with laughing, crinkled eyes, curly "
                   "sandy-brown hair and a short curly sandy beard, a battered wide straw hat pushed back on his head "
                   "with a few wildflowers tucked in the band, a loose linen shirt open at the collar with a red "
                   "neckerchief and a brown corduroy waistcoat."),
}

# Arenameister Bruno (Coach des Kampfs, ADR 0028; 2026-11-16): Figur neu wie Konrad, Porträt als Bearbeitung eines
# älteren Porträts wie die Züchter. Bewusst anders als Meister Glutgrund (alt, weißer Bart, rostrotes Hemd,
# Lederschurz) und Konrad (grüner Rock, Lederschurz, grauer Bart): um die vierzig, schwarzes Haar, ockerfarbene
# gepolsterte Weste, kein Schurz.
_ARENAMEISTER = ("a cheerful, powerfully built arena master of dragon sparring bouts, a man of about forty with very "
                 "broad shoulders, a thick neck and strong bare forearms, a round, ruddy, friendly face with a wide "
                 "confident grin, short curly black hair and a thick black moustache, no beard. He wears a sleeveless, "
                 "padded and quilted jerkin of ochre-yellow canvas laced at the front over an off-white linen shirt "
                 "with the sleeves rolled up to the elbows, a broad black leather belt from which hangs a bundle of "
                 "long cloth ribbons in red, blue and white, dark brown trousers and sturdy brown boots.")
ZIELE["figuren/arenameister-bruno"] = ("sprite", 700)
_add("neu-arenameister-bruno", Bild("figuren/arenameister-bruno", "A " + _ARENAMEISTER[2:] + " Standing upright, "
                                    "arms relaxed, his thumbs hooked into his belt." + _OHNE_SCHRIFT,
                                    kamera="figur", **FIGUR, seeds=[3, 4, 5, 6]))
# Porträt: nur Kopf und Schultern beschreiben – mit Gürtel, Hose und Stiefeln im Text (Seeds 3–6) malte das Modell ein
# Halbbild bis unter den Gürtel mit kleinem Kopf
ZIELE["portraets/arenameister-bruno"] = ("sprite", 600)
_add("arenameister-bruno-portraet", Bild("portraets/arenameister-bruno", _ZUECHTER_PORTRAET.format(
    wer="A cheerful, powerfully built arena master of dragon sparring bouts, a man of about forty with very broad "
        "shoulders and a thick neck, a round, ruddy, friendly face with a confident, warm smile, short curly black "
        "hair and a thick black moustache, no beard. A sleeveless, padded and quilted jerkin of ochre-yellow canvas "
        "laced at the front over an off-white linen shirt. The picture ends at the middle of his chest; the head is "
        "as large as in the original portrait."), breite=928, hoehe=1024,
    referenzen=["app:portraets/stallbursche"], seeds=[7, 8, 9, 10], geaendert_min=0, diff_max=999))
for _id, (_vorbild, _wer) in _ZUECHTER.items():
    ZIELE[f"portraets/zuechter-{_id}"] = ("sprite", 600)
    _add(f"zuechter-{_id}", Bild(f"portraets/zuechter-{_id}", _ZUECHTER_PORTRAET.format(wer=_wer), breite=928,
                                 hoehe=1024, referenzen=[f"app:{_vorbild}"], seeds=[3, 4], geaendert_min=0,
                                 diff_max=999))

# Requisiten der App: Strohlager (Notunterbringung im Stallgang), Pergament, Lebensbuch, Bilderrahmen, Rosetten in
# Silber und Bronze (Pokale der Plätze 2 und 3)
for _id, (_text, _kamera, _kante) in {
    "strohlager": ("A low, wide makeshift bed of loose golden straw heaped on the floor, with a folded rough woollen "
                   "blanket on it. Floor-standing.", "objekt", 360),
    "pergament": ("A sheet of old parchment with handwritten notes and a small sketch of a dragon, pinned to a wall "
                  "with a brass tack at the top, slightly curled corners.", "wand", 220),
    "lebensbuch": ("A thick old leather-bound book with brass corners and a dragon emblem embossed on the cover, "
                   "lying flat and closed, a red ribbon bookmark hanging out. Small object.", "objekt", 220),
    "bilderrahmen": ("An ornate empty gilded picture frame with carved scrollwork, the inside of the frame is "
                     "completely empty and transparent, nothing inside the frame.", "wand", 320),
}.items():
    ZIELE[f"requisiten/{_id}"] = ("sprite", _kante)
    _add(_id, Bild(f"requisiten/{_id}", _text, kamera=_kamera, transparent=True, seeds=[1, 2]))
for _farbe, _wie in (("silber", "shiny silver-grey satin with a silver centre"), ("bronze", "warm bronze-brown satin "
                                                                                             "with a bronze centre")):
    ZIELE[f"kontor/rosette-{_farbe}"] = ("sprite", 160)
    _add(f"rosette-{_farbe}", Bild(f"kontor/rosette-{_farbe}", VARIANTE.format(
        was="rosette", wie=f"Make this prize rosette {_wie} instead of blue."), transparent=True,
        referenzen=["@kontor/rosette-blau"], seeds=[1, 2], form_halten=True))

# Ausblick aus dem Kontorfenster je Jahreszeit (Sommer neu, die anderen als Bearbeitung – deckungsgleich)
ZIELE.update({f"kontor/ausblick-{j}": ("hintergrund-klein", 0) for j in ("fruehling", "sommer", "herbst", "winter")})
_add("ausblick-sommer", Bild("kontor/ausblick-sommer", "The view through a window onto a gentle green valley with a "
                             "meadow, a few trees and rolling hills under a blue summer sky with small clouds. Only the "
                             "landscape, no window frame, filling the whole image.", breite=768, hoehe=1024,
                             seeds=[1, 2], satz="aussen"))
for _j, _wie in (("fruehling", "early spring: fresh light-green grass and blossoming white and pink fruit trees"),
                 ("herbst", "autumn: golden and red foliage, yellowed grass, a hazy sky"),
                 ("winter", "deep winter: everything covered in snow, bare trees, a pale winter sky")):
    _add(f"ausblick-{_j}", Bild(f"kontor/ausblick-{_j}", f"Turn this landscape into {_wie}. Keep exactly the same "
                                "composition, hills and trees. " + VERWEIS, breite=768, hoehe=1024,
                                referenzen=["@kontor/ausblick-sommer"], seeds=[1, 2]))
# v2: „view through a window“ malte einen Fensterrahmen mit – nur die Landschaft. Auch v2 taugt nicht (das Modell
# setzte eine Figur hinein); verwendet wird stattdessen ein Ausschnitt der Übersicht je Jahreszeit (app_liefern.py),
# der ist von selbst deckungsgleich und passt zum Gestüt.
_add("ausblick-sommer-v2", Bild("kontor/ausblick-sommer", "A landscape filling the whole image edge to edge: a "
                                "gentle green valley with a meadow, a few round trees and rolling hills under a blue "
                                "summer sky with small white clouds. No window, no frame, no border, no buildings.",
                                breite=768, hoehe=1024, seeds=[1, 2], satz="aussen"))

# ================================================================ Nachbesserung nach dem Feedback (2026-11-07)
# Drachen sind die Hauptdarsteller: Ställe mit Boxen, in die der größte Drache passt (layout.py, Blockout-Skizzen
# skizze-stall-breit-<stufe>), der Händlerhof als Nahraum beim Drachenhändler, gemalte Wert-Requisiten (Aushänge,
# Schiefertafel, Flammen, Abreißkalender).
# Stil-Satz am Schluss der Skizzen-Bearbeitungen: Innenräume (Ställe) _STIL_INNEN, Außenräume (Händlerhof) _STIL_AUSSEN.
# „Vorbild“-Einträge nehmen als Bild 2 einen vorhandenen Raum für Materialien und Farben; im neuen Stil muss dieses
# Bild selbst schon umgezeichnet sein, sonst kehrt der alte Malstil zurück.
_SKIZZE = "Turn this rough blockout sketch into a detailed drawing with exactly the same layout and proportions: "
_SKIZZE_STIL = ("Image 1 is a rough blockout sketch of the layout, image 2 shows the stable whose materials, colours "
                "and details must be kept. Draw the stable of image 2 with exactly the layout and proportions of the "
                "sketch in image 1: ")
_STALL_LEER = "The stalls are completely empty: no animals, no troughs, no buckets, no people."
_STALL_BREIT = {
    1: ("a wide panoramic view of the interior of a simple wooden dragon stable. Along the back wall three very wide "
        "open-fronted stalls side by side, each much wider than high, separated by thick rough wooden posts with "
        "low wooden half-doors folded back against the posts; each stall has a back wall of rough horizontal wooden "
        "planks and clean golden straw on its floor. A heavy wooden beam runs above the stall openings, rough timber "
        "ceiling beams above. Whitewashed plaster walls with wooden wainscoting at the far left and right ends, a few "
        "hay bales at the right end. A wide aisle of packed earth in front."),
    2: ("a wide panoramic view of the interior of a well-kept half-timbered dragon stable. Along the back wall five "
        "very wide open-fronted stalls side by side, each much wider than high, separated by heavy oak posts, oak "
        "half-doors with brass fittings folded back against the posts, whitewashed plaster panels between dark "
        "timber beams above the stalls, a simple iron lantern hanging in the middle of each stall opening, dark "
        "plastered back walls inside the stalls and clean golden straw on their floors, a heavy oak beam above the "
        "openings, whitewashed timber-framed end walls at the far left and right, and a packed earth aisle with a "
        "few flagstones in front."),
    3: ("a wide panoramic view of the interior of a grand stone dragon stable hall. Along the back wall {n} very wide "
        "open-fronted stalls side by side under wide, flat stone arches, pale dressed stone pillars between them with "
        "blue banners with a golden emblem, polished oak half-doors with brass fittings folded back against the "
        "pillars, a brass lantern hanging at the top of each arch, dark stone back walls inside the stalls and clean "
        "golden straw on their floors, and a wide flagstone aisle in front."),
}
_STALL_VORBILD = {1: "spike:stall-innen-1-v2-s2", 2: "stall-2-fuenf-s1", 3: "stall-3-acht-skizze-s3"}
for _s, _text in _STALL_BREIT.items():
    _ziel = f"stall/stall-breit-{_s}"
    ZIELE[_ziel] = ("panorama", 0)
    _t = _text.format(n="eight")
    _groesse = {1: 3024, 2: 4656, 3: 7104}[_s]
    _add(f"stall-breit-{_s}", Bild(_ziel, _SKIZZE + _t + " " + _STALL_LEER + " " + _STIL_INNEN, breite=_groesse,
                                   hoehe=928, referenzen=[f"skizze-stall-breit-{_s}"], seeds=[1, 2], diff_max=999))
    _add(f"stall-breit-{_s}-vorbild", Bild(_ziel, _SKIZZE_STIL + _t + " " + _STALL_LEER + " " + _STIL_INNEN,
                                           breite=_groesse, hoehe=928,
                                           referenzen=[f"skizze-stall-breit-{_s}", _STALL_VORBILD[_s]], seeds=[1, 2],
                                           diff_max=999))
# Steinstall in zwei Hälften (je vier Boxen mit beiden Stirnwänden), zusammengesetzt am mittleren Pfeiler
ZIELE["stall/stall-breit-3-haelfte"] = ("panorama", 0)
_add("stall-breit-3-haelfte", Bild("stall/stall-breit-3-haelfte", _SKIZZE + _STALL_BREIT[3].format(n="four") + " " +
                                   _STALL_LEER + " " + _STIL_INNEN, breite=3840, hoehe=928,
                                   referenzen=["skizze-stall-breit-3-haelfte"], seeds=[1, 2, 3], diff_max=999))

ZIELE["haendlerhof/haendlerhof"] = ("panorama", 0)
_HOF_TEXT = ("the sales paddock of a dragon dealer at the edge of a small medieval market town on a sunny day, seen "
             "frontally like a theatre stage. On the left a big red wooden barn with a dark shingle roof and a carved "
             "wooden dragon sign above its wide open dark doorway; a sturdy wooden rail fence runs across the back of "
             "a wide sandy paddock with trampled straw; behind the fence a green meadow, leafy trees and a few "
             "half-timbered houses; a hay bale and a wooden water trough stand at the fence on the right. The sandy "
             "ground in front is wide, open and completely empty: no animals, no people. ")
_add("haendlerhof", Bild("haendlerhof/haendlerhof", _SKIZZE + _HOF_TEXT + _STIL_AUSSEN, breite=2560, hoehe=928,
                         referenzen=["skizze-haendlerhof"], seeds=[1, 2, 3], diff_max=999))
_add("haendlerhof-vorbild", Bild(
    "haendlerhof/haendlerhof", "Image 1 is a rough blockout sketch of the layout, image 2 shows the market square of "
    "the same town with the red barn of the dragon dealer on the left; keep the look of the barn. Draw with exactly the "
    "layout and proportions of the sketch in image 1: " + _HOF_TEXT + _STIL_AUSSEN,
    breite=2560, hoehe=928, referenzen=["skizze-haendlerhof", "markt-ohne-schrift-s1"], seeds=[1, 2], diff_max=999))

# Aushänge am Anschlagbrett (Text setzt die App in einer passenden Schrift auf die leere Fläche)
_KEIN_TEXT = " Absolutely no text, no letters, no numbers anywhere."
for _id, _text in {
    "aushang-schau": ("An old parchment tournament poster: a slightly curled sheet of yellowed paper fixed at the top "
                      "with two iron nails, at the top a woodcut illustration in black ink of a proud dragon standing "
                      "in profile inside a decorative frame, below it a large completely blank area of paper, at the "
                      "bottom a red wax seal with a short crimson ribbon."),
    "aushang-rennen": ("An old parchment race poster: a slightly curled sheet of yellowed paper fixed at the top with "
                       "two iron nails, at the top a woodcut illustration in black ink of a dragon flying over hills "
                       "with little flags, below it a large completely blank area of paper, at the bottom a dark blue "
                       "wax seal with a short blue ribbon."),
    "aushang-zettel": ("A small notice of torn cream-coloured paper with ragged edges, fixed at the top with one iron "
                       "nail, slightly crumpled, a small dark red wax seal at the bottom corner, the rest of the paper "
                       "completely blank."),
}.items():
    ZIELE[f"stadt/{_id}"] = ("sprite", 300)
    _add(_id, Bild(f"stadt/{_id}", _text + _KEIN_TEXT, kamera="wand", transparent=True, breite=768, hoehe=1024,
                   seeds=[1, 2, 3]))

# Schiefertafel im Stall (Wochenprogramm; die Kreideschrift setzt die App)
ZIELE["stall/schiefertafel"] = ("sprite", 320)
_add("schiefertafel", Bild("stall/schiefertafel", "A small school slate in a simple worn wooden frame, hanging from an "
                           "iron nail on a short string, the dark grey slate surface is completely clean and empty with "
                           "only faint chalk smudges, a stub of white chalk lies on the bottom edge of the frame."
                           + _KEIN_TEXT, kamera="wand", transparent=True, breite=1024, hoehe=896, seeds=[1, 2, 3]))

# Flammen für das Feuerbecken im Bruthaus: drei Stärken, je Seed ein Einzelbild für das Flackern
for _id, _wie in {
    "flammen-schwach": "a few small, low flickering flames, dark orange and red, barely rising",
    "flammen-mittel": "a lively cluster of orange and yellow flames of medium height",
    "flammen-stark": "a tall roaring cluster of bright yellow and orange flames with a few sparks",
}.items():
    ZIELE[f"bruthaus/{_id}"] = ("sprite", 380)
    _add(_id, Bild(f"bruthaus/{_id}", f"Only the flames of a fire, seen from the front: {_wie}, rising from a wide "
                   "flat base, with soft glowing edges. Isolated flames only: no wood, no logs, no coals, no bowl, "
                   "no ground, no smoke.", kamera="", transparent=True, breite=1024, hoehe=768, seeds=[1, 2, 3, 4]))

# Abreißkalender im Kontor (Woche und Jahr setzt die App auf das leere Blatt)
ZIELE["kontor/abreisskalender"] = ("sprite", 300)
_add("abreisskalender", Bild("kontor/abreisskalender", "A wall-mounted tear-off calendar: a small carved dark wooden "
                             "board with a little painted landscape vignette at the top and a thick pad of cream paper "
                             "sheets fixed below it with two brass clips, the top sheet is completely blank, a small "
                             "iron ring at the top for hanging." + _KEIN_TEXT, kamera="wand", transparent=True,
                             breite=768, hoehe=1024, seeds=[1, 2, 3]))

# Wert-Requisiten, die aus einem Rohbild abgeleitet werden (aufbereiten.NACHBEARBEITUNG): Thermometer mit leerer Röhre
# und mit voller Säule (deckungsgleich), weitere Einzelbilder der Flammen (Seeds desselben Eintrags)
_ziele("sprite", 600, "bruthaus/thermometer-leer", "bruthaus/thermometer-voll")
_ziele("sprite", 380, *(f"bruthaus/flammen-{s}-{n}" for s in ("schwach", "mittel", "stark") for n in (2, 3)))
# v2 des Steinstalls: offene Bögen ohne Türen (die Türen der ersten Fassung ragten weit in die Boxen)
ZIELE["stall/stall-breit-3-offen"] = ("panorama", 0)
_add("stall-breit-3-offen", Bild(
    "stall/stall-breit-3-offen", _SKIZZE + "a wide panoramic view of the interior of a grand stone dragon stable hall. "
    "Along the back wall four very wide open-fronted stalls side by side under wide, flat stone arches; the arches are "
    "completely open, without any doors or gates. Pale dressed stone pillars with a stone plinth stand between the "
    "stalls, each with a blue banner with a golden emblem, a brass lantern hangs at the top of each arch, dark stone "
    "back walls inside the stalls and clean golden straw on their floors, and a wide flagstone aisle in front. " +
    _STALL_LEER + " " + _STIL_INNEN, breite=3840, hoehe=928, referenzen=["skizze-stall-breit-3-offen"],
    seeds=[1, 2, 3, 4], diff_max=999))

# Anschlagbrett der Stadt leer malen (die App hängt gemalte Aushänge darauf): Bearbeitung eines Ausschnitts des Markts,
# der in app_liefern.py nur innerhalb der Brettfläche zurück in das Panorama gesetzt wird (FLICKEN)
ZIELE["stadt/brett-leer"] = ("ausschnitt", 0)
_add("stadt-brett-leer", Bild(
    "stadt/brett-leer", "Remove all the papers, notes and the small map from the wooden notice board, so that its "
    "panel is completely empty: plain weathered wooden planks. Keep everything else exactly the same: the frame, the "
    "posts and the background. " + VERWEIS, breite=1664, hoehe=928,
    referenzen=["ausschnitt:stadt/markt:1480,450,1880,675"], seeds=[1, 2, 3], geaendert_min=0.003, diff_max=40))

# Boxansicht im Bruthaus (Schlüpfling im Nest) und auf der Sonnenwiese (Ruheständler): Bearbeitung der Stall-Box, damit
# Wandbrett, Rückwand und Bodenfläche an denselben Stellen bleiben (die Anker von box-stall gelten weiter)
ZIELE["box/box-nest"] = ("hintergrund", 0)
ZIELE["box/box-wiese"] = ("hintergrund", 0)
_add("box-nest", Bild(
    "box/box-nest", "Turn this stable box into a cosy nook of a dragon hatchery: exactly the same composition, viewpoint "
    "and layout, the same small window, the same short shelf on the left wall and the same hay rack. The plank walls "
    "become warm red brick walls with dark timber posts, the floor is covered with thick soft golden straw and a few "
    "loose feathers, and a warm orange glow falls in from the left as from a fire just outside the picture. Completely "
    "empty: no nest, no eggs, no animals, no people. " + VERWEIS, **BREIT, referenzen=["@box/box-1"],
    seeds=[1, 2, 3]))
_add("box-wiese", Bild(
    "box/box-wiese", "Turn this stable box into an open wooden field shelter on a sunny meadow where old dragons rest: "
    "exactly the same composition, viewpoint and layout, the same plank back wall with the small window, the same short "
    "shelf on the left wall and the same hay rack, but the shelter is open to the front and the sides show the bright "
    "summer meadow outside, the floor is green grass with clover, daisies and a few wildflowers, a flat sun-warmed rock "
    "lies at the back right, and bright warm sunlight falls in. Completely empty: no animals, no people. " + VERWEIS,
    **BREIT, referenzen=["@box/box-1"], seeds=[1, 2, 3]))
# v2: Fassung 1 malte ein offenes Feuer auf das Stroh in der Ecke – nur warmes Licht, kein Feuer im Bild
_add("box-nest-v2", Bild(
    "box/box-nest", "Turn this stable box into a cosy nook of a dragon hatchery: exactly the same composition, viewpoint "
    "and layout, the same small window, the same short shelf on the left wall and the same hay rack. The plank walls "
    "become warm red brick walls with dark timber posts, the floor is covered with thick soft golden straw and a few "
    "loose feathers, and the whole room is bathed in a warm orange evening light. No fire, no flames, no lamps. "
    "Completely empty: no nest, no eggs, no animals, no people. " + VERWEIS, **BREIT,
    referenzen=["@box/box-1"], seeds=[1, 2, 3]))

# ================================================================ Stall von vorn und Drachenmaß (2026-11-08)
# Entscheidung 2026-11-08 (raumansichten.md): Boxen von vorn mit Halbtür, der Drache schaut mit Hals und Kopf über die
# Tür (Boxtür-Pose der Darstellung). Weltbild „Drachen größer als Menschen“: Türen hoch, Gang breit, Menschen ≈ 230 px.
# Geometrie: layout.STALL_FRONT, Blockout-Skizzen skizze-stall-front-<stufe> (skizzen.py); der bisherige Stall der
# Stufe ist das Stilvorbild (Holz, Fachwerk, Stein mit Bannern).
_FRONT_LEER = ("All half-doors are closed. The boxes are completely empty: no animals, no people, no troughs, no "
               "buckets, no signs, no name plates, no text.")
_STALL_FRONT = {
    1: ("a frontal view along the aisle of a simple wooden dragon stable. The front wall of three tall stable boxes runs "
        "parallel to the image plane: each box has a very tall doorway with a heavy rough wooden lintel beam above it "
        "and a sturdy wooden half-door (only the lower half of a Dutch door) made of vertical planks with a diagonal "
        "brace, black iron hinges and an iron bolt; above the half-door the doorway is open and shows the dark, empty, "
        "shadowy inside of the box. Thick rough timber posts stand between the doorways, the wall between them is made "
        "of rough vertical planks, rough timber ceiling beams above. Whitewashed plaster walls with wooden wainscoting "
        "at the far left and right ends, a few hay bales at the right end. A wide aisle of packed earth with some loose "
        "straw in front, seen slightly from above."),
    2: ("a frontal view along the aisle of a well-kept half-timbered dragon stable. The front wall of five tall stable "
        "boxes runs parallel to the image plane: each box has a very tall doorway framed by heavy dark oak posts and a "
        "dark oak lintel beam, and a solid oak half-door (only the lower half of a Dutch door) with a diagonal brace and "
        "brass fittings; above the half-door the doorway is open and shows the dark, empty, shadowy inside of the box. "
        "Whitewashed plaster panels between dark timber beams above the doorways, a simple iron lantern hangs on each "
        "post. Whitewashed timber-framed end walls with wooden wainscoting at the far left and right, and a wide packed "
        "earth aisle with a few flagstones in front, seen slightly from above."),
    3: ("a frontal view along the aisle of a grand stone dragon stable hall. The front wall of eight tall stable boxes "
        "runs parallel to the image plane: each box has a very tall round-arched doorway of pale dressed stone with a "
        "keystone, and a polished oak half-door (only the lower half of a Dutch door) with a diagonal brace and brass "
        "fittings; above the half-door the arch is open and shows the dark, empty, shadowy inside of the box. Stone "
        "pillars with a plinth stand between the arches, each with a narrow blue banner with a golden emblem and a "
        "brass lantern above it. Pale dressed stone end walls at the far left and right, and a wide flagstone aisle in "
        "front, seen slightly from above."),
}
_FRONT_VORBILD = {1: "@stall/stall-breit-1", 2: "@stall/stall-breit-2", 3: "stall-breit-3-offen-s3"}
_FRONT_GROESSE = {1: 1648, 2: 2576, 3: 3920}
for _s, _text in _STALL_FRONT.items():
    _ziel = f"stall/stall-front-{_s}"
    ZIELE[_ziel] = ("panorama", 0)
    _add(f"stall-front-{_s}", Bild(_ziel, _SKIZZE + _text + " " + _FRONT_LEER + " " + _STIL_INNEN,
                                   breite=_FRONT_GROESSE[_s], hoehe=928, referenzen=[f"skizze-stall-front-{_s}"],
                                   seeds=[1, 2], diff_max=999))
    _add(f"stall-front-{_s}-vorbild", Bild(_ziel, _SKIZZE_STIL + _text + " " + _FRONT_LEER + " " + _STIL_INNEN,
                                           breite=_FRONT_GROESSE[_s], hoehe=928,
                                           referenzen=[f"skizze-stall-front-{_s}", _FRONT_VORBILD[_s]], seeds=[1, 2],
                                           diff_max=999))

# Futtertrog, der außen an der Halbtür hängt (der fressende Drache senkt den Kopf hinein), je Futtersorte: Hammel neu,
# die übrigen als Bearbeitung (gleiche Form, anderer Inhalt)
_TUERTROG = ("A sturdy feed trough for a dragon that hangs on the outside of a stable half-door: a long box-shaped "
             "trough of dark oak planks bound with black iron bands, with two big black iron hooks rising from the top "
             "of its back side. ")
ZIELE.update({f"stall/tuertrog-{f}": ("sprite", 320) for f in ("leer", "hammel", "fisch", "kohle", "erz", "beeren")})
_add("tuertrog-hammel", Bild("stall/tuertrog-hammel", _TUERTROG + "The trough is filled with raw mutton legs and "
                             "chunks of red meat.", kamera="objekt", transparent=True, breite=1024, hoehe=704,
                             seeds=[1, 2, 3]))
for _f, _inhalt in {
    "leer": "now completely empty, showing the bare wooden inside",
    "fisch": "now filled with fresh silvery fish instead of meat",
    "kohle": "now filled with lumps of black coal and yellow sulphur crystals instead of meat",
    "erz": "now filled with chunks of raw ore and glittering coloured crystals instead of meat",
    "beeren": "now filled with heaps of red and blue berries and colourful flowers instead of meat",
}.items():
    _add(f"tuertrog-{_f}", Bild(f"stall/tuertrog-{_f}", INHALT.format(was="hanging wooden trough", wie=_inhalt + "."),
                                transparent=True, breite=1024, hoehe=704, referenzen=["@stall/tuertrog-hammel"],
                                seeds=[1, 2], form_halten=True))

# Namensschild an der Box (Name und Art setzt die App in Gravurschrift auf die leere Messingplatte) und Schild der
# Notunterbringung (Text in Druckschrift)
ZIELE["stall/namensschild"] = ("sprite", 360)
_add("namensschild", Bild("stall/namensschild", "A small blank name plate for a stable box: a wide polished brass "
                          "plate with a thin engraved border line, mounted on a slightly larger dark oak board with "
                          "rounded corners, fixed with four brass screws. The brass plate is completely blank."
                          + _KEIN_TEXT, kamera="wand", transparent=True, breite=1280, hoehe=448, seeds=[1, 2, 3]))
ZIELE["stall/warnschild"] = ("sprite", 360)
_add("warnschild", Bild("stall/warnschild", "A weathered wooden sign board with a thick red painted frame, hanging from "
                        "a short rope between two iron nails, the pale wooden panel inside the frame is completely "
                        "blank." + _KEIN_TEXT, kamera="wand", transparent=True, breite=1024, hoehe=640,
                        seeds=[1, 2, 3]))
ZIELE["kontor/rosette-gold"] = ("sprite", 160)
_add("rosette-gold", Bild("kontor/rosette-gold", VARIANTE.format(
    was="rosette", wie="Make this prize rosette shiny gold satin with a bright gold centre instead of blue."),
    transparent=True, referenzen=["@kontor/rosette-blau"], seeds=[1, 2, 3], form_halten=True))

# Händlerhof in Drachenmaß (2026-11-08, abgelöst durch haendlerhof-koppel-innen am 2026-11-13; das Export-Ziel
# haendlerhof/haendlerhof-drachenmass liefert app_liefern.py nicht mehr). Bleibt als Rezept der alten Rohbilder.
# Drachenscheune mit hohem Tor, Rieke ≈ 230 px (layout.HAENDLERHOF_DRACHENMASS); der bisherige Händlerhof ist das
# Stilvorbild.
_HOF_DRACHENMASS = ("the sales paddock of a dragon dealer at the edge of a small medieval market town on a sunny day, "
                    "seen frontally like a theatre stage. On the left the gable end of a huge red wooden dragon barn "
                    "that reaches beyond the top of the picture, with a very tall and wide open dark gateway big enough "
                    "for a dragon, framed by heavy timber, and a carved wooden dragon sign above the gateway; a sturdy "
                    "wooden rail fence runs across the back of a wide sandy paddock with trampled straw; behind the "
                    "fence a green meadow, leafy trees and two small distant half-timbered houses; a hay bale and a big "
                    "stone water trough stand at the fence on the right. The sandy ground in front is wide, open and "
                    "completely empty: no animals, no people. ")
ZIELE["haendlerhof/haendlerhof-drachenmass"] = ("panorama", 0)
_add("haendlerhof-drachenmass", Bild(
    "haendlerhof/haendlerhof-drachenmass", "Image 1 is a rough blockout sketch of the layout, image 2 shows the same "
    "paddock of the dragon dealer; keep the colours and the look of the barn, the fence and the trees. Draw with "
    "exactly the layout and proportions of the sketch in image 1: " + _HOF_DRACHENMASS + _STIL_AUSSEN,
    breite=2688, hoehe=928, referenzen=["skizze-haendlerhof-drachenmass", "@haendlerhof/haendlerhof"], seeds=[1, 2, 3],
    diff_max=999))
# v2 nur nach der Skizze: Mit dem bisherigen Händlerhof als Stilvorbild malte das Modell wieder die kleine Scheune
_add("haendlerhof-drachenmass-skizze", Bild(
    "haendlerhof/haendlerhof-drachenmass", _SKIZZE + _HOF_DRACHENMASS + "The barn is enormous: its gateway is about "
    "twice as tall as a man and as wide as a small house, the barn wall rises up to the top edge of the picture. "
    + _STIL_AUSSEN, breite=2688, hoehe=928, referenzen=["skizze-haendlerhof-drachenmass"], seeds=[1, 2, 3],
    diff_max=999))

# Händlerhof mit Koppel in Drachenmaß (Neuaufbau 2026-11-13, Arbeitspaket 4 der Papiertheater-Umsetzung): Gatter und
# Scheunentor höher als der größte Drache, Zaun ≈ 2,4 m, Heuhaufen und Tränke in Drachenmaß (layout.HAENDLERHOF_KOPPEL).
# Nur nach der Skizze. Keine Vergleiche mit Menschen im Prompt (Wörter ziehen Inhalte), kein Schild (Text).
_HOF_KOPPEL = ("the sales paddock of a dragon dealer at the edge of a small medieval market town on a sunny summer "
               "day, seen frontally like a theatre stage. Everything here is built for dragons, which are far bigger "
               "than people. On the left the gable end of a huge weathered wooden dragon barn of faded, pale red-brown "
               "vertical planks that rises beyond the top of the picture, with an enormous open dark gateway framed by "
               "heavy timber, almost as tall as the picture, a little straw on its threshold. A very tall, sturdy "
               "paddock fence of thick wooden posts and three heavy horizontal rails runs across the back of a wide "
               "sandy paddock with trampled straw. On the right the fence has a huge open gate: two very tall square "
               "timber gate posts joined high above by a heavy crossbeam near the top edge of the picture; one wide "
               "gate wing of rails with a diagonal brace stands open, folded back against the fence on the left of "
               "the gateway; a sandy track leads out through the gateway into the meadow. In front of the fence on the "
               "left stand a tall rounded haystack and a long, high, rectangular stone water trough. Behind the fence "
               "a green meadow and leafy trees. No signs, no lettering. The sandy ground in front is wide, open and "
               "completely empty: no animals, no people. ")
ZIELE["haendlerhof/haendlerhof-koppel"] = ("panorama", 0)
_add("haendlerhof-koppel", Bild(
    "haendlerhof/haendlerhof-koppel", _SKIZZE + _HOF_KOPPEL + _STIL_AUSSEN, breite=2688, hoehe=928,
    referenzen=["skizze-haendlerhof-koppel"], seeds=[3, 4, 5, 6, 7, 8, 9, 10], diff_max=999))
# v2: Die schwarze Toröffnung machte 13 % des Bilds dunkel (Helligkeit 160 statt ≈ 183 wie Box und umgezeichnete
# Außenbilder; ohne Tor 179–184). Jetzt sieht man durch das Tor ins leere Innere der Scheune im Halbschatten.
_HOF_KOPPEL_INNEN = _HOF_KOPPEL.replace(
    "a little straw on its threshold.",
    "a little straw on its threshold. Through the wide open gateway the empty inside of the barn is visible in soft, "
    "light shade: a back wall of vertical planks, a crossbeam, two wooden posts and straw on the floor, drawn in "
    "brown ink hatching with light washes, not black.")
assert _HOF_KOPPEL_INNEN != _HOF_KOPPEL
_add("haendlerhof-koppel-innen", Bild(
    "haendlerhof/haendlerhof-koppel", _SKIZZE + _HOF_KOPPEL_INNEN + _STIL_AUSSEN, breite=2688, hoehe=928,
    referenzen=["skizze-haendlerhof-koppel-innen"], seeds=[3, 4, 5, 6, 7, 8, 9, 10], diff_max=999))

# Händlerhof v2 (Sichtprüfung 2026-11-28): realistischer, lebendiger Maßstab passend zur Drachenhändlerin (244 px).
# Scheune mit sichtbarem Schiefer-Satteldach, Heubodenluke, kleiner Menschentür + Sprossenfenster + Stalllaterne neben
# dem Drachentor; hüft- bis brusthoher Koppelzaun (≈ 1,5 m), normaler Heuhaufen mit Gabel, hüfthohe Steintränke mit
# Holzeimer, offenes Koppelgatter ohne 5-m-Balken, malerische Bäume & ferne Fachwerkhäuser.
_HOF_KOPPEL_V2 = (
    "the lively, welcoming sales paddock of a dragon dealer at the edge of a medieval market town on a bright, warm "
    "summer morning, seen frontally like a charming storybook theatre backdrop. On the left stands a weathered, "
    "cozy red-ochre timber dragon barn with vertical faded red-brown wooden planks and a visible steep dark slate "
    "gable roof with wooden eaves and a small wooden hayloft shutter under the gable peak. In the barn wall is a wide "
    "open timber-framed dragon gateway with golden straw on the threshold; through the open gateway the empty inside "
    "of the barn is visible in warm soft shade with wooden plank walls, timber beams and straw on the floor, drawn "
    "in light brown ink hatching and soft washes, not dark. Directly to the right of the big gateway on the same barn "
    "wall is a small, narrow human-sized wooden side door with iron hinges, a hanging wrought-iron barn lantern beside "
    "it, and a small four-pane wooden window above the side door. Extending to the right from the barn across the back "
    "of the yard runs a sturdy chest-high wooden paddock fence of rough timber posts and three horizontal rails, with "
    "small tufts of grass and wildflowers along its base. In front of the fence near the barn stand a modest, "
    "waist-high pile of golden hay and a neatly tied straw bale with a wooden pitchfork leaning against it, and next "
    "to it a rustic waist-high carved stone water trough filled with clear pale-blue water and a small wooden bucket "
    "beside it. Further right the fence opens into a wide open paddock gate between two stout chamfered wooden gate "
    "posts (with no overhead beam), one wooden gate wing swung open against the fence, and a curving sandy track "
    "leading out across a sunny green meadow. Behind the fence stretch lush meadows, varied natural leafy oak and "
    "linden trees of irregular shapes and sizes, two small distant half-timbered town houses with red tiled roofs, "
    "and gentle green hills under a soft pale blue sky with wispy warm clouds. The wide sandy paddock ground in the "
    "foreground has warm ochre earth, soft sunlit texture, faint wheel ruts and a few scattered wisps of straw, and is "
    "completely empty and flat in front: strictly no dragons, no animals, no people, no signs, no text or lettering. "
)
_add("haendlerhof-koppel-v2", Bild(
    "haendlerhof/haendlerhof-koppel", _SKIZZE + _HOF_KOPPEL_V2 + _STIL_AUSSEN, breite=2688, hoehe=928,
    referenzen=["skizze-haendlerhof-koppel-v2"], seeds=[11, 12, 13, 14, 15, 16], diff_max=999))

# Trainingsplatz (ADR 0022, 2026-11-16): leeres Panorama im Freien in Menschenmaß nach der Skizze (layout.TRAININGSPLATZ);
# die Anlagen zeichnet insitu.py auf die gelieferte Wiese (Aufträge `tp-…`). Nichts darf auf der Wiese stehen, sonst
# stünde es unter einer Anlage. Ein Bild für alle Jahreszeiten wie Stadt und Händlerhof. Zielbreite 2800 (kante).
_TRAININGSPLATZ = ("a wide, open training ground for dragons on a meadow outside a stud farm on a sunny summer day, "
                   "seen frontally like a theatre stage. Across the back runs a simple, low wooden fence of posts and "
                   "two rails; behind it a strip of meadow, irregular groups of leafy trees of different sizes, a "
                   "small wooden tool shed with a shingled roof and soft green hills under a pale sky. On the far left, "
                   "in front of the fence, stands one big old linden tree. In front of the fence lies a wide, flat, completely empty meadow of short, trampled grass "
                   "with a few small wildflowers and some worn, sandy patches, with nothing standing on it. Along the "
                   "bottom edge runs a sandy path. No buildings, no equipment, no animals, no people, no signs, no "
                   "lettering. ")
ZIELE["trainingsplatz/trainingsplatz"] = ("panorama", 2800)
# v1 (gleichmäßige Baumreihe in der Skizze): sechs von sechs sauber, aber eintönig – eine Allee aus gleichen Kugeln
# hinter einem endlosen Zaun. v2: unregelmäßige Baumgruppen, Geräteschuppen, Linde links (außerhalb der Stellplätze).
_add("trainingsplatz-v2", Bild(
    "trainingsplatz/trainingsplatz", _SKIZZE + _TRAININGSPLATZ + _STIL_AUSSEN, breite=2896, hoehe=928,
    referenzen=["skizze-trainingsplatz"], seeds=[3, 4, 5, 6, 7, 8], diff_max=999))

# Bruthaus als Panorama mit Kinderstube (Neuaufbau 2026-11-13, Arbeitspaket 4; layout.BRUTHAUS_PANORAMA, Skizze
# skizze-bruthaus-panorama-<stufe>): links der Brutbereich, rechts hinter einem niedrigen Zaun die Kinderstube, je
# Stufe reicher eingerichtet. Innenraum: Stil-Satz der Papierbühne. Nester, Eier, Flammen, Thermometer und Schierlampe
# setzt die App; der Boden bleibt dort leer. Das Tor ist geschlossen und hell (keine schwarze Öffnung).
_BRUT_PANORAMA = (
    "a wide panoramic view of the interior of {raum}, seen frontally like a theatre stage, the floor covered with clean "
    "pale straw. On the left the hatching area: a low open wooden crate filled with straw at the front left, an empty "
    "small wooden shelf on the back wall, a raised round stone fire basin with dark coals and no flames in the middle "
    "at the back, an empty stretch of wall to the right of it, and a wooden standing lectern with a closed leather "
    "book at the front right of the hatching area. The middle of the floor is open and empty. A low wooden rail fence "
    "runs from the front to the back wall and separates the nursery pen on the right: a huge closed double door of "
    "wooden planks {tor} in the back wall, a climbing beam resting on two wooden trestles, a bed of straw against the "
    "back wall on the far right, a red ball lying on the straw floor and a warm lantern hanging from a beam{mehr}. "
    "Completely empty of animals: no animals, no eggs, no nests, no people, no flames, no signs, no lettering.")
_BRUT_STUFEN = {
    1: dict(raum="a simple wooden hatching shed with rough vertical plank walls and timber ceiling beams",
            tor="with diagonal braces", mehr=""),
    2: dict(raum="a well-kept hatching house with walls of warm red brick between heavy oak posts and timber ceiling "
                 "beams", tor="with diagonal braces",
            mehr=", a wooden ramp leading up to the climbing beam, a rope ring, a woollen blanket on the straw bed and "
                 "a few wooden blocks on the floor"),
    3: dict(raum="a grand hatching vault of pale dressed stone with shallow arched niches along the wall",
            tor="under a round stone arch",
            mehr=", a wooden ramp leading up to the climbing beam, a small wooden platform beside it, a rope ring, a "
                 "woollen blanket and two cushions on the straw bed, a woven rug on the floor, a few wooden blocks and "
                 "a second lantern on the far right"),
}
for _s, _w in _BRUT_STUFEN.items():
    ZIELE[f"bruthaus/bruthaus-panorama-{_s}"] = ("panorama", 0)
    _add(f"bruthaus-panorama-{_s}", Bild(
        f"bruthaus/bruthaus-panorama-{_s}", _SKIZZE + _BRUT_PANORAMA.format(**_w) + " " + _STIL_INNEN,
        breite=2992, hoehe=928, referenzen=[f"skizze-bruthaus-panorama-{_s}"], seeds=[3, 4, 5, 6, 7, 8], diff_max=999))
# v2 (Druckbild ohne Bühne): Mit dem Bühnen-Satz (_STIL_INNEN) malte das Modell den Neuaufbau als Papiermodell mit
# weißem Rand (s6, s7) und fast weiße Wände (Helligkeit 185–197). Wie Fassung c der Außenbilder: nur das Druckbild,
# Farben benannt – hier die eines Innenraums (keine Wiesen und kein Himmel, die ziehen Inhalte).
_STIL_INNEN_DRUCK = SATZ["aussen"].replace(
    "meadows in fresh light green, trees in soft greens, earth and paths in warm ochre, roofs, walls and wood in their "
    "natural colours, the sky a very pale blue wash",
    "wood in warm honey and walnut browns, brick in warm brick red, stone in warm grey and pale ochre, straw in pale "
    "golden yellow, iron in grey")
assert _STIL_INNEN_DRUCK != SATZ["aussen"]
for _s, _w in _BRUT_STUFEN.items():
    _add(f"bruthaus-druck-{_s}", Bild(
        f"bruthaus/bruthaus-panorama-{_s}", _SKIZZE + _BRUT_PANORAMA.format(**_w) + " " + _STIL_INNEN_DRUCK,
        breite=2992, hoehe=928, referenzen=[f"skizze-bruthaus-panorama-{_s}"], seeds=[3, 4, 5, 6, 7, 8], diff_max=999))
# v3 für Stufe 2 und 3: Wandfarbe nachgestimmt. Ziegel in „warm red“ gab Helligkeit 152–162 und Sättigung 108–130
# (Box ≈ 184 / 69), der helle Stein blieb ungetöntes Papierweiß (Helligkeit 202–207).
_BRUT_TON = {
    2: dict(_BRUT_STUFEN[2], raum="a well-kept hatching house with walls of pale, weathered, softly faded brick "
                                  "between heavy oak posts and timber ceiling beams"),
    3: dict(_BRUT_STUFEN[3], raum="a grand hatching vault of dressed stone in warm sandy ochre and light grey tones "
                                  "with shallow arched niches along the wall"),
}
_STIL_INNEN_TON = _STIL_INNEN_DRUCK.replace("brick in warm brick red", "brick in pale faded terracotta").replace(
    "stone in warm grey and pale ochre", "stone in warm sandy ochre and light grey")
for _s, _w in _BRUT_TON.items():
    _add(f"bruthaus-ton-{_s}", Bild(
        f"bruthaus/bruthaus-panorama-{_s}", _SKIZZE + _BRUT_PANORAMA.format(**_w) + " " + _STIL_INNEN_TON,
        breite=2992, hoehe=928, referenzen=[f"skizze-bruthaus-panorama-{_s}"], seeds=[3, 4, 5, 6, 7, 8], diff_max=999))

# Stadt, Abschnitt Drachenhändler in Drachenmaß (Teilneubau 2026-11-13; layout.STADT_HAENDLER): Die Skizze liegt über
# dem linken Teil (x 0–993) der umgezeichneten Stadt, damit der umgezeichnete Rest Stilvorbild ist; das Ergebnis wird
# ab x ≈ 700 weich in die umgezeichnete Stadt geblendet (Werkzeug: /tmp-freies Zusammensetzen in stadt_haendler.py).
ZIELE["stadt/haendler-abschnitt"] = ("ausschnitt", 0)
_STADT_HAENDLER = (
    "the left end of the market square of a small medieval town on a sunny summer day, seen frontally. On the left "
    "the gable end of a huge weathered dragon barn of faded, pale red-brown vertical planks with a dark shingle roof, "
    "its gable rising beyond the top of the picture, with an enormous open gateway framed by heavy timber; through "
    "the gateway the empty inside of the barn is visible in soft, light shade with straw on the floor, drawn in brown "
    "ink hatching with light washes, not black. In front of the barn a very tall, sturdy paddock fence of thick wooden "
    "posts and three heavy rails encloses a sandy paddock. On the right keep the half-timbered workshop with its shop "
    "window, the trees and the cobblestone square exactly as they are. No animals, no people, no signs, no lettering. ")
_add("stadt-haendler", Bild(
    "stadt/haendler-abschnitt", _SKIZZE + _STADT_HAENDLER + _STIL_AUSSEN, breite=1024, hoehe=928,
    referenzen=["skizze-stadt-haendler"], seeds=[3, 4, 5, 6, 7, 8], diff_max=999))

# Trophäenzimmer: Die Bilder nach ADR 0023 (ein Panorama je Stufe, Stufe 2 und 3 als Ausbau) sind mit ADR 0026 entfallen
# (eingemalte helle Stellen, feste Möbel, Truhe im Raum). Der Raum besteht jetzt aus Abschnitten je Stufe
# (layout.TROPHAEENZIMMER, Skizzen `trophaeenzimmer-<abschnitt>-<stufe>` in skizzen.py); was jedes Bild zeigen soll und
# was nicht, steht in der Bildliste in design/beobachtungen/raeume-und-bilder.md.
# Verfahren (abschnitte.py): je Stufe **ein** durchgehendes Panorama aller vier Abschnitte nach der Skizze
# `trophaeenzimmer-panorama-<stufe>` (3920 × 928 → 3800 × 900), an den Abschnittsgrenzen geschnitten – so passen
# Tapete, Licht und Körnung an jeder Naht, weil beide Seiten aus demselben Bild stammen. Druckbild ohne Bühne mit
# benannten Farben (wie das Bruthaus; der Bühnen-Satz malt Papiermodelle). Die Stufen werden prächtiger, bleiben aber
# derselbe Ort: gleicher Grundriss, gleiche Möbel an denselben Stellen.
_TZ_RAUM = (
    "a wide panoramic view of {raum}, seen frontally like a theatre stage, in warm golden candle light. {wand} "
    "Exactly where the sketch shows them, from left to right: a tall panelled door in a heavy moulded frame on the "
    "far left; a tall open display cabinet of dark polished walnut without doors, its back wall dark, {schrank} "
    "Its plain wooden shelf boards run across its whole width exactly at the heights of the sketch; a moulded cornice "
    "on top; all shelves completely empty; {podeste}; "
    "{leuchter}; a glass display case on a low wooden stand with four legs, inside it a gently sloping tray covered "
    "in deep blue velvet that rises from the front glass towards the back, completely empty; a long, low chest of "
    "drawers of dark wood with brass handles, its top completely empty; on the far right a wooden treasure chest "
    "with a domed lid and brass bands standing on the floor with its back against the wall panelling. "
    "The wall above the furniture is bare wallpaper everywhere: no pictures, no frames, no hooks, no lighter patches, "
    "no shelves on the wall. The left and right ends of the picture show only plain wallpaper, panelling and floor, "
    "evenly lit, without lamps, furniture or shadows. Everything is empty: no trophies, no cups, no objects, no "
    "candlesticks on furniture, no people, no animals, no signs, no lettering. ")
_TZ_STUFE = {
    1: dict(schrank="with only two open compartments above a closed plinth: a tall upper compartment and below it a lower one half as tall.",
            raum="a solemn, festive trophy hall in an old manor house",
            wand="The upper wall is covered with deep wine-red damask wallpaper with a small, even pattern, the lower "
                 "wall with walnut panelling under a gilded rail; at the top a dark ceiling beam with a gilded "
                 "moulding; a floor of honey-coloured wooden boards.",
            podeste="a single tall square pedestal of dark walnut with a gilded top edge, its top flat and empty",
            leuchter="a brass chandelier with candles hanging from the ceiling in the middle of each part of the room",
            farben="the wallpaper in a deep wine red, wood in warm walnut and honey browns, brass and gilding in warm "
                   "ochre-gold, the velvet in a deep blue"),
    2: dict(schrank="with three open compartments above a closed plinth: a tall upper compartment and below it two lower ones, each half as tall.",
            raum="a grand, festive trophy hall in a noble manor house",
            wand="The upper wall is covered with rich crimson damask wallpaper with a fine golden pattern, divided "
                 "by slender gilded pilasters; under the ceiling a gilded frieze of carved leaves; the lower wall with "
                 "walnut panelling under a gilded rail; a floor of honey-coloured wooden boards.",
            podeste="two tall square pedestals of dark walnut with gilded mouldings, their tops flat and empty",
            leuchter="a large brass chandelier with many candles in the middle of each part of the room",
            farben="the wallpaper in a rich deep crimson with golden patterns, wood in warm walnut and honey browns, "
                   "brass and gilding in warm ochre-gold, the velvet in a deep blue"),
    3: dict(schrank="reaching almost to the ceiling, with four open compartments above a closed plinth: a tall upper compartment and below it three lower ones, each half as tall.",
            raum="a magnificent royal trophy hall in a palace",
            wand="The upper wall is covered with very deep crimson-purple silk damask with a golden pattern, divided by "
                 "gilded pilasters with carved capitals; the ceiling is a coffered ceiling with gilded mouldings; "
                 "the lower wall with richly carved walnut panelling under a gilded rail; a floor of honey-coloured "
                 "wooden boards.",
            podeste="four tall pedestals of dark walnut on bases of pale veined marble with gilded mouldings, their "
                    "tops flat and empty",
            leuchter="a large crystal chandelier with many candles in the middle of each part of the room",
            farben="the wallpaper in a very deep crimson-purple with golden patterns, wood in warm walnut and honey "
                   "browns, marble in pale cream and grey, brass and gilding in warm ochre-gold, the velvet in a deep "
                   "blue"),
}
_STIL_TZ = SATZ["aussen"].replace(
    "meadows in fresh light green, trees in soft greens, earth and paths in warm ochre, roofs, walls and wood in their "
    "natural colours, the sky a very pale blue wash", "{farben}")
assert _STIL_TZ != SATZ["aussen"]
for _s, _w in _TZ_STUFE.items():
    ZIELE[f"trophaeenzimmer/panorama-{_s}"] = ("panorama", 3800)
    _add(f"tz-panorama-{_s}", Bild(
        f"trophaeenzimmer/panorama-{_s}", _SKIZZE + _TZ_RAUM.format(**_w) + _STIL_TZ.format(farben=_w["farben"]),
        breite=3920, hoehe=928, referenzen=[f"skizze-trophaeenzimmer-panorama-{_s}"], seeds=[3, 4, 5, 6],
        diff_max=999))
# v2: Mit der satten Skizze malte das Modell glatt und digital (Lack, Glanz, keine Schraffur) und setzte einen Schrank
# mit vier gleichen Fächern; jetzt mit der halb aufgehellten Skizze und der Zahl der Fächer im Text.
for _s, _w in _TZ_STUFE.items():
    _add(f"tz-panorama-v2-{_s}", Bild(
        f"trophaeenzimmer/panorama-{_s}", _SKIZZE + _TZ_RAUM.format(**_w) + _STIL_TZ.format(farben=_w["farben"]),
        breite=3920, hoehe=928, referenzen=[f"skizze-trophaeenzimmer-panorama-{_s}-licht"], seeds=[3, 4, 5, 6],
        diff_max=999))
# Wandkarte im Kontor (Fenster `karte`, 2026-11-16): alte Landkarte auf Pergament nach der Skizze (layout.KARTE, Lagen
# wie lib/karte.ts). Ohne Schrift – die App setzt die Namen der bekannten Ziele, von Gestüt und Stadt darüber.
_KARTE = (
    "an old hand-drawn map of a small region, seen from directly above with north at the top, drawn in brown ink with "
    "fine hatching and soft watercolour washes on aged, slightly stained parchment with a thin double border line. In "
    "the west the sea with gentle wave lines along a ragged coastline with a sandy bay; three small islands in the sea "
    "in the north-west, half hidden in drifting wisps of mist; in the middle west a forest of many small inked trees; "
    "in the north a small mountain lake among rocky mountains; in the north-east a long mountain ridge with snowy "
    "peaks and little clouds around them; in the east a round hill with a small ruined stone tower on it; in the "
    "middle a small farmstead with a few barns and fenced paddocks; south of it a small walled town with red roofs; a "
    "dotted road between them; a winding river from the mountain lake to the sea; fields and meadows drawn with small "
    "strokes; in the bottom right corner a compass rose. No lettering, no names, no labels, no numbers, no writing of "
    "any kind. ")
ZIELE["kontor/karte"] = ("deckend", 1200)
_add("karte", Bild("kontor/karte", _SKIZZE + _KARTE + _STIL_AUSSEN, breite=1216, hoehe=912,
                   referenzen=["skizze-karte"], seeds=[3, 4, 5, 6], diff_max=999))
# v2: In v1 malte das Modell zusätzliche Ruinen und Höfe (2 von 4 mit der Ruine am falschen Hügel), die Inseln meist
# ohne Nebel. Jedes Ziel genau einmal, alles Übrige ist leeres Land.
_KARTE_GENAU = (" Each place appears exactly once and only where the sketch shows it: one farmstead, one town, one hill "
                "with one ruined tower, one lake, one forest; the rest of the land is open meadow and fields without "
                "any other buildings, towers or hills. The islands are veiled in thick white mist. ")
_add("karte-v2", Bild("kontor/karte", _SKIZZE + _KARTE + _KARTE_GENAU + _STIL_AUSSEN, breite=1216, hoehe=912,
                      referenzen=["skizze-karte"], seeds=[3, 4, 5, 6], diff_max=999))

# Erinnerungen im Rahmen der Erinnerungswand (2026-11-16): je Art ein kleines Bild, deckend, im Seitenverhältnis des
# Innenmaßes (84 × 106). Bildnis und Moment zeichnet die App (Renderer), die Gedenktafel trägt den gezeichneten Flor.
# Der Außen-Satz zog mit seinen Landschaftsfarben in v1 Wiesen, Bäume und Häuser hinter jede Schleife und Urkunde; hier
# nur das Druckbild mit den Farben des Gegenstands.
_KEIN_TEXT = " No readable letters, numbers or words anywhere."
_STIL_BILDCHEN = SATZ["aussen"].replace(
    "meadows in fresh light green, trees in soft greens, earth and paths in warm ochre, roofs, walls and wood in their "
    "natural colours, the sky a very pale blue wash", "each thing in its own natural colours")
for _art, _inhalt in {
    "schleife": "a first-place prize rosette of pleated blue silk with a golden centre button and two long ribbon tails, "
                "pinned on a plain cream linen background, centred and filling most of the picture.",
    "zuchterfolg": "a certificate for a breeding success on cream parchment filling the whole picture: an ornate drawn "
                   "border, at the top a small coat of arms with a dragon, below it faint wavy lines like handwriting, "
                   "at the bottom a red wax seal with a short green ribbon.",
    "brief": "a handwritten letter on cream paper filling the whole picture, slightly creased from folding, covered with "
             "faint wavy lines like handwriting, and a broken red wax seal in the bottom corner.",
    "jahresbild": "a small picture of a stud farm in deep winter: deep white snow covers the ground, the roofs of the "
                  "wooden stables and the farmhouse, the fence and the fir trees; smoke rises from the chimneys, warm "
                  "light in the windows, a pale grey-blue winter sky; no green grass, no animals, no people.",
}.items():
    ZIELE[f"trophaeenzimmer/erinnerung-{_art}"] = ("deckend", 280)   # im Fenster bis 140 px breit
    _add(f"erinnerung-{_art}-v2", Bild(f"trophaeenzimmer/erinnerung-{_art}", _STIL_BILDCHEN + " " + _inhalt + _KEIN_TEXT,
                                       breite=768, hoehe=976, stil=False, seeds=[3, 4, 5, 6]))
# v3/v4 für Urkunde und Brief: In v2 malte das Modell Tiere und Menschen auf das Papier (der Stil-Satz „like a
# naturalist's study“); die Aufzählung „no animals, no people …“ in v3 zog sie erst recht an. v4 ohne beides.
for _art in ("zuchterfolg", "brief"):
    _add(f"erinnerung-{_art}-v4", Bild(
        f"trophaeenzimmer/erinnerung-{_art}", _STIL_BILDCHEN.replace(" like a naturalist's study", "") + " " +
        {"zuchterfolg": "an empty ornamental certificate on cream parchment filling the whole picture: an ornate drawn "
                        "border of curling lines, a tiny crest at the top, faint wavy lines like handwriting in the "
                        "middle and a red wax seal with a short green ribbon at the bottom.",
         "brief": "a sheet of cream letter paper filling the whole picture, slightly creased from folding, covered from "
                  "top to bottom with faint wavy lines like handwriting, and a broken red wax seal in the bottom "
                  "corner."}[_art] + _KEIN_TEXT, breite=768, hoehe=976, stil=False, seeds=[3, 4]))


# Kulisse der Laternen-Probe (`laterne-licht`, L2, 2026-12-07): verglaste Wachstube oben im Leuchtturm in der Dämmerung,
# 16:9, wird auf 1920 × 1080 geliefert. Die drei Laternen an Ketten zeichnet die App (`zielschiessen/laternen.ts`) in
# den freien Raum unter den Deckenbalken, der Drache steht links unten auf dem Boden. Kein Wort „Laterne/Lampe“ im
# Prompt, sonst malt das Modell sie mit. v1 im Bühnen-Satz, v2 im Satz der übrigen Proben-Kulissen (Feder und Aquarell
# ohne Papierbühne, die anderen Kulissen kommen von Nano Banana).
ZIELE["minispiele/kulisse-probe-laterne"] = ("deckend", 1920)
_LEUCHTTURM = (
    "the empty glazed watch room at the very top of an old stone lighthouse at dusk, seen from inside: the curved back "
    "wall is a row of tall window panes in slender dark iron frames, behind the glass the calm sea and a deep "
    "blue-violet evening sky with a last pale glow at the horizon and a few first stars; above, a low dark wooden "
    "ceiling with three heavy beams running from left to right and small iron hooks underneath; a worn wooden plank "
    "floor in the lower quarter of the picture. The lower left part of the floor is open and empty, the middle and the "
    "right part of the room below the beams are open empty air. Cool blue dusk light, no fire, no lamps, nothing hangs "
    "from the beams, no railing, no furniture, no people, no animals. Absolutely no text, no letters, no numbers.")
_add("kulisse-probe-laterne-v1", Bild("minispiele/kulisse-probe-laterne", _LEUCHTTURM, kamera="innen",
                                      breite=1536, hoehe=864, seeds=[1, 2, 3, 4]))
_STIL_KULISSE = (
    "A storybook illustration as a hand-coloured pen drawing: firm, lively line work in warm brown ink with fine "
    "parallel hatching in the shadows, washed over with transparent watercolour so that the ink lines show through "
    "everywhere, on cream paper; restrained washes, no opaque paint, no smooth digital shading. Wide frontal view, the "
    "camera at standing height. ")
_add("kulisse-probe-laterne-v2", Bild("minispiele/kulisse-probe-laterne", _STIL_KULISSE + _LEUCHTTURM[0].upper() +
                                      _LEUCHTTURM[1:], breite=1536, hoehe=864, stil=False, seeds=[1, 2, 3, 4]))


# Kulisse der Ranken-Probe in „Der Name im Moos“ (P3, Auftraggeber 2026-12-07): bereifte alte Eiche im Wald, 16:9, wird
# auf 1920 × 1080 geliefert. Die Dornenranken zeichnet die App (`zielschiessen/ranken.ts`, Vorhang `eiche`) vor die
# Stammhöhlung; deren Öffnung liegt deshalb dort, wo die Ziele stehen (Mitte bis rechts, vom oberen Viertel bis zum
# Boden), und bleibt leer und mittelhell, damit Ranken und Flammen davor lesbar sind. Kein „vine/thorn/bramble“ im
# Prompt außer verneint, sonst malt das Modell sie mit; ausdrücklich keine Tiere (Falle in README.md).
ZIELE["minispiele/kulisse-probe-eiche"] = ("deckend", 1920)
_EICHE = (
    "the foot of an enormous ancient oak in a quiet winter forest, seen from the front: the gnarled, frost-covered "
    "trunk fills the middle and the right part of the picture from the ground up beyond the top edge, its bark "
    "rimed white with hoarfrost and patched with soft green moss. In the trunk a huge tall hollow opens, a dark "
    "arched cavity that reaches from the left third of the picture almost to the right edge and from the upper "
    "quarter of the picture down to the mossy ground; inside the hollow the old wood is warm brown and dimly lit, "
    "deep inside a faint glimmer of tarnished green brass. Thick mossy roots spread over the frozen forest floor. The "
    "lower left part of the picture is open, empty mossy forest floor with frosted ferns, behind it pale misty "
    "tree trunks. Cold, soft winter morning light. The opening of the hollow is completely empty and free: nothing "
    "hangs in it, no vines, no branches, no curtain. No people, no animals, no birds, no deer, no owls. Absolutely no "
    "text, no letters, no numbers.")
_add("kulisse-probe-eiche-v1", Bild("minispiele/kulisse-probe-eiche", _STIL_KULISSE + _EICHE[0].upper() + _EICHE[1:],
                                    breite=1536, hoehe=864, stil=False, seeds=[1, 2, 3, 4, 5, 6]))
# v2: v1 malt die Höhlung schmal in die Bildmitte; die Ziele stehen aber von 40 bis 76 % der Breite.
_EICHE_BREIT = (
    "the foot of an enormous ancient oak in a quiet winter forest, seen from the front and close up: the gnarled, "
    "frost-covered trunk is gigantic, much wider than half of the picture, and stands right of the centre, filling "
    "the picture from a quarter of its width to the right edge and from the ground up beyond the top edge; its bark "
    "is rimed white with hoarfrost and patched with soft green moss. In the trunk gapes a gigantic wide hollow, a "
    "broad round-arched cave mouth that is wider than it is tall: it spans from one third of the picture width to "
    "near the right edge, from the upper fifth of the picture down to the mossy ground. Inside the hollow the old "
    "wood is warm amber brown, softly lit, not black; deep inside a faint glimmer of tarnished green brass. Thick "
    "mossy roots spread over the frozen forest floor. The left quarter of the picture is open, empty mossy forest "
    "floor with frosted ferns, behind it pale misty tree trunks. Cold, soft winter morning light. The opening of the "
    "hollow is completely empty and free: nothing hangs in it, no vines, no branches, no curtain. No people, no "
    "animals, no birds, no deer, no owls. Absolutely no text, no letters, no numbers.")
_add("kulisse-probe-eiche-v2", Bild("minispiele/kulisse-probe-eiche",
                                    _STIL_KULISSE + _EICHE_BREIT[0].upper() + _EICHE_BREIT[1:],
                                    breite=1536, hoehe=864, stil=False, seeds=[1, 2, 3, 4, 5, 6, 7, 8]))
_add("kulisse-probe-eiche-v3", Bild("minispiele/kulisse-probe-eiche", _STIL_KULISSE + (
    "A very close view of the foot of an enormous ancient oak in a quiet winter forest: the frost-covered, mossy trunk "
    "is so huge that it fills the whole picture from a fifth of its width to the right edge and beyond the top edge. "
    "Almost the whole visible trunk is one enormous dark cave mouth, a split in the old wood that opens like a wide low "
    "gate: the opening is about half as wide as the whole picture, with a gently rounded top in the upper fifth of the "
    "picture and its floor on the mossy ground, its left edge at one third and its right edge near the right edge of "
    "the picture. The rim of the opening is thick frosted bark with green moss. Inside, the hollow wood is warm amber "
    "brown and softly lit, not black; deep inside a faint glimmer of tarnished green brass. On the left, open empty "
    "mossy forest floor with frosted ferns and pale misty trunks behind. Cold soft winter morning light. The opening is "
    "completely empty: nothing hangs in it, no vines, no branches, no curtain. No people, no animals, no birds, no "
    "deer, no owls. Absolutely no text, no letters, no numbers."),
    breite=1536, hoehe=864, stil=False, seeds=[1, 2, 3, 4, 5, 6, 7, 8]))


# Die Kulissen der Schlucht-Proben je Ort (P2) sind seit P8 Parallax-Strecken in `boden_parallax.py`.
# Kampf-Kulisse der Gruft für das Finale gegen Grauschwinge (P4, Auftraggeber 2026-12-07): dämmrige, frostige
# Steinhalle statt der hellen, sonnigen Halle (Nano Banana, v1.0). 16:9, geliefert auf 1920 × 1080. Die Drachen stehen
# links und rechts auf dem Boden (unteres Fünftel, `BODEN_Y` in `kampf/zeichnen.ts`); Mitte und Boden bleiben ruhig und
# mittelhell, damit der helle Skelettdrache und dunkle eigene Drachen davor lesbar sind. Keine Knochen, Skelette oder
# Drachen im Prompt außer verneint (Grauschwinge zeichnet die App), ausdrücklich keine Tiere (Falle in README.md).
ZIELE["minispiele/kulisse-probe-gruft"] = ("deckend", 1920)
_GRUFT = (
    "the inside of an ancient, vaulted stone crypt hall deep under ruins, seen from the front: heavy round pillars and "
    "low ribbed vaults of grey stone left and right, in the back wall a dim arched passage. The stone is crusted with "
    "frost: white hoarfrost on the pillars and vault ribs, icicles hanging from the arches, thin rime on the walls. "
    "A single shaft of cold pale blue light falls from a narrow opening high in the vault down to the middle of the "
    "floor; on the side walls two old iron lanterns glow with a faint cold blue-white light. The wide floor of large "
    "worn flagstones is open, flat and completely empty across the whole lower third of the picture, lightly dusted "
    "with frost. The whole picture is dim and cold, in blue-grey and slate tones with soft deep shadows in the corners, "
    "but the middle and the floor stay clearly visible in a soft, cool half-light, not black. The hall is empty: no "
    "people, no animals, no dragons, no skeletons, no bones, no skulls, no statues, no coffins in the middle. "
    "Absolutely no text, no letters, no numbers.")
_add("kulisse-probe-gruft-v1", Bild("minispiele/kulisse-probe-gruft", _STIL_KULISSE + _GRUFT[0].upper() + _GRUFT[1:],
                                    breite=1536, hoehe=864, stil=False, seeds=[1, 2, 3, 4, 5, 6]))
# v2: v1 gerät fotografisch und fast schwarz (Stil-Satz geht unter „dim“ verloren); Zeichnung und Papier betont, Schatten
# als blaue Lasur statt Schwarz.
_GRUFT_ZEICHNUNG = (
    "the inside of an ancient vaulted stone crypt hall under ruins, drawn as a pen-and-ink illustration in a storybook: "
    "visible brown and grey ink lines and hatching everywhere, washed with transparent cold watercolour in pale blue, "
    "blue-grey and slate, the cream paper shimmering through in the lit parts. Heavy round pillars and low ribbed "
    "vaults left and right, in the back wall an arched passage in soft blue shadow. Frost crusts on the stone: white "
    "hoarfrost on pillars and vault ribs, small icicles hanging from the arches, rime on the walls. A shaft of pale "
    "cold blue light falls from a narrow opening high in the vault onto the middle of the floor; on the side pillars "
    "two old iron lanterns glow faintly blue-white. The wide floor of large worn flagstones is open, flat and empty "
    "across the whole lower third, dusted with frost. A cold twilight mood, but no black: the shadows are transparent "
    "blue washes, the middle and the floor stay light enough to read clearly. The hall is empty: no people, no "
    "animals, no dragons, no skeletons, no bones, no skulls, no statues, no coffins. Absolutely no text, no letters, "
    "no numbers.")
_add("kulisse-probe-gruft-v2", Bild("minispiele/kulisse-probe-gruft",
                                    _STIL_KULISSE + _GRUFT_ZEICHNUNG[0].upper() + _GRUFT_ZEICHNUNG[1:],
                                    breite=1536, hoehe=864, stil=False, seeds=[1, 2, 3, 4, 5, 6]))
# v3: v2 trifft den Zeichenstil, aber Stein und Boden sind warm sandfarben und hell wie bei Tag; die Lasur jetzt über
# das ganze Blatt kalt und dämmrig, ohne Sand- und Ockertöne, randfüllend ohne Papierrand.
_add("kulisse-probe-gruft-v3", Bild("minispiele/kulisse-probe-gruft", _STIL_KULISSE + (
    "The inside of an ancient vaulted stone crypt hall under ruins at dusk, a pen-and-ink illustration washed all over "
    "with cold, dusky watercolour: slate blue, blue-grey and steel grey everywhere, the grey stone of pillars and floor "
    "in cool grey, no sand, ochre or warm yellow tones anywhere. The colour reaches all four edges of the picture, no "
    "white paper border. Heavy round grey pillars and low ribbed vaults left and right, an arched passage in deep blue "
    "shadow in the back wall. Frost crusts on the stone: white hoarfrost on pillars and vault ribs, small icicles on "
    "the arches, rime on the walls, which glitter pale in the cold light. A soft shaft of pale blue moonlight falls "
    "from a narrow opening high in the vault onto the middle of the floor; two old iron lanterns on the side pillars "
    "glow faintly blue-white. The wide floor of large worn grey flagstones is open, flat and empty across the whole "
    "lower third, dusted with frost, in a soft cool half-light. Gloomy and cold, the corners in deep transparent blue "
    "shadow, but the middle of the floor readable. The hall is empty: no people, no animals, no dragons, no "
    "skeletons, no bones, no skulls, no statues, no coffins. Absolutely no text, no letters, no numbers."),
    breite=1536, hoehe=864, stil=False, seeds=[1, 2, 3, 4, 5, 6]))
