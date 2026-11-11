/**
 * Zuchtziele Z1–Z4 mit je einer einfachen, zielgerichteten Spielerstrategie.
 *
 * Eine Strategie besteht aus einer Bewertung `wert` (gleiche Einheit für Tiere, Eier und geplante
 * Verpaarungen). Der Simulator verpaart je Weibchen den Partner mit dem höchsten erwarteten Wert,
 * brütet die wertvollsten Eier aus und gibt bei Platzmangel das schwächste Tier ab (Quote je Jahr).
 */
import type { ArtId } from '../../../../packages/kern/src/index.ts';
import { type Kandidat, type Sim, type Tier, type Ziel, mittelVektor, zielKopien } from './modell.ts';

/** Tiere, deren Potenzial der Spieler kennt und die bei ihm leben (Halter-Tiere aus Schlupfbriefen zählen nicht). */
const lebtBeimSpieler = (t: Tier) => t.ort === 'stall' || t.ort === 'zuchtwiese' || t.ort === 'kinderstube' || t.ort === 'ruhestand' || t.ort === 'partner';

// ---------------------------------------------------------------- Z1: Albino sehen

/** Z1a: Albino als eigenes Tier geschlüpft; Z1b: Albino irgendwo beobachtet (Ei, Partnerhalter). */
export const Z1: Ziel = {
  id: 'Z1',
  teilziele: ['Z1a', 'Z1b'],
  wert: (k) => 10 * k.wissen.ALB[2] + 3 * k.wissen.ALB[1],
  frischesBlut: null,
  inzuchtGrenze: 1,
  inzuchtStrafe: 0.5,
  infoAusEiern: true,
  pruefe: () => {},
  fertig: (s) => s.istErreicht('Z1a') && s.istErreicht('Z1b'),
};

// ---------------------------------------------------------------- Z2: Albino-Zuchtpaar

/** Z2: ein Albino-Weibchen und ein Albino-Männchen, beide zuchtreif und verpaarbar. Keine Inzuchtgrenze. */
export const Z2: Ziel = {
  id: 'Z2',
  teilziele: ['Z2'],
  wert(k: Kandidat, s: Sim) {
    let faktor = 1;
    if (k.weiblich !== null) faktor = (k.weiblich ? s.notiz.albinoW : s.notiz.albinoM) ? 0.5 : 1.5;
    return 10 * k.wissen.ALB[2] * faktor + 3 * k.wissen.ALB[1];
  },
  frischesBlut: null,
  inzuchtGrenze: 1,
  inzuchtStrafe: 1,
  infoAusEiern: false,
  pruefe(s: Sim) {
    let w = 0;
    let m = 0;
    const reifeW: Tier[] = [];
    const reifeM: Tier[] = [];
    for (const t of s.tiere.values()) {
      if (!(s.zuchtOrt(t) || t.ort === 'kinderstube') || s.w >= t.ruhestandAb) continue;
      if (zielKopien(t.ind, 'ALB') !== 2) continue;
      const weiblich = t.ind.geschlecht === 'weiblich';
      if (weiblich) w++;
      else m++;
      if (s.verfuegbar(t)) (weiblich ? reifeW : reifeM).push(t);
    }
    s.notiz.albinoW = w;
    s.notiz.albinoM = m;
    if (reifeW.length > 0 && reifeM.length > 0 && !s.istErreicht('Z2')) {
      s.erreiche('Z2');
      let min = 1;
      for (const a of reifeW) for (const b of reifeM) min = Math.min(min, s.verwandtschaft(a, b));
      s.extra.z2Verwandtschaft = min;
    }
  },
  fertig: (s) => s.istErreicht('Z2'),
};

// ---------------------------------------------------------------- Z3: Leistung

/**
 * Z3: bestes lebendes Tier der eigenen Zucht liegt 10 bzw. 20 Punkte Potenzial über dem Gründermittel.
 * Der Spieler kennt das Potenzial (Geräte) und selektiert darauf; frisches Blut kommt per Deckdienst.
 */
export function z3(blut: ArtId): Ziel {
  return {
    id: blut === 'funkendrache' ? 'Z3' : `Z3-${blut}`,
    teilziele: ['Z3+10', 'Z3+20'],
    wert: (k) => k.leistung,
    frischesBlut: blut,
    inzuchtGrenze: 0.25,
    inzuchtStrafe: 20,
    infoAusEiern: false,
    pruefe(s: Sim) {
      let best = -Infinity;
      for (const t of s.tiere.values()) {
        if (t.eigen && (lebtBeimSpieler(t) || (t.ort === 'halter' && t.potBekannt))) best = Math.max(best, t.pot[s.r.attribut]);
      }
      const ueber = best - s.gruenderLeistung;
      if (ueber >= 10) s.erreiche('Z3+10');
      if (ueber >= 20) s.erreiche('Z3+20');
      s.extra.z3BesterUeberGruender = Math.max(s.extra.z3BesterUeberGruender ?? -Infinity, ueber);
    },
    fertig: () => false,
  };
}

// ---------------------------------------------------------------- Z4: Rasse

/**
 * Z4: mindestens 6 lebende registrierte Tiere aus eigener Zucht aus mindestens 3 verschiedenen
 * Generationen, alle reinerbig Albino (a/a) und reinerbig Zweibeiner-Bauplan (LIMB zwei/zwei, kommt nur
 * über Wyvern-Blut), Potenzial des Zielattributs innerhalb ±`toleranz` um einen gemeinsamen Wert
 * (Spannweite ≤ 2·Toleranz), Inzuchtkoeffizient jedes Tiers < 0,25.
 */
export function z4(toleranz = 6, minTiere = 6, minGenerationen = 3): Ziel {
  return {
    id: 'Z4',
    teilziele: ['Z4-erstes', 'Z4'],
    wert(k: Kandidat, s: Sim) {
      // Bausteine: reinerbig je Merkmal (hA, hL), mittlere Kopienzahl (cA, cL) und deren Kombination in
      // einem Tier. Ohne die Kombinationsterme wählt eine gierige Strategie immer nur neues Wyvern-Blut.
      const hA = k.wissen.ALB[2];
      const hL = k.wissen.LIMB[2];
      const cA = mittelVektor(k.wissen.ALB);
      const cL = mittelVektor(k.wissen.LIMB);
      const inzuchtOk = k.inzucht < 0.25 ? 1 : 0.3;
      const ziel = s.notiz.z4Ziel;
      const passt = ziel === undefined ? 1 : Math.max(0, 1 - Math.abs(k.leistung - ziel) / (2 * toleranz));
      return 12 * hA * hL * inzuchtOk * (0.4 + 0.6 * passt) + 3 * (hA + hL) + 1.5 * (hA * cL + hL * cA) + 0.6 * cA * cL + 0.4 * (cA + cL);
    },
    frischesBlut: 'wyvern',
    inzuchtGrenze: 0.25,
    inzuchtStrafe: 4,
    infoAusEiern: false,
    pruefe(s: Sim) {
      const reg = s.registrierte();
      if (reg.some((t) => zielKopien(t.ind, 'ALB') === 2 && zielKopien(t.ind, 'LIMB') === 2)) s.erreiche('Z4-erstes');
      // Prüfung des Verbands: echter Genotyp.
      const echt = reg.filter((t) => zielKopien(t.ind, 'ALB') === 2 && zielKopien(t.ind, 'LIMB') === 2 && t.inzucht < 0.25)
        .sort((a, b) => a.pot[s.r.attribut] - b.pot[s.r.attribut]);
      let besteGruppe = 0;
      for (let i = 0, j = 0; i < echt.length; i++) {
        while (j < echt.length && echt[j]!.pot[s.r.attribut] - echt[i]!.pot[s.r.attribut] <= 2 * toleranz) j++;
        const fenster = echt.slice(i, j);
        const generationen = new Set(fenster.map((t) => t.generation)).size;
        if (generationen >= minGenerationen) besteGruppe = Math.max(besteGruppe, fenster.length);
      }
      s.extra.z4BesteGruppe = besteGruppe;
      s.extra.z4Reinerbige = echt.length;
      if (besteGruppe >= minTiere) s.erreiche('Z4');
      // Zielwert für die Einheitlichkeit: Median der (nach Wissen des Spielers) passenden Tiere.
      const bekannt = reg.filter((t) => t.wissen.ALB[2] > 0.99 && t.wissen.LIMB[2] > 0.99 && t.inzucht < 0.25)
        .map((t) => t.leistung).sort((a, b) => a - b);
      if (bekannt.length >= 2) s.notiz.z4Ziel = bekannt[Math.floor(bekannt.length / 2)]!;
      else delete s.notiz.z4Ziel;
    },
    fertig: () => false,
  };
}

// ---------------------------------------------------------------- Z5: Farbschlag

/**
 * Z5 (leichte Vorstufe der Rasse): mindestens `minTiere` lebende registrierte Tiere eigener Zucht aus mindestens
 * `minGenerationen` verschiedenen Generationen, alle a/a, Inzuchtkoeffizient jedes Tiers < 0,25.
 * Frisches Blut: Funkendrachen-Deckdienst (gegen die Inzuchtgrenze).
 */
export function z5(minTiere = 3, minGenerationen = 2): Ziel {
  return {
    id: 'Z5',
    teilziele: ['Z5'],
    wert: (k) => 10 * k.wissen.ALB[2] * (k.inzucht < 0.25 ? 1 : 0.3) + 3 * k.wissen.ALB[1],
    frischesBlut: 'funkendrache',
    inzuchtGrenze: 0.25,
    inzuchtStrafe: 2,
    infoAusEiern: false,
    pruefe(s: Sim) {
      const ok = s.registrierte().filter((t) => zielKopien(t.ind, 'ALB') === 2 && t.inzucht < 0.25);
      if (ok.length >= minTiere && new Set(ok.map((t) => t.generation)).size >= minGenerationen) s.erreiche('Z5');
    },
    fertig: (s) => s.istErreicht('Z5'),
  };
}
