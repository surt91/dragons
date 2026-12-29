/**
 * Ladebildschirm (DOM, ohne Svelte – er steht schon in index.html, bevor die App da ist): Fortschritt zeigen, Fehler
 * mit „Erneut versuchen“ und „Trotzdem spielen“ melden und am Ende ausblenden. Aussehen: stil/ladebildschirm.css.
 *
 * Kein Aufblitzen: Das Stilblatt blendet ihn erst nach einer Verzögerung ein (Verzögerung und Dauer liest
 * `beendeLadebildschirm` dort ab). Am Ende verschwindet er sofort, blendet aus dem Einblenden heraus gleich wieder
 * aus oder bleibt, war er ganz da, eine Mindestdauer stehen und blendet weich aus.
 */

/** So lange bleibt ein einmal erschienener Ladebildschirm mindestens stehen. */
const MINDEST_SICHTBAR_MS = 700;

/** Zustandszeile; dieselbe steht als Anfang in index.html. */
const ZEILE = 'Die Bühne wird aufgebaut';

const element = (): HTMLElement | null => document.getElementById('ladebildschirm');

function prozent(anteil: number): number {
  return Math.max(0, Math.min(100, Math.floor(anteil * 100)));
}

export function zeigeFortschritt(anteil: number): void {
  const e = element();
  if (!e) return;
  const p = prozent(anteil);
  e.querySelector<HTMLElement>('.ladebildschirm-streifen')?.style.setProperty('--fortschritt', String(p / 100));
  const balken = e.querySelector('[role="progressbar"]');
  balken?.setAttribute('aria-valuenow', String(p));
  balken?.setAttribute('aria-valuetext', `${p} Prozent`);
  const text = e.querySelector('.ladebildschirm-text');
  if (text) text.textContent = `${ZEILE} – ${p} %`;
}

/** Antwort des Spielers auf einen Ladefehler. „Trotzdem“ hilft unterwegs: Es fehlen dann nur Bilder (ADR 0069). */
export type Fehlerwahl = 'nochmal' | 'trotzdem';

/** Zeigt die Fehlermeldung; jeder Knopf (`data-wahl`) blendet sie wieder aus und meldet die Wahl. */
export function zeigeFehler(gewaehlt: (wahl: Fehlerwahl) => void): void {
  const fehler = element()?.querySelector<HTMLElement>('.ladebildschirm-fehler');
  if (!fehler) return;
  // Ein Fehler soll sofort sichtbar sein, auch vor dem Ende der Verzögerung
  for (const a of element()?.getAnimations() ?? []) a.finish();
  fehler.hidden = false;
  element()?.classList.add('gestoert');
  for (const wahl of ['trotzdem', 'nochmal'] as const) {
    const knopf = fehler.querySelector<HTMLButtonElement>(`[data-wahl="${wahl}"]`);
    if (!knopf) continue;
    knopf.focus();
    knopf.onclick = () => {
      fehler.hidden = true;
      element()?.classList.remove('gestoert');
      gewaehlt(wahl);
    };
  }
}

/** Wie weit der Ladebildschirm erschienen ist: Zeit seit Beginn des Einblendens und dessen Dauer (0: noch gar nicht). */
function erschienen(e: HTMLElement): { seit: number; einblenden: number } {
  const a = e.getAnimations().find((x) => (x as CSSAnimation).animationName === 'ladebildschirm-erscheinen');
  if (!a) return { seit: e.style.opacity === '0' ? 0 : MINDEST_SICHTBAR_MS, einblenden: 0 };
  const t = a.effect?.getTiming();
  return { seit: Math.max(0, Number(a.currentTime ?? 0) - Number(t?.delay ?? 0)), einblenden: Number(t?.duration ?? 0) };
}

const warte = (ms: number): Promise<void> => new Promise((ok) => setTimeout(ok, ms));

/**
 * Entfernt den Ladebildschirm: sofort, wenn er noch nicht erschienen war; war er erst im Einblenden, blendet er
 * gleich wieder aus; sonst bleibt er die Mindestdauer stehen und blendet weich aus.
 */
export async function beendeLadebildschirm(): Promise<void> {
  const e = element();
  if (!e) return;
  const { seit, einblenden } = erschienen(e);
  if (seit > 0 && seit < einblenden) {
    const deckkraft = getComputedStyle(e).opacity;
    for (const a of e.getAnimations()) a.cancel();
    e.style.opacity = deckkraft;
    e.style.transition = `opacity ${seit}ms ease-in`;
    void e.offsetWidth;
    e.style.opacity = '0';
    await warte(seit + 50);
  } else if (seit > 0) {
    await warte(Math.max(0, MINDEST_SICHTBAR_MS - seit));
    e.classList.add('ausblenden');
    await new Promise<void>((ok) => {
      e.addEventListener('animationend', () => ok(), { once: true });
      setTimeout(ok, 1000);
    });
  }
  e.remove();
}
