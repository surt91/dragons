"""Stil-Kandidaten für die Überarbeitung der Optik – als Daten.

Jeder Stil besteht aus Prompt-Bausteinen, die genauso zusammengesetzt werden wie in der Raum-Pipeline
(`werkzeuge/raeume/bausteine.py`: Stil-Satz + Darstellung/Kamera + Inhalt). Nach der Stilentscheidung ersetzt der
gewählte Stil den festen `STIL` der Raum-Pipeline und der Teile-Pipeline (`werkzeuge/teile/teile_generieren.py`):

    szene        Stil-Satz vor jedem Neu-Prompt für Räume, Landschaften und ganze Szenen; beim gewählten Stil
                 (Papierbühne) nur für Innenräume
    aussen       Stil-Satz ohne Bühne für Übersicht, Straße und Außenräume (nur das Druckbild, Farben benannt);
                 leer = `szene` gilt auch dort. Grund: Den Satz der Papierbühne zeichnet das Modell bei
                 Außenbildern wörtlich (Papierbogen mit Rand, verkleinerte Bühne, Kulissenschatten), siehe
                 prototypen/stilproben/raeume-umzeichnen/README.md
    objekt       Stil-Satz vor freigestellten Requisiten, Gebäuden und Figuren (ohne Blatt, Rand und Grund)
    teile        Stil-Satz für die Drachen-Teile (Graustufen, eingefärbt wird im Spiel)
    verweis      Schlusssatz für Bearbeitungen (Image Edit), dort steht kein Stil-Satz davor
    darstellung  je Bildart, wie der Stil sie zeigt (entspricht KAMERA in der Raum-Pipeline)
    drache       wie der Stil den Drachen in einer Szene behandelt (nur für Probebilder und Künstler-Porträts;
                 im Spiel entsteht der Drache aus den Teilen)
    nachbearbeitung  feste Nacharbeit je Bild (siehe nachbearbeitung.py), z. B. Raster und Palette

Konzepte, Begründungen und Folgen je Stil stehen in design/grafik/stil-kandidaten.md.
Englische Prompts, weil das Bildmodell (Qwen-Image 2.1) darauf am zuverlässigsten reagiert.
"""

from __future__ import annotations

from dataclasses import dataclass, field


@dataclass(frozen=True)
class Stil:
    kennung: str
    name: str
    kurz: str                                   # ein Satz für Galerie und Listen
    szene: str
    objekt: str
    teile: str
    verweis: str
    darstellung: dict[str, str] = field(default_factory=dict)   # uebersicht | innen | portraet | teil
    drache: str = ""
    nachbearbeitung: tuple[dict, ...] = ()      # jede Fassung erzeugt ein eigenes Probebild
    kandidat: bool = True                       # False = Vergleichsstil (Ist-Stand)
    aussen: str = ""                            # Satz ohne Bühne für Außenbilder; leer = wie `szene`
    # Farbangaben in `aussen` je Jahreszeit: „sommer“ ist der Wortlaut, der in `aussen` steht, die anderen ersetzen ihn
    aussen_farben: dict[str, str] = field(default_factory=dict)
    # Satz für Schaustücke als Einzelbild in hoher Auflösung (Pokale, Fundstücke; werkzeuge/raeume/schaustuecke.py):
    # wie `objekt`, aber ohne Papierbühne und Kulissen – `objekt` malte in einen Pokal ein Zimmer; leer = `objekt`
    schaustueck: str = ""

    def satz_aussen(self, zeit: str = "") -> str:
        """Satz für Außenbilder; mit `zeit` (fruehling, herbst, winter) die Farben der Jahreszeit statt der des
        Sommers – benannte Sommerfarben machten beim Umzeichnen aus dem Winterbild eine Sommerwiese."""
        satz = self.aussen or self.szene
        if zeit and zeit != "sommer" and zeit in self.aussen_farben and "sommer" in self.aussen_farben:
            satz = satz.replace(self.aussen_farben["sommer"], self.aussen_farben[zeit])
        return satz


# Gemeinsame Regeln für Drachen-Teile (wie in werkzeuge/teile/teile_generieren.py)
TEILE_REGEL = ("rendered entirely in neutral grayscale (shades of grey only, no colour at all), lit from the "
               "top-left. Strict side view.")


STILE: dict[str, Stil] = {}


def _add(stil: Stil) -> None:
    assert stil.kennung not in STILE, stil.kennung
    STILE[stil.kennung] = stil


# ================================================================ Ist-Stand (Vergleich)

_add(Stil(
    kennung="bilderbuch",
    name="Ist-Stand: gemaltes Bilderbuch",
    kurz="Der jetzige Stil der Raum-Pipeline, als Vergleich mit denselben Motiven.",
    szene=("Hand-painted 2D game art in a warm storybook illustration style with soft painterly shading and crisp "
           "detail, lit from the top-left by warm afternoon sunlight, rich but gentle colours, like a painted scene "
           "from a 1990s fantasy management game."),
    objekt=("Hand-painted 2D game art in a warm storybook illustration style with soft painterly shading and crisp "
            "detail, lit from the top-left, rich but gentle colours."),
    teile=("Game art asset, hand-painted 2D in a warm storybook illustration style with soft painterly shading and "
           "crisp detail, " + TEILE_REGEL),
    verweis="Same painting style and lighting.",
    darstellung={
        "uebersicht": ("Seen from an elevated three-quarter bird's-eye view, about 45 degrees from above, looking "
                       "straight ahead across the land, like the painted overview map of a 1990s building strategy "
                       "game."),
        "innen": ("Frontal view like a theatre stage: the back wall runs parallel to the image plane, the floor is "
                  "visible in the lower third of the image, the camera is slightly elevated and looks a little "
                  "downwards."),
        "portraet": ("Head-and-shoulders portrait, framed from the middle of the chest upwards, facing the viewer "
                     "and turned very slightly to the right, on a plain warm background."),
        "gebaeude": ("Seen from an elevated three-quarter bird's-eye view, about 45 degrees from above, with the "
                     "front facade facing the viewer, so that the roof and the front wall are both clearly "
                     "visible, like a building sprite of a 1990s building strategy game. Only this single "
                     "building, isolated, nothing else: no ground, no landscape, no trees, no people. Centered "
                     "with margin."),
    },
    kandidat=False,
))


# ================================================================ 1 – Voll in den 90ern

_add(Stil(
    kennung="vga",
    name="Voll in den 90ern: VGA-Pixelgrafik",
    kurz=("Gemalte Bilder wie für ein DOS-Spiel um 1993, auf ein grobes Raster und 256 Farben je Bild gebracht, mit "
          "Rasterung (Dithering)."),
    szene=("A background painting for an early 1990s fantasy PC game, painted by hand in opaque gouache: bold, "
           "simple, clearly readable shapes with firm dark contours, colourful and inviting with saturated warm "
           "colours, clear light and coloured shadows, every surface painted in a few clearly separated flat "
           "shading steps like cel shading, a little naive and cartoon-like, no fine texture, no soft glow, no "
           "blur, no photorealism. Lit from the top-left."),
    objekt=("A hand-painted game object for an early 1990s fantasy PC game, opaque gouache: bold, simple, clearly "
            "readable shapes with firm dark contours, saturated warm colours, every surface painted in a few "
            "clearly separated flat shading steps like cel shading, a little naive and cartoon-like, no fine "
            "texture, no soft glow, no photorealism. Lit from the top-left."),
    teile=("Game art asset for an early 1990s fantasy PC game, opaque gouache with bold simple shapes, firm dark "
           "contours and only a few clearly separated shading steps, no fine texture, " + TEILE_REGEL),
    verweis="Same bold 1990s gouache game-art style, colours and lighting.",
    darstellung={
        "uebersicht": ("Seen from an elevated three-quarter bird's-eye view, about 45 degrees from above, looking "
                       "straight ahead across the land, like the overview screen of a 1990s building strategy "
                       "game."),
        "innen": ("Frontal view like a theatre stage: the back wall runs parallel to the image plane, the floor is "
                  "visible in the lower third of the image, the camera is slightly elevated and looks a little "
                  "downwards, like a room screen of a 1990s adventure game."),
        "portraet": ("Head-and-shoulders portrait like the character portrait of a dialogue screen in a 1990s PC "
                     "game, framed from the middle of the chest upwards, facing the viewer and turned very "
                     "slightly to the right, strong simple light and shadow on the face, on a plain dark "
                     "blue-green background."),
        "gebaeude": ("Seen from an elevated three-quarter bird's-eye view, about 45 degrees from above, with the "
                     "front facade facing the viewer, so that the roof and the front wall are both clearly "
                     "visible, like a building sprite of a 1990s building strategy game. Only this single "
                     "building, isolated, nothing else: no ground, no landscape, no trees, no people. Centered "
                     "with margin."),
    },
    # Zwei Fassungen desselben Bilds: grob wie VGA (320 × 200) und feiner wie SVGA (640 × 480)
    nachbearbeitung=(
        {"art": "raster", "kennung": "vga", "name": "VGA · 400 × 225 · 256 Farben", "breite": 400, "farben": 256,
         "streuung": 20},
        {"art": "raster", "kennung": "svga", "name": "SVGA · 800 × 450 · 256 Farben", "breite": 800, "farben": 256,
         "streuung": 14},
    ),
))


# ================================================================ 2 – Pergament: Renaissance-Studienblatt

_add(Stil(
    kennung="studienblatt",
    name="Pergament: Renaissance-Studienblatt",
    kurz=("Federzeichnung in brauner Tinte mit Schraffur, Lavierung und Rötel auf gealtertem Pergament, wie die "
          "Studienblätter eines Naturforschers um 1500; Farbe tragen vor allem die Drachen, zarter auch Figuren "
          "und Gegenstände."),
    szene=("A Renaissance study sheet from around 1500 in the manner of Leonardo da Vinci's notebooks and Albrecht "
           "Duerer's pen drawings: a pure line drawing in warm brown ink on aged, cream-coloured parchment that "
           "fills the whole image. Everything is drawn with the pen: contours of varying weight, shadows only "
           "from fine parallel hatching and cross-hatching, a little pale sepia wash, a few accents in red chalk. "
           "The bare parchment stays visible everywhere between the strokes, nothing is painted in solid colour, "
           "and thin ruled construction and perspective lines are left visible. The parchment shows subtle "
           "stains and foxing. No modern rendering, no photo of a book."),
    objekt=("A Renaissance study drawing from around 1500 in the manner of Leonardo da Vinci's notebooks and Albrecht "
            "Duerer's pen drawings: a pure line drawing in warm brown ink, contours of varying weight, shadows "
            "only from fine parallel hatching and cross-hatching, a little pale sepia wash, a few accents in red "
            "chalk, nothing painted in solid colour."),
    teile=("Game art asset drawn like a Renaissance study from around 1500: pen and ink with fine parallel "
           "hatching and cross-hatching that follows the form, soft ink washes for the shadows, clear dark "
           "contours, " + TEILE_REGEL),
    verweis="Same Renaissance pen-and-ink drawing style on the same parchment.",
    darstellung={
        "uebersicht": ("Drawn as a bird's-eye view from high above, like a Renaissance topographical drawing of an "
                       "estate, the hills, trees and fields rendered with small hatched pen strokes."),
        "innen": ("Frontal view like a theatre stage, constructed in careful one-point perspective: the back wall "
                  "runs parallel to the image plane, the floor is visible in the lower third of the image."),
        "portraet": ("Head-and-shoulders portrait study, framed from the middle of the chest upwards, facing the "
                     "viewer and turned very slightly to the right: the face is finished in careful detail with "
                     "red chalk and brown ink, the hat, hair and clothes are sketched more loosely, the parchment "
                     "stays empty around the figure."),
        "gebaeude": ("Drawn from an elevated three-quarter bird's-eye view, about 45 degrees from above, with the "
                     "front facade facing the viewer, so that the roof and the front wall are both clearly "
                     "visible. Only this single building, isolated, nothing else: no ground, no landscape, no "
                     "trees, no people. Centered with margin."),
    },
    drache=("The dragon is the only fully coloured thing on the sheet: transparent watercolour washes are laid over "
            "its pen drawing so that the hatching still shows through, and every colour named in its description "
            "is clearly recognisable, with the wing membranes distinctly in their own colour. The room around it "
            "stays brown ink on bare parchment."),
))


# ================================================================ 3 – Pergament: mittelalterliche Buchmalerei

_add(Stil(
    kennung="buchmalerei",
    name="Pergament: mittelalterliche Buchmalerei",
    kurz=("Deckfarben und Blattgold auf Pergament wie in einem Bestiarium des 14. Jahrhunderts: flächig, mit "
          "kräftigen Konturen, ohne Zentralperspektive, mit Rankenwerk."),
    szene=("A miniature from an illuminated medieval manuscript of the early 14th century, in the manner of the "
           "Codex Manesse and of medieval bestiaries, filling the whole image: opaque tempera on vellum. "
           "Everything is flat: plain areas of strong colour (ultramarine blue, vermilion red, leaf green, ochre, "
           "rose) inside firm black outlines, details and folds drawn as lines, fine white line highlights, "
           "burnished gold leaf. No perspective, no depth, no cast shadows and no realistic light: figures, "
           "animals and objects are stylised with medieval naivety and arranged side by side on one plane. No "
           "modern rendering, no photo of a book."),
    objekt=("Painted like a figure in an illuminated medieval manuscript of the early 14th century, in the manner of "
            "the Codex Manesse and of medieval bestiaries: opaque tempera, plain flat areas of strong colour "
            "(ultramarine blue, vermilion red, leaf green, ochre, rose) inside firm black outlines, details drawn "
            "as lines, fine white line highlights, touches of gold leaf, stylised with medieval naivety, no "
            "realistic shading."),
    teile=("Game art asset drawn like a figure in an illuminated medieval manuscript: firm dark outlines, flat "
           "even tones with only fine line highlights and ornamental scale patterns, no soft shading, "
           + TEILE_REGEL),
    verweis="Same medieval manuscript illumination style with flat colours, dark outlines and gold leaf.",
    darstellung={
        "uebersicht": ("Shown like a medieval map or calendar page: the land is tilted flat towards the viewer, "
                       "every building is drawn small in simple frontal elevation and stands on its own little "
                       "patch of ground, the trees are stylised round shapes, the paths are plain bands, and a "
                       "strip of patterned gold sky closes the picture at the top."),
        "innen": ("The room is only suggested by a flat architectural frame seen exactly from the front: slender "
                  "columns at the sides carry a wide arch with small turrets and a tiled roof; instead of a back "
                  "wall there is a flat red-and-gold diaper pattern, and the floor is a narrow plain band at the "
                  "bottom. The things in the room are not arranged in space: they stand side by side on the floor "
                  "band or hang flat on the patterned background."),
        "portraet": ("Half-length figure in a round medallion, framed from the middle of the chest upwards, "
                     "turned in three-quarter view, with a burnished gold-leaf background inside the medallion "
                     "and a border of vine scrolls with ivy leaves around it, on bare vellum."),
        "gebaeude": ("Drawn in simple frontal elevation like a building on a medieval map, seen very slightly from "
                     "above so that the roof is visible, flat and without perspective. Only this single building, "
                     "isolated, nothing else: no ground, no landscape, no trees, no people. Centered with margin."),
    },
    drache=("The dragon is painted flat like a heraldic beast in a bestiary: plain colour areas inside a firm black "
            "outline, its scales drawn as an ornamental pattern of small arcs, without modelling or shading."),
))


# ================================================================ 4 – Zusatzvorschlag: kolorierter Kupferstich

_add(Stil(
    kennung="kupferstich",
    name="Alte Bücher: kolorierter Kupferstich",
    kurz=("Feine Kupferstich-Linien mit dichter Schraffur, von Hand zart aquarelliert, wie die Tafeln eines "
          "Naturkundewerks des 18. Jahrhunderts."),
    szene=("A hand-coloured copperplate engraving of the 18th century, in the manner of the plates of Diderot's "
           "Encyclopedie and of old natural history books, filling the whole image: every form is built from "
           "precise, fine black engraved lines, and all shading consists of dense parallel hatching and "
           "cross-hatching without any smooth gradients. Afterwards the print was coloured by hand with thin, "
           "transparent watercolour washes in muted natural tones, so the black line work shows through "
           "everywhere. Printed on slightly yellowed laid paper. Clear, orderly, encyclopaedic. No modern "
           "rendering, no photo of a book."),
    objekt=("A hand-coloured copperplate engraving of the 18th century, in the manner of the plates of Diderot's "
            "Encyclopedie and of old natural history books: every form is built from precise, fine black engraved "
            "lines, all shading consists of dense parallel hatching and cross-hatching without smooth gradients, "
            "coloured by hand with thin, transparent watercolour washes in muted natural tones, so the black line "
            "work shows through everywhere."),
    teile=("Game art asset drawn like a copperplate engraving from an 18th-century natural history book: precise "
           "fine engraved lines, shading built from dense parallel hatching and cross-hatching that follows the "
           "form, clear contours, " + TEILE_REGEL),
    verweis="Same hand-coloured copperplate engraving style with fine hatching.",
    darstellung={
        "uebersicht": ("Engraved as a bird's-eye view from high above, like the plates in old topographical books "
                       "showing a country estate with its grounds."),
        "innen": ("Frontal view like a theatre stage, like an instructional plate of an old encyclopaedia showing "
                  "a workshop interior: the back wall runs parallel to the image plane, the floor is visible in "
                  "the lower third of the image."),
        "portraet": ("Engraved head-and-shoulders portrait, framed from the middle of the chest upwards, facing "
                     "the viewer and turned very slightly to the right, in front of a background of fine "
                     "horizontal engraved lines."),
        "gebaeude": ("Engraved from an elevated three-quarter bird's-eye view, about 45 degrees from above, with "
                     "the front facade facing the viewer, so that the roof and the front wall are both clearly "
                     "visible. Only this single building, isolated, nothing else: no ground, no landscape, no "
                     "trees, no people. Centered with margin."),
    },
    drache=("The dragon is the most carefully hand-coloured part of the plate, its colours clear and luminous "
            "against the muted surroundings."),
))


# ================================================================ Weitere Vorschläge (zweite Runde, 2026-11-11)
# Gemeinsamer Gedanke: Stile, bei denen flache, zusammengesetzte Teile kein Mangel sind, sondern zum Stil gehören.

_FREI = ("Only this single building, isolated, nothing else: no ground, no landscape, no trees, no people. Centered "
         "with margin.")
_VOGELSCHAU_GEBAEUDE = ("from an elevated three-quarter bird's-eye view, about 45 degrees from above, with the front "
                        "facade facing the viewer, so that the roof and the front wall are both clearly visible. ")

# ---------------------------------------------------------------- 5 – Papiertheater

_add(Stil(
    kennung="papiertheater",
    name="Papiertheater: Kulissen und Gliederfiguren aus Papier",
    kurz=("Jede Ansicht ist die Bühne eines Papiertheaters des 19. Jahrhunderts: flache, handkolorierte "
          "Papierkulissen hintereinander, Figuren als Ausschneidebogen, der Drache als Gliederfigur mit "
          "Musterklammern."),
    szene=("A 19th-century paper toy theatre seen exactly from the front, in sharp focus and soft even light, "
           "filling the whole image: the whole world is built from flat sheets of printed, hand-coloured paper. "
           "The scenery consists of flat paper cut-outs standing upright one behind another like stage wings, "
           "each with a thin white cut edge and a soft drop shadow on the layer behind it. The sheets are printed "
           "like old hand-coloured lithographs: fine black outlines, light hatching, flat watercolour tints in "
           "warm, slightly faded colours, visible paper grain. Nothing is modelled in three dimensions; depth "
           "comes only from the overlapping paper layers. No modern rendering."),
    objekt=("A flat paper cut-out from a 19th-century paper toy theatre sheet: printed like an old hand-coloured "
            "lithograph with fine black outlines, light hatching and flat watercolour tints in warm, slightly "
            "faded colours, visible paper grain, cut out with scissors leaving a thin white paper edge all "
            "around. Completely flat, no three-dimensional modelling."),
    teile=("Game art asset drawn like a part of a jointed paper puppet from a 19th-century toy theatre sheet: "
           "fine black printed outlines, light hatching, flat even tones, visible paper grain, a thin white cut "
           "edge all around, completely flat, " + TEILE_REGEL),
    verweis="Same paper toy theatre look: flat hand-coloured paper cut-outs with white cut edges and soft shadows.",
    darstellung={
        "uebersicht": ("The landscape is built like the spread of an old pop-up book seen from an elevated angle: "
                       "flat paper cut-out hills, trees and buildings stand upright in rows one behind another on "
                       "a flat paper ground, each casting a small soft shadow."),
        "innen": ("Frontal view of the paper stage: a printed paper backdrop at the back, flat paper side wings "
                  "at the left and right, a paper floor in the lower third of the image, and every thing in the "
                  "room is its own flat paper cut-out standing upright on the floor."),
        "portraet": ("Head-and-shoulders portrait from a toy theatre character sheet, framed from the middle of "
                     "the chest upwards, facing the viewer and turned very slightly to the right, cut out with a "
                     "thin white paper edge and lying on a plain sheet of grey-brown cardboard."),
        "gebaeude": ("A flat paper cut-out of the building, seen from the front in simple elevation and very "
                     "slightly from above so that the roof is visible. " + _FREI),
    },
    drache=("The dragon is a jointed paper puppet: flat, printed paper parts, hand-coloured in exactly its described "
            "colours, with thin white cut edges, joined at the neck, the shoulders, the hips, the wing roots and "
            "along the tail with small round brass paper fasteners."),
))


# ---------------------------------------------------------------- 6 – Zeichentrick-Folie

_add(Stil(
    kennung="zeichentrick",
    name="Voll in den 90ern: Zeichentrick-Folie",
    kurz=("Wie ein handgezeichneter Trickfilm der frühen 90er: gemalte Gouache-Hintergründe, darauf Drachen, "
          "Figuren und Gegenstände als Folien mit Tuschekontur, Farbflächen und genau einem Schattenton."),
    szene=("A frame from a classic hand-drawn animated fantasy film of the early 1990s, filling the whole image: "
           "the background is painted in gouache with soft, rich colours and simple shapes, while all characters, "
           "animals and movable objects are traditional animation cels lying on top of it: clean, even ink "
           "outlines, flat colour fills and exactly one flat darker tone for the shadows, no gradients and no "
           "texture on them. Clear, warm and friendly, with appealing simple shapes. No 3D rendering, no "
           "photorealism."),
    objekt=("A traditional animation cel from a classic hand-drawn animated fantasy film of the early 1990s: clean, "
            "even ink outlines, flat colour fills and exactly one flat darker tone for the shadows, no gradients, "
            "no texture, appealing simple shapes. No 3D rendering."),
    teile=("Game art asset drawn like a traditional animation cel: clean, even dark outlines, flat tones with "
           "exactly one flat darker tone for the shadows, no gradients, no texture, appealing simple shapes, "
           + TEILE_REGEL),
    verweis="Same hand-drawn animation look: painted gouache background, flat cels with clean ink outlines.",
    darstellung={
        "uebersicht": ("Seen from an elevated three-quarter bird's-eye view, about 45 degrees from above, looking "
                       "straight ahead across the land, like an establishing shot painted for an animated film."),
        "innen": ("Frontal view like a theatre stage: the back wall runs parallel to the image plane, the floor is "
                  "visible in the lower third of the image, the camera is slightly elevated and looks a little "
                  "downwards."),
        "portraet": ("Head-and-shoulders portrait, framed from the middle of the chest upwards, facing the viewer "
                     "and turned very slightly to the right, drawn as an animation cel in front of a plain, softly "
                     "painted background."),
        "gebaeude": ("Seen " + _VOGELSCHAU_GEBAEUDE + _FREI),
    },
    drache=("The dragon is an animation cel: clean ink outlines, flat colours, one flat shadow tone and large "
            "expressive eyes."),
))


# ---------------------------------------------------------------- 7 – Farbholzschnitt um 1900

_add(Stil(
    kennung="farbholzschnitt",
    name="Farbholzschnitt um 1900",
    kurz=("Kräftige schwarze Konturen und wenige flache Druckfarben wie ein Farbholzschnitt des Jugendstils, mit "
          "sichtbarer Holzmaserung und leichtem Passerversatz."),
    szene=("A colour woodcut print from around 1900 in the manner of Jugendstil and Arts and Crafts printmaking, "
           "filling the whole image: bold, flowing black outlines cut in wood, large flat areas of colour printed "
           "from only five or six blocks in a harmonious limited palette (warm ochre, brick red, sage green, deep "
           "teal, cream and black), slight misregistration between the colours, visible wood grain and paper "
           "texture in the printed areas. Stylised, decorative and simplified, no gradients, no fine detail, no "
           "modern rendering."),
    objekt=("A colour woodcut print from around 1900 in the manner of Jugendstil and Arts and Crafts printmaking: "
            "bold, flowing black outlines cut in wood, flat areas of colour from only a few printing blocks in a "
            "limited palette (warm ochre, brick red, sage green, deep teal, cream and black), visible wood grain, "
            "stylised and simplified, no gradients, no fine detail."),
    teile=("Game art asset drawn like a woodcut print from around 1900: bold black outlines cut in wood, flat even "
           "tones, the shadows as a few simple cut lines, visible wood grain, stylised and simplified, "
           + TEILE_REGEL),
    verweis="Same colour woodcut look: bold black outlines, a few flat printed colours, visible wood grain.",
    darstellung={
        "uebersicht": ("Shown as a bird's-eye view from high above, simplified into flat decorative shapes like a "
                       "printed poster map."),
        "innen": ("Frontal view like a theatre stage: the back wall runs parallel to the image plane, the floor is "
                  "visible in the lower third of the image."),
        "portraet": ("Head-and-shoulders portrait, framed from the middle of the chest upwards, facing the viewer "
                     "and turned very slightly to the right, in front of a plain flat printed background."),
        "gebaeude": ("Seen " + _VOGELSCHAU_GEBAEUDE + _FREI),
    },
    drache=("The dragon is printed from its own extra colour blocks in exactly its described colours, flat and "
            "clear, with a bold black outline and its scales as a simple cut pattern."),
))


# ---------------------------------------------------------------- 8 – Feldskizzenbuch

_add(Stil(
    kennung="feldskizze",
    name="Feldskizzenbuch: Bleistift und Aquarell",
    kurz=("Lockere Bleistiftzeichnung mit leuchtenden Aquarell-Lasuren wie im Reisetagebuch eines Naturforschers "
          "des 19. Jahrhunderts; das Papier bleibt für die Lichter frei."),
    szene=("A page from the field sketchbook of a 19th-century naturalist, filling the whole image: a loose, "
           "confident pencil drawing coloured with luminous, transparent watercolour washes. The cream paper is "
           "left open for the lights, the washes run softly into each other and thin out towards the edges of "
           "the page, a few details are picked out with a fine brush, and pencil lines and paper grain stay "
           "visible. Fresh, light and observed from life. No ink outlines, no hatching, no opaque paint, no "
           "modern rendering, no photo of a book."),
    objekt=("A study from the field sketchbook of a 19th-century naturalist: a loose, confident pencil drawing "
            "coloured with luminous, transparent watercolour washes, the paper left open for the lights, a few "
            "details picked out with a fine brush, pencil lines still visible. No ink outlines, no opaque paint."),
    teile=("Game art asset painted like a naturalist's watercolour study: soft transparent washes over a light "
           "pencil drawing, the lights left open, gentle wet edges, a few fine brush details, " + TEILE_REGEL),
    verweis="Same field-sketchbook look: loose pencil drawing with luminous transparent watercolour washes.",
    darstellung={
        "uebersicht": ("Sketched as a bird's-eye view from high above, like a watercolour map of an estate in a "
                       "travel journal."),
        "innen": ("Frontal view like a theatre stage: the back wall runs parallel to the image plane, the floor is "
                  "visible in the lower third of the image."),
        "portraet": ("Head-and-shoulders portrait study, framed from the middle of the chest upwards, facing the "
                     "viewer and turned very slightly to the right; the face is finished carefully, the clothes "
                     "dissolve into loose washes and the paper stays empty around the figure."),
        "gebaeude": ("Sketched " + _VOGELSCHAU_GEBAEUDE + _FREI),
    },
    drache=("The dragon is the most carefully finished study on the page, in clear, luminous watercolour in "
            "exactly its described colours."),
))


# ================================================================ Dritte Runde: Papiertheater mit gewähltem Druckbild
# Das Papiertheater ist eine Bühnenform, kein Zeichenstil. Hier wird es mit dem Druckbild eines Zeichenstils
# verbunden (Auftraggeber: Stil 2 oder 8). Gegenüber Stil 5 entfallen die weißen Schnittkanten: Die Ebenen trennt
# nur ein weicher Schatten, der Prospekt ist ein einziger Bogen ohne Kanten im Bild.

def _papierbuehne(kennung: str, name: str, kurz: str, druck: Stil, bogen: str, drachenfarbe: str,
                  aussen: str = "", verweis: str = "", aussen_farben: dict[str, str] | None = None,
                  schaustueck: str = "") -> Stil:
    """Papiertheater, dessen Bögen im Druckbild `bogen` gezeichnet sind (`druck` liefert Porträt und Verweis).
    `aussen`: Satz ohne Bühne für Außenbilder; `verweis`: eigener Schlusssatz für Bearbeitungen statt des
    abgeleiteten."""
    return Stil(
        aussen=aussen, aussen_farben=aussen_farben or {}, schaustueck=schaustueck,
        kennung=kennung, name=name, kurz=kurz,
        szene=("A 19th-century paper toy theatre seen exactly from the front, in sharp focus and soft even light, "
               "filling the whole image from edge to edge: the whole world is built from flat sheets of paper, and "
               f"every sheet is {bogen}. The stage consists of one flat backdrop sheet at the back and a few flat "
               "cut-out pieces standing upright in front of it. The pieces are cut cleanly along their drawn "
               "outlines, without any white border, white outline or sticker edge around them; a soft, narrow "
               "drop shadow on the sheet behind them is the only thing that separates the layers. Nothing is "
               "modelled in three dimensions. No modern rendering, no white background around the stage."),
        objekt=(f"A flat paper cut-out for a 19th-century paper toy theatre, {bogen}. It is cut cleanly along its "
                "drawn outline, without any white border, white outline or sticker edge. Completely flat, no "
                "three-dimensional modelling."),
        teile=druck.teile.replace(TEILE_REGEL, "completely flat like a part of a jointed paper puppet, without any "
                                               "white border, " + TEILE_REGEL),
        verweis=verweis or druck.verweis + " Flat paper cut-outs without white borders, separated only by soft shadows.",
        darstellung={
            "uebersicht": ("The landscape fills the whole image: one flat backdrop sheet shows the hills and the "
                           "forest seen from an elevated angle, and in front of it the trees and the buildings are "
                           "flat cut-outs standing upright in rows one behind another, each casting a small soft "
                           "shadow on the sheet behind it."),
            "innen": ("Frontal view of the paper stage, which fills the whole image: the back wall of the room is "
                      "one flat backdrop sheet without any cut edges, the floor is a flat sheet in the lower third "
                      "of the image, and only the figures and the movable things are separate flat cut-outs "
                      "standing upright on the floor."),
            "portraet": druck.darstellung["portraet"],
            "gebaeude": ("A flat paper cut-out of the building, seen from the front in simple elevation and very "
                         "slightly from above so that the roof is visible. " + _FREI),
        },
        drache=("The dragon is a jointed paper puppet made of flat paper parts that overlap at the joints and are "
                "held together at the neck, the shoulders, the hips, the wing roots and along the tail by small "
                f"round brass paper fasteners. {drachenfarbe} No white border around the parts."),
    )


_add(_papierbuehne(
    "papier-studienblatt", "Papiertheater in Federzeichnung",
    "Papiertheater ohne weiße Schnittkanten, die Bögen gezeichnet wie Stil 2: braune Tinte, Schraffur und Rötel auf "
    "Pergament; Drachen und Figuren aquarelliert.",
    STILE["studienblatt"],
    bogen=("drawn like a Renaissance study from around 1500 in the manner of Leonardo da Vinci's notebooks and "
           "Albrecht Duerer's pen drawings: a pure line drawing in warm brown ink on aged, cream-coloured parchment, "
           "shadows only from fine parallel hatching and cross-hatching, a little pale sepia wash and a few accents "
           "in red chalk, the bare parchment visible everywhere between the strokes"),
    drachenfarbe=("Its parts are pen drawings coloured with transparent watercolour washes in exactly its described "
                  "colours, with the wing membranes distinctly in their own colour, while the room stays brown ink "
                  "on parchment."),
))

_add(_papierbuehne(
    "papier-feldskizze", "Papiertheater in Bleistift und Aquarell",
    "Papiertheater ohne weiße Schnittkanten, die Bögen gemalt wie Stil 8: lockere Bleistiftzeichnung mit leuchtenden "
    "Aquarell-Lasuren auf cremefarbenem Papier.",
    STILE["feldskizze"],
    bogen=("painted like a page from the field sketchbook of a 19th-century naturalist: a loose, confident pencil "
           "drawing coloured with luminous, transparent watercolour washes on cream paper, the paper left open for "
           "the lights, a few details picked out with a fine brush, pencil lines and paper grain still visible, no "
           "ink outlines and no opaque paint"),
    drachenfarbe=("Its parts are painted in clear, luminous watercolour in exactly its described colours."),
))

# 5c: beides zusammen – die Linie von Stil 2, die Farbe von Stil 8 (kolorierte Federzeichnung)
_add(_papierbuehne(
    "papier-federaquarell", "Papiertheater in kolorierter Federzeichnung",
    "Papiertheater ohne weiße Schnittkanten, die Bögen als Federzeichnung in brauner Tinte, mit Aquarell laviert: die "
    "Linie von Stil 2, die Farbe von Stil 8. Räume zart getönt, Drachen und Figuren kräftiger.",
    STILE["studienblatt"],
    bogen=("drawn as a hand-coloured pen drawing like a naturalist's study: firm, lively line work in warm brown ink "
           "with fine parallel hatching in the shadows, washed over with transparent watercolour in natural colours "
           "so that the ink lines show through everywhere, on cream paper that is left open for the lights; rooms "
           "and scenery are tinted in pale, restrained washes, no opaque paint and no smooth digital shading"),
    drachenfarbe=("Its parts are pen drawings washed in clear, strong watercolour in exactly its described colours, "
                  "noticeably more colourful than the pale room around it."),
    # Fassung „c“ der Probe prototypen/stilproben/raeume-umzeichnen/ (wörtlich): nur das Druckbild, Farben benannt,
    # ohne Bühne – für Übersicht, Stadt und Außenräume. „pale, restrained washes“ allein gab fast farblose Bilder;
    # im Innenraum ziehen die benannten Farben Inhalte (Bäume im Fenster), dort gilt `szene`.
    aussen=("A hand-coloured pen drawing like a naturalist's study, filling the whole image from edge to edge: firm, "
            "lively line work in warm brown ink with fine parallel hatching in the shadows, washed over with "
            "transparent watercolour in natural colours so that the ink lines show through everywhere, on cream "
            "paper that is left open for the lights. Everything is washed in clear, light watercolour colours – "
            "meadows in fresh light green, trees in soft greens, earth and paths in warm ochre, roofs, walls and "
            "wood in their natural colours, the sky a very pale blue wash – bright and airy with the paper showing "
            "through, no dark areas, no opaque paint, no smooth digital shading, no painted light effects, no white "
            "borders or white outlines around anything."),
    # Jahreszeiten (Probe 2026-11-13, werkzeuge/raeume/README.md): Mit den Sommerfarben wurde die Winter-Übersicht
    # in drei von drei Seeds zur grünen Sommerwiese. Die Farben müssen die Jahreszeit der Vorlage nennen.
    aussen_farben={
        "sommer": ("meadows in fresh light green, trees in soft greens, earth and paths in warm ochre, roofs, walls and "
                   "wood in their natural colours, the sky a very pale blue wash"),
        "fruehling": ("meadows in fresh light green, blossoming fruit trees in white and pale pink, young leaves in "
                      "tender light greens, fir trees in soft greens, earth and paths in warm ochre, roofs, walls and "
                      "wood in their natural colours, the sky a very pale blue wash"),
        "herbst": ("meadows in faded yellowish green and straw, leafy trees in golden yellow, orange and russet, fir "
                   "trees in soft dark greens, earth and paths in warm ochre, roofs, walls and wood in their natural "
                   "colours, the sky a very pale blue wash"),
        "winter": ("deep snow covering the meadows, the ground, the paths and the trees, left as the white of the "
                   "paper with pale blue-grey shadows, snow-laden fir trees in muted dark greens, bare trees in brown "
                   "ink, wood in its natural colours, the sky a very pale blue-grey wash"),
    },
    # Eigener Verweis statt des abgeleiteten („Renaissance … parchment“ zieht zum Studienblatt, „separated only by
    # soft shadows“ verlangt gemalte Schatten – die zeichnet laut ADR 0015 die Bühne, nicht das Bildmodell)
    verweis=("Same hand-coloured pen drawing: warm brown ink line work with fine hatching, transparent watercolour "
             "washes and cream paper left open for the lights; no opaque paint, no smooth digital shading, no white "
             "borders or white outlines around anything."),
    # Versuch „Schaustücke in hoher Auflösung“ (2026-11-17, design/beobachtungen/bild-pipeline.md): Metall mit
    # Schraffur und wenigen Lasuren statt glattem Glanz; trifft die Federzeichnung der Räume besser als in situ
    schaustueck=("A single object drawn as a hand-coloured pen drawing like a naturalist's study: firm, lively line "
                 "work in warm brown ink with fine parallel hatching in the shadows, washed over with transparent "
                 "watercolour in natural colours so that the ink lines show through everywhere, on cream paper that "
                 "is left open for the lights. Metal is described with ink hatching and a few light washes, its "
                 "highlights left as bare paper; no opaque paint, no smooth digital shading, no glossy photographic "
                 "reflections, no white border or white outline around it."),
))


KANDIDATEN = [s for s in STILE.values() if s.kandidat]

# Vom Auftraggeber am 2026-11-11 gewählt (design/entscheidungen/0015): Papiertheater in kolorierter Federzeichnung.
# Schnittkante und Schatten gehören nicht in die Bilder – die Bühne zeichnet sie (keine Kante, leichter Schatten).
GEWAEHLT = "papier-federaquarell"
