/**
 * Beine der Geometrie: Gelenkketten (Säuger- bzw. Vogelbein) nach Haltungsprofil, Krallen und Beinröhren.
 * Reine Hilfsfunktion für `bauen()` (`bauen.ts`).
 */
import type { Aussehen, Bauplan } from '@drachen/kern';
import { type BeinArt, type Schlag, beinVersatz, fussBahn } from './haltung.ts';
import { ik, type Kontrollpunkt, roehre, umriss } from './kurven.ts';
import type { Haltungsprofil } from './profil.ts';
import type { Bein, Geometrie } from './typen.ts';
import { type Punkt, lerp, mal, minus, plus, richtung, senkrecht } from './vektor.ts';

export interface BeinKontext {
  a: Aussehen;
  plan: Bauplan;
  prof: Haltungsprofil;
  st: number;
  beinArt: BeinArt;
  beinLaenge: number;
  standHoehe: number;
  phase: number;
  schwebt: boolean;
  schlag: Schlag | null;
  tuer: boolean;
  km: (i: number) => Punkt;
  kn: (i: number) => Punkt;
  ks: (i: number) => Kontrollpunkt;
  iSchulter: number;
  iHuefte: number;
  iKopf: number;
  proSeg: number;
  nKoerper: number;
}

/** Baut alle Beine einer Pose (nah und fern) und sammelt ihre Umrisspunkte für die Bounding Box. */
export function beineBauen(k: BeinKontext): { beine: Geometrie['beine']; punkte: Punkt[] } {
  const { a, plan, prof, st, beinArt, beinLaenge, standHoehe, phase, schwebt, schlag, tuer, km, kn, ks, iSchulter, iHuefte, iKopf, proSeg, nKoerper } = k;
  const beine: Geometrie['beine'] = { nah: [], fern: [] };
  const punkte: Punkt[] = [];
  const merke = <T extends readonly Punkt[]>(pts: T): T => {
    for (const p of pts) punkte.push(p);
    return pts;
  };

  const einBein = (iAnker: number, istVorne: boolean, fern: boolean, fussVersatz: number): void => {
    const c = km(iAnker), n = kn(iAnker), r = ks(iAnker)[2], lo = ks(iAnker)[4];
    let anker2 = minus(c, mal(n, r * lo * 0.3));
    if (fern) anker2 = plus(anker2, [6 * st, 5 * st]);
    const dicke = a.rumpfDicke * 0.5 * a.beinDicke;
    const zehR = Math.max(3 * st, dicke * 0.3);
    // Gelenkkette des Profils: Säugerbein (kurzer Lauf) bzw. Vogelbein (drei lange Glieder, Ferse hinten)
    const kette = istVorne ? prof.beine.vorne : prof.beine.hinten;
    const vogel = prof.beine.art === 'vogel' && !istVorne;
    // Bezugslänge: Fallhöhe im Stand (Knochenlängen bleiben in allen Posen gleich)
    const fallRef = plan === 'himmel' ? Math.max(10 * st, beinLaenge) : Math.max(10 * st, standHoehe - r * lo * 0.3 - zehR);
    const [l1, l2, l3] = kette.segmente.map((f) => f * fallRef) as [number, number, number];
    let zehe: Punkt, knoechel: Punkt, knie: Punkt;
    let fussRichtung: Punkt = [1, 0];
    switch (beinArt) {
      case 'stehen':
      case 'baumeln': {
        const baumelt = beinArt === 'baumeln';
        if (vogel && !baumelt) {
          // Vogelbein: Zeh knapp vor der Hüfte, Lauf schräg nach hinten oben zur Ferse (hinter der Hüfte),
          // Unterschenkel schräg nach vorn oben zum Knie unter dem Bauch
          zehe = [anker2[0] + l1 * 0.2 + fussVersatz * st * 1.4, zehR * 1.2];
          knoechel = plus(zehe, mal(richtung(kette.laufWinkel), l3));
          knie = ik(anker2, knoechel, l1, l2, true);
          break;
        }
        zehe = baumelt
          ? [anker2[0] + (istVorne ? 18 : 10) * st + fussVersatz * st, anker2[1] - beinLaenge]
          : [anker2[0] + (istVorne ? 10 : 18) * st + fussVersatz * st, zehR];
        const fall = Math.max(10 * st, anker2[1] - zehe[1]);
        knoechel = plus(zehe, mal(richtung(kette.laufWinkel), fall * kette.segmente[2]));
        knie = ik(anker2, knoechel, fall * kette.segmente[0], fall * kette.segmente[1], !istVorne);
        break;
      }
      case 'laufen': {
        const { vor, hub } = fussBahn(phase + beinVersatz(a, istVorne, fern), 0.55);
        const weite = fallRef * (plan === 'wurm' ? 0.22 : vogel ? 0.3 : 0.38);
        const basisX = anker2[0] + (vogel ? l1 * 0.3 : (istVorne ? 10 : 18) * st) + fussVersatz * st * 0.5;
        const basisY = schwebt ? anker2[1] - fallRef : zehR * (vogel ? 1.2 : 1);
        zehe = [basisX + vor * weite, basisY + hub * fallRef * (schwebt ? 0.2 : vogel ? 0.22 : 0.3)];
        const kipp = hub * (istVorne ? 40 : 30);
        fussRichtung = richtung(-kipp * 0.8);
        knoechel = plus(zehe, mal(richtung(kette.laufWinkel + (istVorne ? -kipp : kipp) * 0.6), l3));
        knie = ik(anker2, knoechel, l1, l2, !istVorne);
        break;
      }
      case 'liegen': {
        const rKnie = dicke * 0.55, rKnoechel = dicke * 0.36;
        const versatz = fussVersatz * st * 0.6;
        if (vogel) {
          // untergeschlagenes Vogelbein: Oberschenkel an der Flanke, Unterschenkel und Lauf flach nach vorn unter dem Bauch
          // (eine Falte mit der Ferse hinten würde sich im Bild über sich selbst legen)
          const ky = Math.max(rKnie + st, anker2[1] - l1 * 0.85);
          const dx = Math.sqrt(Math.max(0, l1 * l1 - (anker2[1] - ky) ** 2));
          knie = [anker2[0] + dx * 0.55 + versatz, ky];
          knoechel = [knie[0] + l2 * 0.4, rKnoechel + st];
          zehe = [knoechel[0] + l3 * 0.7, zehR];
        } else if (istVorne) {
          // Ellbogen unter der Brust am Boden, Unterarm flach nach vorn (Sphinx)
          const ky = Math.max(rKnie + st, anker2[1] - l1);
          const dx = Math.sqrt(Math.max(0, l1 * l1 - (anker2[1] - ky) ** 2));
          knie = [anker2[0] - dx * 0.45 + versatz, ky];
          knoechel = [knie[0] + l2 * 0.92, rKnoechel + st];
          zehe = [knoechel[0] + l3 * 0.85, zehR];
        } else {
          // Oberschenkel nach vorn unten an die Flanke, Unterschenkel und Fuß flach nach vorn
          const ky = Math.max(rKnie + st, anker2[1] - l1 * 0.85);
          const dx = Math.sqrt(Math.max(0, l1 * l1 - (anker2[1] - ky) ** 2));
          knie = [anker2[0] + dx * 0.85 + versatz, ky];
          knoechel = [knie[0] + l2 * 0.5, rKnoechel + st];
          zehe = [knoechel[0] + l3 * 0.75, zehR];
        }
        break;
      }
      case 'anziehen': {
        const pendel = schlag ? schlag.wippen * 6 : Math.sin(2 * Math.PI * phase) * 4;
        if (istVorne) {
          // an die Brust gezogen: Oberarm nach hinten unten, Unterarm nach vorn, Pfote hängt
          knie = plus(anker2, mal(richtung(-118 + pendel), l1 * 0.6));
          knoechel = plus(knie, mal(richtung(-12 + pendel), l2 * 0.6));
          zehe = plus(knoechel, mal(richtung(-70 + pendel), l3 * 0.8));
          fussRichtung = richtung(-55 + pendel);
        } else {
          // nach hinten unter den Schwanz gestreckt
          knie = plus(anker2, mal(richtung(-50 + pendel), l1 * 0.7));
          knoechel = plus(knie, mal(richtung(-155 + pendel), l2 * 0.75));
          zehe = plus(knoechel, mal(richtung(-172 + pendel), l3 * 0.8));
          fussRichtung = richtung(-176 + pendel);
        }
        break;
      }
    }
    // Vogelfuß: längere Zehen nach vorn
    const fuss = plus(zehe, mal(fussRichtung, zehR * (vogel ? 2.3 : 1.6)));
    // Krallen im Fußsystem: d entlang des Fußes, q quer (zeigt nach oben)
    let q = senkrecht(fussRichtung);
    if (q[1] < 0) q = mal(q, -1);
    const lokal = (p: Punkt, x: number, y: number): Punkt => plus(p, plus(mal(fussRichtung, x), mal(q, y)));
    const krallen: Punkt[][] = [];
    for (let j = 0; j < 3; j++) {
      const b = lokal(fuss, zehR * 0.3 - j * zehR * 0.9, -zehR * 0.35 + j * 0.6 * st);
      const kl = zehR * (1.5 - j * 0.2);
      const pts: Punkt[] = beinArt === 'baumeln'
        ? [lokal(b, 0, zehR * 0.5), lokal(b, kl * 0.8, -kl * 0.2), lokal(b, kl * 0.3, -kl * 0.9), lokal(b, 0, -zehR * 0.4)]
        : [lokal(b, 0, zehR * 0.55), lokal(b, kl * 0.9, zehR * 0.1), lokal(b, kl * 1.25, -zehR * 0.75), lokal(b, 0, -zehR * 0.55)];
      krallen.push(merke(pts));
    }
    const ctrlBein: Kontrollpunkt[] = [
      [anker2[0], anker2[1], dicke * (istVorne ? 0.95 : 1.15), 1, 1],
      [...lerp(anker2, knie, 0.55), dicke * (istVorne ? 0.75 : 0.9), 1, 1],
      [knie[0], knie[1], dicke * 0.5, 1, 1],
      [knoechel[0], knoechel[1], dicke * 0.34, 1, 1],
      [zehe[0], zehe[1], zehR, 1, 1],
      [fuss[0], fuss[1], zehR * 0.8, 1, 1],
    ];
    const roe = roehre(ctrlBein, 7);
    const bein: Bein = {
      vorne: istVorne, fern, kette: vogel ? 'vogel' : 'saeuger', roehre: roe, umriss: merke(umriss(roe, true, true)),
      anker: anker2, ankerIndex: Math.max(0, Math.min(nKoerper - 1, iAnker)), knie, knoechel, zehe, fuss, dicke, zehR, krallen,
    };
    (fern ? beine.fern : beine.nah).push(bein);
  };

  const vorderAnker = Math.min(iKopf - proSeg, iSchulter + Math.round(proSeg * 0.4));
  const hinterAnker = iHuefte + Math.round(proSeg * 0.55);
  if (tuer) {
    // Boxtür: die Beine stecken hinter der Tür
  } else if (prof.beine.paare === 'vier') {
    einBein(hinterAnker, false, true, -14);
    einBein(vorderAnker, true, true, -16);
    einBein(hinterAnker, false, false, 4);
    einBein(vorderAnker, true, false, 6);
  } else if (prof.beine.paare === 'hinten') {
    einBein(hinterAnker, false, true, -16);
    einBein(hinterAnker, false, false, 6);
  } else {
    einBein(vorderAnker, true, true, -18);
    einBein(vorderAnker, true, false, 4);
  }
  return { beine, punkte };
}
