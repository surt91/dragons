/** Kleine Hilfen für Fenster-Inhalte (rein). */
import {
  COACH, FACHGEBIETE, GERAETE, type Personal, type PersonalKandidat, SPANNE_JE_STUFE,
} from '@drachen/kern';
import { formatP } from '../lib/format.ts';
import { gibtBild } from '../raeume/bilder.ts';
import { WISSENSCHAFTLER_BILD } from '../raeume/labor.ts';

type PersonArt = Pick<PersonalKandidat, 'rolle' | 'disziplin' | 'fach' | 'stufe'>;

/** Bild für das Porträt: gemaltes Porträt (`portraets/<id>`), sonst Ausschnitt der Figur, sonst keines (Platzhalter). */
export function personBild(p: Pick<Personal, 'id' | 'fach'>): string | undefined {
  if (gibtBild(`portraets/${p.id}`)) return `portraets/${p.id}`;
  if (p.fach) return WISSENSCHAFTLER_BILD[p.fach].bild;
  return gibtBild(`figuren/${p.id}`) ? `figuren/${p.id}` : undefined;
}

export function rolleText(p: PersonArt): string {
  if (p.rolle === 'coach') return p.disziplin === 'alle' ? 'Stallbursche und Coach für alles' : p.disziplin === 'rennen' ? 'Coach für Rennen' : 'Coach für die Schau';
  return p.fach ? FACHGEBIETE[p.fach].name : 'Wissenschaft';
}

export function wirkungText(p: PersonArt): string {
  if (p.rolle === 'coach') {
    const fuer = p.disziplin === 'alle' ? 'alle Disziplinen' : p.disziplin === 'rennen' ? 'Rennen' : 'Schauen';
    return `Übernimmt Starts für ${fuer} mit p ≈ ${formatP(COACH.pBasis + COACH.pJeSkill * p.stufe)} (Skill ${p.stufe}) und trainiert nach Plan.`;
  }
  const fach = p.fach ? FACHGEBIETE[p.fach] : undefined;
  if (!fach) return '';
  const geraet = GERAETE[fach.deckt].name;
  const genau = p.stufe >= 3 ? 'exakt wie das Gerät' : `als Spanne (Breite ${SPANNE_JE_STUFE[p.stufe]?.attribut ?? '?'} Punkte bei Werten)`;
  return `Zeigt, was der ${geraet} zeigt – ${genau}.`;
}

export function stufeText(p: Pick<PersonalKandidat, 'rolle' | 'stufe'>): string {
  return p.rolle === 'coach' ? `Skill ${p.stufe} von 10` : `Stufe ${p.stufe} von 3 (${['', 'Anfänger', 'Geselle', 'Experte'][p.stufe] ?? ''})`;
}

/**
 * Absätze und Aufzählungen eines Brieftexts (Absätze durch Leerzeilen, Aufzählungen mit „– “). Einfache Zeilenumbrüche
 * in einem Absatz bleiben als `zeilen` erhalten – z. B. der Briefschluss („Herzliche Grüße aus Heiligenbronn“, darunter
 * der Name).
 */
export function briefAbsaetze(text: string): ({ art: 'absatz'; text: string; zeilen: string[] } | { art: 'liste'; kopf: string | null; punkte: string[] })[] {
  return text.split(/\n\s*\n/).map((block) => {
    const zeilen = block.split('\n');
    const punkte = zeilen.filter((z) => z.startsWith('– ')).map((z) => z.slice(2));
    if (punkte.length === 0) return { art: 'absatz' as const, text: block, zeilen };
    const kopf = zeilen.filter((z) => !z.startsWith('– ')).join(' ').trim();
    return { art: 'liste' as const, kopf: kopf || null, punkte };
  });
}
