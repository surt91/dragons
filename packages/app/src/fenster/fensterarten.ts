/**
 * Registrierung der Fenster: zu jeder Fensterart (`FensterAuftrag`, lib/fenster.ts) die Komponente und ihre Eigenschaften.
 * Die Tabelle ist vollständig über alle Fensterarten; eine neue Art ohne Eintrag ist ein Typfehler (App-Regel 5).
 * Die Fensterschicht (FensterSchicht.svelte) zeigt, was `anzeige` liefert.
 */
import type { Component } from 'svelte';
import type { AuftragVon, FensterArt, FensterAuftrag } from '../lib/fenster.ts';
import { spiel } from '../lib/spiel.svelte.ts';
import AbschiedFenster from './AbschiedFenster.svelte';
import AbenteuerbuchFenster from './AbenteuerbuchFenster.svelte';
import AlbumFenster from './AlbumFenster.svelte';
import FotoFenster from './FotoFenster.svelte';
import AktenschrankFenster from './AktenschrankFenster.svelte';
import BesuchFenster from './BesuchFenster.svelte';
import SzenarioFenster from './SzenarioFenster.svelte';
import HoffestFenster from './HoffestFenster.svelte';
import ZuchttauschFenster from './ZuchttauschFenster.svelte';
import TrainingFenster from './TrainingFenster.svelte';
import AnlageFenster from './AnlageFenster.svelte';
import AnschlagbrettFenster from './AnschlagbrettFenster.svelte';
import AtelierFenster from './AtelierFenster.svelte';
import AusbauFenster from './AusbauFenster.svelte';
import AusflugFenster from './AusflugFenster.svelte';
import BauplaeneFenster from './BauplaeneFenster.svelte';
import BindungsmomentFenster from './BindungsmomentFenster.svelte';
import BriefFenster from './BriefFenster.svelte';
import ChronikFenster from './ChronikFenster.svelte';
import CodexFenster from './CodexFenster.svelte';
import DeckkatalogFenster from './DeckkatalogFenster.svelte';
import EiFenster from './EiFenster.svelte';
import EierkisteFenster from './EierkisteFenster.svelte';
import EinraeumenFenster from './EinraeumenFenster.svelte';
import EinstiegFenster from './EinstiegFenster.svelte';
import ErinnerungFenster from './ErinnerungFenster.svelte';
import ErgebnisFenster from './ErgebnisFenster.svelte';
import FarbschlagFenster from './FarbschlagFenster.svelte';
import FinanzenFenster from './FinanzenFenster.svelte';
import FutterplanFenster from './FutterplanFenster.svelte';
import GeraetFenster from './GeraetFenster.svelte';
import GestueteFenster from './GestueteFenster.svelte';
import GruendenFenster from './GruendenFenster.svelte';
import GeraeteFenster from './GeraeteFenster.svelte';
import GeraetehaendlerFenster from './GeraetehaendlerFenster.svelte';
import GesindeFenster from './GesindeFenster.svelte';
import HaendlerFenster from './HaendlerFenster.svelte';
import HaltFenster from './HaltFenster.svelte';
import HandbuchFenster from './HandbuchFenster.svelte';
import HinweisFenster from './HinweisFenster.svelte';
import JahreswertungFenster from './JahreswertungFenster.svelte';
import KarteFenster from './KarteFenster.svelte';
import JahreszeitFenster from './JahreszeitFenster.svelte';
import KalenderFenster from './KalenderFenster.svelte';
import KinderstubeFenster from './KinderstubeFenster.svelte';
import KraemerFenster from './KraemerFenster.svelte';
import LehrauftragFenster from './LehrauftragFenster.svelte';
import MenueFenster from './MenueFenster.svelte';
import MinispielFenster from './MinispielFenster.svelte';
import ZuschauFenster from './ZuschauFenster.svelte';
import NameFenster from './NameFenster.svelte';
import NotizbuchFenster from './NotizbuchFenster.svelte';
import PaarungFenster from './PaarungFenster.svelte';
import PersonFenster from './PersonFenster.svelte';
import PinnwandFenster from './PinnwandFenster.svelte';
import PlaeneFenster from './PlaeneFenster.svelte';
import PostFenster from './PostFenster.svelte';
import PreisverleihungFenster from './PreisverleihungFenster.svelte';
import RivaleFenster from './RivaleFenster.svelte';
import RivalenVorstellungFenster from './RivalenVorstellungFenster.svelte';
import ProbeFenster from './ProbeFenster.svelte';
import SchubladenschrankFenster from './SchubladenschrankFenster.svelte';
import SonnenwieseFenster from './SonnenwieseFenster.svelte';
import SpielstaendeNachladen from './SpielstaendeNachladen.svelte';
import StandardtafelFenster from './StandardtafelFenster.svelte';
import SteckbriefFenster from './SteckbriefFenster.svelte';
import StueckFenster from './StueckFenster.svelte';
import TagFenster from './TagFenster.svelte';
import TechnikFenster from './TechnikFenster.svelte';
import TemperaturFenster from './TemperaturFenster.svelte';
import TruheFenster from './TruheFenster.svelte';
import UebungslaufFenster from './UebungslaufFenster.svelte';
import VerbandshausFenster from './VerbandshausFenster.svelte';
import VergleichFenster from './VergleichFenster.svelte';
import WandstueckFenster from './WandstueckFenster.svelte';
import WeiterFragenFenster from './WeiterFragenFenster.svelte';
import WerkbankFenster from './WerkbankFenster.svelte';
import ExpeditionFenster from './ExpeditionFenster.svelte';
import ZuchtbuchFenster from './ZuchtbuchFenster.svelte';
import ZuwendungFenster from './ZuwendungFenster.svelte';

/** Eigenschaften irgendeiner Fensterkomponente (Svelte-Komponenten nehmen ein Objekt). */
type Eigenschaften = object;

/** Was die Fensterschicht zeigt: eine Komponente mit ihren Eigenschaften. */
export interface Anzeige {
  readonly komponente: Component<Eigenschaften>;
  readonly eigenschaften: Eigenschaften;
}

/**
 * Bindet Komponente und Eigenschaften aneinander. Hier prüft der Compiler, dass die Eigenschaften genau zur Komponente
 * passen (`NoInfer`: der Typ kommt nur aus der Komponente, überzählige Angaben sind ein Fehler). Danach vergisst die
 * Anzeige den genauen Typ, damit alle Fenster in eine Tabelle passen; die Umwandlung ist durch diese Prüfung gedeckt.
 */
function zeige<P extends Eigenschaften>(komponente: Component<P>, eigenschaften: NoInfer<P>): Anzeige {
  return { komponente: komponente as Component<Eigenschaften>, eigenschaften };
}

type Eintrag<A extends FensterArt> = (f: AuftragVon<A>, schliessen: () => void) => Anzeige;

/** Briefe mit Bindungsmoment bzw. Abschied erscheinen als eigene Szene. */
const istMoment = (briefId: string): boolean => spiel.stand.post.find((b) => b.id === briefId)?.art === 'bindungsmoment';
const istAbschied = (briefId: string): boolean => {
  const b = spiel.stand.post.find((x) => x.id === briefId);
  return b?.art === 'abschied' && Boolean(b.drachenId);
};

const FENSTER: { readonly [A in FensterArt]: Eintrag<A> } = {
  ausbau: (f, schliessen) => zeige(AusbauFenster, { gebaeude: f.gebaeude, schliessen }),
  bauplaene: (_, schliessen) => zeige(BauplaeneFenster, { schliessen }),
  freieBox: (_, schliessen) => zeige(HinweisFenster, {
    titel: 'Freie Box', text: 'Neue Drachen gibt es bei der Drachenhändlerin in der Stadt.', ziel: 'stadt', zielText: 'Zur Stadt', schliessen,
  }),
  steckbrief: (f, schliessen) => zeige(SteckbriefFenster, { drachenId: f.drachenId, reiter: f.reiter, schliessen }),
  vergleich: (f, schliessen) => zeige(VergleichFenster, { drachenId: f.drachenId, mit: f.mit, schliessen }),
  zuwendung: (f, schliessen) => zeige(ZuwendungFenster, { zielId: f.zielId, schliessen }),
  name: (f, schliessen) => zeige(NameFenster, { drachenId: f.drachenId, schliessen }),
  futterplan: (f, schliessen) => zeige(FutterplanFenster, { drachenId: f.drachenId, schliessen }),
  plaene: (_, schliessen) => zeige(PlaeneFenster, { schliessen }),
  jahreszeit: (_, schliessen) => zeige(JahreszeitFenster, { schliessen }),
  halt: (_, schliessen) => zeige(HaltFenster, { schliessen }),
  weiterFragen: (f, schliessen) => zeige(WeiterFragenFenster, { einzel: f.einzel, schliessen }),
  ausflug: (f, schliessen) => zeige(AusflugFenster, { drachenId: f.drachenId, schliessen }),
  probe: (f, schliessen) => zeige(ProbeFenster, { wahl: f.wahl, schliessen }),
  abenteuerbuch: (f, schliessen) => zeige(AbenteuerbuchFenster, { ziel: f.ziel, schliessen }),
  karte: (_, schliessen) => zeige(KarteFenster, { schliessen }),
  werkbank: (_, schliessen) => zeige(WerkbankFenster, { schliessen }),
  expedition: (f, schliessen) => zeige(ExpeditionFenster, { expedition: f.expedition, schliessen }),
  technik: (f, schliessen) => zeige(TechnikFenster, { drachenId: f.drachenId, schliessen }),
  tag: (f, schliessen) => zeige(TagFenster, { ergebnis: f.ergebnis, ausflug: f.ausflug, schliessen }),
  bindungsmoment: (f, schliessen) => zeige(BindungsmomentFenster, { briefId: f.briefId, schliessen }),
  abschied: (f, schliessen) => zeige(AbschiedFenster, { briefId: f.briefId, schliessen }),
  kinderstube: (f, schliessen) => zeige(KinderstubeFenster, { drachenId: f.drachenId, schliessen }),
  standardtafel: (f, schliessen) => zeige(StandardtafelFenster, { artId: f.artId, drachenId: f.drachenId, schliessen }),
  jahreswertung: (f, schliessen) => zeige(JahreswertungFenster, { jahr: f.jahr, schliessen }),
  foto: (f, schliessen) => zeige(FotoFenster, { drachenId: f.drachenId, schliessen }),
  album: (f, schliessen) => zeige(AlbumFenster, { fotoId: f.fotoId, schliessen }),
  chronik: (f, schliessen) => zeige(ChronikFenster, { jahr: f.jahr, schliessen }),
  ei: (f, schliessen) => zeige(EiFenster, { eiId: f.eiId, schliessen }),
  eierkiste: (_, schliessen) => zeige(EierkisteFenster, { schliessen }),
  temperatur: (_, schliessen) => zeige(TemperaturFenster, { schliessen }),
  paarung: (f, schliessen) => zeige(PaarungFenster, { mutter: f.mutter, vater: f.vater, schliessen }),
  geraet: (f, schliessen) => zeige(GeraetFenster, { geraet: f.geraet, schliessen }),
  geraete: (_, schliessen) => zeige(GeraeteFenster, { schliessen }),
  codex: (_, schliessen) => zeige(CodexFenster, { schliessen }),
  atelier: (f, schliessen) => zeige(AtelierFenster, { ziel: f.ziel, schliessen }),
  zuchtbuch: (f, schliessen) => zeige(ZuchtbuchFenster, { drachenId: f.drachenId, reiter: f.reiter, merkmal: f.merkmal, schliessen }),
  deckkatalog: (f, schliessen) => zeige(DeckkatalogFenster, { mutter: f.mutter, schliessen }),
  farbschlag: (f, schliessen) => zeige(FarbschlagFenster, { artId: f.artId, schliessen }),
  verbandshaus: (_, schliessen) => zeige(VerbandshausFenster, { schliessen }),
  spielstaende: (_, schliessen) => zeige(SpielstaendeNachladen, { schliessen }),
  gestuete: (_, schliessen) => zeige(GestueteFenster, { schliessen }),
  person: (f, schliessen) => zeige(PersonFenster, { personalId: f.personalId, schliessen }),
  gesinde: (_, schliessen) => zeige(GesindeFenster, { schliessen }),
  haendler: (f, schliessen) => zeige(HaendlerFenster, { reiter: f.reiter, schliessen }),
  geraetehaendler: (_, schliessen) => zeige(GeraetehaendlerFenster, { schliessen }),
  kraemer: (_, schliessen) => zeige(KraemerFenster, { schliessen }),
  anschlagbrett: (_, schliessen) => zeige(AnschlagbrettFenster, { schliessen }),
  minispiel: (f, schliessen) => zeige(MinispielFenster, { startId: f.startId, schliessen }),
  zuschauen: (f, schliessen) => zeige(ZuschauFenster, { startId: f.startId, schliessen }),
  anlage: (f, schliessen) => zeige(AnlageFenster, { anlage: f.anlage, schliessen }),
  lehrauftrag: (f, schliessen) => zeige(LehrauftragFenster, { coachId: f.coachId, schliessen }),
  uebungslauf: (f, schliessen) => zeige(UebungslaufFenster, { drachenId: f.drachenId, ziel: f.ziel, schliessen }),
  ergebnis: (f, schliessen) => zeige(ErgebnisFenster, { festtagId: f.festtagId, schliessen }),
  preisverleihung: (f, schliessen) => zeige(PreisverleihungFenster, { anlass: f.anlass, schliessen }),
  post: (_, schliessen) => zeige(PostFenster, { schliessen }),
  brief: (f, schliessen) => (istMoment(f.briefId)
    ? zeige(BindungsmomentFenster, { briefId: f.briefId, schliessen })
    : istAbschied(f.briefId)
      ? zeige(AbschiedFenster, { briefId: f.briefId, schliessen })
      : zeige(BriefFenster, { briefId: f.briefId, schliessen })),
  kalender: (_, schliessen) => zeige(KalenderFenster, { schliessen }),
  einraeumen: (f, schliessen) => zeige(EinraeumenFenster, { moebel: f.moebel, stueck: f.stueck, schliessen }),
  truhe: (_, schliessen) => zeige(TruheFenster, { schliessen }),
  schubladenschrank: (f, schliessen) => zeige(SchubladenschrankFenster, { platz: f.platz, schliessen }),
  erinnerung: (f, schliessen) => zeige(ErinnerungFenster, { platz: f.platz, schliessen }),
  wandstueck: (f, schliessen) => zeige(WandstueckFenster, { id: f.id, schliessen }),
  stueck: (f, schliessen) => zeige(StueckFenster, { schluessel: f.schluessel, schliessen }),
  finanzen: (_, schliessen) => zeige(FinanzenFenster, { schliessen }),
  notizbuch: (f, schliessen) => zeige(NotizbuchFenster, { reiter: f.reiter, schliessen }),
  rivale: (f, schliessen) => zeige(RivaleFenster, { rivaleId: f.rivaleId, schliessen }),
  rivalenVorstellung: (f, schliessen) => zeige(RivalenVorstellungFenster, { rivaleId: f.rivaleId, schliessen }),
  pinnwand: (_, schliessen) => zeige(PinnwandFenster, { schliessen }),
  aktenschrank: (_, schliessen) => zeige(AktenschrankFenster, { schliessen }),
  hoffest: (_, schliessen) => zeige(HoffestFenster, { schliessen }),
  zuchttausch: (f, schliessen) => zeige(ZuchttauschFenster, { rivaleId: f.rivaleId, schliessen }),
  besuch: (_, schliessen) => zeige(BesuchFenster, { schliessen }),
  szenario: (_, schliessen) => zeige(SzenarioFenster, { schliessen }),
  training: (_, schliessen) => zeige(TrainingFenster, { schliessen }),
  sonnenwiese: (_, schliessen) => zeige(SonnenwieseFenster, { schliessen }),
  menue: (_, schliessen) => zeige(MenueFenster, { schliessen }),
  einstieg: (_, schliessen) => zeige(EinstiegFenster, { schliessen }),
  gruenden: (f, schliessen) => zeige(GruendenFenster, { schritt: f.schritt, grad: f.grad, schliessen }),
  handbuch: (f, schliessen) => zeige(HandbuchFenster, { eintrag: f.eintrag, schliessen }),
};

function eintragFuer<A extends FensterArt>(art: A, f: AuftragVon<A>, schliessen: () => void): Anzeige {
  return FENSTER[art](f, schliessen);
}

/** Komponente und Eigenschaften zu einem Fenster-Auftrag. */
export function anzeige(f: FensterAuftrag, schliessen: () => void): Anzeige {
  return eintragFuer(f.art, f, schliessen);
}
