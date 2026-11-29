import { describe, expect, it } from 'vitest';
import {
  DEKO_RAEUME, KOSTEN, baueAus, beauftrageUmdekorieren, dekoRaumStufe, deserialisiere, erstatteUmdekorieren,
  istUmdekorierenKostenlosNachAusbau, neuesSpiel, pruefeUmdekorieren, serialisiere, umdekorierPreis,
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

  it('bucht Gebühr ab, ermöglicht kostenloses Neumalen nach Gebäude-Ausbau und erstattet bei Fehlschlag', () => {
    const s0 = reich(neuesSpiel(12));
    expect(umdekorierPreis(s0, 'stall')).toBe(KOSTEN.umdekorieren);
    expect(istUmdekorierenKostenlosNachAusbau(s0, 'stall')).toBe(false);

    // 1. Auftrag auf Stufe 1 kostet Gold
    const r1 = beauftrageUmdekorieren(s0, 'stall', 'Bergbauernhütte mit Blumenkästen');
    expect(r1.bezahlt).toBe(KOSTEN.umdekorieren);
    expect(r1.vorher).toBeNull();
    expect(r1.stand.gestuet.geld).toBe(s0.gestuet.geld - KOSTEN.umdekorieren);
    expect(r1.stand.atelier?.deko.stall).toEqual({ stufe: 1, beschreibung: 'Bergbauernhütte mit Blumenkästen' });

    // Erneutes Umdekorieren derselben Stufe kostet wieder Gold
    expect(istUmdekorierenKostenlosNachAusbau(r1.stand, 'stall')).toBe(false);
    expect(umdekorierPreis(r1.stand, 'stall')).toBe(KOSTEN.umdekorieren);

    // Nach Ausbau des Stalls auf Stufe 2 ist das Neumalen kostenlos (im Ausbaupreis enthalten)
    const ausgebaut = baueAus(r1.stand, 'stall');
    expect(dekoRaumStufe(ausgebaut, 'stall')).toBe(2);
    expect(istUmdekorierenKostenlosNachAusbau(ausgebaut, 'stall')).toBe(true);
    expect(umdekorierPreis(ausgebaut, 'stall')).toBe(0);

    const r2 = beauftrageUmdekorieren(ausgebaut, 'stall', 'Bergbauernhütte mit Blumenkästen');
    expect(r2.bezahlt).toBe(0);
    expect(r2.stand.gestuet.geld).toBe(ausgebaut.gestuet.geld);
    expect(r2.stand.atelier?.deko.stall?.stufe).toBe(2);
    expect(istUmdekorierenKostenlosNachAusbau(r2.stand, 'stall')).toBe(false);

    // Erstattung bei Fehlschlag stellt Gold und Vorzustand wieder her
    const erstattet = erstatteUmdekorieren(r1.stand, 'stall', r1.bezahlt, r1.vorher);
    expect(erstattet.gestuet.geld).toBe(s0.gestuet.geld);
    expect(erstattet.atelier?.deko.stall).toBeUndefined();

    // Speichern und Laden bewahrt den Atelier-Stand ohne Versionssprung
    const geladen = deserialisiere(serialisiere(r2.stand));
    expect(geladen.atelier?.deko.stall).toEqual({ stufe: 2, beschreibung: 'Bergbauernhütte mit Blumenkästen' });
  });

  it('kennt alle sieben begehbaren Haupträume', () => {
    expect(DEKO_RAEUME).toEqual(['kontor', 'stall', 'bruthaus', 'labor', 'box', 'trainingsplatz', 'trophaeenzimmer']);
  });
});
