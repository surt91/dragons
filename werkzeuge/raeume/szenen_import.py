#!/usr/bin/env python3
"""
Halbautomatischer Import für Abenteuer-Szenenbilder (ADR 0032, L1 + L2).

Ablauf:
1. Prompts aus dieser Datei (eine Wahrheit) in der Gemini-App (Nano Banana) mit
   `packages/app/src/raeume/bilder/ausfluege/ruinen-turm.webp` (und optional
   `packages/app/src/raeume/bilder/hof/hof-sommer.webp`) als Stilvorlage nutzen.
2. Heruntergeladene Bilder als `<szene-id>.png` (oder `.jpg`/`.webp`) in
   `werkzeuge/raeume/roh/papier/szenen-eingang/` ablegen (liegt im `.gitignore`).
3. `python3 werkzeuge/raeume/szenen_import.py` ausführen:
   - skaliert und schneidet sauber auf 960 × 640 (3:2)
   - speichert `packages/app/src/raeume/bilder/ausfluege/<szene-id>.webp`
   - schreibt `<szene-id>.herkunft.json`
   - aktualisiert `packages/app/src/raeume/bilder/manifest.json` über `raumbilder.py`
"""
from __future__ import annotations

import argparse
from datetime import date
import json
from pathlib import Path
import subprocess
import sys

from PIL import Image, ImageOps

WURZEL = Path(__file__).resolve().parents[2]
EINGANG = WURZEL / 'werkzeuge/raeume/roh/papier/szenen-eingang'
AUSGABE = WURZEL / 'packages/app/src/raeume/bilder/ausfluege'
RAUMBILDER = WURZEL / 'packages/app/werkzeuge/raumbilder.py'
ZIEL_GROESSE = (960, 640)
ENDUNGEN = ('.png', '.jpg', '.jpeg', '.webp')

STIL_KOPF = (
    'A hand-coloured pen drawing like a naturalist\'s study, filling the whole image from edge to edge, '
    '3:2 horizontal landscape composition: firm, lively line work in warm brown ink with fine parallel '
    'hatching in the shadows, washed over with transparent watercolour in natural colours so that the ink '
    'lines show through everywhere, on cream paper that is left open for the lights. Everything is washed '
    'in clear, light watercolour colours – bright and airy with the paper showing through, no dark heavy '
    'areas, no opaque paint, no smooth digital shading, no painted light effects, no white borders, '
    'no frame and no text. Match the exact pen-and-watercolour style of the attached reference images.'
)

STIL_FUSS = (
    'Seen from a slightly elevated frontal view like a flat paper-theatre backdrop; keep the entire lower '
    'foreground strip clear and unobstructed as a stage floor. Empty scene: strictly no dragons, no people.'
)


STIL_FUSS_ALTDRACHE = (
    'Seen from a slightly elevated frontal view like a flat paper-theatre backdrop; keep the entire lower '
    'foreground strip and the entire left half clear and unobstructed as a stage floor. Only the single ancient '
    'wild dragon on the right side described above; strictly no second dragon, no people, no other animals.'
)


class Szene:
    def __init__(
        self,
        szene_id: str,
        ziel: str,
        gruppe: str,
        titel: str,
        motiv: str,
        tiere_erlaubt: bool = False,
        wilddrache: bool = False,
    ):
        self.id = szene_id
        self.ziel = ziel
        self.gruppe = gruppe
        self.titel = titel
        self.motiv = motiv
        self.tiere_erlaubt = tiere_erlaubt
        self.wilddrache = wilddrache

    @property
    def prompt(self) -> str:
        if self.wilddrache:
            ende = STIL_FUSS_ALTDRACHE
        else:
            ende = STIL_FUSS if self.tiere_erlaubt else f'{STIL_FUSS[:-1]}, no animals.'
        return f'{STIL_KOPF} Subject: {self.motiv} {ende}'


# Eine Wahrheit für alle bestehenden Ausflugs-, Schatzsuchen- und Abenteuer-Szenen (L1–L3).
SZENEN: tuple[Szene, ...] = (
    # --- Wald (Alltag) ---
    Szene(
        'wald-pilze', 'wald', 'L1', 'Die Lichtung mit den Pilzen',
        'A sunlit forest clearing among old oak trees, dotted with clusters of red-capped and ochre woodland '
        'mushrooms, lush green ferns, moss-covered roots, and small patches of wild berries along the edge. '
        'Soft dappled forest canopy behind under a pale cream sky. The lower foreground is a flat mossy '
        'woodland clearing path in warm ochre and soft green.',
    ),
    Szene(
        'wald-eichhoernchen', 'wald', 'L1', 'Ein frecher Gast',
        'A quiet woodland path curving beside a gnarled old oak tree on the right; high on a mossy side '
        'branch sits a single small reddish squirrel looking down curiously, while sunbeams filter through '
        'fresh green foliage and ferns in the background. The lower foreground is a clear flat ochre forest '
        'trail bordered by short grass and fallen oak leaves.',
        tiere_erlaubt=True,
    ),
    Szene(
        'wald-baumstamm', 'wald', 'L1', 'Der umgestürzte Baum',
        'A thick moss-covered fallen oak trunk lying diagonally across a narrow woodland trail in the middle '
        'ground, with upturned roots and ferns beside it and dense sunlit pine and oak woods stretching behind. '
        'The lower foreground in front of the trunk is an open flat ochre dirt path and low forest grass.',
    ),
    # --- Wald (Schatzsuche: Köhlerin) ---
    Szene(
        'koehlerin-huette', 'wald', 'L2', 'Die Köhlerhütte',
        'A small abandoned timber charcoal-burner\'s hut deep in the woods on the right, with weathered dark '
        'wood planks, mossy shingled roof, a crooked half-open wooden door, and soot-stained chimney stones, '
        'surrounded by tall slender trees and ferns. The lower foreground is a flat sunlit forest clearing '
        'of warm ochre earth and sparse grass.',
    ),
    Szene(
        'koehlerin-meiler', 'wald', 'L2', 'Der alte Meiler',
        'A quiet circular clearing in the woods showing the overgrown mound of an old charcoal kiln in the '
        'middle ground, ringed with dark grey-ochre charred earth, scattered charcoal pieces, sprouting ferns, '
        'and tall oaks framing a pale sky. The lower foreground is a flat open stretch of packed ochre earth '
        'and short meadow grass.',
    ),
    # --- Küste (Alltag) ---
    Szene(
        'kueste-ebbe', 'kueste', 'L1', 'Ebbe am Strand',
        'A wide coastal beach at low tide with shallow reflective tidal pools glistening between smooth grey '
        'stones and wet sandbanks, seaweed tufts, distant chalk cliffs and a pale blue sea on the horizon '
        'under an airy pale sky. The lower foreground is a flat open strip of warm pale sand and damp pebbles.',
    ),
    Szene(
        'kueste-wellen', 'kueste', 'L1', 'Die großen Wellen',
        'A breezy sandy shoreline where lively rolling sea waves with white foamy crests curl toward the '
        'coast under a wide pale blue sky with light wind-swept clouds, tufts of pale dune grass on a low '
        'sandbank to the left. The lower foreground is a flat open strip of warm pale dry beach sand.',
    ),
    Szene(
        'kueste-fischer', 'kueste', 'L1', 'Der alte Fischer',
        'A weathered wooden fishing jetty stretching into a calm coastal bay on the right, with draped brown '
        'fishing nets drying over wooden posts, coiled rope, woven fish baskets, and a small empty wooden '
        'rowboat moored beside the pilings; gentle sea and distant headlands beyond. The lower foreground is '
        'a flat open strip of sandy shore and worn wooden planks.',
    ),
    # --- Küste (Schatzsuche: Wrack) ---
    Szene(
        'wrack-ebbe', 'kueste', 'L2', 'Das Wrack bei Ebbe',
        'The tilted weathered timber hull of an old shipwreck resting nearly dry on wet tidal flats at low '
        'tide in the center-right, with broken ribs, a dark opening in its listing deck, draped kelp, and '
        'shallow sea pools reflecting the pale sky; coastal cliffs in the distance. The lower foreground is '
        'a flat open strip of smooth wet sand and scattered shells.',
    ),
    Szene(
        'wrack-sandbank', 'kueste', 'L2', 'Die Sandbank',
        'A long exposed pale sandbank stretching out into a shallow coastal bay at low tide, marked by a '
        'leaning weathered wooden post and coastal rocks in the middle distance, calm pale blue-green water '
        'on either side and distant shore hills behind. The lower foreground is a wide flat strip of damp '
        'ochre sand with scattered shells.',
    ),
    # --- Bergsee (Alltag) ---
    Szene(
        'bergsee-spiegel', 'bergsee', 'L1', 'Spiegelglattes Wasser',
        'A serene alpine mountain lake with mirror-still pale blue water reflecting surrounding grey-ochre '
        'mountain peaks, dwarf pines, and a clear pale sky; smooth pale boulders line the opposite shore. '
        'The lower foreground is a flat open strip of pale shoreline pebbles and short alpine grass.',
    ),
    Szene(
        'bergsee-bad', 'bergsee', 'L1', 'Ein Bad im kalten Wasser',
        'Crystal-clear icy alpine lake water revealing smooth stones on the shallow lakebed, with a small '
        'pine-topped rocky islet in the middle of the lake, sunlit flat warming boulders on the right bank, '
        'and misty mountain ridges behind. The lower foreground is a flat open strip of sunlit pale lakeside '
        'gravel and flat stones.',
    ),
    Szene(
        'bergsee-kristall', 'bergsee', 'L1', 'Am Geröllhang',
        'A sunlit rocky scree slope rising above a clear blue mountain lake visible to the left; among pale '
        'grey boulders, alpine tufts, and weathered stones on the slope glint tiny pale quartz crystal points '
        'catching the light, with mountain peaks behind. The lower foreground is a flat open strip of pale '
        'ochre gravel and flat mountain stones.',
    ),
    # --- Ruinen (Alltag – ruinen-turm bereits geliefert) ---
    Szene(
        'ruinen-turm', 'ruinen', 'L1', 'Der alte Wachturm',
        'The ruined half-tower of an old hilltop castle ("Der alte Wachturm"). On the right and center stands '
        'the broken stone watchtower with a dark arched doorway, crumbling battlements, ivy climbing the '
        'masonry, and scattered stones and rubble beside its base; beyond the low ruined wall on the left '
        'stretches a wide valley view with soft hills and distant woods under a pale sky. The lower foreground '
        'is a clear, flat strip of warm ochre path and short meadow grass.',
    ),
    Szene(
        'ruinen-mosaik', 'ruinen', 'L1', 'Das Mosaik im Burghof',
        'An overgrown sunlit medieval castle courtyard framed by crumbling stone arches and ivy-draped walls; '
        'in the center-back of the courtyard, partially uncovered beneath patches of green moss, lies a wide '
        'weathered stone floor mosaic depicting a stylized dragon with spread wings in muted terracotta, ochre, '
        'and slate tiles. The lower foreground is a flat open strip of worn courtyard flagstones and short grass.',
    ),
    Szene(
        'ruinen-gewitter', 'ruinen', 'L1', 'Gewitter über den Ruinen',
        'A ruined hilltop stone castle archway and crumbling curtain wall seen as a summer thunderstorm rolls '
        'in: airy grey-blue watercolour storm clouds billowing across the upper sky with light diagonal ink '
        'hatching of falling rain over distant hills, while the weathered stone archway on the right offers '
        'dry shelter. Keep the paper light and luminous despite the storm. The lower foreground is a flat '
        'open strip of pale courtyard stone.',
    ),
    Szene(
        'ruinen-warme-steine', 'ruinen', 'L1', 'Warme Steine',
        'Sun-drenched crumbling castle walls and broad low stepped stone masonry glowing in warm midday light, '
        'with wildflowers, thyme tufts, and ivy along the crevices and rolling sunlit hills beyond the broken '
        'battlements under a warm pale sky. The lower foreground is a flat open strip of sun-warmed ochre '
        'flagstones and short meadow grass.',
    ),
    # --- Ruinen (Schatzsuche: Drachenreiter & Werkbank) ---
    Szene(
        'reiter-keller', 'ruinen', 'L2', 'Der Burgkeller',
        'At the back of a ruined stone castle courtyard, weathered stone steps descend to an arched medieval '
        'cellar doorway thickly overgrown with tangled thorny briar vines; through the gaps in the vines '
        'glimpses of old wooden cellar shelves are visible in soft warm light, keeping all colours light and '
        'transparent watercolour. The lower foreground is a flat open strip of mossy stone flagstones.',
    ),
    Szene(
        'reiter-graben', 'ruinen', 'L2', 'Im Burggraben',
        'The wide dry moat circling the base of a ruined stone hilltop castle, now carpeted with soft purple '
        'heather, green moss, ferns, and fallen masonry stones; the weathered castle wall and broken tower '
        'rise steeply on the right under a pale sky. The lower foreground is a flat open strip of mossy '
        'earth and low heather along the moat floor.',
    ),
    Szene(
        'ruinen-truhe', 'ruinen', 'L2', 'Die eiserne Truhe',
        'Inside the sunlit vaulted stone gatehouse of an ancient ruined castle: wide open stone archways on '
        'the left reveal sunlit greenery outside, while against the weathered stone wall on the right sits a '
        'heavy old iron-bound chest with an ornate dragon-head keyhole lock, dusted with cobwebs and fallen '
        'leaves. Light, airy watercolour wash throughout. The lower foreground is a flat open strip of dusty '
        'pale stone flagstones.',
    ),
    # --- Wolkenkamm (Alltag & Schatzsuche) ---
    Szene(
        'wolkenkamm-aufstieg', 'wolkenkamm', 'L1', 'Über den Wolken',
        'A high sunlit alpine mountain crest overlooking an endless luminous sea of billowy white and pale '
        'cream clouds stretching to the horizon, with distant sharp mountain peaks piercing the cloud sea '
        'under a crisp pale blue sky. The lower foreground is a flat open strip of sunlit pale rocky mountain '
        'ridge ledge with sparse alpine moss.',
    ),
    Szene(
        'wolkenkamm-horst', 'wolkenkamm', 'L1', 'Der verlassene Horst',
        'A high rocky mountain cliff ledge overlooking sweeping valleys and drifting white clouds; on the '
        'right rests an ancient abandoned giant dragon nest woven from bleached weathered tree branches and '
        'old pale bones, with a sharp rocky spire rising in the distance. The lower foreground is a flat open '
        'strip of pale weathered mountain rock ledge.',
    ),
    Szene(
        'krone-klamm', 'wolkenkamm', 'L2', 'Die Klamm',
        'The dramatic entrance of a narrow wind-swept alpine gorge behind the mountain crest: towering pale '
        'grey-ochre limestone cliff walls rise steeply on left and right, framing a narrow sunlit cleft filled '
        'with drifting mist and a distant rocky ledge deep inside. The lower foreground is a flat open strip '
        'of flat mountain rock and pale gravel.',
    ),
    # --- Nebelinseln (Alltag & Schatzsuche) ---
    Szene(
        'nebelinseln-landung', 'nebelinseln', 'L1', 'Landung im Nebel',
        'A quiet sandy shore of a remote misty island in the sea: soft translucent white and pale blue-grey '
        'mist drifts over coastal boulders, sea grass, and the faint silhouette of ancient standing stones '
        'further inland, with calm pale sea lapping gently on the left. The lower foreground is a flat open '
        'strip of pale damp island sand and smooth pebbles.',
    ),
    Szene(
        'nebelinseln-moewen', 'nebelinseln', 'L1', 'Der Möwenfelsen',
        'A rugged pale coastal sea cliff on a misty island rising on the right, with a flock of small white '
        'seagulls wheeling high in the pale sky above distant cliff ledges, calm misty sea and weathered '
        'driftwood along the bay on the left. The lower foreground is a flat open strip of pale sandy beach '
        'with small pebbles and a piece of bleached driftwood.',
        tiere_erlaubt=True,
    ),
    Szene(
        'krone-steinkreis', 'nebelinseln', 'L2', 'Der Steinkreis',
        'An ancient circle of weathered mossy standing menhirs on a quiet misty island meadow, soft translucent '
        'sea mist curling gently between the tall rough-hewn stones, coastal heather and pale sky above. Keep '
        'the watercolour washes light and luminous with cream paper showing through. The lower foreground is '
        'a flat open strip of soft mossy island ground and pale heather.',
    ),
    # --- Horn-Abenteuer (L3, Wolkenkamm) ---
    Szene(
        'horn-wolkenwand', 'wolkenkamm', 'L3', 'Die Wolkenwand',
        'A towering luminous wall of dense pale cream and soft grey-white alpine clouds rising straight ahead '
        'behind a windswept rocky mountain ridge, jagged pale grey-ochre cliff rocks framing the right side '
        'under a crisp pale blue upper sky. The lower foreground is a flat open strip of weathered alpine rock ridge.',
    ),
    Szene(
        'horn-windscharte', 'wolkenkamm', 'L3', 'Die Windscharte',
        'A dramatic narrow alpine mountain pass gap framed by steep pale grey-ochre rock walls on left and right, '
        'wisps of white mist streaming through the narrow notch, revealing a distant sunlit rocky mountain basin '
        'beyond under a pale blue sky. The lower foreground is a flat open strip of pale mountain rock ledge.',
    ),
    Szene(
        'horn-kessel', 'wolkenkamm', 'L3', 'Der Kessel des Alten',
        'A serene sunlit high-alpine rocky basin surrounded by pale mountain peaks above the clouds. Resting '
        'peacefully on a broad flat rock shelf in the RIGHT half of the image is a huge, ancient wild mountain '
        'dragon with weathered granite-grey and mossy scales and two large curved horns, looking calmly toward '
        'the left. Leave the entire LEFT half and the entire lower foreground strip completely empty, flat pale '
        'alpine rock and sparse moss as open stage space.',
        wilddrache=True,
    ),
    Szene(
        'horn-pruefung', 'wolkenkamm', 'L3', 'Die Prüfung des Alten',
        'A high windswept alpine summit ridge above a sea of pale clouds, airy white wind streaks in the pale blue '
        'sky. Standing in the RIGHT middle ground on a rocky ledge is the huge ancient granite-grey wild mountain '
        'dragon with broad wings half-spread and curved horns; just in front of it on the flat stone lies a small '
        'neat ring of smooth river pebbles. Leave the entire LEFT half and the entire lower foreground strip '
        'completely open and flat pale mountain stone.',
        wilddrache=True,
    ),
    Szene(
        'horn-geschenk', 'wolkenkamm', 'L3', 'Das Geschenk des Alten',
        'A quiet sunlit alpine rocky basin in soft warm afternoon light. Resting calmly in the RIGHT background '
        'is the huge ancient granite-grey wild mountain dragon with lowered head and closed eyes, visibly missing '
        'one horn from its brow; lying clearly on the flat pale rock in the RIGHT-CENTER middle ground is its large '
        'shed curved dragon horn. Leave the entire LEFT half and the entire lower foreground strip completely '
        'open, flat pale rock and sparse alpine moss.',
        wilddrache=True,
    ),
    # --- Sechs kurze Szenen (L3) ---
    Szene(
        'wald-vogelsang', 'wald', 'L3', 'Der Kreis ohne Vogelsang',
        'A quiet circular clearing beneath tall old beech trees in a forest: green woodland and dappled sunlight '
        'behind, yet across the leaves, ferns, and exposed roots inside the middle clearing lies a delicate veil '
        'of pale white hoarfrost like unnatural chill. The lower foreground is a flat open strip of mossy forest trail.',
    ),
    Szene(
        'kueste-strandgut', 'kueste', 'L3', 'Die Strandgutsammlerin',
        'A breezy pebble and sand shoreline with bleached driftwood, blue-green glass fishing floats, and a woven '
        'wicker gathering basket resting on a smooth boulder on the right; far out on a rocky headland stands a '
        'slender old stone lighthouse under a pale sky. The lower foreground is a flat open strip of pale sand and pebbles.',
    ),
    Szene(
        'bergsee-einsiedelei', 'bergsee', 'L3', 'Rauch über der Einsiedelei',
        'A clear alpine mountain lake shore; nestled among dwarf pines and boulders on the far slope stands a '
        'small simple stone hermitage cottage with a thin wisp of pale grey smoke rising from its chimney and a '
        'single small black jackdaw perched on the shingled roof. The lower foreground is a flat open strip of lake pebbles and alpine grass.',
        tiere_erlaubt=True,
    ),
    Szene(
        'ruinen-dohlen', 'ruinen', 'L3', 'Dohlen im Glockenstuhl',
        'A ruined hilltop gothic stone castle chapel framed with generous clear pale sky above its top, showing '
        'an open weathered timber belfry above the broken gable; hanging inside the belfry is a large patinated '
        'bronze bell whose underside is completely hollow and empty with no clapper at all, and two small black '
        'jackdaws perched on the wooden beam. The lower foreground is a flat open strip of mossy courtyard flagstones.',
        tiere_erlaubt=True,
    ),
    Szene(
        'wolkenkamm-abdruck', 'wolkenkamm', 'L3', 'Abdruck im Schnee',
        'A high sunlit firn snowfield behind a rocky alpine crest overlooking cloud banks; pressed deep into the '
        'crisp snow in the middle ground is a single colossal four-toed dragon footprint leading up toward a misty '
        'cliff wall. The lower foreground is a flat open strip of pale mountain rock and snow.',
    ),
    Szene(
        'nebelinseln-lied', 'nebelinseln', 'L3', 'Das Lied im Steinkreis',
        'A misty island hilltop with tall weathered, wind-carved standing stones pierced by natural holes arranged '
        'in a circle, thin white sea mist threading softly through the stone openings, pale sea and sky beyond. '
        'The lower foreground is a flat open strip of soft mossy island heather.',
    ),
    # --- Skelettdrachen-Quest: Abenteuer E–H (ADR 0032, 2026-11-29) ---
    Szene(
        'handschuh-ufer', 'bergsee', 'L4', 'Reif am Nordufer',
        'The shady northern rocky shore of an alpine mountain lake where a thin pale veil of delicate white hoarfrost '
        'dusts the pale grey boulders and gravel; on the right, a narrow dark vertical rock cleft opens into the '
        'cliffside with pale frost curling around its entrance, clear blue alpine lake and distant peaks to the left. '
        'The lower foreground is a flat open strip of pale frosted pebbles and alpine stones.',
    ),
    Szene(
        'handschuh-spalte', 'bergsee', 'L4', 'Die Kristallspalte',
        'Inside a narrow luminous ice-glazed mountain rock cleft open to pale blue sky far above: tall pale grey-blue '
        'limestone rock ribs glazed with thin translucent frost rise on left and right, framing a narrow glowing passage '
        'leading back to a sunlit rock ledge inside. Keep the watercolour washes bright, translucent and airy. '
        'The lower foreground is a flat open strip of pale frosted stone floor.',
    ),
    Szene(
        'handschuh-fund', 'bergsee', 'L4', 'Der Reiterhandschuh',
        'A quiet sunlit alpine rock shelf inside a wide limestone hollow: resting on a flat frosted stone slab in the '
        'right-center middle ground lies a heavy weathered leather dragon-rider gauntlet dusted with pale hoarfrost '
        'beside a small dull pewter tin jar, framed by rocky walls and a glimpse of clear blue mountain sky on the left. '
        'The lower foreground is a flat open strip of pale flat stone.',
    ),
    Szene(
        'namensband-lichtung', 'wald', 'L4', 'Der stumme Baumring',
        'A solemn circular forest clearing ringed by seven ancient gnarled oak trees under a pale cream sky; soft '
        'woodland greenery behind, while across the mossy floor in the middle clearing lies a quiet veil of pale white '
        'hoarfrost, with one colossal ancient oak standing prominently in the center-right. '
        'The lower foreground is a flat open strip of mossy woodland earth and oak leaves.',
    ),
    Szene(
        'namensband-wurzel', 'wald', 'L4', 'Unter der alten Eiche',
        'The massive gnarled mossy roots of an ancient oak tree rising on the right and center, framing a dark hollow '
        'at the base of the trunk woven shut with a dense tangle of frosted thorny briar vines; behind the frosted '
        'vines glints a faint touch of greenish brass. Bright airy sunlit forest leaves beyond on the left. '
        'The lower foreground is a flat open strip of mossy earth and soft roots.',
    ),
    Szene(
        'namensband-fund', 'wald', 'L4', 'Das Messingschild',
        'Inside the wide sunlit hollow at the base of an ancient oak tree on the right, now cleared of briars: resting '
        'on soft dry moss lies an old worn leather dragon collar bearing a tarnished greenish-brass nameplate beside a '
        'small tied linen pouch of white chalk; dappled sunlit oak woods visible to the left. '
        'The lower foreground is a flat open strip of warm ochre forest earth and moss.',
    ),
    Szene(
        'steinei-grat', 'wolkenkamm', 'L4', 'Der Reifgrat',
        'A high windswept alpine mountain ridge crest overlooking a vast sunlit sea of billowy pale cream clouds; '
        'on the right stands a weathered ruined stone beacon post of the ancient dragon-riders beside a shallow rock '
        'hollow crusted with pale sparkling firn snow under a crisp pale blue sky. '
        'The lower foreground is a flat open strip of weathered pale mountain rock.',
    ),
    Szene(
        'steinei-firn', 'wolkenkamm', 'L4', 'Das vereiste Nest',
        'A high alpine stone eyrie ledge overlooking sunlit cloud banks and distant sharp peaks; in the right-center '
        'middle ground, a thick translucent glassy crust of old blue-white firn ice seals a circular stone nest hollow, '
        'with the smooth pale outline of a stone egg faintly visible beneath the ice. '
        'The lower foreground is a flat open strip of pale mountain rock ledge.',
    ),
    Szene(
        'steinei-fund', 'wolkenkamm', 'L4', 'Das steinerne Ei',
        'A high sunlit alpine stone eyrie hollow thawed open in warm clear light, cloud sea stretching below on the left; '
        'resting peacefully inside a bed of soft pale grey hearth ash in the right-center lies a large, smooth, heavy '
        'grey-ochre stone dragon egg. The lower foreground is a flat open strip of flat sunlit mountain stone.',
    ),
    Szene(
        'gruft-abstieg', 'ruinen', 'L4', 'Die Treppe unter dem Burghof',
        'Beneath the broken vaulted stone arches of a ruined hilltop castle, a broad weathered stone staircase dusted '
        'with delicate white hoarfrost descends gently toward an open medieval stone hall below; soft pale daylight '
        'streams down from the broken upper arches keeping all colours bright, light and transparent watercolour. '
        'The lower foreground is a flat open strip of worn pale castle flagstones.',
    ),
    Szene(
        'gruft-begegnung', 'ruinen', 'L4', 'Grauschwinge, der Fahle',
        'A vast, solemn ruined vaulted stone hall beneath an ancient castle, illuminated by luminous shafts of pale '
        'silver-cream daylight streaming through high broken arches so all stone walls remain airy, light watercolour '
        'washes. Resting in dignified, serene majesty on a low stone dais in the RIGHT half of the hall is Grauschwinge, '
        'a colossal ancient skeletal dragon made of pale moonlight-ivory bones with noble curved horns and wide graceful '
        'skeletal wings half-folded, dusted with fine pale frost, gazing calmly and without menace toward the left. '
        'Leave the entire LEFT half and the entire lower foreground strip completely empty, flat pale worn stone '
        'flagstones as open stage space.',
        wilddrache=True,
    ),
)

SZENEN_NACH_ID = {s.id: s for s in SZENEN}


def finde_eingang(szene_id: str) -> Path | None:
    for endung in ENDUNGEN:
        pfad = EINGANG / f'{szene_id}{endung}'
        if pfad.exists():
            return pfad
    return None


def importiere(szene: Szene, quelle: Path, modell: str, entscheidung: str, ueberschreiben: bool) -> bool:
    ziel_webp = AUSGABE / f'{szene.id}.webp'
    ziel_json = AUSGABE / f'{szene.id}.herkunft.json'
    if ziel_webp.exists() and not ueberschreiben:
        print(f'  übersprungen (existiert schon, --ueberschreiben zum Ersetzen): {szene.id}')
        return False

    AUSGABE.mkdir(parents=True, exist_ok=True)
    with Image.open(quelle) as roh:
        roh_groesse = roh.size
        rgb = roh.convert('RGB')
        # Leicht nach unten zentriert (0.62), damit der Vordergrund-Streifen für den Drachen erhalten bleibt.
        fertig = ImageOps.fit(rgb, ZIEL_GROESSE, method=Image.Resampling.LANCZOS, centering=(0.5, 0.62))
        fertig.save(ziel_webp, format='WEBP', quality=85, method=6)

    herkunft = {
        'art': 'szenenbild',
        'schluessel': f'ausfluege/{szene.id}',
        'szene': szene.id,
        'ziel': szene.ziel,
        'stil': 'papier-federaquarell',
        'modell': modell,
        'datum': date.today().isoformat(),
        'groesse': list(ZIEL_GROESSE),
        'roh_groesse': list(roh_groesse),
        'prompt': szene.prompt,
        'entscheidung': entscheidung,
    }
    ziel_json.write_text(json.dumps(herkunft, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    kb = ziel_webp.stat().st_size / 1024
    print(f'  ✓ {szene.id}: {roh_groesse[0]}×{roh_groesse[1]} → 960×640 ({kb:.1f} KB)')
    return True


def zeige_liste() -> None:
    fertig = 0
    for s in SZENEN:
        da = (AUSGABE / f'{s.id}.webp').exists()
        eingang = finde_eingang(s.id)
        if da:
            fertig += 1
        marke = '✓' if da else ('→' if eingang else '·')
        hinweis = f' [wartet: {eingang.name}]' if eingang and not da else ''
        print(f'  {marke} [{s.gruppe}] {s.id:22s} ({s.ziel:11s}) – {s.titel}{hinweis}')
    print(f'\nStand: {fertig}/{len(SZENEN)} geliefert. Eingangsordner: {EINGANG}')


def main() -> int:
    parser = argparse.ArgumentParser(description='Abenteuer-Szenenbilder aus dem Eingangsordner importieren.')
    parser.add_argument('--liste', action='store_true', help='Zeigt den Stand aller Szenenbilder.')
    parser.add_argument('--prompt', metavar='ID', help='Gibt den fertigen Prompt einer Szene aus.')
    parser.add_argument('--ueberschreiben', action='store_true', help='Bestehende Zielbilder überschreiben.')
    parser.add_argument('--modell', default='Nano Banana (Antigravity image-generator)', help='Modellangabe für .herkunft.json.')
    parser.add_argument(
        '--entscheidung',
        default='Auftraggeber 2026-11-24 (direkte Bilderzeugung mit Nano Banana)',
        help='Entscheidungsangabe für .herkunft.json.',
    )
    args = parser.parse_args()

    EINGANG.mkdir(parents=True, exist_ok=True)

    if args.liste:
        zeige_liste()
        return 0

    if args.prompt:
        szene = SZENEN_NACH_ID.get(args.prompt)
        if not szene:
            print(f'Unbekannte Szene: {args.prompt}', file=sys.stderr)
            return 1
        print(szene.prompt)
        return 0

    unbekannte = [
        p.name for p in sorted(EINGANG.iterdir())
        if p.is_file() and p.suffix.lower() in ENDUNGEN and p.stem not in SZENEN_NACH_ID
    ]
    if unbekannte:
        print(f'Hinweis – unbekannte Dateinamen im Eingangsordner: {", ".join(unbekannte)}')

    neu = 0
    for szene in SZENEN:
        quelle = finde_eingang(szene.id)
        if quelle and importiere(szene, quelle, args.modell, args.entscheidung, args.ueberschreiben):
            neu += 1

    if neu == 0:
        print(f'Keine neuen Bilder in {EINGANG} gefunden.')
        return 0

    print(f'\n{neu} Szenenbild(er) importiert. Aktualisiere manifest.json …')
    subprocess.run([sys.executable, str(RAUMBILDER)], check=True)
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
