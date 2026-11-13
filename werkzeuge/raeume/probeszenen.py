"""Belegungen für die Probebilder (probebild.py): je Szene Raum, Hintergrund und was an welchem Anker steht.

Inhalte: {"requisite": id, "variante": …} · {"figur": id} · {"drache": name (Spike-Export)} · {"ei": [r, g, b]}
· {"sprite": ziel, "welt": {...}} · {"insitu": True, …} (Ausschnitt, falls vorhanden, sonst der Rest des Eintrags).
Anker, die mit „@“ beginnen, sind freie Positionen mit eigenem x, y, massstab.
"""

from __future__ import annotations

from layout import BRUTHAUS_GEMESSEN, STALL_FRONT_GEMESSEN, drachen_massstab

# Art der Spike-Drachen (assets/drachen) für den Darstellungsmaßstab der Nahräume (layout.drachen_massstab)
_ART = {"aschherz": "glutdrache", "funkenfeder": "funkendrache", "moosschwinge": "wyvern", "steinklaue": "lindwurm",
        "wolkensang": "himmelsdrache", "referenz-himmelsdrache": "himmelsdrache", "referenz-glutdrache": "glutdrache"}


def _nah(name: str, raum: str = "nah", **extra) -> dict:
    """Drache im Darstellungsmaßstab seiner Art (Mischlinge Glut × Funken: Mittel der Längen)."""
    art = _ART.get(name)
    m = drachen_massstab(raum, art) if art else (drachen_massstab(raum, "glutdrache") + drachen_massstab(raum, "funkendrache")) / 2
    return {"drache": name, "faktor": round(m, 4), **extra}

GERAETE_LABOR = {
    "blutprobenkasten": {"requisite": "blutprobenkasten"},
    "pigmentprisma": {"requisite": "pigmentprisma"},
    "erbfolgeAbakus": {"requisite": "erbfolgeAbakus"},
    "messstand": {"requisite": "messstand"},
    "wissenschaftler-tieraerztin": {"figur": "hella"},
    "wissenschaftler-talentspaeher": {"figur": "rudi"},
}


def _insitu(belegung: dict) -> dict:
    return {k: {**v, "insitu": True} for k, v in belegung.items()}


SZENEN: dict[str, dict] = {}
for _s in (1, 2, 3):
    SZENEN[f"labor-{_s}-sprites"] = {"raum": "labor", "hg": str(_s), "belegung": GERAETE_LABOR,
                                     "titel": f"Labor Stufe {_s} – Sprites mit Schlagschatten (Verfahren B)"}
    SZENEN[f"labor-{_s}"] = {"raum": "labor", "hg": str(_s), "belegung": _insitu(GERAETE_LABOR),
                             "titel": f"Labor Stufe {_s} – in situ, wo vorhanden (A), sonst Sprite (B)"}

# ------------------------------------------------------------------ Gestütsübersicht
def _hof(stufen: dict, jahreszeit: str, ruhe: list[str], winter: bool = False) -> dict:
    b: dict = {}
    breiten = {"stall": [250, 290, 345], "labor": [215, 265, 300], "bruthaus": [190, 225, 275],
               "kontor": [225, 250, 285], "sonnenwiese": [250, 272]}
    for g, s in stufen.items():
        if s:
            b[f"gebaeude-{g}"] = {"requisite": g, "stufe": s, "winter": winter, "b": breiten[g][s - 1]}
        elif g != "sonnenwiese":
            b[f"bauplatz-{g}"] = {"requisite": "bauplatz", "winter": winter, "b": 92}
    b["bauplatz-frei"] = {"requisite": "bauplatz", "winter": winter, "b": 92}
    b["tor"] = {"requisite": "tor", "winter": winter, "b": 175}
    for i, d in enumerate(ruhe, start=1):
        b[f"ruhe-{i}"] = {"drache": d, "spiegeln": i % 2 == 0}
    b["streifen-2"] = {"drache": "aschherz"}
    b["besucher-1"] = {"figur": "jost"}
    return b


SZENEN["hof-fruehling-anfang"] = {"raum": "hof", "hg": "1", "jahreszeit": "fruehling", "titel":
                                  "Hof, Frühling – Start (alle Gebäude Stufe 1, Labor fehlt)",
                                  "belegung": _hof({"stall": 1, "bruthaus": 1, "labor": 0, "kontor": 1,
                                                    "sonnenwiese": 1}, "fruehling", ["kupferglanz"])}
SZENEN["hof-sommer-stufe2"] = {"raum": "hof", "hg": "1", "jahreszeit": "sommer", "titel": "Hof, Sommer – Stufe 2",
                               "belegung": _hof({"stall": 2, "bruthaus": 2, "labor": 2, "kontor": 2,
                                                 "sonnenwiese": 2}, "sommer", ["kupferglanz", "glutfunke",
                                                                               "funkenfeder"])}
SZENEN["hof-winter-stufe3"] = {"raum": "hof", "hg": "1", "jahreszeit": "winter", "titel":
                               "Hof, Winter – Stufe 3 mit Winterfassungen",
                               "belegung": _hof({"stall": 3, "bruthaus": 3, "labor": 3, "kontor": 3,
                                                 "sonnenwiese": 2}, "winter", ["kupferglanz", "glutfunke"], True)}

# ------------------------------------------------------------------ Stall
_STALL_DRACHEN = ["aschherz", "funkenfeder", "moosschwinge", "glutfunke", "kupferglanz", "steinklaue", "wolkensang",
                  "aschherz"]
_FUTTER = ["hammel", "beeren", "fisch", "kohle", "erz", "hammel", "fisch", "leer"]
_ROSETTEN = [["gold"], [], ["silber", "bronze"], ["gold", "gold", "silber"], [], ["bronze"], [], []]
for _s in (1, 2, 3):
    _n = len(STALL_FRONT_GEMESSEN[_s]["tueren"])
    _b = {}
    for _i in range(1, _n + 1):
        if _i < _n or _s == 1:
            # Kopf über der Tür; der zweite frisst am Trog, jeder dritte schaut nach links
            _b[f"{'fressen' if _i == 2 else 'tuer'}-{_i}"] = _nah(_STALL_DRACHEN[_i - 1], spiegeln=_i % 3 == 0)
            _b[f"trog-{_i}"] = {"requisite": "tuertrog", "variante": _FUTTER[_i - 1]}
            _b[f"schild-{_i}"] = {"requisite": "namensschild"}
            for _j, _r in enumerate(_ROSETTEN[_i - 1], start=1):
                _b[f"rosette-{_i}-{_j}"] = {"requisite": "rosette-tuer", "variante": _r}
    _b["tafel"] = {"requisite": "schiefertafel"}
    _b["person-1"] = {"figur": "jost"}
    SZENEN[f"stall-{_s}"] = {"raum": "stall", "hg": str(_s), "belegung": _b,
                             "titel": f"Stall Stufe {_s} von vorn – Köpfe über der Tür, Trog, Schild und Rosetten an "
                                      "der Tür (letzte Box frei)"}

# ------------------------------------------------------------------ Händlerhof
SZENEN["haendlerhof"] = {"raum": "haendlerhof", "hg": "1", "titel": "Händlerhof – drei Drachen im Angebot, Händlerin",
                         "belegung": {"platz-1": _nah("moosschwinge"), "platz-2": _nah("aschherz", spiegeln=True),
                                      "platz-3": _nah("funkenfeder"), "haendlerin": {"figur": "haendlerin"}}}

# ------------------------------------------------------------------ Boxansicht
for _s in (1, 2, 3):
    SZENEN[f"box-{_s}"] = {"raum": "box", "hg": str(_s), "titel": f"Boxansicht Stufe {_s} – Glutdrache, Trog, "
                           "Tagewerk-Gegenstände", "belegung": {
                               "drache": {"drache": "aschherz"}, "trog": {"requisite": "trog", "variante": "fisch"},
                               "buerste": {"requisite": "buerste"}, "spielzeug": {"requisite": "spielzeug"},
                               "leckerbissen": {"requisite": "leckerbissen"}, "sattel": {"requisite": "sattel"}}}

# ------------------------------------------------------------------ Bruthaus
_SCHALEN = [[196, 120, 80], [120, 150, 170], [215, 200, 150], [150, 90, 120], [110, 140, 90], [220, 170, 100]]
for _s, _n, _feuer, _v in ((1, 2, "flammen", "schwach"), (2, 4, "flammen", "mittel"), (3, 6, "flammen", "stark")):
    _b = {"feuer": {"requisite": _feuer, "variante": _v}, "thermometer": {"requisite": "thermometer-gemalt"},
          "schierlampe": {"requisite": "schierlampe"}}
    for _i in range(1, _n + 1):
        _b[f"nest-{_i}"] = {"requisite": "nest"}
        if _i != 2:
            _b[f"ei-{_i}"] = {"ei": _SCHALEN[_i - 1]}
    _b["schluepfling-2"] = {"drache": "funkenfeder", "faktor": round(drachen_massstab("brut", "funkendrache") * 0.35, 4)}
    SZENEN[f"bruthaus-{_s}"] = {"raum": "bruthaus", "hg": str(_s), "belegung": _b,
                                "titel": f"Bruthaus Stufe {_s} – {_n} Nester, Flammen {_v}, Thermometer, Eier (Platzhalter)",
                                "licht": [{"x": 0.49, "y": 0.47, "farbe": [255, 160, 70],
                                           "staerke": {"schwach": 0.06, "mittel": 0.14, "stark": 0.24}[_v]}]}

# ------------------------------------------------------------------ Kontor
for _s, _post in ((1, "wenig"), (2, "mittel"), (3, "viel")):
    _b = {"post": {"requisite": "post", "variante": _post}, "abreisskalender": {"requisite": "abreisskalender"}}
    for _j, _p in enumerate(["gold", "silber", "bronze", "silber"][: _s + 1], start=1):
        _b[f"pokal-{(_j - 1) // 3 + 1}-{(_j - 1) % 3 + 1}"] = {"requisite": "pokal", "variante": _p}
    for _j, _r in enumerate(["blau", "rot", "gelb", "blau", "blau"][: _s + 2], start=1):
        _b[f"rosette-{(_j - 1) // 4 + 1}-{(_j - 1) % 4 + 1}"] = {"requisite": "rosette", "variante": _r}
    SZENEN[f"kontor-{_s}"] = {"raum": "kontor", "hg": str(_s), "belegung": _b,
                              "titel": f"Kontor Stufe {_s} – Poststapel {_post}, Pokale, Rosetten"}

# ------------------------------------------------------------------ Stadt
SZENEN["stadt"] = {"raum": "stadt", "hg": "1", "titel": "Stadt – leeres Gehege, Händler, Bewerber, Schaufenster, Aushänge",
                   "belegung": {
                       "plakat-1": {"requisite": "aushang", "variante": "rennen"},
                       "plakat-2": {"requisite": "aushang", "variante": "schau"},
                       "plakat-3": {"requisite": "aushang", "variante": "rennen"},
                       "drachenhaendler": {"figur": "drachenhaendler"}, "geraetehaendler": {"figur": "geraetehaendler"},
                       "bewerber-1": {"figur": "rudi"}, "bewerber-2": {"figur": "marga"},
                       "bewerber-3": {"figur": "wendel"},
                       "schaufenster-1": {"sprite": "labor/pigmentprisma", "welt": {"h": 150}, "ohne_schatten": True},
                       "schaufenster-2": {"sprite": "labor/erbfolgeAbakus", "welt": {"h": 140}, "ohne_schatten": True},
                       "schaufenster-3": {"sprite": "labor/blutprobenkasten", "welt": {"h": 100}, "ohne_schatten": True},
                   }}

# ================================================================== Worst Case (Pflichtprüfung, pruefen.py)
# Je Raum und Stufe alle Requisiten gleichzeitig: alle Geräte gekauft, alle Nester belegt, alle Pokale …
VOLL: dict[str, dict] = {}
for _s in (1, 2, 3):
    VOLL[f"labor-{_s}-voll"] = {"raum": "labor", "hg": str(_s), "belegung": _insitu(GERAETE_LABOR),
                                "titel": f"Labor Stufe {_s} – Worst Case: alle Geräte (in situ, sonst Sprite) und "
                                         "beide Wissenschaftler"}
    VOLL[f"labor-{_s}-voll-sprites"] = {"raum": "labor", "hg": str(_s), "belegung": GERAETE_LABOR,
                                        "titel": f"Labor Stufe {_s} – Worst Case nur mit Sprites (Verfahren B)"}
for _s, _n, _feuer in ((1, 2, "flammen"), (2, 4, "flammen"), (3, 6, "flammen")):
    _b = {"feuer": {"requisite": _feuer, "variante": "stark"}, "thermometer": {"requisite": "thermometer-gemalt"},
          "schierlampe": {"requisite": "schierlampe"}}
    for _i in range(1, _n + 1):
        _b[f"nest-{_i}"] = {"requisite": "nest"}
        if _i < _n:                       # ein Nest hält ein Ei oder einen Schlüpfling
            _b[f"ei-{_i}"] = {"ei": _SCHALEN[_i - 1]}
    _b[f"schluepfling-{_n}"] = {"drache": "glutfunke", "faktor": round(drachen_massstab("brut", "glutdrache") * 0.4, 4)}
    # Kinderstube (Panorama, 2026-11-13): erwachsene Glutdrachen – das größte Jungtier, das hier aufwächst
    for _k, (_x, _y, _t) in enumerate(BRUTHAUS_GEMESSEN[_s]["kinderstube"], start=1):
        _b[f"kinderstube-{_k}"] = {"drache": "referenz-glutdrache", "faktor": round(drachen_massstab("brut", "glutdrache"), 4),
                                   "spiegeln": _k == 2}
    VOLL[f"bruthaus-{_s}-voll"] = {"raum": "bruthaus", "hg": str(_s), "belegung": _b,
                                   "titel": f"Bruthaus Stufe {_s} – Worst Case: {_n} Nester mit Eiern, Schlüpfling, "
                                            "Schierlampe, Feuer stark",
                                   "licht": [{"x": 0.49, "y": 0.47, "farbe": [255, 160, 70], "staerke": 0.24}]}
for _s in (1, 2, 3):
    _b = {"post": {"requisite": "post", "variante": "viel"}, "abreisskalender": {"requisite": "abreisskalender"}}
    for _f in (1, 2, 3):
        for _j, _p in enumerate(("gold", "silber", "bronze"), start=1):
            _b[f"pokal-{_f}-{_j}"] = {"requisite": "pokal", "variante": _p}
    for _r in (1, 2):
        for _j, _f in enumerate(("blau", "rot", "gelb", "blau"), start=1):
            _b[f"rosette-{_r}-{_j}"] = {"requisite": "rosette", "variante": _f}
    VOLL[f"kontor-{_s}-voll"] = {"raum": "kontor", "hg": str(_s), "belegung": _b,
                                 "titel": f"Kontor Stufe {_s} – Worst Case: 9 Pokale, 8 Rosetten, Poststapel hoch, Kalender"}
for _s, _n in ((1, 3), (2, 5), (3, 8)):
    # größte Köpfe (Glutdrache) an jeder Tür, abwechselnd nach links und rechts, alle mit drei Rosetten, Trog und Schild;
    # dazu drei Drachen in der Notunterbringung, Tafel, Warnschild, Stallbursche und Coach
    _b = {}
    for _i in range(1, _n + 1):
        _b[f"tuer-{_i}"] = _nah("referenz-glutdrache", spiegeln=_i % 2 == 0)
        _b[f"trog-{_i}"] = {"requisite": "tuertrog", "variante": "hammel"}
        _b[f"schild-{_i}"] = {"requisite": "namensschild"}
        _b.update({f"rosette-{_i}-{_j}": {"requisite": "rosette-tuer", "variante": "gold"} for _j in (1, 2, 3)})
    _b.update({"not-1": _nah("aschherz"), "not-2": _nah("referenz-himmelsdrache"), "not-3": _nah("funkenfeder"),
               "tafel": {"requisite": "schiefertafel"}, "warnschild": {"requisite": "warnschild"},
               "person-1": {"figur": "jost"}, "person-2": {"figur": "wendel"}})
    VOLL[f"stall-{_s}-voll"] = {"raum": "stall", "hg": str(_s), "belegung": _b,
                                "titel": f"Stall Stufe {_s} von vorn – Worst Case: {_n} Glutdrachen-Köpfe, je drei "
                                         "Rosetten, Notunterbringung (3), Tafel, Warnschild, Personal"}
VOLL["haendlerhof-voll"] = {"raum": "haendlerhof", "hg": "1", "titel": "Händlerhof – Worst Case: 4 große Drachen",
                            "belegung": {"platz-1": _nah("referenz-himmelsdrache"),
                                         "platz-2": _nah("referenz-glutdrache", spiegeln=True),
                                         "platz-3": _nah("referenz-himmelsdrache"),
                                         "platz-4": _nah("referenz-glutdrache", spiegeln=True),
                                         "haendlerin": {"figur": "haendlerin"}}}
for _s in (1, 2, 3):
    VOLL[f"box-{_s}-voll"] = {**SZENEN[f"box-{_s}"], "titel": f"Boxansicht Stufe {_s} – Worst Case: alle Gegenstände"}
VOLL["stadt-voll"] = {**SZENEN["stadt"], "titel": "Stadt – Worst Case: Händler, Bewerber, Schaufenster, drei Aushänge"}
VOLL["stadt-voll"]["belegung"] = {**SZENEN["stadt"]["belegung"],
                                  "schaufenster-4": {"sprite": "labor/messstand", "welt": {"h": 300},
                                                     "ohne_schatten": True},
                                  "schaufenster-5": {"sprite": "bruthaus/schierlampe", "welt": {"h": 150},
                                                     "ohne_schatten": True}}
_voll_hof = _hof({"stall": 3, "bruthaus": 3, "labor": 3, "kontor": 3, "sonnenwiese": 2}, "sommer",
                 ["aschherz", "glutfunke", "kupferglanz", "moosschwinge"])
_voll_hof.update({f"streifen-{i}": {"drache": "aschherz"} for i in range(1, 7)})
_voll_hof.update({f"besucher-{i}": {"figur": f} for i, f in enumerate(("jost", "drachenhaendler", "hella"), 1)})
VOLL["hof-voll"] = {"raum": "hof", "hg": "1", "jahreszeit": "sommer", "belegung": _voll_hof,
                    "titel": "Hof – Worst Case: alle Gebäude Stufe 3, 4 Ruheständler, Streifpunkte, Besucher"}
_voll_hof1 = _hof({"stall": 0, "bruthaus": 0, "labor": 0, "kontor": 0, "sonnenwiese": 1}, "winter", [], True)
VOLL["hof-voll-bauplaetze"] = {"raum": "hof", "hg": "1", "jahreszeit": "winter", "belegung": _voll_hof1,
                               "titel": "Hof, Winter – alle Bauplätze leer (Schilder, Wiese, Tor in Winterfassung)"}
SZENEN.update(VOLL)
