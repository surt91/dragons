/**
 * Fenster und Zustände der Oberflächenprüfung (je Eintrag ein Test in `oberflaeche.pw.ts`) und die Liste der
 * erwarteten Befunde.
 *
 * Optionen je Eintrag: `fokus` (Element zeigen und fokussieren), `zeige` (Element in den Blick rollen), `waehle`
 * ([Auswahlfeld, Wert] oder eine Liste davon setzen), `aufklappen` (<details> öffnen), `minispiel` (Minispiel mit `halt=<s>`: warten, bis es
 * dort steht – Haken `data-angehalten`), `gross: false` (ohne Aufnahme mit großer Schrift), `klick` (ein oder mehrere
 * Elemente nacheinander anklicken, z. B. erst „Umräumen“ im Trophäenzimmer).
 */

export type Optionen = { fokus?: string; zeige?: string; waehle?: readonly [string, string] | readonly (readonly [string, string])[]; aufklappen?: string; minispiel?: boolean; gross?: boolean; klick?: string | readonly string[] };
export type Eintrag = [name: string, adresse: string, groesse?: [number, number], optionen?: Optionen];
export type Erwartet = { aufnahme: string; art: string; wo?: string; grund: string; datum: string };

/** Name → Adresse (Vorführstand und Fenster), Format und Optionen; je Eintrag ein Test. */
/** Prüfformate der Räume (Breite × Höhe). */
const FORMATE: [number, number][] = [[1280, 720], [1600, 900], [1920, 1080], [1280, 1024]];

export const FENSTER: Eintrag[] = [
  ['01-einstieg', '?demo=start#/hof?fenster=einstieg'],
  ['02-steckbrief', '?demo=ausgebaut#/box/D3?fenster=steckbrief:D3'],
  ['02b-steckbrief-laufbahn', '?demo=ausgebaut#/box/D3?fenster=steckbrief:D3:laufbahn'],
  ['03-steckbrief-lebensbuch', '?demo=ausgebaut#/box/D3?fenster=steckbrief:D3:lebensbuch'],
  ['04-steckbrief-gene', '?demo=ausgebaut#/box/D3?fenster=steckbrief:D3:gene'],
  // Daumenregister mit Tastaturfokus: Zettel mit dem Namen und Statuszeile
  ['04b-steckbrief-register-fokus', '?demo=ausgebaut#/box/D3?fenster=steckbrief:D3:gene', [1600, 900], { fokus: '[data-daumenregister] [role="tab"]:nth-child(4)' }],
  ['05-steckbrief-abstammung', '?demo=ausgebaut#/box/D3?fenster=steckbrief:D3:abstammung'],
  ['05b-vergleich', '?demo=ausgebaut#/box/D3?fenster=vergleich:D3'],
  ['05c-vergleich-gene', '?demo=zucht#/kontor?fenster=vergleich:D1:D3', [1600, 900], { zeige: '[data-vergleich-gene]' }],
  ['06-zuwendung', '?demo=ausgebaut#/box/D3?fenster=zuwendung:D3'],
  ['07-name', '?demo=ausgebaut#/box/D3?fenster=name:D3'],
  ['08-futterplan', '?demo=ausgebaut#/stall?fenster=futterplan:D3'],
  ['09-futterplaene', '?demo=ausgebaut#/stall?fenster=plaene'],
  ['10-plan-der-jahreszeit', '?demo=start#/hof?fenster=jahreszeit'],
  ['10b-plan-der-jahreszeit-1280', '?demo=ausgebaut#/stall?fenster=jahreszeit', [1280, 720]],
  ['11-halt', '?demo=schlupf#/bruthaus?fenster=halt'],
  ['12-rueckfrage-weiter', '?demo=start#/hof?fenster=weiterFragen'],
  ['13-ausflug', '?demo=ausgebaut#/box/D3?fenster=ausflug:D3'],
  ['14-technik', '?demo=ausgebaut#/box/D3?fenster=technik:D3'],
  ['15-bindungsmoment', '?demo=ausgebaut#/kontor?fenster=bindungsmoment:erster'],
  ['16-kinderstube', '?demo=kinderstube#/bruthaus?fenster=kinderstube'],
  ['16b-kinderstube-leer', '?demo=ausgebaut#/bruthaus?fenster=kinderstube'],
  ['17-standardtafel', '?demo=ausgebaut#/kontor?fenster=standardtafel:funkendrache:D3'],
  ['18-jahreswertung', '?demo=ausgebaut#/kontor?fenster=jahreswertung'],
  ['18b-chronik', '?demo=zucht#/kontor?fenster=chronik'],
  ['18c-chronik-1280', '?demo=zucht#/kontor?fenster=chronik', [1280, 720]],
  ['18d-chronik-leer', '?demo=start#/kontor?fenster=chronik'],
  ['18e-foto', '?demo=ausgebaut#/box/D3?fenster=foto:D3'],
  ['18f-foto-feinheiten', '?demo=ausgebaut#/box/D3?fenster=foto:D3', [1280, 720], { klick: '[data-foto-schritt="fein"]' }],
  ['18g-foto-bild', '?demo=ausgebaut#/box/D3?fenster=foto:D3', undefined, { klick: '[data-foto-schritt="bild"]' }],
  ['18h-album', '?demo=ausgebaut#/box/D3?fenster=foto:D3', undefined, { klick: '[data-foto-einkleben] button' }],
  ['18i-album-leer', '?demo=start#/kontor?fenster=album'],
  ['19-freie-box', '?demo=ausgebaut#/stall?fenster=freieBox'],
  ['20-ei', '?demo=zucht#/bruthaus?fenster=ei:gelege'],
  ['21-eierkiste', '?demo=zucht#/bruthaus?fenster=eierkiste'],
  ['22-temperatur', '?demo=ausgebaut#/bruthaus?fenster=temperatur'],
  ['23-paarungsbuch', '?demo=zucht#/bruthaus?fenster=paarung'],
  ['24-geraet', '?demo=zucht#/labor?fenster=geraet:musterlinse'],
  ['25-labortafel', '?demo=zucht#/labor?fenster=geraete'],
  ['26-zuchtbuch', '?demo=zucht#/kontor?fenster=zuchtbuch:D3'],
  ['26b-zuchtbuch-merkmalsspur', '?demo=zucht#/kontor?fenster=zuchtbuch:D3:PAT', [1600, 900], { zeige: '[data-spuren]' }],
  ['27-zuchtbuch-plaetze', '?demo=zucht#/kontor?fenster=zuchtbuch:eingetragen'],
  ['28-deckkatalog', '?demo=zucht#/stadt?fenster=deckkatalog'],
  ['29-farbschlaege', '?demo=zucht#/stadt?fenster=farbschlag'],
  ['30-verbandshaus', '?demo=zucht#/stadt?fenster=verbandshaus'],
  ['31-spielstaende', '?demo=zucht#/hof?fenster=spielstaende'],
  ['31b-gestuete', '?demo=zucht#/hof?fenster=gestuete'],
  ['32-person', '?demo=ausgebaut#/stall?fenster=person:stallbursche'],
  ['33-gesindeboerse', '?demo=ausgebaut#/stadt?fenster=gesinde'],
  ['34-drachenhaendlerin', '?demo=ausgebaut#/haendlerhof?fenster=haendler'],
  ['35-feinmechaniker', '?demo=zucht#/stadt?fenster=geraetehaendler'],
  ['36-anschlagbrett', '?demo=ausgebaut#/stadt?fenster=anschlagbrett'],
  // Testmodus und Halt stehen hinter dem Hash (die Fensterschicht liest nur dort); vorn wirkten sie nicht
  ['37-minispiel', '?demo=ausgebaut#/stadt?fenster=minispiel:erster&test=gut&halt=4', [1600, 900], { minispiel: true }],
  ['37b-ringvorfuehrung-praesentation', '?demo=ausgebaut#/stadt?fenster=minispiel:erster&test=gut&halt=18', [1280, 720], { minispiel: true }],
  ['38-ergebnis', '?demo=ausgebaut#/kontor?fenster=ergebnis:letzter'],
  ['39-post', '?demo=ausgebaut#/kontor?fenster=post'],
  ['40-brief-bericht', '?demo=schlupf#/kontor?fenster=brief:zeitraum'],
  ['41-brief-schlupfbrief', '?demo=zucht#/kontor?fenster=brief:schlupfbrief'],
  ['42-brief-urkunde', '?demo=ausgebaut#/kontor?fenster=brief:urkunde'],
  ['43b-brief-amtlich', '?demo=ausgebaut#/kontor?fenster=brief:verband'],
  ['43c-brief-alltag-einladung', '?demo=ausgebaut#/kontor?fenster=brief:einladung'],
  ['44-kalender', '?demo=ausgebaut#/kontor?fenster=kalender'],
  ['45-pokalschrank', '?demo=ausgebaut&trophaeen=viele#/trophaeenzimmer?fenster=einraeumen:pokalschrank'],
  ['46-truhe', '?demo=ausgebaut#/kontor?fenster=finanzen'],
  ['47-notizbuch', '?demo=zucht#/kontor?fenster=notizbuch'],
  ['47b-eigene-zuchtziele', '?demo=zucht#/kontor?fenster=notizbuch:ziele', [1600, 900], { waehle: ['[data-wunschziel="farbe"]', 'Gold- oder Bernsteinton'] }],
  ['48-ahnengalerie', '?demo=zucht#/kontor?fenster=notizbuch:ahnen'],
  ['49-sonnenwiese', '?demo=ausgebaut#/hof?fenster=sonnenwiese'],
  ['50-menue', '?demo=ausgebaut#/hof?fenster=menue'],
  ['50b-menue-spielstand', '?demo=ausgebaut#/hof?fenster=menue', [1600, 900], { klick: '[data-fensterart] [role="tab"]:nth-child(3)' }],
  ['50c-menue-ueber', '?demo=ausgebaut#/hof?fenster=menue', [1600, 900], { klick: '[data-fensterart] [role="tab"]:nth-child(5)' }],
  ['51-handbuch', '?demo=ausgebaut#/kontor?fenster=handbuch:rueckdeckung'],
  ['52-ausbau', '?demo=ausgebaut#/hof?fenster=ausbau:stall'],
  ['53-bauplaene', '?demo=ausgebaut#/kontor?fenster=bauplaene'],
  // Lindwurm (ADR 0017, Vorführstand `lindwurm`): Händlerin, Deckkatalog, Standardtafel, verdeckte Flügel, Kriechwyvern
  ['54-lindwurm-haendlerin', '?demo=lindwurm#/haendlerhof?fenster=haendler'],
  ['54b-lindwurm-deckkatalog', '?demo=lindwurm#/stadt?fenster=deckkatalog:D112'],
  ['54c-lindwurm-standardtafel', '?demo=lindwurm#/kontor?fenster=standardtafel:lindwurm:D112'],
  ['54d-lindwurm-anschlagbrett', '?demo=lindwurm#/stadt?fenster=anschlagbrett', [1600, 900], { klick: '[data-disziplin-reiter="schau"]', waehle: ['[data-plakat="dorf-schau"] select', 'D112'] }],
  ['54e-lindwurm-ei', '?demo=lindwurm#/bruthaus?fenster=ei:gelege', [1600, 900], { zeige: '[data-info="verdeckteAnlage"]' }],
  ['54f-lindwurm-steckbrief-gene', '?demo=lindwurm#/box/D112?fenster=steckbrief:D112:gene', [1600, 900], { zeige: '[data-info="verdeckteAnlage"]' }],
  ['54g-kriechwyvern-steckbrief-gene', '?demo=lindwurm#/bruthaus?fenster=steckbrief:D120:gene', [1600, 900], { zeige: '[data-info="stummelfluegel"]' }],
  ['54h-kriechwyvern-zuchtbuch', '?demo=lindwurm#/kontor?fenster=zuchtbuch:D120'],
  ['54i-kriechwyvern-paarungsbuch', '?demo=lindwurm#/bruthaus?fenster=paarung:D6:K3F6'],
  ['54j-lindwurm-handbuch', '?demo=lindwurm#/kontor?fenster=handbuch:lindwurm'],
  ['54k-lindwurm-haendlerhof', '?demo=lindwurm#/haendlerhof'],
  ['54l-lindwurm-box', '?demo=lindwurm#/box/D112'],
  ['54m-lindwurm-haendlerhof-rechts', '?demo=lindwurm#/haendlerhof?blick=1'],
  ['54n-lindwurm-haendlerhof-hotspots', '?demo=lindwurm#/haendlerhof?hotspots'],
  ['54o-lindwurm-stall', '?demo=lindwurm#/stall'],
  ['54p-kriechwyvern-kinderstube', '?demo=lindwurm#/bruthaus?fenster=kinderstube:D120'],
  ['54q-kriechwyvern-bruthaus', '?demo=lindwurm#/bruthaus'],
  // Bodenrennen (ADR 0017): Minispiel am Boden in drei Phasen, Techniken, Ergebnis mit Gastgestüten, Kriechwyvern
  ...[8, 14, 26].map((t): Eintrag => [`55-bodenrennen-${t}s`, `?demo=lindwurm#/stadt?fenster=minispiel:erster&test=gut&halt=${t}`, [1600, 900], { gross: false, minispiel: true }]),
  ['55b-technik-lindwurm', '?demo=lindwurm#/box/D112?fenster=technik:D112'],
  ['55c-ergebnis-bodenrennen', '?demo=lindwurm#/kontor?fenster=ergebnis:letzter', [1600, 900], { aufklappen: 'details', zeige: '[data-startergebnis]' }],
  ['55d-kriechwyvern-steckbrief', '?demo=lindwurm#/bruthaus?fenster=steckbrief:D120'],
  // Zielschießen (ADR 0018, Vorführstand `zielschiessen`): drei Plakate, Minispiel in drei Phasen, Techniken, Ergebnis
  ['56-zielschiessen-anschlagbrett', '?demo=zielschiessen#/stadt?fenster=anschlagbrett'],
  ...[3, 8, 14].map((t): Eintrag => [`56b-zielschiessen-${t}s`, `?demo=zielschiessen#/stadt?fenster=minispiel:erster&test=gut&halt=${t}`, [1600, 900], { gross: false, minispiel: true }]),
  ['56c-zielschiessen-technik', '?demo=zielschiessen#/box/D3?fenster=technik:D3'],
  ['56d-zielschiessen-ergebnis', '?demo=zielschiessen#/kontor?fenster=ergebnis:letzter'],
  ['56e-zielschiessen-jahreswertung', '?demo=zielschiessen#/kontor?fenster=jahreswertung'],
  ['56f-zielschiessen-schiessmeister', '?demo=zielschiessen#/stall?fenster=person:schiessmeister-konrad'],
  // Trainingsplatz (ADR 0022, Vorführstand `trainingsplatz`): Anlagen, Lehrauftrag, Übungslauf, Meistertechniken, Bautisch
  ['57-trainingsplatz-anlage', '?demo=trainingsplatz#/trainingsplatz?fenster=anlage:flugparcours'],
  ['57b-trainingsplatz-anlage-ohne-coach', '?demo=trainingsplatz#/trainingsplatz?fenster=anlage:praesentationsring'],
  ['57c-lehrauftrag-laeuft', '?demo=trainingsplatz#/trainingsplatz?fenster=lehrauftrag:flugjockey-wendel'],
  ['57d-lehrauftrag-waehlen', '?demo=ausgebaut&stufen=flugparcours:2#/trainingsplatz?fenster=lehrauftrag:flugjockey-wendel'],
  ['57e-technik-meistertechnik', '?demo=trainingsplatz#/box/D1?fenster=technik:D1'],
  ['57f-bauplaene-trainingsplatz', '?demo=trainingsplatz#/kontor?fenster=bauplaene', [1600, 900], { zeige: '[data-bau-gruppe="trainingsplatz"]' }],
  ['57g-ausbau-anlage', '?demo=trainingsplatz#/kontor?fenster=ausbau:praesentationsring'],
  ['57h-uebungslauf', '?demo=trainingsplatz#/trainingsplatz?fenster=uebungslauf:D1:rennen-sprint'],
  ['57i-uebungslauf-6s', '?demo=trainingsplatz#/trainingsplatz?fenster=uebungslauf:D1:rennen-sprint&test=gut&halt=6', [1600, 900], { gross: false, minispiel: true }],
  ['57j-uebersicht-trainingsplatz', '?demo=trainingsplatz#/hof'],
  ['57k-trainingsplatz-hotspots', '?demo=trainingsplatz#/trainingsplatz?hotspots'],
  // Trophäenzimmer (ADR 0023, Vorführstand `trophaeenzimmer`): Einräumen, Truhe, Schubladenschrank, Erinnerung groß, Tür im Kontor
  ['58-trophaeenzimmer-einraeumen', '?demo=trophaeenzimmer#/trophaeenzimmer?fenster=einraeumen:pokalschrank'],
  ['58b-trophaeenzimmer-vitrine-fokus', '?demo=trophaeenzimmer#/trophaeenzimmer?fenster=einraeumen:vitrine', [1600, 900], { fokus: '[data-ort="lager"]' }],
  ['58c-trophaeenzimmer-truhe', '?demo=trophaeenzimmer#/trophaeenzimmer?fenster=truhe'],
  ['58d-trophaeenzimmer-schubladenschrank', '?demo=trophaeenzimmer#/trophaeenzimmer?fenster=schubladenschrank'],
  ['58e-trophaeenzimmer-erinnerung', '?demo=trophaeenzimmer#/trophaeenzimmer?fenster=erinnerung:2'],
  ['58f-trophaeenzimmer-gedenktafel', '?demo=trophaeenzimmer#/trophaeenzimmer?fenster=erinnerung:3'],
  ['58g-trophaeenzimmer-wandstueck', '?demo=trophaeenzimmer#/trophaeenzimmer?fenster=wandstueck:meisterurkunde'],
  ['58h-trophaeenzimmer-hotspots', '?demo=trophaeenzimmer#/trophaeenzimmer?hotspots'],
  ['58i-kontor-tuer', '?demo=trophaeenzimmer#/kontor?blick=1'],
  // Spieltest 2, Nr. 24 und 25: Preisverleihung nach einem Festtag bzw. der Ehrung, ein Stück groß, Modus „Umräumen“
  ['58r-preisverleihung', '?demo=trophaeenzimmer#/kontor?fenster=preisverleihung:letzter'],
  ['58r2-preisverleihung-champion', '?demo=trophaeenzimmer&trophaeen=champion#/kontor?fenster=preisverleihung:letzter'],
  ['58s-preisverleihung-ehrung', '?demo=trophaeenzimmer&trophaeen=viele#/kontor?fenster=preisverleihung:ehrung:1'],
  ['58t-trophaeenzimmer-stueck', '?demo=trophaeenzimmer#/trophaeenzimmer?fenster=stueck:0'],
  ['58u-trophaeenzimmer-umraeumen', '?demo=trophaeenzimmer#/trophaeenzimmer', [1600, 900], { klick: '[data-tz-bearbeiten]' }],
  ['58v-trophaeenzimmer-wandplatz', '?demo=trophaeenzimmer&stufen=kontor:3#/trophaeenzimmer?blick=0.65', [1600, 900], { klick: ['[data-tz-bearbeiten]', '[data-tz-einlage] [data-ablage="wandplatz:0"]', '[data-eintrag="fundstueck:wilddrachenhorn"]', '[data-tz-bearbeiten]'] }],
  ...[1, 2, 3].map((stufe): Eintrag => [`58j-trophaeenzimmer-stufe-${stufe}`, `?demo=trophaeenzimmer&stufen=kontor:${stufe}#/trophaeenzimmer`]),
  ['58k-trophaeenzimmer-leer', '?demo=start#/trophaeenzimmer'],
  // ADR 0026: leer je Stufe, freie Plätze nur beim Zeigen, Leiste der Truhe bzw. des Schubladenschranks, ein gewähltes Stück
  ...[2, 3].map((stufe): Eintrag => [`58l-trophaeenzimmer-leer-stufe-${stufe}`, `?demo=start&stufen=kontor:${stufe}#/trophaeenzimmer`]),
  ['58m-trophaeenzimmer-zeigen-pokalschrank', '?demo=trophaeenzimmer#/trophaeenzimmer?blick=0', [1600, 900], { klick: '[data-tz-bearbeiten]', fokus: '[data-ablage^="raster:pokalschrank:"][data-frei]' }],
  ['58n-trophaeenzimmer-zeigen-ehrenplatz', '?demo=trophaeenzimmer#/trophaeenzimmer?blick=0.3', [1600, 900], { klick: '[data-tz-bearbeiten]', fokus: '[data-ablage="ehrenplatz:1"]' }],
  ['58o-trophaeenzimmer-leiste-truhe', '?demo=trophaeenzimmer#/trophaeenzimmer?blick=1', [1600, 900], { klick: ['[data-tz-bearbeiten]', '[data-tz-einlage] [data-ablage="truhe"]'] }],
  ['58p-trophaeenzimmer-leiste-schubladenschrank', '?demo=trophaeenzimmer#/trophaeenzimmer?blick=1', [1280, 720], { klick: ['[data-tz-bearbeiten]', '[data-tz-einlage] [data-ablage="schubladenschrank"]'] }],
  ['58q-trophaeenzimmer-gewaehlt', '?demo=trophaeenzimmer#/trophaeenzimmer?blick=0.5', [1920, 1080], { klick: ['[data-tz-bearbeiten]', '[data-griff="fundstueck:kompass"]'] }],
  // Abenteuer Teil 2 (ADR 0024, Vorführstände `abenteuer` und `proben`): Abenteuerbuch je Seitenart, Wandkarte, Kontor,
  // Ausflug mit Probe, die kurzen Proben, Karte lesen, Ausrüstung beim Krämer
  ['59-abenteuerbuch-abgeschlossen', '?demo=abenteuer#/kontor?fenster=abenteuerbuch:wald'],
  ['59b-abenteuerbuch-im-verlauf', '?demo=abenteuer#/kontor?fenster=abenteuerbuch:ruinen'],
  ['59c-abenteuerbuch-geruecht', '?demo=abenteuer#/kontor?fenster=abenteuerbuch:kueste'],
  ['59d-abenteuerbuch-szenen', '?demo=abenteuer#/kontor?fenster=abenteuerbuch:bergsee'],
  ['59e-abenteuerbuch-leer', '?demo=start#/kontor?fenster=abenteuerbuch'],
  ['59f-wandkarte', '?demo=abenteuer#/kontor?fenster=karte'],
  ['59g-wandkarte-1280', '?demo=abenteuer#/kontor?fenster=karte', [1280, 720]],
  ['59g2-wandkarte-neu', '?demo=start#/kontor?fenster=karte', [1280, 720], { klick: '[data-karte-ziel="wald"]' }],
  ['59h-kontor-abenteuer-hotspots', '?demo=abenteuer#/kontor?hotspots'],
  ['59i-ausflug-karte-lesen', '?demo=abenteuer&ausflug=D1:ruinen#/box/D1?fenster=ausflug:D1'],
  ['59i2-ausflug-szenenbild-wachturm', '?demo=abenteuer&ausflug=D1:ruinen:ruinen-turm#/box/D1?fenster=ausflug:D1'],
  ['59i3-ausflug-szenenbild-wachturm-1280', '?demo=abenteuer&ausflug=D1:ruinen:ruinen-turm#/box/D1?fenster=ausflug:D1', [1280, 720]],
  ['59i4-ausflug-szenenbild-odila-stube', '?demo=abenteuer&ausflug=D1:bergsee:odila-stube#/box/D1?fenster=ausflug:D1'],
  ['59i5-ausflug-szenenbild-handschuh-fund', '?demo=abenteuer&ausflug=D1:bergsee:handschuh-fund#/box/D1?fenster=ausflug:D1'],
  ['59j-ausflug-probe-ranken', '?demo=proben&ausflug=D1:ruinen#/box/D1?fenster=ausflug:D1'],
  ['59k-ausflug-probe-schlucht', '?demo=proben&ausflug=D3:wolkenkamm#/box/D3?fenster=ausflug:D3'],
  ['59l-probe-ranken', '?demo=proben&ausflug=D1:ruinen#/box/D1?fenster=probe:0'],
  ['59m-probe-ranken-8s', '?demo=proben&ausflug=D1:ruinen#/box/D1?fenster=probe:0&test=gut&halt=8', [1600, 900], { gross: false, minispiel: true }],
  ['59m4-probe-ranken-brand', '?demo=proben&ausflug=D1:ruinen#/box/D1?fenster=probe:0&test=gut&halt=5.7', [1600, 900], { gross: false, minispiel: true }],
  // P3: dieselbe Ranken-Probe vor der Stammhöhlung der alten Eiche („Der Name im Moos“)
  ['59l2-probe-eiche', '?demo=proben&ausflug=D1:wald:namensband-wurzel#/box/D1?fenster=probe:0'],
  ['59m8-probe-eiche-8s', '?demo=proben&ausflug=D1:wald:namensband-wurzel#/box/D1?fenster=probe:0&test=gut&halt=8', [1600, 900], { gross: false, minispiel: true }],
  ['59m9-probe-eiche-brand', '?demo=proben&ausflug=D1:wald:namensband-wurzel#/box/D1?fenster=probe:0&test=gut&halt=5.7', [1600, 900], { gross: false, minispiel: true }],
  ['59m2-probe-laterne', '?demo=proben&ausflug=D1:kueste:laterne-licht#/box/D1?fenster=probe:1'],
  ['59m3-probe-laterne-8s', '?demo=proben&ausflug=D1:kueste:laterne-licht#/box/D1?fenster=probe:1&test=gut&halt=8', [1600, 900], { gross: false, minispiel: true }],
  ['59m5-probe-firn', '?demo=proben&ausflug=D3:wolkenkamm:stern-krater#/box/D3?fenster=probe:1'],
  ['59m6-probe-firn-8s', '?demo=proben&ausflug=D3:wolkenkamm:stern-krater#/box/D3?fenster=probe:1&test=gut&halt=8', [1600, 900], { gross: false, minispiel: true }],
  ['59m7-probe-firn-bruch', '?demo=proben&ausflug=D3:wolkenkamm:stern-krater#/box/D3?fenster=probe:1&test=gut&halt=4.9', [1600, 900], { gross: false, minispiel: true }],
  // Start- und Zielstück (Q6): Einflug hinter dem Wolkenkamm, am Ende der alte Horst
  ['59n0-probe-schlucht-1s', '?demo=proben&ausflug=D3:wolkenkamm#/box/D3?fenster=probe:0&test=gut&halt=1', [1600, 900], { gross: false, minispiel: true }],
  ['59n-probe-schlucht-6s', '?demo=proben&ausflug=D3:wolkenkamm#/box/D3?fenster=probe:0&test=gut&halt=6', [1600, 900], { gross: false, minispiel: true }],
  ['59nb-probe-schlucht-13s', '?demo=proben&ausflug=D3:wolkenkamm#/box/D3?fenster=probe:0&test=gut&halt=13', [1600, 900], { gross: false, minispiel: true }],
  // Kulisse je Ort (P2): Kristallspalte (Handschuh), Windscharte (Horn); dieselbe Aufgabe wie die Klamm
  ['59n4-probe-kristallspalte-6s', '?demo=proben&ausflug=D3:bergsee:handschuh-spalte#/box/D3?fenster=probe:0&test=gut&halt=6', [1600, 900], { gross: false, minispiel: true }],
  ['59n4b-probe-kristallspalte-11s', '?demo=proben&ausflug=D3:bergsee:handschuh-spalte#/box/D3?fenster=probe:0&test=gut&halt=11', [1600, 900], { gross: false, minispiel: true }],
  ['59n5-probe-windscharte-6s', '?demo=proben&ausflug=D3:wolkenkamm:horn-windscharte#/box/D3?fenster=probe:0&test=gut&halt=6', [1600, 900], { gross: false, minispiel: true }],
  ['59n4c-probe-kristallspalte-12s', '?demo=proben&ausflug=D3:bergsee:handschuh-spalte#/box/D3?fenster=probe:0&test=gut&halt=12', [1600, 900], { gross: false, minispiel: true }],
  ['59n5b-probe-windscharte-11s', '?demo=proben&ausflug=D3:wolkenkamm:horn-windscharte#/box/D3?fenster=probe:0&test=gut&halt=11', [1600, 900], { gross: false, minispiel: true }],
  // Küste (P8b, Q9): Brandung des Netzdiebs (Strand -> Ufer -> reines Wasser); Hafenausfahrt der Drachenpost: am Start die Stadt (Q5), kurz vor dem Ende der Kutter am Ziel (P5)
  ['59n60-probe-brandung-0s', '?demo=proben&ausflug=D3:kueste:netzdieb-brandung#/box/D3?fenster=probe:1&test=gut&halt=0.3', [1280, 720], { gross: false, minispiel: true }],
  ['59n60b-probe-brandung-2s', '?demo=proben&ausflug=D3:kueste:netzdieb-brandung#/box/D3?fenster=probe:1&test=gut&halt=2', [1600, 900], { gross: false, minispiel: true }],
  ['59n60c-probe-brandung-4s', '?demo=proben&ausflug=D3:kueste:netzdieb-brandung#/box/D3?fenster=probe:1&test=gut&halt=4', [1920, 1080], { gross: false, minispiel: true }],
  ['59n6-probe-brandung-6s', '?demo=proben&ausflug=D3:kueste:netzdieb-brandung#/box/D3?fenster=probe:1&test=gut&halt=6', [1600, 900], { gross: false, minispiel: true }],
  ['59n6b-probe-brandung-10s', '?demo=proben&ausflug=D3:kueste:netzdieb-brandung#/box/D3?fenster=probe:1&test=gut&halt=10', [1600, 900], { gross: false, minispiel: true }],
  ['59n6c-probe-brandung-11s', '?demo=proben&ausflug=D3:kueste:netzdieb-brandung#/box/D3?fenster=probe:1&test=gut&halt=11', [1600, 900], { gross: false, minispiel: true }],
  ['59n70-probe-hafenausfahrt-1s', '?demo=proben&ausflug=D3:kueste:post-hafen#/box/D3?fenster=probe:1&test=gut&halt=1', [1600, 900], { gross: false, minispiel: true }],
  ['59n7-probe-hafenausfahrt-6s', '?demo=proben&ausflug=D3:kueste:post-hafen#/box/D3?fenster=probe:1&test=gut&halt=6', [1600, 900], { gross: false, minispiel: true }],
  ['59n7b-probe-hafenausfahrt-11s', '?demo=proben&ausflug=D3:kueste:post-hafen#/box/D3?fenster=probe:1&test=gut&halt=11', [1600, 900], { gross: false, minispiel: true }],
  // Glocke als Bodenrennen (P1): auch ein Flieger läuft, ohne Tore; Strecke Nebelschlucht (P8b), 59n3b zeigt sie ein zweites Mal (Scrollen, ziehender Nebel).
  ['59n2-probe-glocke', '?demo=proben&ausflug=D3:ruinen:glocke-schlucht#/box/D3?fenster=probe:0'],
  ['59n30-probe-glocke-0s', '?demo=proben&ausflug=D3:ruinen:glocke-schlucht#/box/D3?fenster=probe:0&test=gut&halt=0.3', [1600, 900], { gross: false, minispiel: true }],
  // Der Drache läuft durch den Torbogen (Q9): vorderer Pfeiler vor ihm, Bogen und hinterer Pfeiler hinter ihm.
  ['59n31-probe-glocke-1s', '?demo=proben&ausflug=D3:ruinen:glocke-schlucht#/box/D3?fenster=probe:0&test=gut&halt=1', [1600, 900], { gross: false, minispiel: true }],
  ['59n3-probe-glocke-6s', '?demo=proben&ausflug=D3:ruinen:glocke-schlucht#/box/D3?fenster=probe:0&test=gut&halt=6', [1600, 900], { gross: false, minispiel: true }],
  ['59n3b-probe-glocke-11s', '?demo=proben&ausflug=D3:ruinen:glocke-schlucht#/box/D3?fenster=probe:0&test=gut&halt=11', [1600, 900], { gross: false, minispiel: true }],
  ['59n3c-probe-glocke-15s', '?demo=proben&ausflug=D3:ruinen:glocke-schlucht#/box/D3?fenster=probe:0&test=gut&halt=15', [1600, 900], { gross: false, minispiel: true }],
  // Kampf gegen Grauschwinge in der dämmrigen, frostigen Gruft (P4): heller Skelettdrache, eigener Drache und Kampfzeichen
  ['59n8-probe-gruft-3s', '?demo=grauschwinge&ausflug=D1:ruinen:gruft-begegnung#/hof?fenster=probe:0&test=gut&halt=3.3', [1600, 900], { gross: false, minispiel: true }],
  ['59n8b-probe-gruft-7s', '?demo=grauschwinge&ausflug=D1:ruinen:gruft-begegnung#/hof?fenster=probe:0&test=gut&halt=7', [1600, 900], { gross: false, minispiel: true }],
  ['59o-karte-lesen-einfuehrung', '?demo=abenteuer&ausflug=D1:ruinen#/box/D1?fenster=probe:0'],
  ...([[1280, 720], [1920, 1080]] as [number, number][]).map(([b, h]): Eintrag => [`59p-karte-lesen-${b}x${h}`, '?demo=abenteuer&ausflug=D1:ruinen#/box/D1?fenster=probe:0&test=gut', [b, h], { fokus: '[data-minispiel="kartelesen"] [role="grid"]' }]),
  ['59q-karte-lesen-spuernase', '?demo=abenteuer#/minispiele?spiel=karte-wrack&hinweise=sicher&spuernase=2&test=gut', [1600, 900], { fokus: '[data-minispiel="kartelesen"] [role="grid"]' }],
  ['59r-kraemer-ausruestung', '?demo=abenteuer#/stadt?fenster=kraemer'],
  // Ankauf beim Krämer (ADR 0055): Ware bereit, ganze Ausrüstung im Besitz; Hinweis bei der Wahl des Ausflugsziels
  ['59r2-kraemer-ankauf', '?demo=kraemer#/stadt?fenster=kraemer'],
  ['59r3-kraemer-ankauf-1280', '?demo=kraemer#/stadt?fenster=kraemer', [1280, 720]],
  ['59r4-kraemer-ausflugsziel', '?demo=kraemer#/box/D1?fenster=ausflug:D1'],
  ['59r5-kraemer-ausflugsziel-1280', '?demo=kraemer#/box/D1?fenster=ausflug:D1', [1280, 720]],
  // Abenteuer Teil 3 (ADR 0025, Vorführstand `expedition`): Werkbank, Planung, Abenteuerbuch und Karte mit Expeditionen,
  // der Drache D1 unterwegs (Stall, Box, Steckbrief), Briefe von unterwegs und der Rückkehr
  ['59s-werkbank', '?demo=expedition#/labor?fenster=werkbank'],
  ['59s2-werkbank-1280', '?demo=expedition#/labor?fenster=werkbank', [1280, 720]],
  ['59t-werkbank-ungebaut', '?demo=abenteuer#/labor?fenster=werkbank'],
  ['59u-expedition-planung', '?demo=expedition#/kontor?fenster=expedition:himmelsgletscher'],
  ['59u2-expedition-planung-1280', '?demo=expedition#/kontor?fenster=expedition:himmelsgletscher', [1280, 720]],
  ['59u3-expedition-unterwegs', '?demo=expedition#/kontor?fenster=expedition:kristallhoehlen'],
  ['59v-abenteuerbuch-expedition', '?demo=expedition#/kontor?fenster=abenteuerbuch:bergsee'],
  ['59v2-abenteuerbuch-werkbank', '?demo=expedition#/kontor?fenster=abenteuerbuch:wolkenkamm'],
  ['59w-wandkarte-expedition', '?demo=expedition#/kontor?fenster=karte'],
  ['59x-stall-unterwegs', '?demo=expedition#/stall'],
  ['59x2-box-unterwegs', '?demo=expedition#/box/D1'],
  ['59y-steckbrief-unterwegs', '?demo=expedition#/stall?fenster=steckbrief:D1'],
  ['59z-brief-unterwegs', '?demo=expedition#/kontor?fenster=brief:unterwegs'],
  ['59z2-brief-rueckkehr', '?demo=expedition#/kontor?fenster=brief:rueckkehr'],
  // Wildfang-Reisen (ADR 0051, Vorführstand `wildfang`): Region in der Pause, freie Reise, Buch
  ['59z4-wildfang-pause', '?demo=wildfang#/kontor?fenster=expedition:glutkluefte'],
  ['59z5-wildfang-planung-1280', '?demo=wildfang#/kontor?fenster=expedition:steinmoor', [1280, 720]],
  ['59z6-abenteuerbuch-wildfang', '?demo=wildfang#/kontor?fenster=abenteuerbuch:ruinen'],
  ['59z7-expedition-region', '?demo=wildfang#/kontor?fenster=expedition:glutkluefte'],
  ['59z8-expedition-region-1280', '?demo=wildfang#/kontor?fenster=expedition:wolkenterrassen', [1280, 720]],
  ['59z3-bauplaene-werkbank', '?demo=ausgebaut#/kontor?fenster=bauplaene'],
  // „abenteuer Buch ist abgeschnitten“ (Rückmeldung 2026-11-17): das Buch in allen Prüfformaten, auch mit Expeditionen
  ...(([[1280, 720], [1920, 1080], [2560, 1080]] as [number, number][]).flatMap(([b, h]): Eintrag[] => [
    [`59za-abenteuerbuch-${b}x${h}`, '?demo=abenteuer#/kontor?fenster=abenteuerbuch:wald', [b, h]],
    [`59zb-abenteuerbuch-expedition-${b}x${h}`, '?demo=expedition#/kontor?fenster=abenteuerbuch:bergsee', [b, h]],
    [`59zc-wandkarte-${b}x${h}`, '?demo=expedition#/kontor?fenster=karte', [b, h]],
  ])),
  // Horn-Abenteuer (ADR 0032, Vorführstand `horn`): Szenen mit altem Wilddrachen, geöffneter Wahlvermerk und Abenteuerbuch
  ['59zd-horn-wolkenwand', '?demo=horn&ausflug=D3:wolkenkamm:horn-wolkenwand#/box/D3?fenster=ausflug:D3'],
  ['59ze-horn-kessel', '?demo=horn&ausflug=D3:wolkenkamm:horn-kessel#/box/D3?fenster=ausflug:D3'],
  ['59ze2-horn-kessel-1280', '?demo=horn&ausflug=D3:wolkenkamm:horn-kessel#/box/D3?fenster=ausflug:D3', [1280, 720]],
  ['59zf-horn-geschenk', '?demo=horn&ausflug=D3:wolkenkamm:horn-geschenk#/box/D3?fenster=ausflug:D3'],
  ['59zg-abenteuerbuch-horn', '?demo=horn#/kontor?fenster=abenteuerbuch:wolkenkamm'],
  // Rivalen mit Gesichtern (ADR 0027, Vorführstand `rivalen`): Rangliste mit Aushängeschild, Anschlagbrett, Dossier
  // (früher Rivalen-Karte), Aktenschrank (ADR 0030), Brief eines Rivalen, Jahreswertung mit Verweisen
  ['66-rivalen-ergebnis', '?demo=rivalen#/kontor?fenster=ergebnis:letzter', [1600, 900], { aufklappen: 'details', zeige: '[data-aushaengeschild]' }],
  ['66b-rivalen-anschlagbrett', '?demo=rivalen#/stadt?fenster=anschlagbrett'],
  ['66c-rivalen-anschlagbrett-1280', '?demo=rivalen#/stadt?fenster=anschlagbrett', [1280, 720]],
  ['66d-rivalen-karte', '?demo=rivalen#/kontor?fenster=rivale:ammerland'],
  ['66k-rivalen-vorstellung', '?demo=rivalen#/kontor?fenster=rivalenVorstellung:ammerland'],
  ...([[1280, 720], [1920, 1080]] as [number, number][]).map(([b, h]): Eintrag => [`66e-rivalen-karte-${b}x${h}`, '?demo=rivalen#/kontor?fenster=rivale:wolkenweid', [b, h]]),
  ['66f-rivalen-aktenschrank', '?demo=rivalen#/kontor?fenster=aktenschrank'],
  ['66g-rivalen-aktenschrank-1280', '?demo=rivalen#/kontor?fenster=aktenschrank', [1280, 720]],
  // Siegel des Absenders am Fuß (ADR 0027, Nachtrag 2026-11-17; dass es da ist, prüft der Durchspieltest), auch bei
  // 1280 × 720 und 1920 × 1080
  ['66h-rivalen-brief', '?demo=rivalen#/kontor?fenster=brief:rivale'],
  ...([[1280, 720], [1920, 1080]] as [number, number][]).map(([b, h]): Eintrag => [`66h-rivalen-brief-${b}x${h}`, '?demo=rivalen#/kontor?fenster=brief:rivale', [b, h]]),
  ['66i-rivalen-jahreswertung', '?demo=rivalen#/kontor?fenster=jahreswertung'],
  // Eigenes Hoffest (ADR 0049): Einladung, Kalender, Fest am Anschlagbrett
  ['66k-hoffest-einladung', '?demo=rivalen#/kontor?fenster=hoffest'],
  ['66l-hoffest-einladung-1280', '?demo=rivalen#/kontor?fenster=hoffest', [1280, 720]],
  ['66m-hoffest-kalender', '?demo=hoffest#/kontor?fenster=kalender'],
  ['66n-hoffest-anschlagbrett', '?demo=hoffest#/stadt?fenster=anschlagbrett'],
  // Zuchttausch (ADR 0053): Dossier mit Angebot, Tausch mit zwei Eiern zur Wahl und mit einem, gesperrt
  ['66o-zuchttausch-dossier', '?demo=zuchttausch#/kontor?fenster=rivale:ammerland'],
  ['66p-zuchttausch-befreundet', '?demo=zuchttausch#/kontor?fenster=zuchttausch:ammerland'],
  ['66q-zuchttausch-befreundet-1280', '?demo=zuchttausch#/kontor?fenster=zuchttausch:ammerland', [1280, 720]],
  ['66r-zuchttausch-geschaetzt', '?demo=zuchttausch#/kontor?fenster=zuchttausch:wolkenweid'],
  ['66s-zuchttausch-zu', '?demo=rivalen#/kontor?fenster=zuchttausch:ammerland'],
  // Besuch auf dem Gestüt (ADR 0054): Ankündigung, Wunsch, Pinnwand, Moment
  ['66o-besuch', '?demo=besuch#/kontor?fenster=besuch'],
  ['66p-besuch-1280', '?demo=besuch#/kontor?fenster=besuch', [1280, 720]],
  ['66q-besuch-brief', '?demo=besuch#/kontor?fenster=brief:besuch'],
  ['66r-besuch-pinnwand', '?demo=besuch#/kontor?fenster=pinnwand'],
  ['66s-besuch-moment', '?demo=besuchMoment#/kontor?fenster=besuch'],
  ['66t-besuch-moment-1280', '?demo=besuchMoment#/kontor?fenster=besuch', [1280, 720]],
  // Szenario (ADR 0056): Auswahl, laufendes Ziel, Pinnwand, Schlussfenster, Halt
  ['66u-szenario', '?demo=szenario#/kontor?fenster=szenario'],
  ['66u-szenario-1280', '?demo=szenario#/kontor?fenster=szenario', [1280, 720]],
  ['66u-szenario-pinnwand', '?demo=szenario#/kontor?fenster=pinnwand'],
  ['66u-szenario-geschafft', '?demo=szenarioGeschafft#/kontor?fenster=szenario'],
  ['66u-szenario-geschafft-1280', '?demo=szenarioGeschafft#/kontor?fenster=szenario', [1280, 720]],
  ['66u-szenario-verfehlt', '?demo=szenarioVerfehlt#/kontor?fenster=szenario'],
  ['66u-szenario-halt', '?demo=szenarioVerfehlt#/hof?fenster=halt', [1280, 720]],
  ['66u-szenario-wahl', '?demo=start&seed=7#/hof?fenster=gruenden:szenario'],
  ['66u-szenario-wahl-1280', '?demo=start&seed=7#/hof?fenster=gruenden:szenario', [1280, 720]],
  ['66j-rivalen-karte-unbekannt', '?demo=start#/kontor?fenster=rivale:glutgrund'],
  // Himmelsdrache (ADR 0029, Vorführstand `himmelsdrache`): Händlerin, Händlerhof, Deckkatalog, Standardtafel, Handbuch,
  // Stall, Box, Bruthaus, Kinderstube, Steckbrief, Anschlagbrett, Rivalin Kaltfurt, Flugrennen ohne Flügel
  ['67-himmelsdrache-haendlerin', '?demo=himmelsdrache#/haendlerhof?fenster=haendler'],
  ['67b-himmelsdrache-haendlerhof', '?demo=himmelsdrache#/haendlerhof'],
  ['67c-himmelsdrache-deckkatalog', '?demo=himmelsdrache#/stadt?fenster=deckkatalog:D165'],
  ['67d-himmelsdrache-standardtafel', '?demo=himmelsdrache#/kontor?fenster=standardtafel:himmelsdrache:D142'],
  ['67e-himmelsdrache-handbuch', '?demo=himmelsdrache#/kontor?fenster=handbuch:himmelsdrache'],
  ['67f-himmelsdrache-stall', '?demo=himmelsdrache#/stall'],
  ['67g-himmelsdrache-box', '?demo=himmelsdrache#/box/D142'],
  ['67h-himmelsdrache-bruthaus', '?demo=himmelsdrache#/bruthaus'],
  ['67i-himmelsdrache-kinderstube', '?demo=himmelsdrache#/bruthaus?fenster=kinderstube:D154'],
  ['67j-himmelsdrache-steckbrief', '?demo=himmelsdrache#/box/D142?fenster=steckbrief:D142'],
  ['67k-himmelsdrache-anschlagbrett', '?demo=himmelsdrache#/stadt?fenster=anschlagbrett'],
  ['67l-himmelsdrache-rivalin-kaltfurt', '?demo=himmelsdrache#/kontor?fenster=rivale:kaltfurt'],
  ['67m-himmelsdrache-ei', '?demo=himmelsdrache#/bruthaus?fenster=ei:gelege'],
  ...[4, 12, 26].map((t): Eintrag => [`67n-flugrennen-himmelsdrache-${t}s`, `?demo=himmelsdrache#/stadt?fenster=minispiel:erster&test=gut&halt=${t}`, [1600, 900], { gross: false, minispiel: true }]),
  // Kampf (ADR 0028, Vorführstand `kampf`): Plakat, Einführung (Spickzettel zu und aufgeklappt), Minispiel in Ansage, Wahl, Ausführung und
  // Treffer (Testmodus), eine aufgedeckte Finte (Entwicklerseite), Ergebnis, Schonung, Kampfring und Übungskampf
  ['68-kampf-anschlagbrett', '?demo=kampf#/stadt?fenster=anschlagbrett'],
  // Kampfliga (ADR 0033): Tabelle und Spielplan unter den Plakaten, Jahresende mit Tabelle, Ligapokal im Pokalschrank
  ['68j-kampf-tabelle-spielplan', '?demo=kampf#/stadt?fenster=anschlagbrett', [1600, 900], { zeige: '[data-kampfliga]' }],
  ['68k-kampf-jahresende-jahreswertung', '?demo=kampf&saison=ende#/kontor?fenster=jahreswertung'],
  ['68l-kampf-jahresende-ligapokal', '?demo=kampf&saison=ende#/trophaeenzimmer?fenster=einraeumen:pokalschrank'],
  // Kampfturnier (ADR 0034, 0039): Plakat zur Kampfmeisterschaft, Spielplan-Markierung, K.-o.-Baum vor dem Kampf, Turnierpokale je Liga
  ['68m-turnier-anschlagbrett', '?demo=turnier#/stadt?fenster=anschlagbrett'],
  ['68n-turnier-spielplan', '?demo=turnier#/stadt?fenster=anschlagbrett', [1600, 900], { zeige: '[data-kampfliga]' }],
  ['68o-turnier-baum', '?demo=turnier#/stadt?fenster=minispiel:erster'],
  ['68p-turnier-pokale-schrank', '?demo=trophaeenzimmer&trophaeen=viele#/trophaeenzimmer?fenster=einraeumen:pokalschrank'],
  ['68q-turnier-pokale-raum', '?demo=trophaeenzimmer&trophaeen=viele#/trophaeenzimmer?blick=0'],
  ['68a-kampf-einfuehrung', '?demo=kampf#/stadt?fenster=minispiel:erster'],
  // hohe Einführung auf kleinem Bildschirm: Die Unterkante blendet aus, statt viel Papier leer zu lassen (A6)
  ['68a-kampf-einfuehrung-1280x720', '?demo=kampf#/stadt?fenster=minispiel:erster', [1280, 720]],
  ['68a2-kampf-einfuehrung-spickzettel', '?demo=kampf#/stadt?fenster=minispiel:erster', [1600, 900], { aufklappen: '[data-spickzettel-einfuehrung]' }],
  // Der Testmodus setzt im ersten Gang das Ruhige Auge ein: Ansage, Wahl, sichere Ansage, Ausführung, Treffer
  ...([[1, 'ansage'], [1.7, 'wahl'], [2.6, 'ruhiges-auge'], [4, 'ausfuehrung'], [5, 'treffer']] as const).flatMap(([t, phase]): Eintrag[] => ([[1280, 720], [1920, 1080]] as [number, number][]).map(([b, h]) => [
    `68b-kampf-${phase}-${b}x${h}`, `?demo=kampf#/stadt?fenster=minispiel:erster&test=gut&halt=${t}`, [b, h], { minispiel: true },
  ])),
  // Nächster Gang: Der Bericht des letzten Gangs steht im unteren Band, während die neue Ansage läuft
  ['68b-kampf-naechster-gang-1280x720', '?demo=kampf#/stadt?fenster=minispiel:erster&test=gut&halt=7.2', [1280, 720], { minispiel: true }],
  // Breite Bildschirme: das Minispielfenster wächst nur bis zu einem 16:9-Streifen (L3)
  ['68b-kampf-wahl-2560x1080', '?demo=kampf#/stadt?fenster=minispiel:erster&test=gut&halt=1.7', [2560, 1080], { minispiel: true }],
  // Erklärzettel am Kommando und aufgeklappter Spickzettel unter der Bühne (K4)
  ['68b-kampf-info-1280x720', '?demo=kampf#/stadt?fenster=minispiel:erster&test=gut&halt=1.7', [1280, 720], { minispiel: true, klick: '[data-info="kommando-ausweichen"]' }],
  ['68b-kampf-spickzettel-1280x720', '?demo=kampf#/stadt?fenster=minispiel:erster&test=gut&halt=1.7', [1280, 720], { minispiel: true, klick: '[data-spickzettel-knopf]' }],
  // Kampf bis zum K. o. in Echtzeit (ADR 0061): Einführung, laufender Kampf, zu zweit
  ['68r-echtzeit-einfuehrung', '?demo=start#/minispiele?spiel=kampf-ko&drache=ref:glutdrache&gegner=wyvern&seed=2&auge=1', [1600, 900]],
  ...([[1280, 720], [1920, 1080]] as [number, number][]).map(([b, h]): Eintrag => [`68s-echtzeit-${b}x${h}`, '?demo=start#/minispiele?spiel=kampf-ko&drache=ref:glutdrache&gegner=wyvern&seed=2&auge=1&test=mittel&halt=6', [b, h], { minispiel: true }]),
  ['68c-kampf-finte', '?demo=start#/minispiele?spiel=kampf&drache=ref:glutdrache&gegner=wyvern&seed=2&finte=0.45&test=mittel&halt=3.6', [1600, 900], { minispiel: true }],
  ['68d-kampf-ergebnis', '?demo=kampf#/kontor?fenster=ergebnis:letzter', [1600, 900], { aufklappen: 'details' }],
  ['68e-kampf-stall-schonung', '?demo=kampf#/stall'],
  ['68f-kampf-steckbrief-schonung', '?demo=kampf#/box/D1?fenster=steckbrief:D1'],
  ['68g-kampf-kampfring', '?demo=kampf#/trainingsplatz?fenster=anlage:kampfring'],
  ['68h-kampf-uebungskampf', '?demo=kampf#/trainingsplatz?fenster=uebungslauf:D5:kampf-baender~D4&test=gut&halt=2', [1600, 900], { minispiel: true }],
  ['68i-kampf-technik', '?demo=kampf#/box/D5?fenster=technik:D5', [1600, 900], { zeige: '[data-techniken="kampf"]' }],
  // Arbeitswand im Kontor (ADR 0030, Vorführstand `kontor`): Übersicht der Pinnwand leer (nur der Festtag) und gefüllt,
  // Aktenschrank mit einem Rivalen ohne Akte, Dossier
  ['69-pinnwand-leer', '?demo=start#/kontor?fenster=pinnwand'],
  ['69b-pinnwand', '?demo=kontor#/kontor?fenster=pinnwand'],
  ...([[1280, 720], [1920, 1080]] as [number, number][]).map(([b, h]): Eintrag => [`69c-pinnwand-${b}x${h}`, '?demo=kontor#/kontor?fenster=pinnwand', [b, h]]),
  ['69d-aktenschrank', '?demo=kontor#/kontor?fenster=aktenschrank'],
  ['69e-aktenschrank-1280', '?demo=kontor#/kontor?fenster=aktenschrank', [1280, 720]],
  ['69t-training', '?demo=trainingsplatz#/kontor?fenster=training'],
  ['69u-training-anlage', '?demo=trainingsplatz#/trainingsplatz?fenster=anlage:flugparcours', [1280, 720]],
  ['69f-dossier', '?demo=kontor#/kontor?fenster=rivale:kaltfurt'],
  // wenige Zettel: im neuen Spiel hängt nur der nächste Festtag
  ['69g-kontor-pinnwand-wenig', '?demo=start#/kontor'],
  // Lieferaufträge und Deckanfragen per Brief (ADR 0035, Vorführstand `auftraege`): Pinnwand, Auftragsbrief, Deckanfrage, Deckkatalog mit Deckrecht
  ['71a-auftraege-pinnwand', '?demo=auftraege#/kontor?fenster=pinnwand'],
  ['71b-auftraege-brief-auftrag', '?demo=auftraege#/kontor?fenster=brief:auftrag'],
  ['71c-auftraege-brief-deckanfrage', '?demo=auftraege#/kontor?fenster=brief:deckanfrage'],
  ['71d-auftraege-deckkatalog', '?demo=auftraege#/stadt?fenster=deckkatalog'],
  // Codex im Labor: je Reiter, mit entdeckten und unbekannten Einträgen; am Anfang ohne Hybride
  ['72-codex', '?demo=ausgebaut#/labor?fenster=codex'],
  ['72b-codex-gene', '?demo=ausgebaut#/labor?fenster=codex', [1600, 900], { klick: '[data-codex-reiter="gene"]' }],
  ['72c-codex-besonderheiten', '?demo=ausgebaut#/labor?fenster=codex', [1600, 900], { klick: '[data-codex-reiter="besonderheiten"]' }],
  ['72d-codex-start-1280', '?demo=start#/labor?fenster=codex', [1280, 720]],
  // Atelier: verreist (ohne Bildserver) und offen. „Speichern“ übernimmt nur die Vorgabe des Felds im Browserspeicher und
  // verbindet nicht; „Verbindung prüfen“ und das Malen lösen die Einträge nie aus
  ['73-atelier-verreist', '?demo=ausgebaut#/stadt?fenster=atelier'],
  ['73b-atelier-wappen', '?demo=ausgebaut#/stadt?fenster=atelier', [1600, 900], { klick: '[data-atelier-reiter="wappen"]' }],
  ['73c-atelier-umdekorieren', '?demo=ausgebaut#/stadt?fenster=atelier', [1600, 900], { klick: ['[data-atelier-speichern]', '[data-atelier-reiter="umdekorieren"]'] }],
  ['73d-atelier-portraets', '?demo=ausgebaut#/stadt?fenster=atelier', [1600, 900], { klick: ['[data-atelier-speichern]', '[data-atelier-reiter="portraets"]'] }],
  ['73e-atelier-bildserver-1280', '?demo=ausgebaut#/stadt?fenster=atelier', [1280, 720], { klick: '[data-atelier-speichern]' }],
  // Gestüt gründen (ADR 0031): Urkunde, Startweg, Gründungsmarkt, Werkstatt je Voreinstellung und mit zu wenig Punkten;
  // der Weltsamen kommt aus `seed` (Markt und Muster gleich bei jedem Lauf)
  ...([[1600, 900], [1280, 720], [1920, 1080]] as [number, number][]).flatMap(([b, h]): Eintrag[] => [
    [`70-gruenden-urkunde-${b}x${h}`, '?demo=start&seed=7#/hof?fenster=gruenden', [b, h]],
    [`70b-gruenden-startwahl-${b}x${h}`, '?demo=start&seed=7#/hof?fenster=gruenden:start', [b, h]],
    [`70c-gruendungsmarkt-${b}x${h}`, '?demo=start&seed=7#/hof?fenster=gruenden:markt:normal', [b, h]],
    [`70d-werkstatt-normal-${b}x${h}`, '?demo=start&seed=7#/hof?fenster=gruenden:werkstatt:normal', [b, h]],
    // Wappen (Nachtrag 2026-11-17): das Raster der Figuren (das der Farben zeigt 70-…)
    [`70k-gruenden-symbole-${b}x${h}`, '?demo=start&seed=7#/hof?fenster=gruenden', [b, h], { klick: '[data-wappen-teil="symbol"]' }],
  ]),
  // Strohgelbes Feld unter goldener Figur: zu wenig Kontrast, die Figur bekommt einen Rand und die Zeile dazu
  ['70l-gruenden-wappen-rand', '?demo=start&seed=7#/hof?fenster=gruenden', [1600, 900], { klick: '[data-wappen-wahl="strohgelb"]' }],
  // das Siegel des Gestüts auf der Urkunde (unten rechts, bei 1280 × 720 erst nach dem Rollen)
  ['70m-gruenden-siegel', '?demo=start&seed=7#/hof?fenster=gruenden', [1280, 720], { zeige: '[data-gruendungsurkunde] [data-gestuet-siegel]' }],
  ['70e-werkstatt-normal', '?demo=start&seed=7#/hof?fenster=gruenden:werkstatt:normal'],
  ['70f-werkstatt-sandbox', '?demo=start&seed=7#/hof?fenster=gruenden:werkstatt:sandbox', [1600, 900], { waehle: ['[data-werkstatt-art]', 'lindwurm'] }],
  ['70g-werkstatt-zu-wenig-punkte', '?demo=start&seed=7#/hof?fenster=gruenden:werkstatt:normal', [1600, 900], { waehle: [['[data-gen="HUE"] td:nth-of-type(1) select', 'bernstein'], ['[data-gen="HUE"] td:nth-of-type(2) select', 'bernstein']] }],
  // Spieltest 2, Nr. 5: Last-Gene sichtbar und wählbar; Nr. 4: Großansicht eines Gründers
  ['70p-werkstatt-gesundheit', '?demo=start&seed=7#/hof?fenster=gruenden:werkstatt:normal', [1280, 720], { klick: '[data-gruppe="gesundheit"]' }],
  ['70q-werkstatt-grossansicht', '?demo=start&seed=7#/hof?fenster=gruenden:werkstatt:normal', [1600, 900], { klick: '[data-gruender="maennlich"] [data-lupe]' }],
  ['70h-gruendungsmarkt-normal', '?demo=start&seed=7#/hof?fenster=gruenden:markt:normal'],
  ['70i-gruendungsurkunde-wandstueck', '?demo=start#/trophaeenzimmer?fenster=wandstueck:gruendungsurkunde'],
  ['70j-trophaeenzimmer-gruendungsurkunde', '?demo=start#/trophaeenzimmer'],
  ['60-uebersicht', '?demo=ausgebaut#/hof'],
  ['61-uebersicht-hotspots', '?demo=ausgebaut#/hof?hotspots'],
  ['62-stall', '?demo=ausgebaut#/stall'],
  ['63-box', '?demo=ausgebaut#/box/D3'],
  // Formate: Bedienelemente auf der Bühne bleiben ganz sichtbar, nur das Raumbild wird beschnitten; die Leiste weicht
  ['64-uebersicht-1280', '?demo=ausgebaut#/hof', [1280, 720]],
  ['65-post-1280', '?demo=ausgebaut#/kontor?fenster=post', [1280, 720]],
  ...([['stall', 'stall'], ['stall-1', 'stall', '&stufen=stall:1'], ['stall-2', 'stall', '&stufen=stall:2'], ['stall-3', 'stall', '&stufen=stall:3'],
    ['stadt', 'stadt'], ['haendlerhof', 'haendlerhof'], ['kontor', 'kontor'], ['hof', 'hof'], ['labor', 'labor'], ['bruthaus', 'bruthaus'],
    ['bruthaus-kinderstube', 'bruthaus', '', 'demo=kinderstube'], ['box', 'box/D3'], ['trainingsplatz', 'trainingsplatz', '', 'demo=trainingsplatz'],
    ['trainingsplatz-alle-1', 'trainingsplatz', '&stufen=praesentationsring:1,flugparcours:1,schiessstand:1', 'demo=trainingsplatz'],
    ['trainingsplatz-alle-2', 'trainingsplatz', '&stufen=praesentationsring:2,flugparcours:2,schiessstand:2', 'demo=trainingsplatz'],
    ['trophaeenzimmer', 'trophaeenzimmer', '', 'demo=trophaeenzimmer'],
    // Labor als Panorama: mit Werkbank (Werkecke rechts) in allen Prüfformaten
    ['labor-werkbank', 'labor?blick=1', '', 'demo=expedition']] as [string, string, string?, string?][])
    .flatMap(([name, raum, zusatz = '', demo = 'demo=ausgebaut']) => FORMATE
      .map(([b, h]): Eintrag => [`7-${name}-${b}x${h}`, `?${demo}${zusatz}#/${raum}`, [b, h]])),
  // Füllung neben der Bühne: drei Vorschläge (Auflage 5c), je Kontor (ohne Panorama) und Stall (Panorama), drei Formate
  ...['kontor', 'box/D3', 'stall'].flatMap((raum) => FORMATE.filter(([b, h]) => !(b === 1280 && h === 720))
    .map(([b, h]): Eintrag => [`8-fuellung-ornament-${raum.replace('/D3', '')}-${b}x${h}`, `?demo=ausgebaut#/${raum}`, [b, h], { gross: false }])),
  // sehr breit: Räume ohne Panorama mittig, ohne Schiebepfeile, Seitenreserve und Füllung (das Kontor ist seit 2026-11-15 ein Panorama)
  // (Kontor und Labor sind Panoramen: das Kontor seit 2026-11-15, das Labor seit 2026-11-16)
  ...['hof', 'box/D3'].map((raum): Eintrag => [`7-${raum.replace('/D3', '')}-2560x1080`, `?demo=ausgebaut#/${raum}`, [2560, 1080]]),
  // Panoramen ans rechte Ende geblickt
  ...['stall', 'stadt', 'haendlerhof', 'bruthaus', 'kontor', 'labor'].map((raum): Eintrag => [`7-${raum}-rechts-1600x900`, `?demo=ausgebaut#/${raum}?blick=1`, [1600, 900]]),
  ['7-labor-werkbank-rechts-2560x1080', '?demo=expedition#/labor?blick=1', [2560, 1080]],
  ['7-trainingsplatz-rechts-1600x900', '?demo=trainingsplatz&stufen=schiessstand:2#/trainingsplatz?blick=1', [1600, 900]],
  // Kontor-Panorama (Bauwinkel rechts) in den Prüfformaten
  ...([[1280, 1024], [1920, 1080], [2560, 1080]] as [number, number][]).map(([b, h]): Eintrag => [`7-kontor-rechts-${b}x${h}`, '?demo=ausgebaut#/kontor?blick=1', [b, h]]),
  ['7-haendlerin-1920x1080', '?demo=ausgebaut#/haendlerhof?fenster=haendler', [1920, 1080]],
  // Kontor mit Arbeitswand (ADR 0030): Pinnwand mit vielen Zetteln und Aktenschrank in allen Stufen und Prüfformaten
  ...[1, 2, 3].flatMap((stufe) => FORMATE.map(([b, h]): Eintrag => [`7-kontor-arbeitswand-${stufe}-${b}x${h}`, `?demo=kontor&stufen=kontor:${stufe}#/kontor`, [b, h]])),
];

/**
 * Erwartete Befunde: gewollte Abweichungen, die die Prüfung meldet, die aber nicht rot machen sollen – damit Rot
 * „etwas Neues“ heißt. Je Eintrag: Aufnahme (Dateiname ohne Endung, große Schrift mit „-gross“), Art (Schlüssel aus
 * ARTEN in oberflaeche.pw.ts), wo (Element am Ende des Pfads: Tag, z. B. 'canvas'), Grund und Datum der Entscheidung. Tritt ein erwarteter
 * Befund nicht mehr auf, meldet die Prüfung einen Hinweis: dann den Eintrag löschen.
 */
export const ERWARTET: Erwartet[] = [
  ...['56b-zielschiessen-3s', '56b-zielschiessen-8s', '56b-zielschiessen-14s', '59m-probe-ranken-8s', '59m4-probe-ranken-brand', '59m8-probe-eiche-8s', '59m9-probe-eiche-brand', '59m3-probe-laterne-8s', '59m6-probe-firn-8s', '59m7-probe-firn-bruch'].map((aufnahme) => ({
    aufnahme, art: 'zeiger', wo: 'canvas', datum: '2026-11-15',
    grund: 'Über der Leinwand des Zielschießens ist das Fadenkreuz der Zeiger (--zeiger-verborgen); vom Auftraggeber im Spieltest bestätigt',
  })),
];
