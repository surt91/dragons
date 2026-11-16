/**
 * Briefe der Rivalen (ADR 0027) im Wochenablauf: nach einem Festtag gelegentlich ein Glückwunsch oder eine Stichelei,
 * nach dem letzten Festtag eines Jahres der Abschied eines Aushängeschilds, zu Jahresbeginn die Vorstellung seines
 * Nachfolgers. Eigener Zufallsstrom je Festtag und Rivale (`festerZufall`, Kern-Regel 7): Der Zustand des
 * Zufallsgenerators im Spielstand bleibt unberührt, und Briefe der Rivalen zählen eigene Kennungen (`schreibeBrief`).
 * So spielt sich ein Spiel mit ihnen genauso wie ohne sie.
 */
import { RIVALEN_BRIEFE, RIVALEN_POST, type RivalenAnlass } from './daten/rivalen.ts';
import { ARTIKEL, DISZIPLIN, LIGEN, RIVALEN, type RivaleId } from './daten/wettbewerb.ts';
import { type Festtag, festtageImJahr, festtagInWoche, imWettbewerb, ligaImDativ, mitFesttag, veranstaltung } from './festtage.ts';
import { festerZufall, fuelleText, kalender } from './grundlagen.ts';
import { briefschluss, schreibeBrief } from './post.ts';
import {
  type AushaengeschildImJahr, RIVALEN_MIT_GESICHT, aushaengeschild, aushaengeschilderImFeld, rivalenGestuet, zuechter, zuechterName,
} from './rivalen.ts';
import type { Spielstand, StartErgebnis } from './typen.ts';
import { ordnungFuer } from './wettbewerb-einheit.ts';
import { feldBesetzung } from './wettbewerb-wertung.ts';

/** Ist das Gestüt diesem Rivalen schon in einem Feld begegnet? (Nur Züge des Felds, ohne Ergebnisse.) */
function begegnet(stand: Spielstand, id: RivaleId): boolean {
  const g = RIVALEN.find((r) => r.id === id)!;
  const gesehen = new Set<string>();
  for (const e of stand.wettbewerb.ergebnisse) {
    if (gesehen.has(e.veranstaltungId)) continue;
    gesehen.add(e.veranstaltungId);
    try {
      if (feldBesetzung(stand.zufall.seed, veranstaltung(e.veranstaltungId)).some((s) => s.rivale === g)) return true;
    } catch {
      // unbekannte Veranstaltung (alter Stand): zählt nicht
    }
  }
  return false;
}

/** Glückwunsch- und Stichelbriefe eines Rivalen im laufenden Spieljahr. */
function briefeImJahr(stand: Spielstand, id: RivaleId, jahr: number): number {
  return stand.post.filter((b) => b.rivale?.id === id && kalender(b.woche).jahr === jahr
    && (b.rivale.anlass === 'glueckwunsch' || b.rivale.anlass === 'stichelei')).length;
}

interface Anlass {
  readonly anlass: RivalenAnlass;
  readonly e: StartErgebnis;
}

/**
 * Anlass für einen Brief nach einem Festtag: ein eigener Sieg in einem Feld mit einem Drachen des Rivalen
 * (Glückwunsch), sonst ein Sieg seines Aushängeschilds vor einem eigenen Drachen (Stichelei); `null` ohne Anlass.
 */
function anlassAmFesttag(stand: Spielstand, f: Festtag, id: RivaleId): Anlass | null {
  const g = RIVALEN.find((r) => r.id === id)!;
  const seed = stand.zufall.seed;
  let stichelei: Anlass | null = null;
  for (const v of f.veranstaltungen) {
    const eigene = stand.wettbewerb.ergebnisse.filter((e) => e.veranstaltungId === v.id);
    if (eigene.length === 0 || !feldBesetzung(seed, v).some((s) => s.rivale === g)) continue;
    const bester = eigene.reduce((a, b) => (b.platz < a.platz ? b : a));
    if (bester.platz === 1) return { anlass: 'glueckwunsch', e: bester };
    const schild = aushaengeschilderImFeld(seed, v).find((a) => a.rivale === id);
    const letzte = eigene[eigene.length - 1]!;
    const sieger = [...letzte.rangliste].sort(ordnungFuer(letzte))[0];
    if (!stichelei && schild && sieger && !sieger.eigen && sieger.gestuet === g.name && sieger.art === schild.art) {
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
      dieVeranstaltung: `${ARTIKEL[DISZIPLIN[v.disziplin].genus].nominativ} ${LIGEN[v.liga][v.disziplin]}`,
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
        s = schreibe(s, id, a.anlass, aushaengeschild(seed, id, jahr)!, {}, a.e);
      }
      const letzterFesttag = festtageImJahr(jahr).at(-1)?.id === f.id;
      const schild = aushaengeschild(seed, id, jahr)!;
      if (letzterFesttag && schild.phase === 'abschied' && begegnet(s, id)) s = schreibe(s, id, 'abschied', schild, {});
    }
    if (neuesJahr !== jahr) {
      const neu = aushaengeschild(seed, id, neuesJahr)!;
      if (neu.phase === 'jung' && neu.schild.eltern && begegnet(s, id)) {
        s = schreibe(s, id, 'vorstellung', neu, { vorgaenger: neu.schild.eltern.vorgaenger, liga: ligaImDativ(neu.liga) });
      }
    }
  }
  return s;
}
