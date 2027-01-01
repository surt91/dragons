/**
 * Pinnwand im Kontor (ADR 0030): eine reine Abfrage über den Spielstand. Sie sammelt, was gerade läuft – Hinweise aus
 * dem Abenteuerbuch, Drachen unterwegs, den nächsten Festtag, Lehraufträge, Eier kurz vor dem Schlupf, Briefe, die
 * etwas verlangen, und Zeitungsausschnitte über Rivalen – mit Art, Dringlichkeit, Text und Ziel.
 *
 * - **Quellen:** je Art genau eine (`QUELLEN`, vollständig über `PinnwandArt`); angenommene Lieferaufträge kommen aus
 *   `auftraege.ts` (ADR 0035). Eine Gruppe ohne Einträge zeigt die Übersicht nicht.
 * - **Dringlichkeit:** Grundwert der Art (`PINNWAND_ART`) plus ein Zuschlag, je näher eine Frist rückt. Die Zettel im
 *   Raum sind die ersten `PINNWAND.imRaum` nach Dringlichkeit (`imRaum`).
 * - **Zeitungsausschnitte:** Gewinnt das Aushängeschild eines Rivalen, dem das Gestüt schon begegnet ist, eine
 *   Veranstaltung, tritt es ab oder wird ein Nachfolger vorgestellt, hängt ein Ausschnitt `PINNWAND.ausschnittWochen`
 *   lang. Abgeleitet aus Ergebnissen, Gegnerfeld und Laufbahn – ohne neuen Zufallszug.
 * - **Nächstes Ziel** (G8): höchstens ein Zettel mit einem langfristigen Ziel (`naechstes-ziel.ts`), der am wenigsten eilt.
 * - **Neu:** Ein Eintrag ist neu, bis die Übersicht ihn gezeigt hat und solange sich sein Stand (`signatur`) seitdem
 *   nicht geändert hat. Gemerkt wird das in `stand.pinnwand` (`sehePinnwandAn`); sonst wird nichts gespeichert.
 */
import { ARTEN } from '../daten/arten.ts';
import type { ArtId } from '../daten/referenz-aussehen.ts';
import { AUSFLUGSZIELE, type AusflugszielId } from './daten/ausfluege.ts';
import { CHRONIK } from './daten/chronik.ts';
import {
  AUSSCHNITT_TEXTE, type AusschnittAnlass, PINNWAND, PINNWAND_ART, PINNWAND_BRIEF, PINNWAND_GRUPPE, PINNWAND_GRUPPEN, PINNWAND_TEXTE,
  type PinnwandArt, type PinnwandGruppe, type Zettelform,
} from './daten/pinnwand.ts';
import { LIGA_REIHENFOLGE, LIGEN, NENNUNGSLIMIT, type RivaleId, WETTBEWERBSMODUS } from './daten/wettbewerb.ts';
import { besuchInfo } from './besuch.ts';
import { szenarioInfo } from './szenario.ts';
import { FARBSCHLAG } from './daten/zucht.ts';
import { eigeneLiga, eigeneZeile, ligatabelle, naechsterSpieltag } from './kampfliga.ts';
import { SPIELTAG_WOCHEN } from './kampfliga-plan.ts';
import { turnierStatusImJahr } from './kampfturnier.ts';
import { angenommeneLieferauftraege, auftragWuenscheText, passendeDrachenFuerAuftrag } from './auftraege.ts';
import { type EintragZustand, abenteuerbuch } from './abenteuerbuch.ts';
import { type Veranstaltung, festtageImJahr, imWettbewerb, ligaImDativ, mitFesttag, naechsterFesttagFuer, wettbewerbImAkkusativ } from './festtage.ts';
import { naechstesZiel } from './naechstes-ziel.ts';
import { rufDeckelText } from './wettbewerb-ruf.ts';
import { absoluteWoche, eigeneDrachen, fuelleText, kalender } from './grundlagen.ts';
import {
  type AushaengeschildImFeld, type AushaengeschildImJahr, RIVALEN_MIT_GESICHT, aushaengeschild, aushaengeschilderImFeld, istAushaengeschild, rivaleBegegnet,
  rivalenGestuet, siegerDerRangliste, trittAb, vorgestellterNachfolger,
} from './rivalen.ts';
import { stellwerte } from './stellwerte.ts';
import { personalAbwesend } from './gestuet.ts';
import { lehrauftraege } from './trainingsplatz.ts';
import type { Spielstand } from './typen.ts';
import { offeneReisefragen } from './reisefrage.ts';
import { schonungsGrund, unterwegs } from './unterwegs.ts';
import { belegtNennung, festtagErledigt, festtagNennbar, nennungen, offenerSelbstStart } from './wettbewerb.ts';
import { ordnung, rivaleVon } from './wettbewerb-einheit.ts';
import { gegnerfeld } from './wettbewerb-wertung.ts';

/** Wohin eine Zeile der Übersicht führt (die App macht daraus ein Fenster). */
export type PinnwandZiel =
  | { readonly art: 'abenteuerbuch'; readonly ziel: AusflugszielId }
  | { readonly art: 'steckbrief'; readonly drachenId: string }
  | { readonly art: 'anschlagbrett' }
  | { readonly art: 'lehrauftrag'; readonly coachId: string }
  | { readonly art: 'person'; readonly personalId: string }
  | { readonly art: 'ei'; readonly eiId: string }
  | { readonly art: 'brief'; readonly briefId: string }
  | { readonly art: 'besuch' }
  | { readonly art: 'szenario' }
  | { readonly art: 'dossier'; readonly rivale: RivaleId }
  | { readonly art: 'chronik'; readonly jahr: number }
  | { readonly art: 'farbschlag'; readonly artId: ArtId }
  | { readonly art: 'ehrengast'; readonly drachenId: string };

export interface PinnwandEintrag {
  readonly art: PinnwandArt;
  readonly gruppe: PinnwandGruppe;
  readonly form: Zettelform;
  /** Stabiler Schlüssel, z. B. `festtag:J2-W5`. */
  readonly schluessel: string;
  /** Stand des Eintrags; ändert er sich, ist der Eintrag wieder neu. */
  readonly signatur: string;
  readonly neu: boolean;
  /** Größer = dringender. */
  readonly dringlichkeit: number;
  /** Absolute Woche, bis zu der etwas geschieht (Rückkehr, Schlupf, Festtag), sonst `null`. */
  readonly frist: number | null;
  readonly titel: string;
  /** Kurze Zustände, je ein Satz. */
  readonly zeilen: readonly string[];
  readonly ziel: PinnwandZiel;
}

export interface PinnwandGruppeInfo {
  readonly gruppe: PinnwandGruppe;
  readonly name: string;
  /** Nie leer; dringendste zuerst. */
  readonly eintraege: readonly PinnwandEintrag[];
}

export interface Pinnwand {
  /** Alle Einträge, dringendste zuerst. */
  readonly eintraege: readonly PinnwandEintrag[];
  /** Gruppen der Übersicht in fester Reihenfolge, nur solche mit Einträgen. */
  readonly gruppen: readonly PinnwandGruppeInfo[];
  /** Was im Raum an der Pinnwand hängt: die ersten `PINNWAND.imRaum` nach Dringlichkeit. */
  readonly imRaum: readonly PinnwandEintrag[];
  /** Zahl der neuen Einträge. */
  readonly neu: number;
}

/** Eintrag ohne Gruppe, Form, Neu-Markierung und Grunddringlichkeit (die ergänzt `pinnwand`). */
type Roh = Omit<PinnwandEintrag, 'gruppe' | 'form' | 'neu' | 'dringlichkeit'> & { readonly zuschlag?: number };

function wochen(n: number): string {
  return `${n} ${n === 1 ? 'Woche' : 'Wochen'}`;
}

function text(vorlage: string, werte: Readonly<Record<string, string>>): string {
  return fuelleText(vorlage, null, werte);
}

function ortName(ziel: AusflugszielId): string {
  return AUSFLUGSZIELE[ziel].name;
}

// ---------------------------------------------------------------- Quellen

/**
 * In welche Art eine Schatzsuche des Abenteuerbuchs kommt, je Zustand ihres Eintrags: nur als Gerücht bekannt, begonnen,
 * abgeschlossen (hängt nicht). Vollständig über die Zustände des Buchs.
 */
const SCHATZSUCHE_ART = {
  geruecht: 'geruecht', erlebt: 'schatzsuche', abgeschlossen: null,
} as const satisfies Readonly<Record<EintragZustand, 'geruecht' | 'schatzsuche' | null>>;


/** Hinweise aus dem Abenteuerbuch: offene Schatzsuchen und Abenteuer (Gerücht oder begonnen) und unversuchte einmalige Expeditionen. */
function ausDemBuch(stand: Spielstand, art: 'geruecht' | 'schatzsuche' | 'expedition'): Roh[] {
  const liste: Roh[] = [];
  for (const seite of abenteuerbuch(stand).seiten) {
    const ziel: PinnwandZiel = { art: 'abenteuerbuch', ziel: seite.ziel };
    for (const e of seite.eintraege) {
      switch (e.art) {
        // Ein Abenteuer (ADR 0032) steht wie eine Schatzsuche: Gerücht, dann der nächste Ort.
        case 'schatzsuche': case 'abenteuer': {
          const hier = SCHATZSUCHE_ART[e.zustand];
          if (hier === null || hier !== art) break;
          // Bei einer ungeordneten Gruppe (C1) alle offenen Orte in einer Zeile, die fehlende Ausrüstung zusammen.
          const fehlt = [...new Set(e.naechste.flatMap((n) => n.fehlt))];
          const zeilen = e.naechste.length > 0
            ? [text(PINNWAND_TEXTE.ort[hier], { ort: e.naechste.map((n) => ortName(n.ziel)).join(', ') }), ...(fehlt.length > 0 ? [text(PINNWAND_TEXTE.fehlt, { liste: fehlt.join(', ') })] : [])]
            : [PINNWAND_TEXTE.spurOffen];
          liste.push({ art, schluessel: e.schluessel, signatur: e.signatur, frist: null, titel: e.name, zeilen, ziel });
          break;
        }
        case 'expedition': {
          // Wildfang-Reisen sind ein Angebot, keine Aufgabe (ADR 0051).
          if (art !== 'expedition' || e.wiederholbar || e.zustand !== 'geruecht' || e.versuche > 0 || e.unterwegs !== null) break;
          const zeilen = e.fehlt.length > 0 ? [text(PINNWAND_TEXTE.fehlt, { liste: e.fehlt.join(', ') })] : [PINNWAND_TEXTE.bereit];
          liste.push({ art, schluessel: e.schluessel, signatur: e.signatur, frist: null, titel: e.name, zeilen, ziel });
          break;
        }
        case 'szene': break;
        default: e satisfies never;
      }
    }
  }
  return liste;
}

function auftragQuelle(stand: Spielstand): Roh[] {
  return angenommeneLieferauftraege(stand).map((a) => {
    const bis = Math.max(0, a.fristWoche - stand.woche);
    const k = kalender(a.fristWoche);
    const bereit = passendeDrachenFuerAuftrag(stand, a.id).some((x) => x.grund === null);
    const zeilen: string[] = [
      auftragWuenscheText(a),
      bis === 0
        ? PINNWAND_TEXTE.auftragFristJetzt
        : text(PINNWAND_TEXTE.auftragFrist, { wochen: wochen(bis), woche: String(k.wocheImJahr), jahr: String(k.jahr) }),
      ...(bereit ? [PINNWAND_TEXTE.auftragBereit] : []),
    ];
    return {
      art: 'auftrag',
      schluessel: `auftrag:${a.id}`,
      signatur: `${bereit ? 'bereit' : 'offen'}:${bis <= 2 ? 'eilig' : 'ruhig'}`,
      frist: a.fristWoche,
      titel: text(PINNWAND_TEXTE.auftragTitel, { kunde: a.kunde }),
      zeilen,
      ziel: { art: 'brief', briefId: a.briefId },
    };
  });
}

function unterwegsQuelle(stand: Spielstand): Roh[] {
  const fragen = offeneReisefragen(stand);
  return unterwegs(stand).map((u) => {
    const frage = fragen.find((f) => f.drachenId === u.drachenId);
    const name = stand.drachen[u.drachenId]?.rufname ?? u.drachenId;
    let titel: string;
    let schluessel: string;
    switch (u.art) {
      case 'expedition':
        titel = text(PINNWAND_TEXTE.unterwegsTitel, { name });
        schluessel = `unterwegs:${u.drachenId}:${u.expedition}`;
        break;
      case 'deckdienst':
        titel = text(PINNWAND_TEXTE.deckdienstTitel, { name });
        schluessel = `unterwegs:deck:${u.drachenId}:${u.zurueck}`;
        break;
      default:
        u.art satisfies never;
        titel = name;
        schluessel = `unterwegs:${u.drachenId}`;
    }
    return {
      art: 'unterwegs', schluessel, signatur: `${u.halbzeit}${frage ? ':frage' : ''}`, frist: u.zurueck,
      titel, zeilen: [u.name, frage ? PINNWAND_TEXTE.reisefrage : u.zurueckText],
      ziel: frage ? { art: 'brief', briefId: frage.briefId } : { art: 'steckbrief', drachenId: u.drachenId },
    };
  });
}

function festtagQuelle(stand: Spielstand): Roh[] {
  const f = naechsterFesttagFuer(stand);
  const bis = f.woche - stand.woche;
  const zeilen: string[] = [bis === 0 ? PINNWAND_TEXTE.festtagHeute : text(PINNWAND_TEXTE.festtagIn, { wochen: wochen(bis) })];
  let signatur = String(bis === 0);
  if (bis === 0) {
    const n = nennungen(stand, f.id);
    const namen = n.starts.map((x) => stand.drachen[x.drachenId]?.rufname ?? x.drachenId);
    const belegt = n.starts.filter((x) => belegtNennung(x.modus)).length;
    const dazu = n.starts.length > belegt ? PINNWAND_TEXTE.dazuLigakampf : '';
    zeilen.push(namen.length > 0 ? text(PINNWAND_TEXTE.genannt, { namen: `${namen.join(', ')} (${belegt} von ${NENNUNGSLIMIT}${dazu})` }) : PINNWAND_TEXTE.nichtsGenannt);
    const frei = festtagNennbar(stand, f.id);
    const selbst = offenerSelbstStart(stand, f.id) !== null;
    if (frei && namen.length > 0) zeilen.push(PINNWAND_TEXTE.nennungFrei);
    if (selbst) zeilen.push(PINNWAND_TEXTE.selbstOffen);
    signatur = [signatur, namen.length, frei, selbst].join('|');
  }
  const liga = ligaZeilen(stand);
  zeilen.push(...liga);
  signatur = [signatur, ...liga].join('|');
  // Ist am Festtag alles entschieden, eilt nichts mehr.
  const zuschlag = bis === 0 && festtagErledigt(stand, f.id) ? -PINNWAND.fristBonus * PINNWAND.fristWochen : 0;
  return [{ art: 'festtag', schluessel: `festtag:${f.id}`, signatur, frist: f.woche, zuschlag, titel: f.name, zeilen, ziel: { art: 'anschlagbrett' } }];
}

/**
 * Zwei Zeilen zur Kampfliga (ADR 0033) in der Liga, in der das Gestüt zuletzt gekämpft hat (sonst der höchsten offenen):
 * der nächste Gegner und der Tabellenstand, sobald gekämpft wurde.
 */
function ligaZeilen(stand: Spielstand): string[] {
  const liga = eigeneLiga(stand);
  const zeilen: string[] = [];
  const naechster = naechsterSpieltag(stand, liga);
  if (naechster) {
    const wann = naechster.woche === stand.woche ? PINNWAND_TEXTE.ligaHeute : text(PINNWAND_TEXTE.ligaWoche, { woche: String(naechster.wocheImJahr) });
    zeilen.push(text(PINNWAND_TEXTE.ligaGegner, { wann, gegner: naechster.gegner.name, gestuet: naechster.gegner.gestuet }));
  }
  const t = ligatabelle(stand, liga);
  const z = eigeneZeile(t);
  if (z.kaempfe > 0) {
    zeilen.push(text(PINNWAND_TEXTE.ligaStand, { liga: LIGEN[liga].bezeichnung, platz: String(z.rang), von: String(t.zeilen.length), punkte: `${z.punkte} ${z.punkte === 1 ? 'Punkt' : 'Punkte'}` }));
  }
  return zeilen;
}

function lehrauftragQuelle(stand: Spielstand): Roh[] {
  return lehrauftraege(stand).map((l) => ({
    art: 'lehrauftrag', schluessel: `lehrauftrag:${l.coachId}:${l.drachenId}:${l.technikId}`, signatur: '', frist: l.fertigInWoche,
    titel: text(PINNWAND_TEXTE.lehrauftragTitel, { technik: l.technik, name: l.drache }),
    zeilen: [text(PINNWAND_TEXTE.lehrauftrag, { wochen: String(l.wochen), gesamt: String(l.gesamt), coach: l.coach })],
    ziel: { art: 'lehrauftrag', coachId: l.coachId },
  }));
}

function fortbildungQuelle(stand: Spielstand): Roh[] {
  return stand.personal.filter((p) => personalAbwesend(stand, p)).map((p) => {
    const fb = p.fortbildung!;
    const gesamt = fb.bisWoche - fb.seit;
    const vergangen = Math.max(0, Math.min(gesamt, stand.woche - fb.seit));
    return {
      art: 'fortbildung', schluessel: `fortbildung:${p.id}:${fb.seit}`, signatur: '', frist: fb.bisWoche,
      titel: text(PINNWAND_TEXTE.fortbildungTitel, { name: p.name }),
      zeilen: [text(PINNWAND_TEXTE.fortbildung, { wochen: String(vergangen), gesamt: String(gesamt), zurueck: String(kalender(fb.bisWoche).wocheImJahr) })],
      ziel: { art: 'person', personalId: p.id },
    };
  });
}

function schlupfQuelle(stand: Spielstand): Roh[] {
  return Object.values(stand.eier)
    .filter((e) => e.zustand === 'nest' && e.schlupfWoche !== null && e.schlupfWoche >= stand.woche && e.schlupfWoche - stand.woche <= PINNWAND.schlupfVorWochen)
    .map((e) => {
      const bis = e.schlupfWoche! - stand.woche;
      return {
        art: 'schlupf', schluessel: `schlupf:${e.id}`, signatur: '', frist: e.schlupfWoche!,
        titel: text(PINNWAND_TEXTE.schlupfTitel, { mutter: stand.drachen[e.mutter]?.rufname ?? e.mutter }),
        zeilen: [bis === 0 ? PINNWAND_TEXTE.schlupfJetzt : text(PINNWAND_TEXTE.schlupfIn, { wochen: wochen(bis) })],
        ziel: { art: 'ei', eiId: e.id },
      };
    });
}

function schonungQuelle(stand: Spielstand): Roh[] {
  return eigeneDrachen(stand)
    .filter((d) => schonungsGrund(stand, d.id) !== null && d.blessur)
    .map((d) => ({
      art: 'schonung', schluessel: `schonung:${d.id}:${d.blessur!.bis}`, signatur: '', frist: d.blessur!.bis,
      titel: text(PINNWAND_TEXTE.schonungTitel, { name: d.rufname }),
      zeilen: [text(PINNWAND_TEXTE.schonung, { woche: String(kalender(d.blessur!.bis).wocheImJahr) })],
      ziel: { art: 'steckbrief', drachenId: d.id },
    }));
}

/** Ziel und Restzeit, solange das Szenario läuft. */
function szenarioQuelle(stand: Spielstand): Roh[] {
  const s = szenarioInfo(stand);
  if (!s || s.ausgang) return [];
  return [{
    art: 'szenario', schluessel: `szenario:${s.id}`, signatur: '', frist: s.fristWoche,
    titel: text(PINNWAND_TEXTE.szenarioTitel, { name: s.name }),
    zeilen: [s.ziel, text(PINNWAND_TEXTE.szenarioFrist, { wochen: wochen(s.restWochen) })],
    ziel: { art: 'szenario' },
  }];
}

function besuchQuelle(stand: Spielstand): Roh[] {
  const b = besuchInfo(stand);
  if (b?.status !== 'offen') return [];
  const bis = b.bis - stand.woche;
  return [{
    art: 'besuch', schluessel: `besuch:${b.woche}`, signatur: '', frist: b.bis,
    titel: text(PINNWAND_TEXTE.besuchTitel, { name: b.name }),
    zeilen: [
      text(b.rivale ? PINNWAND_TEXTE.besuchWunsch : PINNWAND_TEXTE.besuchWunschMehrere, { wunsch: b.wunsch }),
      bis === 0 ? PINNWAND_TEXTE.besuchFristJetzt : text(PINNWAND_TEXTE.besuchFrist, { wochen: wochen(bis) }),
    ],
    ziel: { art: 'besuch' },
  }];
}

function briefQuelle(stand: Spielstand): Roh[] {
  return stand.post.filter((b) => !b.gelesen && PINNWAND_BRIEF[b.art]).map((b) => ({
    art: 'brief', schluessel: `brief:${b.id}`, signatur: '', frist: null, titel: b.betreff,
    zeilen: [text(PINNWAND_TEXTE.briefVon, { absender: b.absender })], ziel: { art: 'brief', briefId: b.id },
  }));
}

/** Am Jahresanfang die neue Seite der Gestütschronik (ADR 0052). */
function chronikQuelle(stand: Spielstand): Roh[] {
  const { jahr, wocheImJahr } = kalender(stand.woche);
  if (jahr === 1 || wocheImJahr > CHRONIK.zettelWochen) return [];
  return [{
    art: 'chronik', schluessel: `chronik:${jahr - 1}`, signatur: '', frist: null, titel: PINNWAND_TEXTE.chronikTitel,
    zeilen: [text(PINNWAND_TEXTE.chronik, { jahr: String(jahr - 1) })], ziel: { art: 'chronik', jahr: jahr - 1 },
  }];
}

// ---------------------------------------------------------------- Zeitungsausschnitte

/** Ein Zeitungsausschnitt über das Aushängeschild eines Rivalen. */
export interface Zeitungsausschnitt {
  readonly anlass: AusschnittAnlass;
  readonly rivale: RivaleId;
  /** Woche, in der der Ausschnitt erschien (die Woche nach dem Festtag bzw. die erste Woche des Jahres). */
  readonly erschienen: number;
  readonly schlagzeile: string;
  readonly unterzeile: string;
}

/** Hat das Aushängeschild diese Veranstaltung gewonnen? Aus der eigenen Rangliste, sonst aus dem Gegnerfeld allein. */
function hatGewonnen(stand: Spielstand, schild: Pick<AushaengeschildImFeld, 'rivale' | 'art'>, v: Veranstaltung): boolean {
  const eigene = stand.wettbewerb.ergebnisse.filter((e) => e.veranstaltungId === v.id);
  if (eigene.length > 0) {
    const sieger = siegerDerRangliste(eigene[eigene.length - 1]!);
    return sieger !== undefined && istAushaengeschild(schild, sieger);
  }
  const sieger = [...gegnerfeld(stand.zufall.seed, v, stellwerte(stand))].sort(ordnung(v.disziplin))[0];
  return sieger !== undefined && istAushaengeschild(schild, sieger);
}

function ausschnitt(anlass: AusschnittAnlass, rivale: RivaleId, erschienen: number, a: AushaengeschildImJahr, werte: Readonly<Record<string, string>>): Zeitungsausschnitt {
  const w = { schild: a.schild.name, gestuet: rivalenGestuet(rivale), ...werte };
  return { anlass, rivale, erschienen, schlagzeile: text(AUSSCHNITT_TEXTE[anlass].schlagzeile, w), unterzeile: text(AUSSCHNITT_TEXTE[anlass].unterzeile, w) };
}

/**
 * Zeitungsausschnitte, die gerade hängen (erschienen vor höchstens `PINNWAND.ausschnittWochen` Wochen), neueste zuerst;
 * nur über Rivalen, denen das Gestüt schon begegnet ist.
 */
export function zeitungsausschnitte(stand: Spielstand): Zeitungsausschnitt[] {
  const seed = stand.zufall.seed;
  const haengt = (erschienen: number) => erschienen <= stand.woche && stand.woche < erschienen + PINNWAND.ausschnittWochen;
  const jahr = kalender(stand.woche).jahr;
  const liste: Zeitungsausschnitt[] = [];
  for (const id of RIVALEN_MIT_GESICHT) {
    if (!rivaleBegegnet(stand, id)) continue;
    for (const j of [jahr - 1, jahr]) {
      if (j < 1) continue;
      const schild = aushaengeschild(seed, id, j)!;
      const festtage = festtageImJahr(j);
      for (const f of festtage) {
        if (!haengt(f.woche + 1)) continue;
        for (const v of f.veranstaltungen) {
          // Nur Feld-Modi kennen einen Tagessieg-Ausschnitt; Liga und Turnier haben eigene Ausschnitte.
          if (!WETTBEWERBSMODUS[v.modus].tagessiegAusschnitt) continue;
          const imFeld = aushaengeschilderImFeld(seed, v).find((a) => a.rivale === id);
          if (!imFeld || !hatGewonnen(stand, imFeld, v)) continue;
          liste.push(ausschnitt('sieg', id, f.woche + 1, imFeld.imJahr, { imWettbewerb: imWettbewerb(v.liga, v.disziplin), beimFest: mitFesttag('bei', f.name) }));
          break;
        }
      }
      const nachLiga = absoluteWoche(j, SPIELTAG_WOCHEN.at(-1)!) + 1;
      if (haengt(nachLiga)) {
        // Ein Ausschnitt je Rivale: die höchste Liga, die er gewinnt.
        const l = [...LIGA_REIHENFOLGE].reverse().find((x) => ligatabelle(stand, x, j).zeilen.some((z) => z.rang === 1 && z.team === id));
        if (l) liste.push(ausschnitt('ligapokal', id, nachLiga, schild, { liga: LIGEN[l].bezeichnung, jahr: String(j) }));
      }
      // erst fragen, ob gerade einer hängen kann: Der Turnierstand spielt das Turnier sonst umsonst durch
      const turnierHaengt = festtage.some((f) => haengt(f.woche + 1) && f.veranstaltungen.some((v) => v.modus === 'turnier'));
      const turnierLiga = turnierHaengt && [...LIGA_REIHENFOLGE].reverse().find((x) => {
        const st = turnierStatusImJahr(stand, x, j);
        return st !== null && haengt(st.v.woche + 1) && rivaleVon(st.sieger) === id;
      });
      if (turnierLiga) {
        const st = turnierStatusImJahr(stand, turnierLiga, j)!;
        liste.push(ausschnitt('turnier', id, st.v.woche + 1, schild, {
          turnier: wettbewerbImAkkusativ(turnierLiga, 'kampf', 'turnier'), sieger: st.sieger.name, jahr: String(j),
        }));
      }
      const letzter = festtage.at(-1)!;
      if (trittAb(schild) && haengt(letzter.woche + 1)) liste.push(ausschnitt('abschied', id, letzter.woche + 1, schild, {}));
      const beginn = absoluteWoche(j, 1);
      const eltern = vorgestellterNachfolger(schild);
      if (beginn > 0 && eltern && haengt(beginn)) {
        liste.push(ausschnitt('vorstellung', id, beginn, schild, { vorgaenger: eltern.vorgaenger }));
      }
    }
  }
  return liste.sort((a, b) => b.erschienen - a.erschienen);
}

function ausschnittQuelle(stand: Spielstand): Roh[] {
  return zeitungsausschnitte(stand).map((z) => ({
    art: 'ausschnitt', schluessel: `ausschnitt:${z.anlass}:${z.rivale}:${z.erschienen}`, signatur: '', frist: null,
    // Der neueste Ausschnitt hängt vorn
    zuschlag: PINNWAND.ausschnittWochen - (stand.woche - z.erschienen),
    titel: z.schlagzeile, zeilen: [z.unterzeile], ziel: { art: 'dossier', rivale: z.rivale },
  }));
}

/** Das eine langfristige Ziel. Die Signatur nennt nur, welches es ist: Fortschritt allein macht den Zettel nicht neu. */
function zielQuelle(stand: Spielstand): Roh[] {
  const z = naechstesZiel(stand);
  if (!z) return [];
  const T = PINNWAND_TEXTE;
  const roh = (signatur: string, titel: string, zeilen: readonly string[], ziel: PinnwandZiel): Roh[] =>
    [{ art: 'ziel', schluessel: 'ziel', signatur, frist: null, titel, zeilen, ziel }];
  switch (z.art) {
    case 'liga': {
      // Die höchste Liga, die bei diesem Ruf keinen mehr bringt: Weiter geht es nur in der nächsten
      const deckel = LIGA_REIHENFOLGE.map((l) => rufDeckelText(z.ist, l)).filter((t) => t !== null).at(-1);
      return roh(`liga:${z.liga}`, text(T.zielLigaTitel, { fehlt: `${z.soll - z.ist}`, liga: ligaImDativ(z.liga) }),
        [text(T.zielLiga, { ist: `${z.ist}`, soll: `${z.soll}` }), ...(deckel ? [deckel] : [])], { art: 'anschlagbrett' });
    }
    case 'farbschlag': {
      const f = z.farbschlag;
      const bis = (ist: number, soll: number) => ({ ist: `${Math.min(ist, soll)}`, soll: `${soll}` });
      return roh(`farbschlag:${f.art}:${f.locus}:${f.allel}`,
        text(T.zielFarbschlagTitel, { auspraegung: f.auspraegung, ...bis(f.tiere.length, FARBSCHLAG.mindestTiere) }),
        [text(T.zielFarbschlagMerkmal, { art: ARTEN[f.art].name, merkmal: f.merkmal }),
          text(T.zielFarbschlag, bis(f.generationen, FARBSCHLAG.mindestGenerationen)), ...(f.bereit ? [T.zielFarbschlagBereit] : [])],
        { art: 'farbschlag', artId: f.art });
    }
    case 'ehrengast':
      return roh(`ehrengast:${z.drache.id}`, text(T.zielEhrengastTitel, { name: z.drache.rufname }),
        [text(T.zielEhrengast, { ist: `${z.ist}`, soll: `${z.soll}` })], { art: 'ehrengast', drachenId: z.drache.id });
    default: return z satisfies never;
  }
}

/** Je Art die eine Quelle; `auftrag` zeigt die angenommenen Lieferaufträge (ADR 0035). */
const QUELLEN = {
  auftrag: auftragQuelle,
  geruecht: (s) => ausDemBuch(s, 'geruecht'),
  schatzsuche: (s) => ausDemBuch(s, 'schatzsuche'),
  expedition: (s) => ausDemBuch(s, 'expedition'),
  unterwegs: unterwegsQuelle,
  festtag: festtagQuelle,
  lehrauftrag: lehrauftragQuelle,
  fortbildung: fortbildungQuelle,
  schlupf: schlupfQuelle,
  schonung: schonungQuelle,
  besuch: besuchQuelle,
  szenario: szenarioQuelle,
  brief: briefQuelle,
  ziel: zielQuelle,
  ausschnitt: ausschnittQuelle,
  chronik: chronikQuelle,
} as const satisfies Readonly<Record<PinnwandArt, (stand: Spielstand) => readonly Roh[]>>;

// ---------------------------------------------------------------- Abfrage und Aktion

const GEMERKT = new WeakMap<Spielstand, Pinnwand>();

/** Die Pinnwand zum Spielstand (rein, je Stand einmal gerechnet). */
export function pinnwand(stand: Spielstand): Pinnwand {
  const da = GEMERKT.get(stand);
  if (da) return da;
  const gesehen = stand.pinnwand.gesehen;
  const eintraege = (Object.keys(QUELLEN) as PinnwandArt[]).flatMap((art) => QUELLEN[art](stand).map((r): PinnwandEintrag => {
    const { zuschlag = 0, ...rest } = r;
    const d = PINNWAND_ART[r.art];
    const naehe = r.frist === null ? 0 : Math.max(0, PINNWAND.fristWochen - Math.max(0, r.frist - stand.woche));
    return { ...rest, gruppe: d.gruppe, form: d.form, neu: gesehen[r.schluessel] !== r.signatur, dringlichkeit: d.dringlichkeit + naehe * PINNWAND.fristBonus + zuschlag };
  }));
  // dringendste zuerst; bei Gleichstand in der Reihenfolge der Gruppen, sonst nach Schlüssel (stabil)
  const rang = (g: PinnwandGruppe) => PINNWAND_GRUPPEN.indexOf(g);
  eintraege.sort((a, b) => b.dringlichkeit - a.dringlichkeit || rang(a.gruppe) - rang(b.gruppe) || (a.schluessel < b.schluessel ? -1 : a.schluessel > b.schluessel ? 1 : 0));
  const gruppen = PINNWAND_GRUPPEN.flatMap((g) => {
    const hier = eintraege.filter((e) => e.gruppe === g);
    return hier.length > 0 ? [{ gruppe: g, name: PINNWAND_GRUPPE[g].name, eintraege: hier }] : [];
  });
  const neu: Pinnwand = { eintraege, gruppen, imRaum: eintraege.slice(0, PINNWAND.imRaum), neu: eintraege.filter((e) => e.neu).length };
  GEMERKT.set(stand, neu);
  return neu;
}

/**
 * Die Übersicht der Pinnwand ist gesehen: Kein Eintrag ist danach neu, bis sich sein Stand ändert. Ersetzt die gemerkten
 * Einträge durch die heutigen (so wächst die Liste nie über die Zahl der Einträge hinaus). Ohne Neues derselbe Stand.
 */
export function sehePinnwandAn(stand: Spielstand): Spielstand {
  const p = pinnwand(stand);
  const alt = stand.pinnwand.gesehen;
  const gesehen = Object.fromEntries(p.eintraege.map((e) => [e.schluessel, e.signatur]));
  const gleich = Object.keys(alt).length === p.eintraege.length && p.eintraege.every((e) => alt[e.schluessel] === e.signatur);
  return gleich ? stand : { ...stand, pinnwand: { gesehen } };
}
