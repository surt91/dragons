import { describe, expect, it } from 'vitest';
import {
  AUFTRAG_REGELN, DECKANFRAGE_REGELN, MARKT, auftraegeVon, auftragInfo, auftragLohnText, auftragWuenscheText,
  aktiveDeckanfragen, aktiveLieferauftraege, angenommeneLieferauftraege, ausflugsziele, abwesenheitsGrund,
  beendeWoche, berechneDeckgebuehr, besitztFundstueck, deckanfrageInfo, deckkatalog, deckrechteVon, erfuelltAuftrag,
  gebeAuftragAuf, haltInfo, istUnterwegs, lehneAuftragAb, lehneDeckanfrageAb, liefereAuftrag, moeglicheAuftragWuensche, nehmeAuftragAn,
  nehmeDeckanfrageAn, neuesSpiel, partnerGebuehr, pinnwand, pruefeAuftragAnnehmen, pruefeAuftragLiefern,
  pruefeDeckanfrageAnnehmen, pruefeVerpaarung, stallDrachen, unterwegs, verpaareDrachen,
  type AuftragDreingabe, type Lieferauftrag, type Spielstand,
} from '../../src/index.ts';

function spielMitAuftrag(dreingabe?: AuftragDreingabe): { stand: Spielstand; auftragId: string; briefId: string } {
  let s = neuesSpiel(42);
  const m = stallDrachen(s)[0]!;
  // Auftrag, den der erste Stalldrache sicher erfüllt (nur sein Geschlecht)
  const id = 'A1';
  const briefId = 'B0-99';
  const auftrag: Lieferauftrag = {
    id,
    briefId,
    kunde: 'Gräfin Hildegard von Falkenried',
    ort: 'Schloss Falkenried',
    drachenArt: null,
    wuensche: [{ art: 'geschlecht', wert: m.geschlecht }],
    lohn: { gold: 150, ruf: 3, ...(dreingabe ? { dreingabe } : {}) },
    gestelltWoche: s.woche,
    angebotBisWoche: s.woche + AUFTRAG_REGELN.angebotsFrist,
    fristWoche: s.woche + 20,
    status: 'offen',
  };
  s = {
    ...s,
    post: [
      ...s.post,
      {
        id: briefId, woche: s.woche, ton: 'alltag', absender: auftrag.kunde, betreff: `Lieferauftrag von ${auftrag.kunde}`,
        text: 'Testauftrag.', art: 'auftrag', gelesen: false, auftragId: id,
      },
    ],
    auftraege: { ...auftraegeVon(s), lieferauftraege: [auftrag], naechsteId: 2, letzterAuftragWoche: s.woche },
  };
  return { stand: s, auftragId: id, briefId };
}

describe('Lieferaufträge und Deckanfragen per Brief (ADR 0035)', () => {
  it('erzeugt im Wochenlauf Lieferaufträge und Deckanfragen unter Einhaltung der Grenzen', () => {
    let s = neuesSpiel(101);
    let auftraegeGesehen = 0;
    let deckanfragenGesehen = 0;
    for (let i = 0; i < 40; i++) {
      s = beendeWoche(s).stand;
      expect(aktiveLieferauftraege(s).length).toBeLessThanOrEqual(AUFTRAG_REGELN.maxAktiv);
      expect(aktiveDeckanfragen(s).filter((d) => d.status === 'offen').length).toBeLessThanOrEqual(DECKANFRAGE_REGELN.maxOffen);
      auftraegeGesehen = Math.max(auftraegeGesehen, auftraegeVon(s).lieferauftraege.length);
      deckanfragenGesehen = Math.max(deckanfragenGesehen, auftraegeVon(s).deckanfragen.length);
    }
    expect(auftraegeGesehen).toBeGreaterThan(0);
    expect(deckanfragenGesehen).toBeGreaterThan(0);
  });

  it('Ruf aus Lieferaufträgen und Deckdiensten bleibt unter dem Deckel für Zucht und Handel', () => {
    const { stand, auftragId } = spielMitAuftrag();
    const bei = (ruf: number) => nehmeAuftragAn({ ...stand, gestuet: { ...stand.gestuet, ruf } }, auftragId);
    const id = stallDrachen(stand)[0]!.id;
    expect(liefereAuftrag(bei(10), auftragId, id).stand.gestuet.ruf).toBe(13);
    // Ohne Podest reicht er nur bis zum Deckel der Dorfliga
    const knapp = liefereAuftrag(bei(24), auftragId, id);
    expect(knapp.stand.gestuet.ruf).toBe(25);
    expect(knapp.meldung).toContain('+1 Ruf');
    const voll = liefereAuftrag(bei(40), auftragId, id);
    expect(voll.stand.gestuet.ruf).toBe(40);
    expect(voll.meldung).not.toContain('Ruf');
    expect(auftragInfo(bei(40), auftragId)!.lohnText).toBe('150 Gold');

    let s = neuesSpiel(5);
    const m = stallDrachen(s).find((d) => d.geschlecht === 'maennlich')!;
    const zurueck = (ruf: number): number => {
      s = {
        ...s, gestuet: { ...s.gestuet, ruf },
        auftraege: { ...auftraegeVon(s), deckanfragen: [{ id: 'Q1', briefId: 'B0-98', anfrager: 'Testzüchter', gestuet: 'Testhof', drachenId: m.id, gebuehr: 50, gestelltWoche: 0, angebotBisWoche: 2, status: 'unterwegs', zurueckWoche: s.woche }] },
      };
      return beendeWoche(s).stand.gestuet.ruf - ruf;
    };
    expect(zurueck(10)).toBe(DECKANFRAGE_REGELN.ruf);
    expect(zurueck(40)).toBe(0);
  });

  it('Lieferauftrag annehmen, an der Pinnwand sehen, aufgeben und ablehnen', () => {
    const { stand, auftragId } = spielMitAuftrag();
    expect(pruefeAuftragAnnehmen(stand, auftragId)).toBeNull();
    expect(angenommeneLieferauftraege(stand)).toHaveLength(0);

    const angenommen = nehmeAuftragAn(stand, auftragId);
    expect(angenommeneLieferauftraege(angenommen)).toHaveLength(1);
    const pw = pinnwand(angenommen);
    const eintrag = pw.eintraege.find((e) => e.art === 'auftrag');
    expect(eintrag).toBeDefined();
    expect(eintrag?.titel).toContain('Gräfin Hildegard');

    const aufgegeben = gebeAuftragAuf(angenommen, auftragId);
    expect(angenommeneLieferauftraege(aufgegeben)).toHaveLength(0);
    expect(pinnwand(aufgegeben).eintraege.some((e) => e.art === 'auftrag')).toBe(false);

    const abgelehnt = lehneAuftragAb(stand, auftragId);
    expect(auftragInfo(abgelehnt, auftragId)?.auftrag.status).toBe('abgelehnt');
  });

  it('Halt zum Auftragsbrief bleibt offen, bis das Angebot beantwortet ist', () => {
    const { stand, auftragId, briefId } = spielMitAuftrag();
    const halt = { art: 'brief' as const, text: 'Lieferauftrag.', schluessel: `brief:${briefId}`, ort: 'post' as const, entscheidung: true, dringend: false, briefId };
    const mitHalt: Spielstand = { ...stand, zeit: { ...stand.zeit, halte: [halt] } };
    expect(haltInfo(mitHalt).halte[0]!.erledigt).toBe(false);
    expect(haltInfo(nehmeAuftragAn(mitHalt, auftragId)).halte[0]!.erledigt).toBe(true);
    expect(haltInfo(lehneAuftragAb(mitHalt, auftragId)).halte[0]!.erledigt).toBe(true);
  });

  it('Lieferauftrag erfüllen zahlt Gold, Ruf und Andenken aus und übergibt den Drachen', () => {
    const { stand, auftragId } = spielMitAuftrag({ art: 'andenken', fundstueck: 'porzellandrache' });
    const s1 = nehmeAuftragAn(stand, auftragId);
    const drache = stallDrachen(s1)[0]!;
    expect(erfuelltAuftrag(drache, s1.woche, auftragInfo(s1, auftragId)!.auftrag)).toBe(true);
    expect(pruefeAuftragLiefern(s1, auftragId, drache.id)).toBeNull();

    const geldVorher = s1.gestuet.geld;
    const rufVorher = s1.gestuet.ruf;
    const { stand: s2, meldung } = liefereAuftrag(s1, auftragId, drache.id);

    expect(meldung).toContain(drache.rufname);
    expect(s2.drachen[drache.id]?.status).toBe('verkauft');
    expect(s2.gestuet.geld).toBe(geldVorher + 150);
    expect(s2.gestuet.ruf).toBe(rufVorher + 3);
    expect(besitztFundstueck(s2, 'porzellandrache')).toBe(true);
    expect(auftragInfo(s2, auftragId)?.auftrag.status).toBe('erfuellt');
  });

  it('Dreingaben: seltenes Ei, Gegenstand und freies Deckrecht im Deckkatalog', () => {
    // Ei
    const e1 = spielMitAuftrag({ art: 'ei', spielArt: 'glutdrache' });
    const e2 = liefereAuftrag(nehmeAuftragAn(e1.stand, e1.auftragId), e1.auftragId, stallDrachen(e1.stand)[0]!.id).stand;
    expect(Object.keys(e2.eier).length).toBe(Object.keys(e1.stand.eier).length + 1);

    // Gegenstand
    const g1 = spielMitAuftrag({ art: 'gegenstand', gegenstand: 'seil' });
    const g2 = liefereAuftrag(nehmeAuftragAn(g1.stand, g1.auftragId), g1.auftragId, stallDrachen(g1.stand)[0]!.id).stand;
    expect(g2.ausfluege.gegenstaende).toContain('seil');

    // Freies Deckrecht
    const d1 = spielMitAuftrag({ art: 'deckrecht' });
    const drache = stallDrachen(d1.stand).find((x) => x.geschlecht === 'maennlich') ?? stallDrachen(d1.stand)[0]!;
    // Passenden Auftrag für das Männchen bauen, damit das Weibchen im Stall bleibt
    const weibchen = stallDrachen(d1.stand).find((x) => x.geschlecht === 'weiblich')!;
    const sDeckBase: Spielstand = {
      ...d1.stand,
      auftraege: {
        ...auftraegeVon(d1.stand),
        lieferauftraege: [{
          ...auftraegeVon(d1.stand).lieferauftraege[0]!,
          wuensche: [{ art: 'geschlecht', wert: drache.geschlecht }],
        }],
      },
    };
    const d2 = liefereAuftrag(nehmeAuftragAn(sDeckBase, d1.auftragId), d1.auftragId, drache.id).stand;
    expect(deckrechteVon(d2)).toBe(1);

    const ruede = deckkatalog(d2)[0]!;
    expect(partnerGebuehr(d2, ruede.id)).toBe(0);
    // Wenn das Weibchen verpaart wird und ein Gelege entsteht, wird das Deckrecht verbraucht
    if (pruefeVerpaarung(d2, weibchen.id, ruede.id) === null) {
      let sTest = d2;
      for (let seed = 1; seed <= 20; seed++) {
        const res = verpaareDrachen({ ...sTest, zufall: { ...sTest.zufall, zaehler: seed * 10 } }, weibchen.id, ruede.id);
        if (res.ergebnis.erfolg) {
          expect(res.ergebnis.gebuehr).toBe(0);
          expect(deckrechteVon(res.stand)).toBe(0);
          break;
        }
      }
    }
  });

  it('Deckanfrage annehmen macht das Männchen eine Woche abwesend und bringt Gebühr sowie Ruf bei Rückkehr', () => {
    let s = neuesSpiel(77);
    const maennchen = stallDrachen(s).find((d) => d.geschlecht === 'maennlich')!;
    const id = 'DK1';
    const briefId = 'B0-88';
    s = {
      ...s,
      post: [
        ...s.post,
        {
          id: briefId, woche: s.woche, ton: 'alltag', absender: 'Züchterin Alma (Gestüt Birkengrund)',
          betreff: `Deckanfrage für ${maennchen.rufname}`, text: 'Dürften wir ihn ausleihen?',
          art: 'deckanfrage', gelesen: false, drachenId: maennchen.id, deckanfrageId: id,
        },
      ],
      auftraege: {
        ...auftraegeVon(s),
        deckanfragen: [{
          id, briefId, anfrager: 'Züchterin Alma', gestuet: 'Gestüt Birkengrund',
          drachenId: maennchen.id, gebuehr: 110, gestelltWoche: s.woche,
          angebotBisWoche: s.woche + 3, status: 'offen',
        }],
        naechsteId: 2,
      },
    };

    expect(pruefeDeckanfrageAnnehmen(s, id)).toBeNull();
    const geldVorher = s.gestuet.geld;
    const rufVorher = s.gestuet.ruf;
    const sWeg = nehmeDeckanfrageAn(s, id);

    expect(sWeg.gestuet.geld).toBe(geldVorher + 110);
    expect(istUnterwegs(sWeg, maennchen.id)).toBe(true);
    expect(abwesenheitsGrund(sWeg, maennchen.id)).toContain('Gestüt Birkengrund');
    expect(unterwegs(sWeg).some((u) => u.art === 'deckdienst' && u.drachenId === maennchen.id)).toBe(true);
    expect(pinnwand(sWeg).eintraege.some((e) => e.art === 'unterwegs' && e.titel.includes(maennchen.rufname))).toBe(true);

    // Nach 1 Woche zurück
    const nachWoche = beendeWoche(sWeg);
    expect(istUnterwegs(nachWoche.stand, maennchen.id)).toBe(false);
    expect(abwesenheitsGrund(nachWoche.stand, maennchen.id)).toBeNull();
    expect(deckanfrageInfo(nachWoche.stand, id)?.anfrage.status).toBe('erfuellt');
    expect(nachWoche.stand.gestuet.ruf).toBeGreaterThanOrEqual(rufVorher + DECKANFRAGE_REGELN.ruf);
    expect(nachWoche.bericht.ereignisse.some((e) => e.art === 'deckdienst')).toBe(true);

    // Ablehnen geht auf offenem Stand
    const abgelehnt = lehneDeckanfrageAb(s, id);
    expect(deckanfrageInfo(abgelehnt, id)?.anfrage.status).toBe('abgelehnt');
  });

  it('Textfunktionen liefern lesbare Wunsch- und Lohntexte', () => {
    const a = spielMitAuftrag({ art: 'deckrecht' }).stand.auftraege!.lieferauftraege[0]!;
    expect(auftragWuenscheText(a).length).toBeGreaterThan(3);
    expect(auftragLohnText(a.lohn)).toContain('150 Gold');
    expect(auftragLohnText(a.lohn)).toContain('+3 Ruf');
    expect(auftragLohnText(a.lohn)).toContain('Deckrecht');
  });

  it('Deckgebühr rechnet den Gütebonus ohne doppeltes /100 ein (ADR 0037)', () => {
    const s = neuesSpiel(55);
    const ruede = stallDrachen(s).find((d) => d.geschlecht === 'maennlich')!;
    const gebuehr = berechneDeckgebuehr(ruede, s.woche);
    expect(gebuehr).toBeGreaterThan(DECKANFRAGE_REGELN.gebuehrBasis);
    expect(gebuehr).toBeLessThanOrEqual(DECKANFRAGE_REGELN.gebuehrBasis + DECKANFRAGE_REGELN.gebuehrGueteMax);
  });

  it('Lieferaufträge filtern Merkmalswünsche gegen artFrequenzen und zahlen fair über Grundwert (ADR 0037)', () => {
    // Keine unmöglichen Kombinationen je Art
    expect(moeglicheAuftragWuensche('glutdrache', 80).hoerner).not.toContain('geweih');
    expect(moeglicheAuftragWuensche('glutdrache', 80).ruecken).not.toContain('maehne');
    expect(moeglicheAuftragWuensche('funkendrache', 80).ruecken).not.toContain('platten');
    expect(moeglicheAuftragWuensche('funkendrache', 80).schwaenze).not.toContain('keule');
    expect(moeglicheAuftragWuensche('lindwurm', 80).schillern).toBe(false);

    // Über mehrere Seeds entstehen ausschließlich erfüllbare Aufträge mit fairem Goldlohn
    let geprueft = 0;
    for (const seed of [11, 22, 33, 44, 55]) {
      let s: Spielstand = { ...neuesSpiel(seed), gestuet: { ...neuesSpiel(seed).gestuet, ruf: 60 } };
      for (let i = 0; i < 45; i++) {
        s = beendeWoche(s).stand;
      }
      for (const a of auftraegeVon(s).lieferauftraege) {
        geprueft++;
        const grund = a.drachenArt !== null ? MARKT.grundwert[a.drachenArt] : AUFTRAG_REGELN.goldBasis;
        expect(a.lohn.gold).toBeGreaterThan(grund);
        if (a.drachenArt !== null) {
          const m = moeglicheAuftragWuensche(a.drachenArt, 100);
          for (const w of a.wuensche) {
            if (w.art === 'farbe') expect(m.farben).toContain(w.wert);
            if (w.art === 'muster') expect(m.muster).toContain(w.wert);
            if (w.art === 'horn') expect(m.hoerner).toContain(w.wert);
            if (w.art === 'ruecken') expect(m.ruecken).toContain(w.wert);
            if (w.art === 'schwanz') expect(m.schwaenze).toContain(w.wert);
            if (w.art === 'schillern') expect(m.schillern).toBe(true);
          }
        }
      }
    }
    expect(geprueft).toBeGreaterThan(10);
  });
});
