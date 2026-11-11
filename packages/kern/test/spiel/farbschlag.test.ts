import { describe, expect, it } from 'vitest';
import {
  FARBSCHLAG, type Spielstand, anerkannteFarbschlaege, farbschlagFortschritt, farbschlagKandidaten, kaufeGeraet,
  meldeFarbschlagAn, offeneEntscheidungen, pruefeFarbschlag, setzeGenotyp, trageInZuchtbuchEin,
} from '../../src/index.ts';
import { aendereDrache, fuegeTierHinzu, leeresGestuet, reich } from './hilfen.ts';

/**
 * Linie über zwei Generationen: Gründer A × B (Generation 0) → Kinder K1, K2 (Generation 1); K1 × C (fremd) → Enkel
 * E (Generation 2). Alle drei Nachkommen tragen `genotyp` reinerbig; keine Inzucht. K2 lebt bei einem Halter.
 */
function linie(locus: string, allel: string, seed = 1): { s: Spielstand; k1: string; k2: string; e: string; a: string } {
  let s = reich(leeresGestuet(seed));
  const start = { herkunft: 'start' as const };
  const a = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich', alter: 100, aenderung: start });
  const b = fuegeTierHinzu(a.stand, { art: 'funkendrache', geschlecht: 'maennlich', alter: 100, aenderung: start });
  const c = fuegeTierHinzu(b.stand, { art: 'funkendrache', geschlecht: 'maennlich', alter: 100, aenderung: { herkunft: 'markt' } });
  const g = { [locus]: [allel, allel] };
  const k1 = fuegeTierHinzu(c.stand, { art: 'funkendrache', geschlecht: 'weiblich', alter: 60, mutter: a.id, vater: b.id, genotypen: g });
  const k2 = fuegeTierHinzu(k1.stand, { art: 'funkendrache', geschlecht: 'maennlich', alter: 60, mutter: a.id, vater: b.id, genotypen: g });
  const e = fuegeTierHinzu(k2.stand, { art: 'funkendrache', geschlecht: 'weiblich', alter: 30, mutter: k1.id, vater: c.id, genotypen: g });
  s = aendereDrache(e.stand, k2.id, { status: 'halter', beiHalter: { id: 'imker-bode', seit: 0, weg: 'vermittelt' } });
  return { s, k1: k1.id, k2: k2.id, e: e.id, a: a.id };
}

describe('Farbschlag (ADR 0011)', () => {
  it('Kandidaten: sichtbare Mendel-Ausprägungen, die weder Ideal noch Wildtyp sind (z. B. Albino)', () => {
    const k = farbschlagKandidaten('funkendrache');
    expect(k).toContainEqual(expect.objectContaining({ locus: 'ALB', allel: 'a', auspraegung: 'Albino' }));
    expect(k.some((x) => x.locus === 'TAIL' && x.allel === 'quaste')).toBe(false); // Ideal
    expect(k.some((x) => x.locus === 'TAIL' && x.allel === 'spaten')).toBe(false); // Wildtyp
    expect(k.some((x) => x.locus === 'PAT' && x.allel === 'netz')).toBe(true);
    for (const x of k) expect(FARBSCHLAG.loci).toContain(x.locus);
  });

  it('Anmeldung: 3 reinerbige Tiere aus 2 Generationen (auch eingetragene), Inzucht unter 25 %; 100 Gold, Urkunde, Ruf', () => {
    let { s, k2 } = linie('ALB', 'a');
    const anmeldung = { art: 'funkendrache' as const, locus: 'ALB', allel: 'a', name: 'Schneegold' };
    // Das Halter-Tier zählt erst eingetragen (Prüfung nach dem Wissen des Spielers).
    expect(pruefeFarbschlag(s, anmeldung)).toMatch(/Nach deinem Wissen .*ein reinerbiges Tier mehr/);
    s = trageInZuchtbuchEin(s, k2);
    expect(pruefeFarbschlag(s, anmeldung)).toBeNull();
    expect(pruefeFarbschlag(s, { ...anmeldung, name: 'X' })).toMatch(/Zeichen/);
    expect(pruefeFarbschlag(s, { ...anmeldung, allel: 'A' })).toMatch(/nicht in Frage/);
    expect(pruefeFarbschlag({ ...s, gestuet: { ...s.gestuet, geld: 50 } }, anmeldung)).toMatch(/Prüfgebühr fehlen 50 Gold/);
    // Albino ist sichtbar: Der Fortschritt kennt alle drei; die Entscheidung steht an.
    const f = farbschlagFortschritt(s).find((x) => x.locus === 'ALB' && x.allel === 'a')!;
    expect(f).toMatchObject({ generationen: 2, bereit: true, erfuellt: { tiere: true, generationen: true, inzucht: true } });
    expect(f.tiere).toHaveLength(3);
    expect(offeneEntscheidungen(s).some((x) => x.art === 'farbschlag' && x.bezug === 'funkendrache:ALB:a')).toBe(true);
    // Ruf aus Zucht und Handel reicht ohne Podest einer höheren Liga bis 25 (Ruf hier 10).
    const r = meldeFarbschlagAn(s, anmeldung);
    expect(r.ablehnung).toBeNull();
    expect(r.gebuehr).toBe(FARBSCHLAG.gebuehr);
    expect(r.stand.gestuet.geld).toBe(s.gestuet.geld - FARBSCHLAG.gebuehr);
    expect(r.rufAenderung).toBe(Math.min(FARBSCHLAG.ruf, 25 - s.gestuet.ruf));
    expect(r.stand.gestuet.ruf).toBe(s.gestuet.ruf + r.rufAenderung);
    expect(r.farbschlag).toMatchObject({ name: 'Schneegold', art: 'funkendrache', auspraegung: 'Albino' });
    expect(anerkannteFarbschlaege(r.stand, 'funkendrache')).toEqual([r.farbschlag]);
    expect(r.stand.post.at(-1)).toMatchObject({ art: 'urkunde' });
    expect(pruefeFarbschlag(r.stand, { ...anmeldung, name: 'Anders' })).toMatch(/schon anerkannt/);
    expect(farbschlagFortschritt(r.stand).find((x) => x.locus === 'ALB')!.anerkannt).toEqual(r.farbschlag);
  });

  it('nur eine Generation oder zu viel Inzucht reicht nicht', () => {
    const { s, k1, e } = linie('ALB', 'a', 2);
    const anmeldung = { art: 'funkendrache' as const, locus: 'ALB', allel: 'a', name: 'Schneegold' };
    // Ohne den Enkel: ein weiteres Kind derselben Generation.
    const ohneEnkel = aendereDrache(s, e, { status: 'verkauft' });
    const k3 = fuegeTierHinzu(ohneEnkel, { art: 'funkendrache', geschlecht: 'weiblich', alter: 60, mutter: s.drachen[k1]!.mutter!, vater: s.drachen[k1]!.vater!, genotypen: { ALB: ['a', 'a'] } });
    const k4 = fuegeTierHinzu(k3.stand, { art: 'funkendrache', geschlecht: 'weiblich', alter: 60, mutter: s.drachen[k1]!.mutter!, vater: s.drachen[k1]!.vater!, genotypen: { ALB: ['a', 'a'] } });
    expect(pruefeFarbschlag(k4.stand, anmeldung)).toMatch(/Generationen \(bisher 1\)/);
    // Enkel aus Geschwistern (Inzucht 0,25) zählt nicht.
    const k2 = Object.values(s.drachen).find((d) => d.mutter === s.drachen[k1]!.mutter && d.id !== k1)!.id;
    const inzucht = fuegeTierHinzu(aendereDrache(ohneEnkel, k2, { status: 'stall' }), { art: 'funkendrache', geschlecht: 'maennlich', alter: 30, mutter: k1, vater: k2, genotypen: { ALB: ['a', 'a'] } });
    expect(pruefeFarbschlag(inzucht.stand, anmeldung)).toMatch(/1 Tier mit Inzucht ab 25 % zählt nicht/);
    const f = farbschlagFortschritt(inzucht.stand).find((x) => x.locus === 'ALB')!;
    expect(f.inzuchtZuHoch.map((x) => x.id)).toEqual([inzucht.id]);
    expect(f.erfuellt.inzucht).toBe(false);
    expect(f.fehlt.join(' ')).not.toMatch(/0\.25/);
  });

  it('der Fortschritt zeigt nur, was der Spieler weiß; der Verband prüft am echten Genotyp', () => {
    let { s, k2 } = linie('MEL', 'dunkel', 3);
    s = trageInZuchtbuchEin(s, k2);
    const anmeldung = { art: 'funkendrache' as const, locus: 'MEL', allel: 'dunkel', name: 'Dunkelgold' };
    // Melanin ist intermediär und nicht im Notizbuch: ohne Pigmentprisma unbekannt.
    const ohne = farbschlagFortschritt(s).find((x) => x.locus === 'MEL' && x.allel === 'dunkel')!;
    expect(ohne.tiere).toHaveLength(0);
    expect(ohne.bereit).toBe(false);
    // Die Prüfung vor der Anmeldung verrät nichts über das echte Erbgut: Nach dem Wissen fehlt noch alles.
    expect(pruefeFarbschlag(s, anmeldung)).toMatch(/Nach deinem Wissen/);
    // Mit Pigmentprisma: die eigenen Tiere; das Halter-Tier erst mit früherem Befund.
    s = kaufeGeraet(s, 'pigmentprisma');
    expect(farbschlagFortschritt(s).find((x) => x.locus === 'MEL' && x.allel === 'dunkel')!.tiere).toHaveLength(2);
    s = aendereDrache(s, k2, { befund: ['pigmentprisma'] });
    expect(farbschlagFortschritt(s).find((x) => x.locus === 'MEL' && x.allel === 'dunkel')!.bereit).toBe(true);
    expect(pruefeFarbschlag(s, anmeldung)).toBeNull();
  });

  it('der Verband prüft erst bei der Anmeldung am echten Erbgut: Ablehnung mit Grund, die Prüfgebühr ist trotzdem fällig', () => {
    let { s, k2, e } = linie('ALB', 'a', 4);
    s = trageInZuchtbuchEin(s, k2);
    // Der Enkel ist in Wahrheit mischerbig, ein (falsches) Zertifikat sagt „reinerbig“ – nach dem Wissen des Spielers erfüllt.
    const d = s.drachen[e]!;
    s = aendereDrache(s, e, { genom: setzeGenotyp(d.genom, 'ALB', ['A', 'a']), zertifikate: [{ typ: 'reinerbig', locus: 'ALB', allel: 'a' }] });
    const anmeldung = { art: 'funkendrache' as const, locus: 'ALB', allel: 'a', name: 'Schneegold' };
    expect(farbschlagFortschritt(s).find((x) => x.locus === 'ALB' && x.allel === 'a')!.bereit).toBe(true);
    expect(pruefeFarbschlag(s, anmeldung)).toBeNull();
    const r = meldeFarbschlagAn(s, anmeldung);
    expect(r.farbschlag).toBeNull();
    expect(r.ablehnung).toMatch(/nur 2 reinerbige Tiere.*trägt verdeckt ein anderes Allel/);
    expect(r.stand.gestuet.geld).toBe(s.gestuet.geld - FARBSCHLAG.gebuehr);
    expect(r.stand.gestuet.ruf).toBe(s.gestuet.ruf);
    expect(anerkannteFarbschlaege(r.stand)).toEqual([]);
    const brief = r.stand.post.at(-1)!;
    expect(brief).toMatchObject({ art: 'verband', betreff: 'Bescheid: Farbschlag „Schneegold“ abgelehnt' });
    expect(brief.text).toMatch(/Grund: Der Verband findet nur 2/);
    expect(brief.text).toMatch(/Prüfgebühr von 100 Gold ist einbehalten/);
    expect(brief.text).toMatch(/Mit züchterischem Gruß\nVerband der Drachenzüchter$/);
  });
});
