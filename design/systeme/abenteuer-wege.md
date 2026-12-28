# Wege durch die Abenteuer

> Erzeugt aus den Spieldaten mit `npm run abenteuer:wege` (`werkzeuge/abenteuer/`), nicht von Hand ändern. Regeln dahinter: [ADR 0065](../entscheidungen/0065-erzaehlwissen-und-graph.md).

Fett: Abenteuer und Schatzsuchen (eine Kette von Szenen). Rund: freie Szenen eines Ausflugs. Sechseck: Expeditionen. Doppelter Rand: Werkbank.
Gestrichelt: bringt ein Gerücht. Dicker Pfeil: muss vorher abgeschlossen sein. Dünner Pfeil: bringt, was dort gebraucht wird.
Die Rezepte der Bannstücke warten außerdem alle auf `odila-stube`.

## Verbundene Abenteuer

```mermaid
flowchart LR
  ruinen_mosaik("Das Mosaik im Burghof")
  kette_drachenreiter["<b>Der Helm des Drachenreiters</b>"]
  kette_erstarrterHandschuh["<b>Der erstarrte Handschuh</b>"]
  kette_geroellEi["<b>Das Ei unter dem Geröll</b>"]
  kette_bienenwachs["<b>Imker Bodes Bienenschwarm</b>"]
  geroell_geruecht("Die Hirtin am Geröllhang")
  kette_nameImMoos["<b>Der Name im Moos</b>"]
  kette_odilasEinsiedelei["<b>Odilas Einsiedelei</b>"]
  rezept_handschuhWaermen[["Werkbank: Den Reiterhandschuh wachsen und wärmen"]]
  wald_vogelsang("Der Kreis ohne Vogelsang")
  kette_kreideklippe["<b>Die weiße Kreideader</b>"]
  ruinen_glockenstuhl("Der Glockenstuhl der Kapelle")
  kette_stummeGlocke["<b>Die stumme Glocke</b>"]
  bergsee_einsiedelei("Rauch über der Einsiedelei")
  bergsee_dohle("Die Dohle über dem See")
  kette_ruheDesFahlen["<b>Die Ruhe des Fahlen</b>"]
  kette_vergessenesGewoelbe["<b>Das vergessene Gewölbe</b>"]
  kette_harzoel["<b>Das Bernstein-Harzöl</b>"]
  kette_odilaHarfe["<b>Neue Saiten für die Windharfe</b>"]
  kette_meilerasche["<b>Die Asche des alten Meilers</b>"]
  kette_steinernesEi["<b>Das steinerne Ei</b>"]
  rezept_namensbandPolieren[["Werkbank: Das Namensband reinigen und polieren"]]
  ruinen_dohlen("Dohlen im Glockenstuhl")
  kette_wilddrachenhorn["<b>Das Horn des uralten Wilddrachen</b>"]
  kette_glockenklang["<b>Odilas alte Gießhütte</b>"]
  kette_kaltesLicht["<b>Das kalte Licht</b>"]
  rezept_laterneEntzuenden[["Werkbank: Die kalte Laterne warm entzünden"]]
  kette_waechterSteinkreis["<b>Der Wächter am Steinkreis</b>"]
  rezept_windharfeStimmen[["Werkbank: Die Windharfe neu bespannen"]]
  rezept_steineiWaermen[["Werkbank: Das steinerne Ei durchwärmen"]]
  wolkenkamm_horst("Der verlassene Horst")
  wolkenkamm_abdruck("Abdruck im Schnee")
  rezept_glockenKloeppel[["Werkbank: Einen Glockenklöppel schmieden"]]
  kueste_strandgut("Die Strandgutsammlerin")
  kette_netzdieb["<b>Der Netzdieb von Salzhafen</b>"]
  nebelinseln_lied("Das Lied im Steinkreis")
  kette_nebelkrone["<b>Die Krone der Nebelinseln</b>"]
  netzdieb_geruecht("Der leere Netzpfahl")
  nebelinseln_landung("Landung im Nebel")
  ruinen_mosaik -.->|Gerücht| kette_drachenreiter
  nebelinseln_landung -.->|Gerücht| kette_nebelkrone
  kette_stummeGlocke ==> bergsee_dohle
  kette_odilasEinsiedelei ==> ruinen_glockenstuhl
  wolkenkamm_horst -.->|Gerücht| kette_wilddrachenhorn
  wolkenkamm_abdruck -.->|Gerücht| kette_wilddrachenhorn
  ruinen_dohlen -.->|Gerücht| kette_stummeGlocke
  ruinen_glockenstuhl -.->|Gerücht| kette_stummeGlocke
  kette_wilddrachenhorn -.->|Gerücht| kette_stummeGlocke
  kette_odilasEinsiedelei ==> kette_stummeGlocke
  kueste_strandgut -.->|Gerücht| kette_kaltesLicht
  kette_netzdieb -.->|Gerücht| kette_kaltesLicht
  bergsee_einsiedelei -.->|Gerücht| kette_odilasEinsiedelei
  bergsee_dohle -.->|Gerücht| kette_odilasEinsiedelei
  kette_stummeGlocke ==> kette_odilasEinsiedelei
  nebelinseln_lied -.->|Gerücht| kette_waechterSteinkreis
  kette_nebelkrone -.->|Gerücht| kette_waechterSteinkreis
  netzdieb_geruecht -.->|Gerücht| kette_netzdieb
  geroell_geruecht -.->|Gerücht| kette_geroellEi
  kette_drachenreiter -.->|Gerücht| kette_erstarrterHandschuh
  kette_geroellEi -.->|Gerücht| kette_erstarrterHandschuh
  wald_vogelsang -.->|Gerücht| kette_nameImMoos
  kette_bienenwachs -.->|Gerücht| kette_nameImMoos
  kette_kreideklippe -.->|Gerücht| kette_steinernesEi
  kette_odilasEinsiedelei -.->|Gerücht| kette_ruheDesFahlen
  kette_vergessenesGewoelbe ==> kette_ruheDesFahlen
  kette_odilasEinsiedelei -.->|Gerücht| kette_vergessenesGewoelbe
  kette_stummeGlocke -.->|Gerücht| kette_glockenklang
  kette_kaltesLicht -.->|Gerücht| kette_harzoel
  kette_odilasEinsiedelei ==> kette_harzoel
  kette_waechterSteinkreis -.->|Gerücht| kette_odilaHarfe
  kette_odilasEinsiedelei ==> kette_odilaHarfe
  kette_erstarrterHandschuh -.->|Gerücht| kette_bienenwachs
  kette_odilasEinsiedelei ==> kette_bienenwachs
  kette_nameImMoos -.->|Gerücht| kette_kreideklippe
  kette_odilasEinsiedelei ==> kette_kreideklippe
  rezept_namensbandPolieren -->|gelöst| kette_kreideklippe
  kette_steinernesEi -.->|Gerücht| kette_meilerasche
  kette_odilasEinsiedelei ==> kette_meilerasche
  kette_glockenklang -->|Echte Glockenbronze| rezept_glockenKloeppel
  kette_harzoel -->|Bernstein-Harzöl| rezept_laterneEntzuenden
  kette_odilaHarfe -->|Messing-Harfensaiten| rezept_windharfeStimmen
  kette_bienenwachs -->|Bienenwachs-Sattelfett| rezept_handschuhWaermen
  kette_kreideklippe -->|Feine Polierkreide| rezept_namensbandPolieren
  kette_meilerasche -->|Feine Meilerasche| rezept_steineiWaermen
```

```mermaid
flowchart LR
  kueste_fischer("Der alte Fischer")
  kette_wrack["<b>Das Wrack in der Bucht</b>"]
  expedition_nordklippen{{"Expedition: Die Nordklippen"}}
  rezept_schluessel[["Werkbank: Den Schlüssel schmieden"]]
  rezept_ring[["Werkbank: Den Granat fassen"]]
  expedition_kristallhoehlen{{"Expedition: Die Kristallhöhlen"}}
  ruinen_truhe("Die eiserne Truhe")
  rezept_fernrohr[["Werkbank: Ein Fernrohr bauen"]]
  expedition_wildweiden{{"Expedition: Die wilden Weiden"}}
  expedition_himmelsgletscher{{"Expedition: Der Himmelsgletscher"}}
  expedition_wolkenterrassen{{"Expedition: Die Wolkenterrassen"}}
  kueste_fischer -.->|Gerücht| kette_wrack
  rezept_schluessel -->|Alter Schlüssel| ruinen_truhe
  expedition_nordklippen -->|Zerbrochener Schlüssel| rezept_schluessel
  expedition_nordklippen -->|Roher Granat| rezept_ring
  expedition_kristallhoehlen -->|Kristalllinse| rezept_fernrohr
  ruinen_truhe -->|Messingrohr| rezept_fernrohr
  kette_wrack ==> expedition_nordklippen
  expedition_nordklippen -.->|Gerücht| expedition_kristallhoehlen
  ruinen_truhe -.->|Gerücht| expedition_himmelsgletscher
  rezept_fernrohr -->|Fernrohr| expedition_himmelsgletscher
  expedition_kristallhoehlen -.->|Gerücht| expedition_wildweiden
  rezept_fernrohr -->|Fernrohr| expedition_wolkenterrassen
```

```mermaid
flowchart LR
  kette_burgbrunnen["<b>Das Gespenst im Burgbrunnen</b>"]
  brunnen_magnet("Was im Brunnen liegt")
  brunnen_geruecht("Ziegen an der Burgmauer")
  rezept_magnetangel[["Werkbank: Eine Magnetangel bauen"]]
  kette_gefallenerStern["<b>Der gefallene Stern</b>"]
  stern_geruecht("Sternenwarte am Wachturm")
  kette_burgbrunnen ==> brunnen_magnet
  rezept_magnetangel -->|Magnetangel| brunnen_magnet
  brunnen_geruecht -.->|Gerücht| kette_burgbrunnen
  stern_geruecht -.->|Gerücht| kette_gefallenerStern
  kette_gefallenerStern -->|Sternsplitter| rezept_magnetangel
```

## Abenteuer für sich

```mermaid
flowchart LR
  wald_baumstamm("Der umgestürzte Baum")
  kette_koehlerin["<b>Der Schatz der Köhlerin</b>"]
  bruch_geruecht("Die Pilzsammlerin am Bruch")
  kette_erlenbruch["<b>Irrlichter im Erlenbruch</b>"]
  post_hohlweg("Der Postkarren im Hohlweg")
  kette_drachenpost["<b>Die Drachenpost</b>"]
  leuchten_geruecht("Der Krabbenfischer am Wasser")
  kette_meeresleuchten["<b>Meeresleuchten</b>"]
  lichterfest_geruecht("Spiegelglattes Wasser")
  kette_lichterfest["<b>Das Lichterfest am Bergsee</b>"]
  schlitten_geruecht("Schlitten am Waldrand")
  kette_schlittenbahn["<b>Die längste Schlittenbahn der Welt</b>"]
  wald_baumstamm -.->|Gerücht| kette_koehlerin
  bruch_geruecht -.->|Gerücht| kette_erlenbruch
  post_hohlweg -.->|Gerücht| kette_drachenpost
  leuchten_geruecht -.->|Gerücht| kette_meeresleuchten
  lichterfest_geruecht -.->|Gerücht| kette_lichterfest
  schlitten_geruecht -.->|Gerücht| kette_schlittenbahn
```
