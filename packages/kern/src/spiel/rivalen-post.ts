/**
 * Briefe der Rivalen (ADR 0027) im Wochenablauf: nach einem Festtag gelegentlich ein Glückwunsch oder eine Stichelei,
 * nach dem letzten Festtag eines Jahres der Abschied eines Aushängeschilds, zu Jahresbeginn die Vorstellung seines
 * Nachfolgers. Eigener Zufallsstrom je Festtag und Rivale (`festerZufall`, Kern-Regel 7): Der Zustand des
 * Zufallsgenerators im Spielstand bleibt unberührt, und Briefe der Rivalen zählen eigene Kennungen (`schreibeBrief`).
 * So spielt sich ein Spiel mit ihnen genauso wie ohne sie.
 */
import { RIVALEN_ANLASS, RIVALEN_BRIEFE, RIVALEN_POST, type RivalenAnlass } from './daten/rivalen.ts';
import { type Ligaausgang, RIVALEN, type RivaleId } from './daten/wettbewerb.ts';
import { type Festtag, festtageImJahr, festtagInWoche, imWettbewerb, ligaImDativ, mitFesttag, veranstaltung, wettbewerbImAkkusativ } from './festtage.ts';
import { festerZufall, fuelleText, kalender } from './grundlagen.ts';
import { briefschluss, schreibeBrief } from './post.ts';
import {
  type AushaengeschildImJahr, RIVALEN_MIT_GESICHT, aushaengeschild, aushaengeschilderImFeld, istAushaengeschild, rivaleBegegnet, rivalenGestuet, siegerDerRangliste, trittAb, vorgestellterNachfolger,
  zuechter, zuechterName,
} from './rivalen.ts';
import type { Spielstand, StartErgebnis } from './typen.ts';
import { ehrenplatz } from './wettbewerb-einheit.ts';
import { feldBesetzung } from './wettbewerb-wertung.ts';

/** Glückwunsch- und Stichelbriefe eines Rivalen im laufenden Spieljahr. */
function briefeImJahr(stand: Spielstand, id: RivaleId, jahr: number): number {
  return stand.post.filter((b) => b.rivale?.id === id && kalender(b.woche).jahr === jahr && RIVALEN_ANLASS[b.rivale.anlass].zaehltZurGrenze).length;
}

/** Brief nach dem direkten Ligakampf je Ausgang (aus Sicht des eigenen Gestüts); ein Unentschieden bleibt ohne Brief. */
const LIGA_BRIEF = {
  sieg: 'ligasieg', unentschieden: null, niederlage: 'liganiederlage',
} as const satisfies Readonly<Record<Ligaausgang, RivalenAnlass | null>>;

interface Anlass {
  readonly anlass: RivalenAnlass;
  readonly e: StartErgebnis;
  /** Zusätzliche Platzhalter (im Ligakampf `{gegner}`). */
  readonly extra?: Readonly<Record<string, string>>;
}

/**
 * Anlass für einen Brief nach einem Festtag: ein eigener Sieg in einem Feld mit einem Drachen des Rivalen
 * (Glückwunsch) bzw. im Ligakampf gegen sein Gestüt (`ligasieg`), sonst ein Sieg seines Aushängeschilds vor einem
 * eigenen Drachen (Stichelei) bzw. über ihn im Ligakampf (`liganiederlage`); `null` ohne Anlass.
 */
function anlassAmFesttag(stand: Spielstand, f: Festtag, id: RivaleId): Anlass | null {
  const g = RIVALEN.find((r) => r.id === id)!;
  const seed = stand.zufall.seed;
  let stichelei: Anlass | null = null;
  for (const v of f.veranstaltungen) {
    const eigene = stand.wettbewerb.ergebnisse.filter((e) => e.veranstaltungId === v.id);
    if (eigene.length === 0 || !feldBesetzung(seed, v).some((s) => s.rivale === g)) continue;
    // Ligakampf (ADR 0033): nur nach dem direkten Kampf gegen dieses Gestüt.
    const liga = eigene.find((e) => e.ligakampf?.gegner.gestuet === g.name);
    if (liga?.ligakampf) {
      const extra = { gegner: liga.ligakampf.gegner.name };
      const anlass = LIGA_BRIEF[liga.ligakampf.ausgang];
      switch (anlass) {
        case 'ligasieg': return { anlass, e: liga, extra };
        case 'liganiederlage': {
          // Gestichelt wird nur, wenn sein Aushängeschild gewonnen hat.
          const schild = aushaengeschilderImFeld(seed, v).find((a) => a.rivale === id);
          if (!stichelei && schild && istAushaengeschild(schild, liga.ligakampf.gegner)) stichelei = { anlass, e: liga, extra };
          break;
        }
        case null: break;
        default: anlass satisfies never;
      }
      continue;
    }
    const mitPlatz = eigene.filter((e) => ehrenplatz(e) !== null);
    if (mitPlatz.length === 0) continue;
    const bester = mitPlatz.reduce((a, b) => (ehrenplatz(b)! < ehrenplatz(a)! ? b : a));
    if (ehrenplatz(bester) === 1) return { anlass: 'glueckwunsch', e: bester };
    const schild = aushaengeschilderImFeld(seed, v).find((a) => a.rivale === id);
    const letzte = eigene[eigene.length - 1]!;
    const sieger = siegerDerRangliste(letzte);
    if (!stichelei && schild && sieger && istAushaengeschild(schild, sieger)) {
      stichelei = { anlass: 'stichelei', e: bester };
    }
  }
  return stichelei;
}

function schreibe(
  stand: Spielstand, id: RivaleId, anlass: RivalenAnlass, schild: AushaengeschildImJahr, extra: Readonly<Record<string, string>>,
  e?: StartErgebnis,
): Spielstand {
  const z = zuechter(id)!;
  const vorlage = RIVALEN_BRIEFE[z.zug][anlass];
  const unser = e ? stand.drachen[e.drachenId]?.rufname ?? '' : '';
  const v = e ? veranstaltung(e.veranstaltungId) : null;
  const werte: Record<string, string> = {
    gestuet: stand.gestuet.name, unser, ...extra,
    ...(v ? {
      dieVeranstaltung: wettbewerbImAkkusativ(v.liga, v.disziplin),
      imWettbewerb: imWettbewerb(v.liga, v.disziplin),
      beimFest: mitFesttag('bei', festtagInWoche(v.woche)?.name ?? ''),
    } : {}),
  };
  const d = schild.schild.drache;
  return schreibeBrief(stand, {
    art: 'rivale', absender: `${zuechterName(z)}, ${rivalenGestuet(id)}`,
    betreff: fuelleText(vorlage.betreff, d, werte),
    text: `${fuelleText(vorlage.text, d, werte)}\n\n${briefschluss(z.gruss, z.unterschrift)}`,
    rivale: { id, anlass },
    ...(e ? { drachenId: e.drachenId, veranstaltungId: e.veranstaltungId } : {}),
  });
}

/**
 * Briefe der Rivalen nach einer Woche (`beendeWoche`): `woche` ist die eben beendete Woche, `stand` der Stand danach
 * (die Briefe tragen die neue Woche). Glückwunsch und Stichelei mit `RIVALEN_POST.chance`, höchstens
 * `RIVALEN_POST.jeRivaleUndJahr` im Spieljahr; Abschied und Vorstellung immer, aber nur von Rivalen, denen das Gestüt
 * schon begegnet ist.
 */
export function rivalenPost(stand: Spielstand, woche: number): Spielstand {
  const seed = stand.zufall.seed;
  const jahr = kalender(woche).jahr;
  const neuesJahr = kalender(stand.woche).jahr;
  const f = festtagInWoche(woche);
  let s = stand;
  for (const id of RIVALEN_MIT_GESICHT) {
    if (f) {
      const a = anlassAmFesttag(s, f, id);
      if (a && briefeImJahr(s, id, jahr) < RIVALEN_POST.jeRivaleUndJahr && festerZufall(seed, `rivalenpost:${f.id}:${id}`).chance(RIVALEN_POST.chance)) {
        s = schreibe(s, id, a.anlass, aushaengeschild(seed, id, jahr)!, a.extra ?? {}, a.e);
      }
      const letzterFesttag = festtageImJahr(jahr).at(-1)?.id === f.id;
      const schild = aushaengeschild(seed, id, jahr)!;
      if (letzterFesttag && trittAb(schild) && rivaleBegegnet(s, id)) s = schreibe(s, id, 'abschied', schild, {});
    }
    if (neuesJahr !== jahr) {
      const neu = aushaengeschild(seed, id, neuesJahr)!;
      const eltern = vorgestellterNachfolger(neu);
      if (eltern && rivaleBegegnet(s, id)) {
        s = schreibe(s, id, 'vorstellung', neu, { vorgaenger: eltern.vorgaenger, liga: ligaImDativ(neu.liga) });
      }
    }
  }
  return s;
}
