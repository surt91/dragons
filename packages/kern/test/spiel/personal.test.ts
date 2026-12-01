import { describe, expect, it } from 'vitest';
import {
  FORTBILDUNG, KUNDSCHAFTERIN_ID, LEHRAUFTRAG, PERSONAL_ENTWICKLUNG, PERSONAL_KANDIDATEN, STALLBURSCHE, WISSENSCHAFTLER_BONUS,
  baueAus, beendeWoche, beginneLehrauftrag, bereiteStartVor, besterCoach, deserialisiere, entlassePersonal, festtagInWoche,
  fortbildungPreis, kundschafterStufe, legePlanAn, neuesSpiel, personalAbwesend, personalMaxStufe, personalStatus, pinnwand,
  pruefeEntlassen, pruefeFortbildung, pruefeLehrauftrag, schickeAufFortbildung, serialisiere, startzahlenSichtbar,
  stellePersonalEin, trainingsplatz, verpaareDrachen, weisePlanZu, werteStartAus, wissenschaftlerStufe,
} from '../../src/index.ts';
import { aendereDrache, fuegeTierHinzu, reich, wochen } from './hilfen.ts';

describe('Angestellte werden besser (Spieltest 2, Nr. 32)', () => {
  it('jede Person hat eine Obergrenze; bessere Kandidaten bleiben darüber', () => {
    expect(STALLBURSCHE.maxStufe).toBeGreaterThan(STALLBURSCHE.stufe);
    for (const k of PERSONAL_KANDIDATEN) {
      expect(k.maxStufe, k.id).toBeGreaterThanOrEqual(k.stufe);
    }
    const wendel = PERSONAL_KANDIDATEN.find((k) => k.id === 'flugjockey-wendel')!;
    const ilka = PERSONAL_KANDIDATEN.find((k) => k.id === 'flugjockey-ilka')!;
    const rudi = PERSONAL_KANDIDATEN.find((k) => k.id === 'talentspaeher-rudi')!;
    const marga = PERSONAL_KANDIDATEN.find((k) => k.id === 'talentspaeherin-marga')!;
    expect(ilka.maxStufe).toBeGreaterThan(wendel.maxStufe);
    expect(marga.stufe).toBeGreaterThan(rudi.maxStufe);
  });

  it('Coaches sammeln Erfahrung bei geführten Starts und steigen langsam bis zur Obergrenze', () => {
    let s = stellePersonalEin(reich(neuesSpiel(17)), 'flugjockey-wendel');
    const dracheId = Object.keys(s.drachen)[0]!;
    // Spule zum ersten Festtag und lasse Wendel wiederholt Rennen führen.
    const startStufe = s.personal.find((p) => p.id === 'flugjockey-wendel')!.stufe;
    let gefuehrt = 0;
    while (gefuehrt < PERSONAL_ENTWICKLUNG.coachJeStufe) {
      const f = festtagInWoche(s.woche);
      const rennen = f?.veranstaltungen.find((v) => v.liga === 'dorf' && v.disziplin === 'rennen' && v.rennklasse === 'flug');
      if (rennen) {
        const vor = bereiteStartVor(s, rennen.id, dracheId, { fuehrung: 'personal' });
        const aus = werteStartAus(vor.stand, vor.vorbereitung.start.id, 'coach');
        s = aus.stand;
        gefuehrt += 1;
      }
      s = beendeWoche(s).stand;
    }
    const wendel = s.personal.find((p) => p.id === 'flugjockey-wendel')!;
    expect(wendel.stufe).toBe(startStufe + 1);
    expect(personalStatus(s, wendel.id)!.erfahrung).toBe(0);

    // An der Obergrenze wächst das Können nicht weiter.
    const max = personalMaxStufe(wendel);
    s = { ...s, personal: s.personal.map((p) => (p.id === wendel.id ? { ...p, stufe: max } : p)) };
    while (!festtagInWoche(s.woche)) s = beendeWoche(s).stand;
    const rennen = festtagInWoche(s.woche)!.veranstaltungen.find((v) => v.liga === 'dorf' && v.disziplin === 'rennen' && v.rennklasse === 'flug')!;
    const vor = bereiteStartVor(s, rennen.id, dracheId, { fuehrung: 'personal' });
    const nach = werteStartAus(vor.stand, vor.vorbereitung.start.id, 'coach').stand;
    const wMax = nach.personal.find((p) => p.id === 'flugjockey-wendel')!;
    expect(wMax.stufe).toBe(max);
    expect(wMax.erfahrung).toBeUndefined();
  });

  it('abgeschlossene Lehraufträge bringen dem Coach Erfahrung und können ihn aufsteigen lassen', () => {
    let s = reich(neuesSpiel(23));
    s = baueAus(baueAus(s, 'flugparcours'), 'flugparcours');
    s = stellePersonalEin(s, 'flugjockey-wendel');
    // Kurz vor der Schwelle, damit ein Lehrauftrag den Aufstieg auslöst.
    const knapp = PERSONAL_ENTWICKLUNG.coachJeStufe - PERSONAL_ENTWICKLUNG.jeLehrauftrag;
    s = { ...s, personal: s.personal.map((p) => (p.id === 'flugjockey-wendel' ? { ...p, erfahrung: knapp } : p)) };
    const t = fuegeTierHinzu(s, { art: 'wyvern', geschlecht: 'weiblich', alter: 40 });
    s = aendereDrache(t.stand, t.id, { status: 'stall' });
    s = beginneLehrauftrag(s, 'flugjockey-wendel', t.id, 'sogflug');

    let ereignisText: string | null = null;
    for (let i = 0; i < LEHRAUFTRAG.wochen; i++) {
      const r = beendeWoche(s);
      s = r.stand;
      const e = r.bericht.ereignisse.find((x) => x.art === 'personal');
      if (e) ereignisText = e.text;
    }
    const wendel = s.personal.find((p) => p.id === 'flugjockey-wendel')!;
    expect(wendel.stufe).toBe(4);
    expect(ereignisText).toContain('Flugjockey Wendel');
  });

  it('Wissenschaftler sammeln wöchentlich Erfahrung bis zu ihrer Obergrenze', () => {
    let s = stellePersonalEin(reich(neuesSpiel(31)), 'talentspaeher-rudi');
    expect(wissenschaftlerStufe(s, 'talentspaeher')).toBe(1);
    s = wochen(s, PERSONAL_ENTWICKLUNG.wissenschaftlerJeStufe);
    const rudi = s.personal.find((p) => p.id === 'talentspaeher-rudi')!;
    expect(rudi.stufe).toBe(2);
    expect(wissenschaftlerStufe(s, 'talentspaeher')).toBe(2);
    // Über seine Obergrenze (2) hinaus wächst er nicht.
    s = wochen(s, PERSONAL_ENTWICKLUNG.wissenschaftlerJeStufe);
    expect(s.personal.find((p) => p.id === 'talentspaeher-rudi')!.stufe).toBe(2);
  });

  it('Fortbildung gegen Gold: Sperren, Abwesenheit im Spiel, Pinnwand, Rückkehr eine Stufe stärker', () => {
    let s = neuesSpiel(41, { schwierigkeit: 'ausgewogen' });
    const schwer = stellePersonalEin(reich(neuesSpiel(41, { schwierigkeit: 'schwer' })), 'flugjockey-wendel');
    s = stellePersonalEin(reich(s), 'flugjockey-wendel');
    s = stellePersonalEin(s, 'tieraerztin-hella');
    s = stellePersonalEin(s, 'talentspaeherin-marga');
    s = baueAus(baueAus(s, 'flugparcours'), 'flugparcours');

    // Sperrgründe
    expect(pruefeFortbildung(s, STALLBURSCHE.id)).toContain('unentbehrlich');
    expect(pruefeFortbildung(s, 'talentspaeherin-marga')).toContain('höchste Können');
    expect(pruefeFortbildung({ ...s, gestuet: { ...s.gestuet, geld: 10 } }, 'flugjockey-wendel')).toContain('Gold');
    expect(fortbildungPreis(schwer, 'flugjockey-wendel')!).toBeGreaterThan(fortbildungPreis(s, 'flugjockey-wendel')!);

    // Lehrauftrag blockiert Fortbildung
    const dId = Object.keys(s.drachen)[0]!;
    const mitLehre = beginneLehrauftrag(s, 'flugjockey-wendel', dId, 'sogflug');
    expect(pruefeFortbildung(mitLehre, 'flugjockey-wendel')).toContain('Lehrauftrag');

    // Wendel und Hella auf Fortbildung schicken
    const geldVorher = s.gestuet.geld;
    const preisWendel = fortbildungPreis(s, 'flugjockey-wendel')!;
    const gehaltWendel = s.personal.find((p) => p.id === 'flugjockey-wendel')!.gehalt;
    s = schickeAufFortbildung(s, 'flugjockey-wendel');
    expect(s.gestuet.geld).toBe(geldVorher - preisWendel);
    expect(personalAbwesend(s, s.personal.find((p) => p.id === 'flugjockey-wendel')!)).toBe(true);
    expect(pruefeFortbildung(s, 'flugjockey-wendel')).toContain('schon auf Fortbildung');
    expect(pruefeLehrauftrag(s, 'flugjockey-wendel', dId, 'sogflug')).toContain('Fortbildung');

    // Während Wendel weg ist: Stallbursche springt ein, Wendel steht nicht am Trainingsplatz, Pinnwand zeigt Fortbildung.
    expect(besterCoach(s, 'rennen')?.id).toBe(STALLBURSCHE.id);
    expect(trainingsplatz(s).anlagen.find((a) => a.anlage === 'flugparcours')!.coaches.map((c) => c.id)).not.toContain('flugjockey-wendel');
    const wand = pinnwand(s);
    const eintrag = wand.eintraege.find((e) => e.art === 'fortbildung');
    expect(eintrag).toMatchObject({ gruppe: 'laufendes', ziel: { art: 'person', personalId: 'flugjockey-wendel' } });

    // Auch Wissenschaftler fehlen während der Fortbildung in der Sichtbarkeit.
    s = schickeAufFortbildung(s, 'tieraerztin-hella');
    expect(wissenschaftlerStufe(s, 'tieraerztin')).toBe(0);
    expect(startzahlenSichtbar(s)).toBe(true); // Marga ist anwesend

    // Speichern und Laden erhält die Fortbildung verlustfrei.
    const geladen = deserialisiere(serialisiere(s));
    expect(geladen.personal).toEqual(s.personal);

    // Nach FORTBILDUNG.coach.wochen kehrt Wendel eine Stufe stärker zurück (Gehalt unverändert).
    let rueckkehrText: string | null = null;
    for (let i = 0; i < FORTBILDUNG.coach.wochen; i++) {
      const r = beendeWoche(s);
      s = r.stand;
      const e = r.bericht.ereignisse.find((x) => x.art === 'personal' && x.text.includes('Flugjockey Wendel'));
      if (e) rueckkehrText = e.text;
    }
    const wendelNachher = s.personal.find((p) => p.id === 'flugjockey-wendel')!;
    expect(personalAbwesend(s, wendelNachher)).toBe(false);
    expect(wendelNachher.stufe).toBe(4);
    expect(wendelNachher.gehalt).toBe(gehaltWendel);
    expect(rueckkehrText).toContain('Fortbildung');
    expect(besterCoach(s, 'rennen')?.id).toBe('flugjockey-wendel');

    // Hella kehrt nach FORTBILDUNG.wissenschaftler.wochen auf Stufe 3 zurück.
    s = wochen(s, FORTBILDUNG.wissenschaftler.wochen - FORTBILDUNG.coach.wochen);
    const hellaNachher = s.personal.find((p) => p.id === 'tieraerztin-hella')!;
    expect(personalAbwesend(s, hellaNachher)).toBe(false);
    expect(hellaNachher.stufe).toBe(3);
    expect(wissenschaftlerStufe(s, 'tieraerztin')).toBe(3);
  });

  it('Kundschafterin Merle: Handgeld, Wochengehalt, Fortbildung auf Stufe 2 und Entlassen', () => {
    const basis = reich(neuesSpiel(51));
    const kandidat = PERSONAL_KANDIDATEN.find((k) => k.id === KUNDSCHAFTERIN_ID)!;
    const geldVorher = basis.gestuet.geld;
    let s = stellePersonalEin(basis, KUNDSCHAFTERIN_ID);
    expect(s.gestuet.geld).toBe(geldVorher - kandidat.handgeld);
    expect(kundschafterStufe(s)).toBe(1);

    // Gehalt läuft je Woche weiter
    const rWoche = beendeWoche(s);
    expect(rWoche.bericht.finanzen.personal).toBe(STALLBURSCHE.gehalt + kandidat.gehalt);

    // Fortbildung hebt Merle auf Stufe 2 (Gehalt bleibt unverändert)
    s = schickeAufFortbildung(rWoche.stand, KUNDSCHAFTERIN_ID);
    expect(kundschafterStufe(s)).toBe(0);
    s = wochen(s, FORTBILDUNG.kundschafter.wochen);
    const merle = s.personal.find((p) => p.id === KUNDSCHAFTERIN_ID)!;
    expect(merle.stufe).toBe(2);
    expect(merle.gehalt).toBe(kandidat.gehalt);
    expect(kundschafterStufe(s)).toBe(2);

    // Ohne laufende Expedition darf Merle entlassen werden
    expect(pruefeEntlassen(s, KUNDSCHAFTERIN_ID)).toBeNull();
    s = entlassePersonal(s, KUNDSCHAFTERIN_ID);
    expect(kundschafterStufe(s)).toBe(0);
  });

  it('Wissenschaftler-Dauerboni (ADR 0037): Talentspäher, Tierärztin, Farbkundler und Anatomin wirken spürbar', () => {
    const basis = reich(neuesSpiel(61));
    const dId = Object.keys(basis.drachen)[0]!;

    // 1. Talentspäher beschleunigt das Plantraining (+10 %)
    const mitRennplan = weisePlanZu(basis, 'plan-rennen', [dId]);
    const ohneSpaeher = beendeWoche(mitRennplan).stand.drachen[dId]!.entwicklung.geschwindigkeit;
    const mitSpaeher = beendeWoche(stellePersonalEin(mitRennplan, 'talentspaeher-rudi')).stand.drachen[dId]!.entwicklung.geschwindigkeit;
    expect(mitSpaeher).toBeGreaterThan(ohneSpaeher);

    // 2. Tierärztin beschleunigt die Erholung in Ruhewochen (+25 %)
    const muede = aendereDrache(basis, dId, { erschoepfung: 0.5 });
    const ohneAerztin = beendeWoche(muede).stand.drachen[dId]!.erschoepfung;
    const mitAerztin = beendeWoche(stellePersonalEin(muede, 'tieraerztin-hella')).stand.drachen[dId]!.erschoepfung;
    expect(mitAerztin).toBeLessThan(ohneAerztin);

    // 3. Farbkundler hebt wöchentlich Glanz und Präsentation
    const schlicht = aendereDrache(basis, dId, { glanz: 0.4, praesentation: 0.2 });
    const ohneFarbe = beendeWoche(schlicht).stand.drachen[dId]!;
    const mitFarbe = beendeWoche(stellePersonalEin(schlicht, 'farbkundler-lorenz')).stand.drachen[dId]!;
    expect(mitFarbe.glanz).toBeGreaterThan(ohneFarbe.glanz);
    expect(mitFarbe.praesentation).toBeGreaterThan(ohneFarbe.praesentation);

    // 4. Anatomin hebt Ei-Vitalität und halbiert jugendliche Mangelverluste
    const pHunger = legePlanAn(basis, { name: 'Karg', futter: { hammel: 0, fisch: 0, kohle: 0, erz: 0, beeren: 0 }, training: null });
    const jung = fuegeTierHinzu(pHunger.stand, { art: 'funkendrache', geschlecht: 'weiblich', alter: 1 });
    const hungrig = weisePlanZu(jung.stand, pHunger.planId, [jung.id]);
    const verlustOhne = 1 - beendeWoche(hungrig).stand.drachen[jung.id]!.endgroesse;
    const verlustMit = 1 - beendeWoche(stellePersonalEin(hungrig, 'anatomin-verena')).stand.drachen[jung.id]!.endgroesse;
    expect(verlustOhne).toBeGreaterThan(0);
    expect(verlustMit).toBeCloseTo(verlustOhne * WISSENSCHAFTLER_BONUS.anatominMangelFaktor, 3);

    let paar = fuegeTierHinzu(basis, { art: 'funkendrache', geschlecht: 'weiblich', alter: 40 });
    const vater = fuegeTierHinzu(paar.stand, { art: 'funkendrache', geschlecht: 'maennlich', alter: 40 });
    const zuchtBasis = { ...vater.stand, zufall: { seed: 77, zaehler: 0 } };
    const eiVitalitaet = (t: typeof zuchtBasis) => {
      let s = t;
      for (let i = 0; i < 30; i++) {
        const r = verpaareDrachen(aendereDrache(s, paar.id, { letzteVerpaarung: null, letztesGelege: null }), paar.id, vater.id);
        if (r.ergebnis.erfolg) return r.ergebnis.eier[0]!.vitalitaet;
        s = r.stand;
      }
      throw new Error('kein Gelege');
    };
    const vitOhne = eiVitalitaet(zuchtBasis);
    const vitMit = eiVitalitaet(stellePersonalEin(zuchtBasis, 'anatomin-verena'));
    expect(vitMit).toBeCloseTo(Math.min(0.99, vitOhne + WISSENSCHAFTLER_BONUS.anatominEiVitalitaet), 3);
  });
});
