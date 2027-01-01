/**
 * Katalog der Erklärungen (ADR 0016, design/oberflaeche/texte-und-hilfen.md): ein Eintrag je Begriff des Spiels.
 *
 * Erklärungen stehen nie dauerhaft im Bild. Ein Info-Zeichen (`<Info von="schluessel" />`) öffnet den Eintrag als
 * Erklärzettel; das Handbuch zeigt alle Einträge nach Themen. Dieselbe Sache wird überall mit denselben Worten erklärt –
 * neue Erklärungen kommen deshalb hierher und nirgends sonst.
 *
 * Regeln (geprüft in test/katalog.test.ts): Titel höchstens 30 Zeichen; Text ein bis drei kurze Sätze, höchstens
 * 240 Zeichen; Anrede „du“, keine Klammern, keine Abkürzungen wie „z. B.“. `siehe` verweist auf verwandte Einträge und
 * führt im Zettel zum Handbuch.
 */

import { type AuspraegungArt, CHAMPION_MEISTERSCHAFTEN, KAMPFLIGA, type LocusId, SPIELTAG_WOCHEN, type SpielArt, WILDFANGREISE, type WerkstattGen } from '@drachen/kern';
import { aufzaehlung, punkteText, wirkungText, zahlwort } from './texte.ts';

export type Thema = 'zeit' | 'drachen' | 'arten' | 'festtage' | 'abenteuer' | 'zucht' | 'brut' | 'labor' | 'gestuet' | 'gruendung' | 'bedienung';

/** Kapitel des Handbuchs in ihrer Reihenfolge. */
export const THEMEN: readonly { readonly id: Thema; readonly titel: string }[] = [
  { id: 'zeit', titel: 'Zeit und Plan' },
  { id: 'drachen', titel: 'Deine Drachen' },
  { id: 'arten', titel: 'Die Arten' },
  { id: 'festtage', titel: 'Festtage' },
  { id: 'abenteuer', titel: 'Abenteuer' },
  { id: 'zucht', titel: 'Zucht und Linie' },
  { id: 'brut', titel: 'Eier und Brut' },
  { id: 'labor', titel: 'Labor' },
  { id: 'gestuet', titel: 'Gestüt und Geld' },
  { id: 'gruendung', titel: 'Gründung' },
  { id: 'bedienung', titel: 'Bedienung' },
];

export interface Eintrag {
  readonly titel: string;
  readonly text: string;
  readonly thema: Thema;
  /** Verwandte Einträge (im Handbuch verlinkt). */
  readonly siehe?: readonly string[];
}

const e = (thema: Thema, titel: string, text: string, siehe?: readonly string[]): Eintrag => (siehe ? { thema, titel, text, siehe } : { thema, titel, text });

export const KATALOG = {
  // ------------------------------------------------------------ Zeit und Plan
  weiter: e('zeit', 'Weiter', 'Die Zeit läuft bis zum nächsten Halt. Mit „1 Woche“ geht nur eine Woche vorbei.', ['halt']),
  halt: e('zeit', 'Halt', 'Die Zeit hält an, wenn etwas deine Entscheidung braucht. Danach geht es mit „Weiter“ weiter.', ['weiter']),
  bericht: e('zeit', 'Bericht', 'Der Stallbursche schreibt auf, was seit dem letzten Halt geschah. Alle Berichte liegen in der Post.'),
  jahreszeit: e('zeit', 'Jahreszeit', 'Ein Jahr hat vier Jahreszeiten zu je sechs Wochen. Zu Beginn jeder Jahreszeit wählst du ein Vorhaben.', ['planDerJahreszeit']),
  planDerJahreszeit: e('zeit', 'Plan der Jahreszeit', 'Zu Beginn jeder Jahreszeit nimmst du dir hier etwas vor. Auch die besonderen Tage setzt du hier ein.', ['vorhaben', 'besondererTag']),
  vorhaben: e('zeit', 'Vorhaben', 'Was du dir für eine Jahreszeit vornimmst, meist mit einem Drachen. Es wirkt jede Woche, und am Ende schreibt dir Jost davon. Bis zum nächsten „Weiter“ kannst du es noch ändern.', ['planDerJahreszeit', 'bindung']),
  zuwendung: e('zeit', 'Zuwendung', 'Was du selbst mit einem Drachen tust. Sie stärkt die Bindung und hebt die Stimmung.', ['vorhaben', 'besondererTag', 'bindung']),
  besondererTag: e('zeit', 'Besonderer Tag', 'Ein einzelner Tag für einen Ausflug oder eine Kampftechnik. Du setzt ihn im Plan der Jahreszeit oder in der Box ein. Du hast drei je Jahreszeit, und ungenutzte verfallen.', ['ausflug', 'technikUeben']),
  ausflug: e('zeit', 'Ausflug', 'Ein Tag unterwegs mit einem Drachen. Unterwegs triffst du eine Wahl, und am Ende gibt es Bindung und manchmal eine Entdeckung.'),
  technikUeben: e('zeit', 'Technik üben', 'Ein Tag Üben bringt ein Drittel einer Kampftechnik. Nach drei Tagen beherrscht dein Drache sie dauerhaft.', ['technik', 'mentor']),
  personal: e('zeit', 'Personal', 'Dein Personal füttert, pflegt und trainiert deine Drachen und führt Starts, die du nicht selbst führst. Mehr Personal findest du in der Stellenbörse.'),
  tutorial: e('zeit', 'Lehrjahr-Tutorial', 'Zwölf kurze Aufgaben führen durch das erste Spieljahr und zeigen, wo alles liegt. Du kannst das Tutorial im Menü jederzeit beenden oder neu starten.', ['weiter', 'planDerJahreszeit']),

  // ------------------------------------------------------------ Deine Drachen
  bindung: e('drachen', 'Bindung', 'Wie nah dir ein Drache steht. Sie wächst durch alles, was ihr gemeinsam erlebt. Starke Bindung verbessert seine Leistung im Wettbewerb.', ['bindungsstufe', 'zuwendung']),
  bindungsstufe: e('drachen', 'Bindungsstufen', 'Scheu, Vertraut, Verbunden und Seelenband. Ab Verbunden kannst du reiten, im Seelenband zeigt ein Drache am meisten. Die Bindung sinkt nie.', ['bindung']),
  reiten: e('drachen', 'Reiten', 'Ab der Bindung Verbunden lässt sich ein erwachsener, flugfähiger Drache reiten. Manche Ausflugsziele erreichst du nur reitend.', ['bindungsstufe']),
  bindungsmoment: e('drachen', 'Bindungsmoment', 'Ein besonderer Augenblick mit einem Drachen. Er steht im Lebensbuch und in der Post.'),
  stimmung: e('drachen', 'Stimmung', 'Wie es deinem Drachen gerade geht. Sie hängt von Futter, Zuwendung, Erholung und Gesellschaft ab und wirkt spürbar auf die Tagesform im Wettbewerb.'),
  hort: e('drachen', 'Hort', 'Die kleinen Andenken, die ein Drache auf Ausflügen, Expeditionen oder an der Werkbank sammelt. Sie liegen sichtbar in seiner Box und wachsen in drei Stufen.'),
  eigenheit: e('drachen', 'Eigenheit', 'Ein Zug im Wesen deines Drachen. Eigenheiten zeigen sich, wenn ein Jungtier halbstark wird.'),
  vorlieben: e('drachen', 'Vorlieben', 'Lieblingsfutter hebt die Stimmung, die Abneigung drückt sie. Du entdeckst beides mit der Zeit.'),
  technik: e('drachen', 'Technik', 'Etwas, das ein Drache gelernt hat. Sie hilft in einem bestimmten Wettbewerb. Üben kann er ab halbstark, und er behält sie für immer.', ['technikUeben', 'meistertechnik']),
  meistertechnik: e('drachen', 'Meistertechnik', 'Sie wirkt in jedem Wettbewerb ihrer Disziplin und ändert, wie sich dein Drache im Minispiel führen lässt. Lernen kann er sie nur von einem Coach am Trainingsplatz.', ['lehrauftrag', 'technik']),
  lehrauftrag: e('drachen', 'Lehrauftrag', 'Ein Coach lehrt einem Drachen nebenher eine Meistertechnik, eine Jahreszeit lang. Er lehrt einen Drachen zur Zeit.', ['meistertechnik', 'anlage']),
  mentor: e('drachen', 'Mentor', 'Kann ein Ruheständler deines Gestüts eine Technik, hilft er Jüngeren beim Üben. Dann reichen zwei Tage statt drei.', ['technikUeben']),
  schiesstechnik: e('drachen', 'Schießtechnik', 'Die Meistertechnik Lange Glut lehrt ein Schießmeister am ausgebauten Schießstand. Sie hält die volle Ladung länger ruhig.', ['zielbahn', 'meistertechnik']),
  kampftechnik: e('drachen', 'Kampftechniken', 'Rammstoß, Kurzer Atem und Schweiffinte sparen in jedem Kampf Kraft für Vorstoß, Odem oder Ausweichen.', ['kampf', 'technik']),
  ruhigesAuge: e('drachen', 'Ruhiges Auge', 'Meistertechnik des Arenameisters, einmal je Kampf. Im Bänderkampf siehst du sicher, was der Gegner vorhat. In Echtzeit wird er kurz langsamer, und du erkennst seine Finten.', ['meistertechnik', 'kampfFinte', 'kampfTaeuschung']),
  blessur: e('drachen', 'Blessur und Schonung', 'Nach harten Kämpfen braucht ein Drache drei Wochen Schonung. Starts, Training, Expeditionen und schwere Ausflugsproben pausieren. Pflege und Spiel gehen weiter, und eine Tierärztin verkürzt die Pause auf zwei Wochen.', ['kampf']),
  bodentechnik: e('drachen', 'Bodentechnik', 'Die Meistertechnik Langer Atem lehrt ein Flugjockey am ausgebauten Parcours. Sie spart Kraft beim Schnellstoß im Bodenrennen. Vierbeiner können sie neben dem Sogflug lernen.', ['bodenrennen', 'meistertechnik']),
  erfahrung: e('drachen', 'Erfahrung', 'Jeder Start macht einen Drachen erfahrener, gute Plätze noch mehr. Je Disziplin steigt er Stufe um Stufe auf. Erfahrung hebt seine Leistung, mit jeder Stufe etwas mehr.'),
  bestleistung: e('drachen', 'Bestleistung', 'Das beste Ergebnis je Disziplin. Im Rennen ist das die Bestzeit, in Schau und Zielschießen die höchste Punktzahl. Im Kampf zählt, wie viele Ligakämpfe dein Drache gewonnen hat.', ['erfahrung']),
  werte: e('drachen', 'Werte', 'Was ein Drache heute kann. Ohne Messstand siehst du nur grobe Stufen. Im Steckbrief lassen sich die Werte mit dem Artmaß oder mit dem eigenen Potenzial vergleichen.', ['artmass', 'potenzial', 'messstand']),
  vergleich: e('drachen', 'Vergleich', 'Der Haken steht beim klar höheren Wert. Bei Stufen und Schätzungen bleibt manches offen, dann steht keiner. Junge Drachen wachsen noch.', ['werte', 'potenzial', 'messstand']),
  artmass: e('drachen', 'Artmaß', 'Was ein typischer erwachsener Drache dieser Art erreicht. Bei Mischlingen liegt der Wert zwischen den Elternarten. Im Vergleich zeigt der Strich das Artmaß und die Zahl den Abstand.', ['werte', 'potenzial']),
  potenzial: e('drachen', 'Potenzial', 'Die Obergrenze, die ein Drache durch seine Anlagen erreichen kann. Bis dorthin füllen Training und Aufzucht seine Werte. Im Vergleich im Steckbrief ist der Balken hinter dieser Grenze ausgegraut.', ['knochenleuchte', 'artmass']),
  wesen: e('drachen', 'Wesen und Zucht', 'Anlagen wie Mut, Gelassenheit oder Fruchtbarkeit. Sie sind angeboren und ändern sich nicht.'),
  lebensphase: e('drachen', 'Lebensphase', 'Schlüpfling, Jungdrache, Halbstarker, Erwachsen und Alt. Mit einem halben Jahr ist ein Drache erwachsen, mit einem Jahr zuchtreif.'),
  zuchtreif: e('drachen', 'Zuchtreif', 'Ab einem Jahr kann ein Drache Nachwuchs haben.'),
  ahnengalerie: e('drachen', 'Ahnengalerie', 'Hier hängen die Porträts deiner verabschiedeten Drachen. Der Rahmen zeigt, wie erfolgreich sie waren.'),
  ohneAbschied: e('drachen', 'Ohne Abschied', 'Drachen altern weiter und ziehen wie gewohnt auf die Sonnenwiese. Dort bleiben sie dauerhaft im Ruhestand und nehmen keinen Abschied. Das kannst du jederzeit im Menü unter Einstellungen ändern.', ['ahnengalerie']),
  lebensbuch: e('drachen', 'Lebensbuch', 'Alles, was dein Drache erlebt hat, mit Datum.'),
  ruhestand: e('drachen', 'Ruhestand', 'Ab 16 Jahren darf ein Drache auf die Sonnenwiese. Dort braucht er keine Box und kostet wenig. Als Mentor gibt er Bindung und Trainingseifer an die Jungen weiter.'),
  erschoepfung: e('drachen', 'Erschöpfung', 'Viel Training ermüdet einen Drachen. Schon leichte Müdigkeit kostet Tagesform, bei hoher Erschöpfung pausiert das Personal das Training.'),
  uebergewicht: e('drachen', 'Übergewicht', 'Frisst ein Drache mehr, als er braucht, setzt er Fett an. Im Wettbewerb ist er dann langsamer, aber schwerer. Weniger Eiweiß und Fett im Futterplan bauen es langsam ab.', ['futterplan', 'versorgung']),
  notunterbringung: e('drachen', 'Notunterbringung', 'Drachen ohne Box schlafen im Gang. Das kostet Gold je Tier und Woche und drückt die Stimmung.', ['ausbau']),

  // ------------------------------------------------------------ Die Arten
  glutdrache: e('arten', 'Glutdrache', 'Ein schwerer Drache mit vier Beinen, zwei Flügeln und Feuer im Blut. Er ist kräftig, aber eher träge.'),
  wyvern: e('arten', 'Wyvern', 'Ein leichter Drache auf zwei Beinen, die Flügel dienen ihm als Arme. Er ist wendig und schnell in der Luft.'),
  funkendrache: e('arten', 'Funkendrache', 'Ein kleiner, schillernder Drache mit vier Beinen und zwei Flügeln. Er glänzt in der Schau.'),
  lindwurm: e('arten', 'Lindwurm', 'Ein langer Drache ohne Flügel, mit kurzen Beinen. Er ist kräftig und gut gepanzert, kann aber nicht fliegen. Ein Gelege hat meist nur ein Ei.', ['selteneArt', 'verdeckteAnlage', 'kriechwyvern']),
  himmelsdrache: e('arten', 'Himmelsdrache', 'Ein sehr langer Drache, der ohne Flügel fliegt: Sein Körper bewegt sich dabei in Wellen. Er hat viel Ausdauer und ist schön, aber weder kräftig noch gepanzert. Ein Gelege hat meist nur ein Ei.', ['selteneArt', 'verdeckteAnlage', 'kreuzbarkeit']),
  selteneArt: e('arten', 'Seltene Art', 'Kaum ein Gestüt züchtet diese Art. Erst wenn dein Ruf wächst, bringt die Händlerin solche Tiere mit. Dann steht auch ein passender Deckrüde im Katalog.', ['lindwurm', 'himmelsdrache', 'ruf']),
  hybrid: e('arten', 'Hybrid', 'Ein Mischling aus einer bekannten Kreuzung hat einen eigenen Namen, zum Beispiel Kriechwyvern. Daneben steht, aus welchen Arten er gemischt ist.', ['mischling', 'kriechwyvern']),
  kriechwyvern: e('arten', 'Kriechwyvern', 'Der Mischling aus Wyvern und Lindwurm läuft auf zwei Beinen und hat Stummelflügel. Fliegen kann er nicht, und fast immer bleibt er ohne Nachwuchs.', ['stummelfluegel', 'mischling']),

  // ------------------------------------------------------------ Festtage
  festtag: e('festtage', 'Festtag', 'Achtmal im Jahr gibt es Schau, Rennen und Zielschießen, an sieben davon auch einen Spieltag der Kampfliga. Du meldest bis zu drei Drachen an, jeden für einen Start. Der Ligakampf kommt dazu.', ['selbstFuehren', 'liga', 'kampfliga']),
  anmelden: e('festtage', 'Anmelden', 'Du meldest einen Drachen für einen Start an. Die Startgebühr zahlst du dabei.'),
  selbstFuehren: e('festtage', 'Selbst führen', 'Bei jedem Start wählst du: Du führst deinen Drachen selbst im Minispiel, oder dein Personal führt ihn. Nur wenn du selbst führst, stärkt der Start die Bindung.', ['assistenzmodus']),
  abgebrochen: e('festtage', 'Abgebrochener Lauf', 'Ein begonnenes Minispiel zählt und lässt sich nicht wiederholen. Brichst du ab, gilt am Festtag ein schwacher Lauf ohne Bindung, und eine Probe scheitert. Pausieren geht jederzeit.', ['selbstFuehren']),
  schau: e('festtage', 'Schau', 'Alle Arten und Mischlinge treten gemeinsam an. Reinrassige werden an ihrem Artstandard gemessen, Mischlinge am passendsten Standard.', ['standard']),
  rennen: e('festtage', 'Rennen', 'Ein Wettlauf in der Luft oder am Boden. Je nach Strecke zählen andere Werte. Im Sommer startet das ganze Feld zugleich ohne Vorausflieger.', ['rennklasse', 'meisterschaft']),
  rennklasse: e('festtage', 'Rennklasse', 'Wer fliegt, startet im Flugrennen, alle anderen im Bodenrennen. Vierbeiner dürfen in beide. Das entscheidet das Aussehen des Drachen, nicht seine Art.', ['bodenrennen']),
  bodenrennen: e('festtage', 'Bodenrennen', 'Das Rennen am Geröllhang für Vierbeiner und Drachen ohne Flug. Wyvern und Himmelsdrachen starten hier nicht. Ein Vierbeiner wählt am Anschlagbrett zwischen Flug und Boden, wo Kraft, Ausdauer und Panzer zählen.', ['rennklasse', 'gastgestuet', 'bodentechnik']),
  gastgestuet: e('festtage', 'Gastgestüt', 'Gestüte aus dem Felsengrund laufen ab der Regionalliga mit ihren Lindwürmern im Bodenrennen mit und stellen Lindwurm-Deckrüden. Gestüte der Wolkenterrasse stellen Himmelsdrachen-Deckrüden. In der Jahreswertung stehen sie nicht.', ['jahreswertung', 'lindwurm', 'himmelsdrache']),
  rivalen: e('festtage', 'Rivalen', 'Fünf gegnerische Gestüte kannst du beim Namen kennenlernen. Du triffst sie im Zweikampf, auf dem Podest oder über Deckrüden. Danach liegt ihre Akte im Schrank, und sie schreiben dir manchmal.', ['aushaengeschild', 'rivalenBilanz', 'dossier', 'jahreswertung']),
  dossier: e('festtage', 'Dossier', 'Im Aktenschrank liegt eine Akte zu jedem Rivalen, dem du schon begegnet bist. Darin stehen der Züchter, sein bester Drache und eure Bilanz. Über unbekannte Rivalen weißt du noch nichts.', ['rivalen', 'aushaengeschild']),
  chronik: e('gestuet', 'Gestütschronik', 'Am Ende jedes Jahres kommt eine Doppelseite dazu: Geburten, Abschiede, die größten Erfolge und die schönsten Momente. Du findest sie im Menü und in der Jahreswertung.', ['jahreswertung', 'lebensbuch', 'ahnengalerie']),
  foto: e('gestuet', 'Fotomodus', 'Stell einen Drachen in Pose und mach ein Bild von ihm. Du findest den Knopf im Steckbrief. Neue Orte kommen dazu, wenn du sie auf Ausflügen besuchst oder dein Abenteuer dort bestehst.', ['album']),
  album: e('gestuet', 'Fotoalbum', 'Hier kleben deine Fotos. Du kannst jedes als Bild herunterladen oder wieder herausnehmen. Das Album öffnest du im Menü.', ['foto']),
  pinnwand: e('gestuet', 'Pinnwand', 'Hier hängt, was gerade wichtig ist: Hinweise, Reisen, Festtage, Ziele und Zeitungsartikel. Die dringendsten Zettel hängen direkt im Raum. Alles andere findest du in der Übersicht.', ['dossier']),
  aushaengeschild: e('festtage', 'Aushängeschild', 'Der Drache, mit dem ein Rivale Jahr für Jahr antritt. Nach einigen Jahren tritt er ab, und ein Nachkomme folgt ihm. Er ist so stark wie die anderen Drachen seiner Liga.', ['rivalen']),
  verhaeltnis: e('festtage', 'Verhältnis', 'Zeigt, wie gern ein Züchter mit dir zu tun hat. Es steigt durch dein Hoffest, getauschte Eier und Besuche. Mit eurer Bilanz im Wettbewerb hat es nichts zu tun.', ['hoffest', 'zuchttausch', 'besuch', 'rivalen']),
  besuch: e('gestuet', 'Besuch', 'Ab und zu möchte ein Gast einen bestimmten Drachen sehen. Zeigst du ihm einen, stärkt das eure Bindung und bei Züchtern auch das Verhältnis. Absagen oder verpassen schadet nie.', ['bindung', 'verhaeltnis', 'pinnwand']),
  hoffest: e('festtage', 'Hoffest', 'Einmal im Jahr lädst du bekannte Rivalen zu einem Wettbewerb auf dein Gestüt ein. Du stiftest das Preisgeld, deine Drachen dürfen es selbst gewinnen. Nach dem Fest steigen dein Ruf und das Verhältnis zu den Gästen.', ['verhaeltnis', 'ruf', 'festtag']),
  zuchttausch: e('zucht', 'Zuchttausch', 'Ein Züchter, der dich schätzt, gibt ein Ei aus seiner Linie gegen eines aus deiner Zucht. Je Züchter geht das einmal im Jahr. Eier vom selben Züchter sind miteinander verwandt.', ['verhaeltnis', 'inzucht', 'eierkiste']),
  rivalenBilanz: e('festtage', 'Bilanz', 'Wie oft dein bester Drache bei einem Start vor oder hinter dem Drachen dieses Rivalen lag. Gezählt werden alle Starts, bei denen ihr im selben Feld wart.', ['rivalen']),
  zielschiessen: e('festtage', 'Zielschießen', 'Dein Drache trifft mit seinem Odem Ziele auf einer Bahn. Es zählen Genauigkeit, ein starker, weit reichender Odem und eine ruhige Hand. Alle Arten treten gegeneinander an.', ['zielbahn', 'schiessmeister']),
  zielbahn: e('festtage', 'Zielbahn', 'An jedem Festtag wartet eine andere Bahn. Scheiben verlangen Genauigkeit und Weitziele einen weit reichenden Odem. Tonkrüge zerspringen nur unter einem kräftigen Schuss.', ['zielschiessen', 'schiesstechnik']),
  einschaetzung: e('festtage', 'Einschätzung', 'Sagt, was dein Drache erwarten kann: Favorit, Podestkandidat, Außenseiter oder chancenlos. Zahlen dazu zeigt der Messstand.'),
  korridor: e('festtage', 'Basiswert und Korridor', 'Der Basiswert zeigt, wie stark dein Drache schon vor der Vorführung ist. Der Korridor zeigt, wie viel eine gute oder schwache Vorführung am Ergebnis noch ändert.', ['richterpunkte']),
  rennzeit: e('festtage', 'Rennzeit', 'Die schnellste Zeit gewinnt auf derselben Strecke. Dein Drache bringt das Tempo mit, während du Tore, Sprints und Windschatten steuerst. Jedes verpasste Tor kostet Strafzeit.', ['rennen']),
  // Kampf (ADR 0028): vorläufige Texte, abzunehmen.
  kampf: e('festtage', 'Kampf', 'In der Kampfliga ein sportlicher Bänderkampf mit drei Bändern je Drache, Gang für Gang und ohne Zeitdruck. Im Kampfturnier und in Abenteuern wird in Echtzeit gekämpft, bis einer zu Boden sinkt.', ['kampfAnsage', 'kampfKommandos', 'echtzeitkampf', 'kampfliga', 'kampfturnier', 'blessur']),
  kampfliga: e('festtage', 'Kampfliga', `An ${zahlwort(SPIELTAG_WOCHEN.length)} Festtagen trifft jedes Gestüt der Liga jedes andere einmal im Bänderkampf. Wer am Ende mehr Bänder trägt, siegt und bekommt ${punkteText(KAMPFLIGA.punkte.sieg)}, bei gleich vielen gibt es ${punkteText(KAMPFLIGA.punkte.unentschieden)}. Der Erste am Jahresende gewinnt den Ligapokal.`, ['kampf', 'ligapokal', 'kampfturnier', 'spielplan']),
  kampfturnier: e('festtage', 'Kampfturnier', `Zur Kampfmeisterschaft im Winter treten die ${zahlwort(KAMPFLIGA.gestuete)} Gestüte der Liga gegeneinander an. Die Tabelle bestimmt die Paarungen, und wer verliert, scheidet aus. Gekämpft wird in Echtzeit, bis ein Drache zu Boden geht.`, ['echtzeitkampf', 'kampf', 'kampfliga', 'turnierpokal', 'meisterschaft']),
  turnierpokal: e('festtage', 'Turnierpokal', 'Der Sieger des Kampfturniers gewinnt einen eigenen Turnierpokal seiner Liga und den Meistertitel. Im Regional- und im Königlichen Turnier ist er ein großes Stück fürs obere Fach.', ['kampfturnier', 'meisterschaft', 'pokalschrank']),
  spielplan: e('festtage', 'Spielplan', 'Zu Jahresbeginn steht fest, wer wann gegen wen kämpft. Hat dein Gestüt an einem Spieltag keinen Kämpfer, tritt der Gegner gegen einen Gast an. Für dich zählt dieser Spieltag dann nicht.', ['kampfliga']),
  ligapokal: e('festtage', 'Ligapokal', 'Der Pokal für den Ersten der Kampfliga am Jahresende. Er zählt wie ein Sieg für den Ruf aus der Zucht.', ['kampfliga', 'jahreswertung']),
  kampfAnsage: e('festtage', 'Ansage', 'Vor jedem Gang zeigt der Gegner mit dem Körper, was er vorhat. Er duckt sich, holt Luft, hebt den Schweif oder weicht zurück. Meist meint er es ehrlich, und du wählst ohne Zeitdruck.', ['kampfFinte', 'kampfKommandos']),
  kampfFinte: e('festtage', 'Finte und feine Zeichen', 'Manchmal zeigt der Gegner etwas anderes, als er vorhat. Ein feines Zeichen wie glühende Nüstern verrät oft die wahre Absicht. Finten zu durchschauen ist das eigentliche Können im Kampf.', ['kampfAnsage', 'ruhigesAuge']),
  kampfKommandos: e('festtage', 'Kommandos im Kampf', 'Vorstoß, Abwehr, Ausweichen und Odem schlagen sich nach festen Regeln. Das Info-Zeichen an jedem Kommando zeigt, wogegen es stark oder schwach ist. Sonst zählen die Werte, und ein viel stärkerer Drache siegt trotzdem.', ['kampfKraft']),
  kampfLage: e('festtage', 'Lage im Kampf', 'Auf jedem Kommando steht, ob dein Drache damit stärker oder schwächer ist als sein Gegner mit demselben Kommando. Aus dem Nachteil gewinnt nur, wer deutlich stärker ist.', ['kampfKommandos', 'kampftechnik']),
  kampfKraft: e('festtage', 'Kraft im Kampf', 'Starke Kommandos kosten Kraft, jeder Gang bringt etwas zurück und gemeinsames Abwarten noch mehr. Fehlt Kraft, wirkt ein Kommando nur halb. Ausdauer gibt mehr Kraft, Konstitution sorgt für schnellere Erholung.', ['kampfKommandos']),
  echtzeitkampf: e('festtage', 'Kampf bis zum K. o.', 'Beide Drachen kämpfen gleichzeitig, bis einer keine Lebenspunkte mehr hat. Ausweichen kontert den Vorstoß, Abwehr den Odem. Lebenspunkte kommen aus Konstitution und Panzerung.', ['kampfReflexe', 'kampfTaeuschung', 'kampfMut', 'ruhigesAuge', 'kampftempo', 'kampfturnier']),
  kampfReflexe: e('festtage', 'Reflexe', 'Bessere Reflexe heißen: weniger Anlauf für die eigenen Angriffe und mehr Zeit, fremde zu kontern. Sie folgen aus Wendigkeit und Gelassenheit.', ['echtzeitkampf']),
  kampfTaeuschung: e('festtage', 'Finten bis zum K. o.', 'Drückst du früh im Angriff die Abwehr, brichst du ihn als Finte ab. Fällt dein Gegner darauf herein und wehrt ab, steht er kurz offen. Starke Gegner täuschen auch, wehr daher erst ab, wenn ihr Ring halb leer ist.', ['echtzeitkampf', 'ruhigesAuge']),
  kampfMut: e('festtage', 'Mut im Kampf', 'Ist ein Drache fast besiegt, bäumt sich ein mutiger auf und sammelt schneller Kraft. Ein ängstlicher verliert den Mut und erholt sich langsamer.', ['echtzeitkampf']),
  kampftempo: e('festtage', 'Kampftempo', 'Wie schnell ein Kampf in Echtzeit abläuft. Ruhig lässt dir mehr Zeit, flott weniger. Regeln und Preise bleiben gleich.', ['echtzeitkampf']),
  schiesspunkte: e('festtage', 'Punkte beim Schießen', 'Jeder Schuss zählt seinen Ring, von 10 in der Mitte bis 1 außen. Ein zersprungener Krug zählt 10, einer mit Sprung 3. Die meisten Punkte gewinnen.', ['zielschiessen']),
  richterpunkte: e('festtage', 'Richterpunkte', 'Die Erscheinung deines Drachen steht vor der Vorführung fest. Nach jeder Runde gibt der Richter Punkte dazu. Die meisten Punkte gewinnen.', ['korridor', 'schau']),
  ausschlag: e('festtage', 'Was den Ausschlag gab', 'Wie stark dein Drache im Feld stand und wie gut der Start geführt war. Beides zusammen ergibt den Platz.', ['fuehrungsguete']),
  liga: e('festtage', 'Liga', 'Dorf, Regional und Königlich. Höhere Ligen brauchen mehr Ruf und stärkere Drachen.', ['ruf', 'ehrengast']),
  ehrengast: e('festtage', 'Ehrengast', 'Das Königshaus lädt Drachen ein, die viel mit dir erlebt haben. Ein Ehrengast darf auch ohne den nötigen Ruf in der Königlichen Liga starten, nur nicht im Kampf. Dort bringt ihm jeder Platz in der oberen Hälfte Ruf.', ['liga', 'ruf', 'hort']),
  ruf: e('festtage', 'Ruf', 'Dein Ansehen als Züchter, höchstens 100. Mehr Ruf öffnet höhere Ligen und bringt bessere Preise.', ['rufGrenze', 'rufFesttag', 'rufZucht']),
  rufFesttag: e('festtage', 'Ruf am Festtag', 'Ruf gibt es je Festtag nur einmal, für deinen besten Platz.', ['ruf']),
  rufGrenze: e('festtage', 'Ruf-Grenze', 'Die Dorfliga bringt Ruf bis 25, die Regionalliga bis 60. Die Regionalliga öffnet ab Ruf 25, die Königliche Liga ab 60.', ['liga']),
  startgebuehr: e('festtage', 'Startgebühr', 'Jeder Start kostet eine Gebühr. In der Dorfliga darfst du auch ohne Gold starten, und die Gebühr wird vom Preisgeld abgezogen. Gewinnst du nichts, musst du sie nicht zahlen.'),
  meisterschaft: e('festtage', 'Meisterschaft', 'Jede Jahreszeit hat eine Meisterschaft: Schau im Frühling, Rennen im Sommer, Schießen im Herbst und Kampf im Winter. Dort gibt es mehr Preisgeld. Der Sieger ist ein Jahr lang Meister.', ['champion']),
  champion: e('festtage', 'Champion', `Ein Drache wird Champion, wenn er ${zahlwort(CHAMPION_MEISTERSCHAFTEN)} Meisterschaften gewonnen hat. Disziplin und Liga sind egal. Den Titel behält er für immer.`, ['meisterschaft', 'grosseTrophaee']),
  jahreswertung: e('festtage', 'Jahreswertung', 'Die Plätze 1 bis 4 bringen den Gestüten Punkte, im Kampf zählt die Tabelle der Kampfliga. Am Jahresende ehrt der Verband die drei Besten jeder Wertung mit Preisgeld und Ruf.', ['gastgestuet', 'kampfliga']),
  fuehrungsguete: e('festtage', 'Führungsgüte', 'Zeigt auf einer Skala von 0 bis 1, wie gut ein Start geführt war. Ein Wert nahe 0 heißt einfach durchgekommen, ein Wert nahe 1 heißt fast perfekt gespielt.', ['ausschlag']),
  assistenzmodus: e('festtage', 'Assistenzmodus', 'Du spielst kein Minispiel. Jeder Start, den du selbst führst, zählt wie eine mittlere Leistung, und die Bindung wächst trotzdem.'),
  ringvorfuehrung: e('festtage', 'Ringvorführung', 'Drücke im Takt, wenn ein Krallenabdruck die Marke erreicht, doch ein unruhiger Drache läuft ungleichmäßiger. Viermal wählst du eine Übung. Gut ist, was dein Drache kann und was der Richter sehen will.'),
  flugrennen: e('festtage', 'Flugrennen', 'Fliege durch alle Tore, denn jedes verpasste Tor kostet Strafzeit. Sprinten kostet Ausdauer, warmer Aufwind füllt sie wieder auf. Im Zeitrennen hilft dir der Windschatten des Vorausfliegers, im Feldrennen nicht.'),
  schiessstand: e('festtage', 'Schießstand', 'Das Fadenkreuz zeigt den genauen Einschlag, denn Wind und Entfernung sind schon eingerechnet. Halte zum Aufladen und lass los, wenn die Hand ruhig wird. Hältst du zu lang, verpufft der Schuss.', ['zielbahn']),
  felspfad: e('festtage', 'Felspfad', 'Hier gibt es keine Tore, sondern nur Tempo. Brocken lassen stolpern, Geröll bremst und Felsplatten geben Halt, wobei Wendigkeit und Panzer helfen. Sonnensteine und die Spur des Vorausläufers helfen bei der Ausdauer.'),

  // ------------------------------------------------------------ Abenteuer
  abenteuerbuch: e('abenteuer', 'Abenteuerbuch', 'Je Ausflugsziel eine Seite: was du dort erlebt und gehört hast und was noch zu tun ist. Neue Einträge sind markiert, bis du die Seite liest. Du erreichst es über die Wandkarte im Kontor, im Menü oder mit Taste E.', ['geruecht', 'abenteuer', 'schatzsuche', 'wandkarte']),
  geruecht: e('abenteuer', 'Gerücht', 'Etwas, das du unterwegs gehört hast. Es kündigt eine Schatzsuche, ein Abenteuer oder eine Expedition an oder hilft dir beim Graben. Mit „Gerücht nachgehen“ führt der Ausflug sicher dorthin, wo es weitergeht.', ['schatzsuche', 'abenteuer']),
  abenteuer: e('abenteuer', 'Abenteuer', 'Eine Geschichte über mehrere Stationen und Tage. Manche Wahl öffnet nur ein Drache mit passendem Wesen oder Wert. Am Ende wartet oft ein Fundstück oder ein Beiname.', ['abenteuerbuch', 'beiname']),
  beiname: e('abenteuer', 'Beiname', 'Ein besonderer Name aus einem Abenteuer, der im Steckbrief und im Lebensbuch steht. Verdient ein Drache mehrere Beinamen, lässt sich im Steckbrief frei wechseln.', ['abenteuer']),
  schatzsuche: e('abenteuer', 'Schatzsuche', 'Sie führt über mehrere Ausflüge: vom Gerücht über ein Kartenstück bis zur Grabung. Oft brauchst du dafür Ausrüstung. Der Schatz kommt in die Vitrine.', ['ausruestung', 'karteLesen', 'vitrine']),
  ausruestung: e('abenteuer', 'Ausrüstung', 'Laterne, Seil, Spaten und Proviant gehören dem Gestüt. Jeder Drache hat sie auf dem Ausflug dabei, und sie nutzen sich nicht ab. Du kaufst sie beim Krämer in der Stadt.', ['schatzsuche']),
  kraemerAnkauf: e('abenteuer', 'Ankauf beim Krämer', 'In jeder Jahreszeit sucht Kaspar eine andere einfache Ware. Jeder Ausflug an den genannten Ort bringt nebenbei eine Portion mit, bis er genug hat. Er nimmt sie auch noch in der nächsten Jahreszeit.', ['ausflug', 'ausruestung']),
  probe: e('abenteuer', 'Probe', 'Manche Wahl verlangt eine kurze Probe im Minispiel, im Rennen ohne Tore. Eine Flugprobe geht nur mit einem flugfähigen Drachen. Du spielst selbst oder lässt ihn allein, und selbst Misserfolge geben Erfahrung.', ['probenEinschaetzung', 'probeAlleZiele']),
  probeAlleZiele: e('abenteuer', 'Alle Ziele treffen', 'In Schießproben zählen keine Punkte: Alle Ziele müssen fallen, ob Ranke, Laterne oder Eisstück. Erst ein Treffer ab dem Mindest-Ring wirkt, schwächere hinterlassen nur Spuren. Die leeren Plättchen unten rechts sind deine übrigen Schüsse.', ['probe']),
  probenEinschaetzung: e('abenteuer', 'Leicht, machbar, schwer', 'So geht die Probe aus, wenn dein Drache sie allein versucht. Leicht schafft er sicher, machbar knapp, schwer nicht. Selbst gespielt kannst du mehr erreichen.', ['probe']),
  karteLesen: e('abenteuer', 'Karte lesen', 'Such mit den Hinweisen die Stelle auf der Karte und grab einmal. Mehr Hinweise machen die Stelle eindeutiger. Daneben gegraben, gibt es beim nächsten Ausflug einen neuen Versuch.', ['spuernase', 'geruecht']),
  spuernase: e('abenteuer', 'Spürnase', 'Ein kluger Drache wittert, wo nichts liegt. Solche Stellen sind auf der Karte gestrichen. Mit jedem neuen Versuch kommt eine dazu.', ['karteLesen']),
  wandkarte: e('abenteuer', 'Wandkarte', 'Die Karte im Kontor zeigt alle Ausflugsziele, auch die noch nicht besuchten. Ein Kreuz steht, wo du einen Schatz gefunden hast, ein Fähnchen, wo es eine Expedition gibt. Ein Klick auf ein Ziel zeigt, was du dort tun kannst.', ['abenteuerbuch', 'expedition']),
  werkbank: e('abenteuer', 'Werkbank', 'An der Werkbank im Labor machst du aus Gefundenem ein Einzelstück, etwa einen Schlüssel. Jedes Rezept gibt es nur einmal. Die Zutaten sind danach verbraucht.', ['esse', 'ausruestung']),
  esse: e('abenteuer', 'Esse', 'Manche Rezepte brauchen Feuer. Die Esse heizt ein anwesender Drache mit Odem, dann ist das Stück sofort fertig.', ['werkbank']),
  expedition: e('abenteuer', 'Expedition', 'Ein Drache zieht mit Kundschafterin Merle für einige Wochen los. So lange ist er nicht im Gestüt. Zur Halbzeit fragt Merle per Brief, wie es weitergeht.', ['reisefrage', 'expeditionEinschaetzung', 'ausruestung']),
  reisefrage: e('abenteuer', 'Frage von unterwegs', 'Mit mehr Zeit kehrt der Drache später zurück, und die Reise gelingt eher. Ein Wagnis misslingt öfter, doch wenn es gelingt, glänzt es häufiger. Ohne Antwort bleibt es beim Plan.', ['expedition', 'expeditionEinschaetzung']),
  expeditionEinschaetzung: e('abenteuer', 'Aussicht der Expedition', 'Für den Erfolg zählen Werte, Wesen und die Dauer der Reise. Auch frühere Versuche helfen, außer bei Wildfang-Reisen. Leicht, machbar oder schwer fasst deine Chancen zusammen.', ['expedition', 'kundschafterin', 'guete']),
  wildfangReise: e('abenteuer', 'Wildfang-Reise', `Das Tier ist mit keinem deiner Drachen verwandt und trägt seltene Merkmale verborgen. Danach ruht die Region ${zahlwort(WILDFANGREISE.pauseWochen)} Wochen, gelungen oder nicht. Ein Verkauf deckt die Reisekosten nie.`, ['expedition', 'expeditionEinschaetzung', 'inzucht']),
  kundschafterin: e('abenteuer', 'Kundschafterin', 'Kundschafterin Merle begleitet jeden Drachen auf Expedition. Ihr Lohn steckt schon in den Reisekosten, und ein Wochengehalt zahlst du nicht.', ['expedition']),
  gluecksbringer: e('abenteuer', 'Glücksbringer', 'Ein besonderes Andenken wie das vierblättrige Kleeblatt oder das Sturmglas. Es liegt als Erinnerung im Hort des Drachen oder am Gestüt.', ['expedition']),
  guete: e('abenteuer', 'Knapp, gelungen, glänzend', 'Wie gut eine Expedition gelingt. Glänzend bringt eine Zugabe und mehr Bindung, knapp kostet mehr Kraft. Was die Expedition sicher bringt, gibt es immer.', ['expedition']),

  // ------------------------------------------------------------ Zucht und Linie
  standard: e('zucht', 'Standard', 'Das Ideal einer Art. Je näher dein Drache ihm kommt, desto besser steht er in der Schau. Es zählt nur, was man sieht.', ['standardtreue', 'zuchtziel']),
  standardtreue: e('zucht', 'Standardtreue', 'Wie gut dein Drache zum Standard passt, in Prozent.', ['standard']),
  zuchtziel: e('zucht', 'Zuchtziel', 'Ein Merkmal des Standards, das du durch Zucht erreichen kannst.', ['standard', 'erbgang']),
  artmerkmal: e('zucht', 'Artmerkmal', 'Ein Merkmal, das jeder Drache seiner Art mitbringt. Du musst es nicht züchten.'),
  erbgang: e('zucht', 'Erbgang', 'Dominant heißt: Eine Kopie der Anlage reicht, damit man sie sieht. Rezessiv zeigt sich erst mit zwei gleichen Kopien. Bei intermediär mischen sich zwei verschiedene Kopien.', ['reinerbig', 'traeger']),
  grundton: e('zucht', 'Grundton', 'Die Grundfarbe eines Drachen. Hat er zwei verschiedene Farbanlagen von den Eltern, liegt seine Farbe genau dazwischen.'),
  reinerbig: e('zucht', 'Reinerbig', 'Beide Anlagen eines Gens sind gleich. Ein reinerbiges Tier gibt das Merkmal sicher weiter.'),
  verdeckteAnlage: e('zucht', 'Verdeckte Anlage', 'Manche Gene bleiben unsichtbar, weil ein anderes Gen sie überdeckt. Ein Lindwurm ohne Flügel trägt trotzdem Flügelgene und vererbt sie weiter. Der Skelettspiegel macht sie sichtbar.', ['skelettspiegel', 'lindwurm']),
  stummelfluegel: e('zucht', 'Stummelflügel', 'Mit einer Anlage für Flügel und einer für flügellos wachsen nur kurze Flügel. Damit fliegt kein Drache.', ['kriechwyvern', 'erbgang']),
  traeger: e('zucht', 'Träger', 'Ein Drache, der eine Anlage verdeckt weitergibt, ohne sie selbst zu zeigen.'),
  gene: e('zucht', 'Gene', 'Die Anlagen eines Drachen. Was du über sie weißt, kommt aus Geräten, Zertifikaten oder dem Nachwuchs.', ['labor', 'merkmalsspur']),
  erbkrankheit: e('zucht', 'Erbkrankheit', 'Eine Krankheit, die verdeckt vererbt wird. Zwei Träger können kranken Nachwuchs haben.', ['blutprobenkasten']),
  zertifikat: e('zucht', 'Zertifikat', 'Eine Bescheinigung des Verbands über ein Gen, zum Beispiel frei von einer Erbkrankheit. Zertifikate gelten als sicheres Wissen.'),
  mischling: e('zucht', 'Mischling', 'Ein Drache mit Eltern verschiedener Arten. In der Schau wird er am Standard gemessen, dem er am nächsten kommt.', ['standard', 'kreuzbarkeit', 'kriechwyvern']),
  inzucht: e('zucht', 'Inzucht', 'Entsteht, wenn verwandte Drachen Nachwuchs haben. Viel Inzucht schwächt die Jungen.', ['deckruede']),
  linie: e('zucht', 'Linie', 'Alle Tiere aus deiner Zucht, auch die bei Haltern im Dorf. Gründer und Zukäufe stehen am Anfang deines Stammbaums. Verkaufte Drachen gehören nicht mehr dazu.', ['zuchtbuch']),
  merkmalsspur: e('zucht', 'Merkmalsspur', 'Zeigt, über welche Ahnen ein Merkmal zu deinem Drachen kam. Sie reicht so weit zurück, wie du die Gene der Ahnen sicher kennst.', ['gene', 'zertifikat']),
  generation: e('zucht', 'Generation', 'Gründer und Zukäufe sind Generation 0. Ihre Kinder bilden Generation 1, deren Kinder Generation 2.'),
  halter: e('zucht', 'Halter', 'Leute aus dem Dorf und der Gegend, die ein Ei oder einen Drachen aus deiner Zucht aufnehmen. Sie schreiben dir, wie es dem Tier geht.', ['schlupfbrief']),
  schlupfbrief: e('zucht', 'Schlupfbrief', 'Nachricht eines Halters mit Bild: Aus deinem Ei ist ein Drache geschlüpft.'),
  zuchtbuch: e('zucht', 'Zuchtbuch', 'Deine Zuchtlinie in einem Buch. Auch Tiere bei Haltern tragen dein Erbgut weiter und du kannst zwölf von ihnen eintragen. Sie zählen für Farbschläge und kommen zur Rückdeckung.', ['rueckdeckung', 'farbschlag']),
  rueckdeckung: e('zucht', 'Rückdeckung', 'Ein eingetragenes Männchen aus deiner Zucht deckt ein Weibchen in deinem Stall. Höchstens zweimal im Jahr.', ['zuchtbuch']),
  deckruede: e('zucht', 'Deckrüde', 'Ein fremdes Männchen aus dem Katalog des Verbands. Gegen eine Gebühr bringt es frische Gene in deine Zucht und verhindert Inzucht.', ['inzucht']),
  verpaarung: e('zucht', 'Verpaarung', 'Ein zuchtreifes Paar legt ein Gelege. Das Weibchen braucht danach eine Legepause.', ['legepause', 'gelege']),
  legepause: e('zucht', 'Legepause', 'Nach einem Gelege ruht ein Weibchen zwölf Wochen. Ohne Gelege gibt es keine Legepause.'),
  wunschziel: e('zucht', 'Eigenes Zuchtziel', 'Ein Merkmal, auf das du selbst züchten willst, wählst du im Regal im Kontor. Bei Drachen und Eiern siehst du dann sofort, ob sie es haben. In der Schau zählt weiter nur der Standard.', ['zuchtziel', 'standard']),
  zuchtnotizbuch: e('zucht', 'Zuchtnotizbuch', 'Hier findest du versteckte Gene über den Nachwuchs heraus. Schlüpft zum Beispiel ein Albino-Junges, tragen beide Eltern das Albino-Gen.', ['gene']),
  kreuzbarkeit: e('zucht', 'Verwandtschaft der Arten', 'Je näher zwei Arten verwandt sind, desto größer ist die Chance auf ein Gelege. Sehr ferne Arten lassen sich noch nicht kreuzen.', ['mischling', 'kriechwyvern']),
  deckgebuehr: e('zucht', 'Deckgebühr', 'Du zahlst die Gebühr nur, wenn auch ein Gelege entsteht. Ohne Gelege zählt auch eine Rückdeckung nicht. Ein Deckrüde bleibt bis zum Ende der Jahreszeit im Katalog.', ['deckruede', 'rueckdeckung']),
  zuchtbuchVoll: e('zucht', 'Zuchtbuch voll', 'Sind alle zwölf Plätze belegt, musst du ein Tier austragen. Nach einem Abschied wird ein Platz frei.', ['zuchtbuch']),
  kinderstube: e('zucht', 'Kinderstube', 'Hier wächst ein Jungtier auf, ohne eine Box zu brauchen. Ist es erwachsen, entscheidest du: behalten, vermitteln oder verkaufen. Nach zwei Wochen ohne Entscheidung zieht es in den Stall.'),
  vermitteln: e('zucht', 'Vermitteln', 'Das Tier zieht zu einem Halter im Dorf, der dir Briefe darüber schreibt. Er zahlt etwas weniger als der Händler. Dafür bringt dir das Ruf.', ['halter']),
  farbschlag: e('zucht', 'Farbschlag', 'Eine eigene, anerkannte Farbvariante deiner Zucht. Du brauchst drei reinerbige Tiere aus eigener Zucht in zwei Generationen, jedes mit Inzucht unter 25 Prozent.', ['farbschlagPruefung', 'reinerbig', 'zuchtbuch']),
  farbschlagPruefung: e('zucht', 'Prüfung des Farbschlags', 'Der Verband prüft am echten Erbgut, nicht nur an deinem Wissen. Die Prüfgebühr fällt auch bei Ablehnung an.', ['farbschlag']),
  rufZucht: e('zucht', 'Ruf aus der Zucht', 'Halterbriefe, Vermittlungen, Farbschläge, Aufträge und Deckdienste bringen Ruf. Dieser Ruf steigt aber nur bis zur Grenze deiner höchsten Podest-Liga. Höher als 60 steigt er so nicht.', ['rufGrenze']),
  verbandshaus: e('zucht', 'Verband', 'Der Verband der Drachenzüchter führt Standard, Deckkatalog und Zuchtbuch und erkennt Farbschläge an.'),

  // ------------------------------------------------------------ Eier und Brut
  gelege: e('brut', 'Gelege', 'Die Eier aus einer Verpaarung. Jedes Ei ist anders. Vergleiche sie genau, bevor du wählst.', ['eierkiste']),
  eierkiste: e('brut', 'Eierkiste', 'Hier liegen Eier, die noch nicht brüten. Ein Ei ohne Nest geht nach zwei Wochen an einen Halter. Er schreibt dir, wenn es schlüpft.', ['halter']),
  nest: e('brut', 'Nest', 'Im Nest brütet ein Ei eine Jahreszeit lang. Manche Eier sind taub und schlüpfen nicht. Die Schierlampe zeigt dir die Schlupfchance.', ['bruttemperatur', 'schlupfchance']),
  bruttemperatur: e('brut', 'Bruttemperatur', 'Normal bei 32 °C bleibt das vererbte Geschlecht erhalten. Warm bei 34 °C wird etwa die Hälfte der männlichen Jungen im Ei zu Weibchen.'),
  schlupfchance: e('brut', 'Schlupfchance', 'Wie wahrscheinlich ein Ei schlüpft. Sie hängt von der Lebenskraft des Eis ab.'),
  schale: e('brut', 'Schale', 'Farbe und Muster der Schale verraten etwas über das Junge. Du siehst sie ohne Gerät.'),
  elementanlage: e('brut', 'Elementanlage', 'Das Element, das ein Drache in sich trägt. Die Schierlampe zeigt es schon im Ei.'),

  // ------------------------------------------------------------ Labor
  labor: e('labor', 'Labor', 'Geräte zeigen, was du einem Drachen nicht ansiehst. Sie untersuchen jedes Tier im Gestüt von selbst. Jedes Gerät braucht einen Stellplatz.', ['stellplatz']),
  stellplatz: e('labor', 'Stellplatz', 'Platz für Geräte im Labor. Ein Ausbau des Labors bringt mehr Stellplätze.'),
  bereich: e('labor', 'Bereich eines Geräts', 'Jedes Gerät zeigt einen Bereich der Gene oder Werte. Mit der Schierlampe zeigt es ihn schon im Ei.'),
  messstand: e('labor', 'Messstand', 'Misst die Werte eines Drachen genau. Am Anschlagbrett zeigt er Basiswert und Korridor.'),
  pigmentprisma: e('labor', 'Pigmentprisma', 'Zeigt die Farbgene: Grundton, Sättigung, Helligkeit, Albino und Schillern.'),
  musterlinse: e('labor', 'Musterlinse', 'Zeigt die Mustergene: Mustertyp, Mustergröße und Kontrast.'),
  skelettspiegel: e('labor', 'Skelettspiegel', 'Zeigt die Gene für Körperbau und Kopf, auch verdeckte.'),
  knochenleuchte: e('labor', 'Knochenleuchte', 'Zeigt das Potenzial der Werte, also wie stark ein Drache höchstens werden kann.', ['potenzial']),
  blutprobenkasten: e('labor', 'Blutprobenkasten', 'Zeigt, ob ein Drache Träger einer Erbkrankheit ist.', ['erbkrankheit']),
  elementarResonator: e('labor', 'Elementar-Resonator', 'Zeigt die Gene für das Element und die Odemdrüsen eines Drachen, auch verdeckte Anlagen.', ['labor']),
  gemuetspendel: e('labor', 'Gemütspendel', 'Zeigt die Wesens-Gene: Mut, Gelassenheit, Aggression, Ehrgeiz und Intelligenz.', ['wesen']),
  erbfolgeAbakus: e('labor', 'Erbfolge-Abakus', 'Sagt für eine Verpaarung voraus, wie die Kinder aussehen können. Er rechnet nur mit bekannten Genen.'),
  schierlampe: e('labor', 'Schierlampe', 'Leuchtet ins Ei und zeigt Geschlecht, Lebenskraft und Elementanlage. Mit ihr zeigen deine anderen Laborgeräte ihre Werte schon im Ei.'),
  wissenschaftler: e('labor', 'Wissenschaftler', 'Sie ersetzen Laborgeräte und bringen dauerhafte Vorteile fürs Gestüt. Der Talentspäher hilft beim Training, die Tierärztin bei der Erholung. Farbkundler helfen in der Schau, die Anatomin bei Brut und Wachstum.'),
  codex: e('labor', 'Codex', 'Das Sammelbuch deines Labors. Es hält alle Arten, Hybride, Farbschläge und erforschten Gene fest. Auch seltene Mutationen, also neu entstandene Anlagen, stehen hier.'),
  atelier: e('gestuet', 'Atelier der Malerin', 'Malerin Flora ändert dein Wappen und malt mit eigenem Bildserver auch Porträts und Räume. Während sie malt, spielst du einfach weiter. Nach einem Ausbau malt sie den Raum kostenlos neu, und das Original bleibt erhalten.'),

  // ------------------------------------------------------------ Gestüt und Geld
  gold: e('gestuet', 'Gold', 'Dein Geld liegt in der Truhe. Futter, Unterhalt und Personal kosten jede Woche.'),
  futterplan: e('gestuet', 'Futterplan', 'Legt fest, was ein Drache frisst. Jede Lebensphase hat einen Standardplan. Wer trainiert, braucht mehr Eiweiß und Fett.', ['versorgung']),
  versorgung: e('gestuet', 'Versorgung', 'Sie zählt Protein, Fett und Mineralien; Mangel im Wachstum kostet dauerhaft Größe. Fehlen Pigmente, glänzen die Schuppen weniger. Fehlt Elementarstoff, bleibt der Odem schwächer.'),
  ausbau: e('gestuet', 'Ausbau', 'Größere Gebäude haben mehr Boxen, Nester oder Stellplätze. Jede Stufe kostet Gold. Den Bauplan zeigt das Schild oben im Raum oder der Bautisch im Kontor.'),
  trophaeenzimmer: e('gestuet', 'Trophäenzimmer', 'Hier steht alles, was dein Gestüt gewonnen und gefunden hat. Klicke auf ein Stück für seine Geschichte oder nutze „Umräumen“ für neue Plätze. Mit jedem Ausbau des Kontors wird der Raum größer.', ['pokalschrank', 'vitrine', 'ehrenplatz', 'wandplatz', 'erinnerungswand']),
  pokalschrank: e('gestuet', 'Pokalschrank', 'Hier stellst du deine Trophäen auf. Das oberste Fach ist doppelt so hoch: Nur dort stehen große Stücke, auf zwei Plätzen. Räumst du nicht selbst ein, stehen dort und auf den Ehrenplätzen die wertvollsten.', ['grosseTrophaee', 'ehrenplatz', 'wandplatz']),
  grosseTrophaee: e('gestuet', 'Großes Stück', 'Große Stücke sind Meistertitel und Championtitel ab der Regionalliga. Auch alle Pokale der Königlichen Liga zählen dazu. Sie stehen im obersten Fach des Pokalschranks oder auf einem Ehrenplatz.'),
  vitrine: e('gestuet', 'Vitrine', 'Hier stehen besondere Fundstücke, neue von selbst, solange Platz ist. Je seltener ein Stück ist, desto mehr Platz braucht es. Was nicht ausgestellt ist, liegt in der Truhe.', ['ehrenplatz', 'wandplatz']),
  ehrenplatz: e('gestuet', 'Ehrenplatz', 'Ein Podest für die Trophäe oder das Fundstück, das dir am meisten bedeutet. Mit jeder Stufe des Kontors kommen Ehrenplätze dazu.', ['wandplatz']),
  wandplatz: e('gestuet', 'Wandplatz', 'Ein Platz an der Wand für das Horn eines uralten Wilddrachen sowie für Rosetten und Ehrenteller. Mit jeder Stufe des Kontors kommen Wandplätze dazu.', ['ehrenplatz', 'vitrine', 'pokalschrank']),
  erinnerungswand: e('gestuet', 'Erinnerungswand', 'Hier hängen gerahmte Bilder, Momente, Schleifen, Zuchterfolge, Briefe und Jahresbilder. Du entscheidest selbst, was an die Wand kommt. Der Rest liegt sicher im Schubladenschrank.', ['gedenktafel', 'aufbewahrterBrief']),
  gedenktafel: e('gestuet', 'Gedenktafel', 'Sie erinnert an einen verstorbenen Drachen. Meister und Champions bekommen sie von selbst, jedem anderen kannst du eine widmen.'),
  aufbewahrterBrief: e('gestuet', 'Aufbewahrter Brief', 'Ein Brief an der Wand bleibt aufbewahrt und fällt nicht aus der Post. Gibst du ihn frei, liegt er wieder nur im Poststapel.'),
  trainingsplatz: e('gestuet', 'Trainingsplatz', 'Hier stehen die Anlagen für Schau, Rennen, Zielschießen und Kampf. Du baust sie am Bautisch im Kontor. Der Platz erscheint mit der ersten Anlage.', ['anlage']),
  anlage: e('gestuet', 'Anlage', 'Stufe 1 schaltet das Training dieser Disziplin und Übungsläufe frei. Ab Stufe 2 lehrt ein Coach hier die Meistertechnik. Über das eigene Potenzial hinaus macht sie keinen Drachen stärker.', ['uebungslauf', 'lehrauftrag', 'trainingsplatz']),
  uebungslauf: e('gestuet', 'Übungslauf', 'Spiele das Minispiel mit deinem Drachen, so oft du willst. Ein Vierbeiner übt auch das Bodenrennen. Ein Übungslauf zählt nicht: kein Platz, keine Erfahrung, kein Tag.', ['anlage', 'bodenrennen']),
  jahresbeitrag: e('gestuet', 'Jahresbeitrag', 'Zu Jahresbeginn zahlst du dem Verband 15 Gold je Zuchttier und je Tier im Zuchtbuch. Ruheständler zahlen nichts.'),
  goenner: e('gestuet', 'Gönner', 'Ist die Truhe leer und du hast Schulden, springt ein Gönner ein. Er übernimmt die Schulden, aber dein Ruf sinkt.'),
  schiessmeister: e('gestuet', 'Schießmeister', 'Der Coach für das Zielschießen. Er führt deine Starts am Schießstand und trainiert deine Drachen.', ['coach', 'zielschiessen']),
  arenameister: e('gestuet', 'Arenameister', 'Der Coach für den Kampf. Er führt deine Kämpfe, trainiert deine Drachen und lehrt am Kampfring das Ruhige Auge.', ['coach', 'kampf', 'ruhigesAuge']),
  uebungskampf: e('gestuet', 'Übungskampf', 'Am Kampfring treten zwei deiner Drachen gegeneinander an, so oft du willst. Den Gegner führt das Spiel oder jemand neben dir am selben Rechner. Es gibt keinen Lohn und keine Blessur.', ['uebungslauf', 'kampf']),
  training: e('drachen', 'Training', 'Dein Personal trainiert einen Drachen jede Woche in der Disziplin, die du am Trainingsplatz wählst. Dafür muss ihre Anlage stehen. Coach und Ausbau machen es schneller, vor großer Erschöpfung ruht er eine Woche.', ['futterplan', 'coach', 'anlage', 'erschoepfung']),
  coach: e('gestuet', 'Coach', 'Führt Starts für dich und trainiert deine Drachen. Dabei kannst du ihm zuschauen. Durch Starts, Lehraufträge und Fortbildung steigt sein Können.'),
  fortbildung: e('gestuet', 'Fortbildung', 'Schickt eine angestellte Person gegen Gold zur Fortbildung. Sie fehlt einige Wochen und kehrt eine Stufe besser zurück.', ['coach', 'wissenschaftler']),
  verkaufen: e('gestuet', 'Verkaufen', 'Die Händlerin zahlt den vollen Preis, kurz nach dem Kauf aber höchstens deinen Kaufpreis. Schwache Tiere kosten dich Ruf, sehr gute bringen welchen. Vom Tier hörst du nichts mehr.', ['ruf']),

  // ------------------------------------------------------------ Gründung (ADR 0031)
  gruendungsurkunde: e('gruendung', 'Gründungsurkunde', 'Mit ihr trägt der Verband dein Gestüt ein. Sie nennt Namen, Wappen, Kennzeichen und wie du begonnen hast. Später hängt sie im Trophäenzimmer.', ['zwingername', 'kennzeichen', 'wappen']),
  zwingername: e('gruendung', 'Zwingername', 'Der Name deines Gestüts steht im Namen jedes Drachen aus deiner Zucht, etwa „Glutfang vom Aschenhorst“.'),
  kennzeichen: e('gruendung', 'Kennzeichen', 'Zwei Buchstaben und eine Nummer. Unter diesem Zeichen führt der Verband jeden deiner Drachen.'),
  wappen: e('gruendung', 'Wappen', 'Feld, Figur und Farben deines Gestüts. Es steht auf der Gründungsurkunde und im Kopf amtlicher Briefe. Dein Siegel trägt dieselbe Figur in denselben Farben.', ['wappenRand']),
  wappenRand: e('gruendung', 'Rand der Figur', 'Sind Feld und Figur ähnlich hell, bekommt die Figur einen Rand. So erkennt man sie auch klein im Briefkopf.', ['wappen']),
  voreinstellung: e('gruendung', 'Voreinstellung', 'Normal oder Sandbox legt deine Gründungspunkte fest. Im freien Sandbox-Modus ist alles erlaubt, auch seltene Arten. Preise und Gegner bleiben gleich.', ['gruendungspunkte']),
  klassischerStart: e('gruendung', 'Klassischer Start', 'Zwei Funkendrachen und ihr erstes Ei. An ihnen lernst du die Zucht kennen. Für dein erstes Spiel genügt dieser Start.'),
  gruendungsmarkt: e('gruendung', 'Gründungsmarkt', 'Du wählst zwei oder drei Drachen aus einem Angebot. Jeder kostet Gründungspunkte nach seinen Anlagen. Du siehst nur, was man mit bloßem Auge erkennt, und die Zertifikate.', ['gruendungspunkte', 'zertifikat']),
  szenario: e('gruendung', 'Szenario', 'Ein vorgegebenes Gestüt mit einem Ziel und einer Frist. Schaffst du es bis zum Ende der Frist, bekommt das Gestüt einen Stern in der Liste. Danach spielst du in jedem Fall ohne Frist weiter.', ['mehrereGestuete', 'pinnwand']),
  gruenderwerkstatt: e('gruendung', 'Gründerwerkstatt', 'Du stellst dein Gründerpaar selbst zusammen, Gen für Gen. Jede Abweichung vom Wildtyp kostet Gründungspunkte. Sie nützt vor allem, wenn du das Spiel schon kennst.', ['gruendungspunkte', 'wildtyp', 'idealAllel']),
  gruendungspunkte: e('gruendung', 'Gründungspunkte', 'Damit bezahlst du deine Gründer. Seltene Anlagen und Ideal-Allele kosten mehr, Nachteile geben Punkte zurück.', ['rueckgabe', 'voreinstellung']),
  wildtyp: e('gruendung', 'Wildtyp', 'Ein gewöhnliches Tier der Art: an jedem Gen die häufigste Anlage. Er kostet keine Punkte.'),
  idealAllel: e('gruendung', 'Ideal-Allel', 'Eine Anlage, die der Standard der Art verlangt. Reinerbig zeigt dein Drache das Zuchtziel sicher.', ['standard', 'zuchtziel', 'reinerbig']),
  leistungsanlage: e('gruendung', 'Leistungsanlage', 'Anlagen mit Stufen für Leistung, Wesen und Zucht. Jede Stufe über dem Wildtyp kostet mehr Punkte als die vorige. Höher als bei wilden Drachen dieser Art geht es nicht.'),
  rueckgabe: e('gruendung', 'Rückgabe', 'Schwächen geben dir Punkte zurück, etwa Erbkrankheiten oder ein unruhiges Wesen. Diese Rückgabe ist begrenzt, damit niemand nur durch Nachteile Punkte sammelt.', ['erbkrankheit', 'lastAnlage']),
  zweiKopien: e('gruendung', 'Zwei Kopien je Gen', 'Jedes Gen gibt es doppelt: Eine Kopie kommt von der Mutter, eine vom Vater. Nur bei wenigen Genen auf dem Z-Chromosom haben Weibchen eine einzige Kopie. Diese zählt dann allein.', ['erbgang', 'reinerbig']),
  lastAnlage: e('gruendung', 'Verdeckte Last', 'Eine kleine Schwäche, die sich nur reinerbig zeigt, vor allem bei Inzucht. Als Träger merkt dein Drache nichts davon.'),

  // ------------------------------------------------------------ Bedienung
  infoZeichen: e('bedienung', 'Info-Zeichen', 'Das kleine „i“ erklärt einen Begriff. Klicke darauf oder zeige mit der Maus darauf.'),
  statuszeile: e('bedienung', 'Statuszeile', 'Die Zeile unten sagt, was ein Klick tut.'),
  hotspots: e('bedienung', 'Hotspots', 'Alles, was du im Raum anklicken kannst. Taste H hebt alle hervor und nennt auf der Übersicht die Orte.'),
  handbuch: e('bedienung', 'Handbuch', 'Alle Erklärungen nach Themen. Du findest es im Regal im Kontor, im Menü und mit Taste B.'),
  drachenbilder: e('bedienung', 'Drachenbilder', 'Dein Browser malt Drachen und Eier mit der Grafikkarte. Ist sie kurz nicht erreichbar, fehlen nur die Bilder und das Spiel läuft weiter. Mit „Erneut versuchen“ lädst du sie neu.'),
  automatischeSicherung: e('bedienung', 'Automatische Sicherung', 'Das Spiel speichert selbst im Browser: zu jedem Jahresbeginn, vor dem Laden eines Stands und vor einer neuen Spielversion. Je Anlass bleiben die fünf letzten Stände erhalten. Atelier-Bilder stecken nur in der Speicherdatei.', ['spielstandSicherung', 'mehrereGestuete']),
  spielstandSicherung: e('bedienung', 'Spielstand sichern', '„Als Datei speichern“ sichert dein Gestüt samt Wappen, Porträts und gemalten Räumen in einer Datei. Beim Laden siehst du erst eine Vorschau. Deinen laufenden Stand kannst du vorher sichern.'),
  mehrereGestuete: e('bedienung', 'Mehrere Gestüte', 'Du kannst mehrere Gestüte nebeneinander führen. Jedes hat eigene Drachen, Bilder und Sicherungen, aber die Einstellungen im Menü gelten für alle. Ein eigener Name ändert nur die Liste, nicht das Gestüt.', ['spielstandSicherung', 'automatischeSicherung']),
  ohneNetz: e('bedienung', 'Spielen ohne Netz', 'Was du schon gesehen hast, bleibt auf dem Gerät. Lade Bilder und Stimmen herunter, dann fehlt unterwegs nichts. Nach einer neuen Spielversion fehlen nur die geänderten Dateien.', ['startbildschirm']),
  startbildschirm: e('bedienung', 'Vom Startbildschirm', 'Wähle in Safari „Teilen“ und dann „Zum Home-Bildschirm“. Das Spiel hat dort einen eigenen Speicher und beginnt neu. Nimm dein Gestüt als Datei mit und lade sie dort im Menü.', ['ohneNetz', 'spielstandSicherung']),
} as const satisfies Record<string, Eintrag>;

export type InfoSchluessel = keyof typeof KATALOG;

/** Erklärung je spielbarer Art (Handbuch „Die Arten“); eine neue Art meldet hier einen Typfehler. */
export const ART_INFO: Readonly<Record<SpielArt, InfoSchluessel>> = {
  glutdrache: 'glutdrache',
  wyvern: 'wyvern',
  funkendrache: 'funkendrache',
  lindwurm: 'lindwurm',
  himmelsdrache: 'himmelsdrache',
};

/** Erklärung der Zwischenform eines Gens (`LocusDef.mischerbigName`), wo es eine gibt. */
export const ZWISCHENFORM_INFO: Readonly<Partial<Record<LocusId, InfoSchluessel>>> = {
  WING: 'stummelfluegel',
};

/**
 * Ausprägung neben dem Genotyp, wo sie mehr sagt als die Allele: verdeckte Gene („verdeckt: Segelflügel“ beim
 * Lindwurm) und mischerbige Gene mit Zwischenform („Stummelflügel“). Text und Art liefert der Kern (`auspraegung` und
 * `auspraegungArt` am bekannten Genotyp bzw. am Befund im Ei).
 */
export function genZusatz(locus: LocusId, g: { readonly auspraegung: string | null; readonly auspraegungArt: AuspraegungArt | null }): { text: string; info: InfoSchluessel | null } | null {
  if (g.auspraegung === null) return null;
  switch (g.auspraegungArt) {
    case null: case 'offen': return null;
    case 'verdeckt': return { text: g.auspraegung, info: 'verdeckteAnlage' };
    case 'zwischenform': return { text: g.auspraegung, info: ZWISCHENFORM_INFO[locus] ?? null };
    default: return g.auspraegungArt satisfies never;
  }
}

export const istInfoSchluessel = (s: string): s is InfoSchluessel => Object.hasOwn(KATALOG, s);

function eintrag(s: InfoSchluessel): Eintrag {
  return KATALOG[s];
}

/** Einträge eines Themas in der Reihenfolge des Katalogs. */
function eintraegeZu(thema: Thema): { schluessel: InfoSchluessel; eintrag: Eintrag }[] {
  return (Object.entries(KATALOG) as [InfoSchluessel, Eintrag][]).filter(([, x]) => x.thema === thema).map(([schluessel, eintrag]) => ({ schluessel, eintrag }));
}

/** Das Handbuch: alle Themen mit ihren Einträgen (jeder Eintrag genau einmal). */
export function handbuch(): { thema: Thema; titel: string; eintraege: { schluessel: InfoSchluessel; eintrag: Eintrag }[] }[] {
  return THEMEN.map((t) => ({ thema: t.id, titel: t.titel, eintraege: eintraegeZu(t.id) }));
}

/** Einträge, in deren Titel oder Text alle Wörter der Suche vorkommen, Treffer im Titel zuerst; ohne Suchwort keine. */
export function sucheImHandbuch(suche: string): { schluessel: InfoSchluessel; eintrag: Eintrag; kapitel: string }[] {
  const klein = (text: string): string => text.toLocaleLowerCase('de');
  const woerter = klein(suche).split(/\s+/).filter((w) => w !== '');
  if (woerter.length === 0) return [];
  const alle = handbuch().flatMap((k) => k.eintraege.map((e) => ({ ...e, kapitel: k.titel })));
  const enthaelt = (text: string): boolean => woerter.every((w) => klein(text).includes(w));
  const imTitel = alle.filter((e) => enthaelt(e.eintrag.titel));
  const imText = alle.filter((e) => !imTitel.includes(e) && enthaelt(`${e.eintrag.titel} ${e.eintrag.text}`));
  return [...imTitel, ...imText];
}

// ---------------------------------------------------------------- Erklärungen aus Kerndaten

/**
 * Eine Erklärung, die der Katalog aus Kerndaten zusammensetzt (Zahlen und Namen über die Text-Hilfen) (`<Info erklaerung={…} />`): Titel, Zeilen und der
 * Eintrag, zu dem „Im Handbuch“ führt. `haken` ist der Wert von `data-info`.
 */
export interface Erklaerung {
  readonly titel: string;
  readonly zeilen: readonly string[];
  readonly handbuch: InfoSchluessel | null;
  readonly haken: string;
}

/**
 * Info-Zeichen je Gen in der Gründerwerkstatt (Spieltest 2, Nr. 1 und 2): wie das Gen vererbt wird und was es bewirkt,
 * aus `werkstattGene`. Bei Genen mit Stufen steht die Wirkung vorn, sonst der Erbgang.
 */
export function genErklaerung(gen: WerkstattGen): Erklaerung {
  const name = (id: string): string => gen.allele.find((a) => a.id === id)?.name ?? id;
  const e = gen.erbweise;
  const zeilen: string[] = [];
  /** Handbucheintrag zur Erbweise. */
  let erbHandbuch: InfoSchluessel = 'erbgang';
  switch (e.art) {
    case 'additiv':
      erbHandbuch = 'leistungsanlage';
      zeilen.push(`Wirkung je Stufe: ${wirkungText(e.jeStufe)}.`, 'Die Stufen beider Kopien zählen zusammen.');
      break;
    case 'dominanz': {
      const raenge = e.raenge.map((r) => aufzaehlung(r.map(name)));
      if (e.raenge.length === 2 && e.raenge.every((r) => r.length === 1)) {
        zeilen.push(`${raenge[0]} ist dominant, ${raenge[1]} rezessiv: Es zeigt sich nur reinerbig.`);
      } else {
        zeilen.push(`Dominanzreihe: ${raenge.join(' vor ')}. Die stärkere Anlage überdeckt die schwächere.`);
        if (e.raenge.some((r) => r.length > 1)) zeilen.push('Gleichrangige Anlagen mischen sich.');
      }
      break;
    }
    case 'intermediaer': zeilen.push('Intermediär: Zwei verschiedene Kopien mischen sich.'); break;
    case 'kodominant': zeilen.push('Kodominant: Beide Kopien zeigen sich gleichzeitig. Zwei passende Grundelemente ergeben ein neues Mischelement.'); break;
    default: e satisfies never;
  }
  for (const a of gen.allele) {
    const teile = [a.wirkung ? `${wirkungText(a.wirkung)}.` : '', a.beschreibung ?? ''].filter(Boolean);
    if (teile.length) zeilen.push(`${a.name}: ${teile.join(' ')}`);
  }
  if (gen.last) zeilen.push(`Reinerbig: ${wirkungText(gen.last)}.`);
  if (gen.verdecktDurch) zeilen.push(`Zeigt sich nicht, wenn ${gen.verdecktDurch.gen} reinerbig ${gen.verdecktDurch.allel} ist.`);
  if (gen.zGebunden) zeilen.push('Liegt auf dem Z-Chromosom: Weibchen haben nur eine Kopie, sie zählt allein.');
  const ideal = gen.allele.find((a) => a.ideal);
  if (ideal) zeilen.push(`Ideal der Art: ${ideal.name}.`);
  const handbuch: InfoSchluessel = gen.last ? 'lastAnlage' : ideal ? 'idealAllel' : erbHandbuch;
  return { titel: gen.name, zeilen, handbuch, haken: `gen:${gen.locus}` };
}
