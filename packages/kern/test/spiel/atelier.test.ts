import { describe, expect, it } from 'vitest';
import {
  DEKO_RAEUME, KOSTEN, Spielfehler, baueAus, beauftrageUmdekorieren, dekoRaumStufe, deserialisiere, erstatteUmdekorieren,
  istUmdekorierenKostenlosNachAusbau, liefereEntwuerfe, meldePortraet, neuesSpiel, pruefeUmdekorieren, serialisiere, umdekorierPreis,
} from '../../src/index.ts';
import { reich } from './hilfen.ts';

describe('Atelier: Räume umdekorieren (ADR 0010)', () => {
  it('prüft Beschreibung, Ausbaustufe (z. B. ungebautes Labor) und Gold', () => {
    const start = neuesSpiel(11);
    expect(pruefeUmdekorieren(start, 'kontor', 'ab')).toMatch(/beschreibe/i);
    // Labor startet auf Stufe 0 (noch nicht gebaut)
    expect(dekoRaumStufe(start, 'labor')).toBe(0);
    expect(pruefeUmdekorieren(start, 'labor', 'Kupfer und buntes Glas')).toMatch(/gebaut/i);
    // Zu wenig Gold
    const arm = { ...start, gestuet: { ...start.gestuet, geld: 10 } };
    expect(pruefeUmdekorieren(arm, 'kontor', 'Alte Bibliothek')).toMatch(/fehlen/i);
    // Trainingsplatz ist immer auf Stufe 1
    expect(dekoRaumStufe(start, 'trainingsplatz')).toBe(1);
    expect(pruefeUmdekorieren(start, 'trainingsplatz', 'Blühende Wiese')).toBeNull();
  });

  it('bucht die Gebühr ab, hält den Auftrag im Stand und malt nach einem Ausbau kostenlos neu', () => {
    const s0 = reich(neuesSpiel(12));
    expect(umdekorierPreis(s0, 'stall')).toBe(KOSTEN.umdekorieren);
    expect(istUmdekorierenKostenlosNachAusbau(s0, 'stall')).toBe(false);

    // 1. Auftrag auf Stufe 1 kostet Gold
    const r1 = beauftrageUmdekorieren(s0, 'stall', 'stall/a', '  Bergbauernhütte mit Blumenkästen ');
    expect(r1.gestuet.geld).toBe(s0.gestuet.geld - KOSTEN.umdekorieren);
    expect(r1.atelier.deko.stall).toEqual({ stufe: 1, beschreibung: 'Bergbauernhütte mit Blumenkästen' });
    expect(r1.atelier.auftrag).toEqual({
      raum: 'stall', ansicht: 'stall/a', beschreibung: 'Bergbauernhütte mit Blumenkästen', bezahlt: KOSTEN.umdekorieren, vorher: null,
    });
    // Der laufende Auftrag übersteht Speichern und Laden ohne Versionssprung
    expect(deserialisiere(serialisiere(r1)).atelier).toEqual(r1.atelier);
    // Höchstens ein Auftrag zur Zeit
    expect(pruefeUmdekorieren(r1, 'kontor', 'Alte Bibliothek')).toMatch(/arbeitet noch/);
    expect(() => beauftrageUmdekorieren(r1, 'kontor', 'kontor/a', 'Alte Bibliothek')).toThrow(Spielfehler);

    // Erneutes Umdekorieren derselben Stufe kostet wieder Gold
    const fertig = liefereEntwuerfe(r1, false);
    expect(fertig.atelier.auftrag).toBeUndefined();
    expect(umdekorierPreis(fertig, 'stall')).toBe(KOSTEN.umdekorieren);

    // Nach Ausbau des Stalls auf Stufe 2 ist das Neumalen kostenlos (im Ausbaupreis enthalten)
    const ausgebaut = baueAus(fertig, 'stall');
    expect(dekoRaumStufe(ausgebaut, 'stall')).toBe(2);
    expect(istUmdekorierenKostenlosNachAusbau(ausgebaut, 'stall')).toBe(true);
    expect(umdekorierPreis(ausgebaut, 'stall')).toBe(0);
    const r2 = beauftrageUmdekorieren(ausgebaut, 'stall', 'stall/b', 'Bergbauernhütte mit Blumenkästen');
    expect(r2.gestuet.geld).toBe(ausgebaut.gestuet.geld);
    expect(istUmdekorierenKostenlosNachAusbau(r2, 'stall')).toBe(false);

    // Scheitert der kostenlose Auftrag, bleibt der nächste Versuch kostenlos, und der Brief nennt kein Gold
    const zurueck = erstatteUmdekorieren(r2, true);
    expect(istUmdekorierenKostenlosNachAusbau(zurueck, 'stall')).toBe(true);
    expect(zurueck.post.at(-1)!.folgen ?? []).toEqual([]);
  });

  it('schreibt einen Brief, wenn die Entwürfe fertig sind, und keinen, wenn der Spieler danebensteht', () => {
    const s = beauftrageUmdekorieren(reich(neuesSpiel(13)), 'kontor', 'kontor/a', 'Kupfer und Glas');
    const mit = liefereEntwuerfe(s, true);
    const brief = mit.post.at(-1)!;
    expect(mit.post).toHaveLength(s.post.length + 1);
    expect(brief).toMatchObject({ art: 'atelier', absender: 'Die Malerin', gelesen: false, atelier: { art: 'entwuerfe', raum: 'kontor', ansicht: 'kontor/a' } });
    expect(brief.text).toContain('dein Kontor');
    expect(mit.atelier).toEqual({ deko: s.atelier.deko });
    expect(liefereEntwuerfe(s, false).post).toEqual(s.post);
    // Fertig ist fertig: kein zweiter Brief zu demselben Auftrag
    expect(() => liefereEntwuerfe(mit, true)).toThrow(Spielfehler);
  });

  it('erstattet Gold und Vorzustand, wenn kein Entwurf gelingt', () => {
    const s0 = reich(neuesSpiel(14));
    const s = beauftrageUmdekorieren(s0, 'stall', 'stall/a', 'Bergbauernhütte');
    const still = erstatteUmdekorieren(s, false);
    expect(still.gestuet.geld).toBe(s0.gestuet.geld);
    expect(still.atelier).toEqual({ deko: {} });
    expect(still.post).toEqual(s0.post);
    const brief = erstatteUmdekorieren(s, true).post.at(-1)!;
    expect(brief.atelier?.art).toBe('ohneEntwurf');
    expect(brief.folgen).toEqual([`${KOSTEN.umdekorieren} Gold zurück`]);
    expect(() => erstatteUmdekorieren(still, false)).toThrow(Spielfehler);
  });

  it('meldet ein fertiges Porträt per Brief mit Bezug auf den Drachen', () => {
    const s = neuesSpiel(15);
    const d = Object.values(s.drachen)[0]!;
    const brief = meldePortraet(s, d.id).post.at(-1)!;
    expect(brief).toMatchObject({ art: 'atelier', drachenId: d.id, atelier: { art: 'portraet' } });
    expect(brief.betreff).toContain(d.rufname);
    expect(() => meldePortraet(s, 'gibt-es-nicht')).toThrow(Spielfehler);
  });

  it('kennt alle sieben begehbaren Haupträume', () => {
    expect(DEKO_RAEUME).toEqual(['kontor', 'stall', 'bruthaus', 'labor', 'box', 'trainingsplatz', 'trophaeenzimmer']);
  });
});
