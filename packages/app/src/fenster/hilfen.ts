/** Kleine Hilfen für Fenster-Inhalte (rein). */
import { DISZIPLINEN, EXPEDITION, FACHGEBIETE, GERAET_LOCI, type Personal, type PersonalKandidat, type RivaleId } from '@drachen/kern';
import { disziplinListe, imDisziplin } from '../lib/disziplinen.ts';
import { gibtBild } from '../raeume/bilder.ts';
import { WISSENSCHAFTLER_BILD } from '../raeume/labor.ts';

type PersonArt = Pick<PersonalKandidat, 'rolle' | 'disziplin' | 'fach' | 'stufe'>;

/**
 * Porträt eines Züchters der Rivalen (ADR 0027): `portraets/zuechter-<rivale>`, sobald es gemalt ist; bis dahin keines
 * (das Porträt zeigt den Platzhalter „Porträt folgt“).
 */
export function zuechterBild(rivale: RivaleId): string | undefined {
  return gibtBild(`portraets/zuechter-${rivale}`) ? `portraets/zuechter-${rivale}` : undefined;
}

/** Bild für das Porträt: gemaltes Porträt (`portraets/<id>` oder `portraets/<fach>`), sonst Figur, sonst Platzhalter. */
export function personBild(p: Pick<Personal, 'id' | 'fach'>): string | undefined {
  if (gibtBild(`portraets/${p.id}`)) return `portraets/${p.id}`;
  if (p.fach && gibtBild(`portraets/${p.fach}`)) return `portraets/${p.fach}`;
  if (p.fach) return WISSENSCHAFTLER_BILD[p.fach].bild;
  return gibtBild(`figuren/${p.id}`) ? `figuren/${p.id}` : undefined;
}

export function rolleText(p: PersonArt): string {
  switch (p.rolle) {
    case 'coach': return !p.disziplin || p.disziplin === 'alle' ? 'Stallbursche und Coach für alles' : `Coach ${imDisziplin(p.disziplin)}`;
    case 'wissenschaftler': return p.fach ? FACHGEBIETE[p.fach].name : 'Wissenschaft';
    case 'kundschafter': return 'Kundschafterin';
    default: return p.rolle satisfies never;
  }
}

/** Was eine Person tut, in einem kurzen Satz (die Regel dahinter erklärt der Katalog: `coach`, `wissenschaftler`). */
export function wirkungText(p: PersonArt): string {
  switch (p.rolle) {
    case 'coach': {
      const fuer = !p.disziplin || p.disziplin === 'alle' ? `in ${disziplinListe(DISZIPLINEN)}` : imDisziplin(p.disziplin);
      return `Führt deine Starts ${fuer} und trainiert nach Plan.`;
    }
    case 'wissenschaftler': {
      const fach = p.fach ? FACHGEBIETE[p.fach] : undefined;
      if (!fach) return '';
      const genau = p.stufe >= 3 ? 'genau' : fach.deckt.some((g) => Boolean(GERAET_LOCI[g])) ? 'als Einschätzung' : 'als Spanne';
      const verb = fach.deckt.length > 1 ? 'zeigen' : 'zeigt';
      const zusatz = p.fach === 'tieraerztin' ? ' Verkürzt zudem die Schonung nach einer Blessur.' : '';
      return `Zeigt, was ${fach.geraetText} ${verb}, ${genau}.${zusatz}`;
    }
    case 'kundschafter': return 'Begleitet Drachen auf Expeditionen und hebt die Erfolgsaussicht.';
    default: return p.rolle satisfies never;
  }
}

export function stufeText(p: Pick<PersonalKandidat, 'rolle' | 'stufe'>): string {
  const rang = ['', 'Anfänger', 'Geselle', 'Experte'][p.stufe] ?? 'Stufe';
  switch (p.rolle) {
    case 'coach': return `Können ${p.stufe} von 10`;
    case 'wissenschaftler': return `${rang}, Stufe ${p.stufe} von 3`;
    case 'kundschafter': return `${rang}, Stufe ${p.stufe} von ${EXPEDITION.kundschafterHoechsteStufe}`;
    default: return p.rolle satisfies never;
  }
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
