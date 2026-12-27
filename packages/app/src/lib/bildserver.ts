/**
 * Anbindung des optionalen lokalen Bildservers (ComfyUI) für das Atelier der Malerin (Kern-1.0, kuenstler.md).
 *
 * Konfiguration und gemalte Drachenporträts liegen bewusst außerhalb des Spielstands (localStorage), sodass jeder
 * Spielstand auch ohne Bildserver vollständig gültig bleibt.
 */
import type { Aussehen } from '@drachen/kern';
import {
  baueQwenWorkflow, fuehreComfyWorkflowAus, pruefeQwenFaehigkeit, serverBasisUrl, serverHeader,
} from './comfyui.ts';
import { offenerPlatz } from './offener-platz.ts';
import { platzSchluessel } from './platz-schluessel.ts';

const KONFIG_SCHLUESSEL = 'drachen:bildserver-v1';
/** Porträts gehören zum Gestüt (ADR 0050), der Bildserver nicht. */
const portraetSchluessel = (): string => platzSchluessel('portraets', offenerPlatz());

export interface BildserverKonfig {
  readonly adresse: string;
  readonly kopfzeile?: string;
}

export interface PruefErgebnis {
  readonly ok: boolean;
  readonly meldung: string;
}

function speicher(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function ladeBildserver(): BildserverKonfig | null {
  const raw = speicher()?.getItem(KONFIG_SCHLUESSEL);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<BildserverKonfig>;
    if (typeof parsed.adresse === 'string' && parsed.adresse.trim().length > 0) {
      return { adresse: serverBasisUrl(parsed.adresse), ...(parsed.kopfzeile ? { kopfzeile: parsed.kopfzeile } : {}) };
    }
  } catch {
    return null;
  }
  return null;
}

export function speichereBildserver(konfig: BildserverKonfig | null): void {
  const s = speicher();
  if (!s) return;
  if (!konfig || !konfig.adresse.trim()) {
    s.removeItem(KONFIG_SCHLUESSEL);
    return;
  }
  const sauber: BildserverKonfig = {
    adresse: serverBasisUrl(konfig.adresse),
    ...(konfig.kopfzeile?.trim() ? { kopfzeile: konfig.kopfzeile.trim() } : {}),
  };
  s.setItem(KONFIG_SCHLUESSEL, JSON.stringify(sauber));
}

export function ladePortraets(): Record<string, string> {
  return lesePortraets(speicher()?.getItem(portraetSchluessel()));
}

/** Porträts aus dem Rohtext im Browserspeicher; Unbrauchbares fällt weg. */
export function lesePortraets(raw: string | null | undefined): Record<string, string> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const ergebnis: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string' && v.startsWith('data:image/')) ergebnis[k] = v;
    }
    return ergebnis;
  } catch {
    return {};
  }
}

function speicherePortraet(drachenId: string, dataUrl: string): void {
  const s = speicher();
  if (!s) return;
  const alle = ladePortraets();
  alle[drachenId] = dataUrl;
  try {
    s.setItem(portraetSchluessel(), JSON.stringify(alle));
  } catch {
    // Speicher voll: still ignorieren, Original-Renderer bleibt verfügbar
  }
}

export function entfernePortraet(drachenId: string): void {
  const s = speicher();
  if (!s) return;
  const alle = ladePortraets();
  delete alle[drachenId];
  s.setItem(portraetSchluessel(), JSON.stringify(alle));
}

/** Ersetzt alle lokal gespeicherten Drachen-Porträts (z. B. beim Import eines Spielstand-Pakets). Liefert `false`, wenn der Speicher voll ist. */
export function ersetzePortraets(portraets: Readonly<Record<string, string>>): boolean {
  const s = speicher();
  if (!s) return true;
  const sauber: Record<string, string> = {};
  for (const [k, v] of Object.entries(portraets)) {
    if (typeof v === 'string' && v.startsWith('data:image/')) sauber[k] = v;
  }
  try {
    if (Object.keys(sauber).length === 0) s.removeItem(portraetSchluessel());
    else s.setItem(portraetSchluessel(), JSON.stringify(sauber));
    return true;
  } catch {
    // Die alten gehören zu anderen Drachen
    s.removeItem(portraetSchluessel());
    return false;
  }
}

/** Prüft die Erreichbarkeit eines ComfyUI-Servers (`GET /system_stats`) und die Qwen-Image-2.1-Fähigkeit. */
export async function pruefeBildserver(konfig: BildserverKonfig): Promise<PruefErgebnis> {
  const url = serverBasisUrl(konfig.adresse);
  if (!url) return { ok: false, meldung: 'Bitte eine Server-Adresse angeben (z. B. http://localhost:8188).' };
  try {
    const antwort = await fetch(`${url}/system_stats`, { headers: serverHeader(konfig) });
    if (!antwort.ok) return { ok: false, meldung: `Server antwortet mit Status ${antwort.status}.` };
    const qwen = await pruefeQwenFaehigkeit(konfig);
    return {
      ok: true,
      meldung: qwen.ok
        ? 'Bildserver erreichbar – die Malerin öffnet ihr Atelier (Qwen-Image 2.1 bereit).'
        : `Bildserver erreichbar, aber ${qwen.hinweis}`,
    };
  } catch (err) {
    const text = err instanceof Error ? err.message : String(err);
    return { ok: false, meldung: `Bildserver nicht erreichbar (${text}). Läuft ComfyUI mit --enable-cors-header?` };
  }
}

/** Baut eine ruhige, genetreue Porträt-Beschreibung im Feder-und-Aquarell-Stil des Spiels. */
export function bauePortraetPrompt(name: string, art: string, aussehen: Aussehen): string {
  const hslText = (c: Aussehen['farbe']) => `hsl(${Math.round(c.h)}, ${Math.round(c.s * 100)}%, ${Math.round(c.l * 100)}%)`;
  const teile: string[] = [
    'A naturalist head-and-neck portrait of a dragon in warm brown ink pen drawing and transparent watercolour washes on cream paper, bright and airy, no frame, no text.',
    `Species: ${art} (named ${name}).`,
    `Scale colour: ${hslText(aussehen.farbe)}, belly: ${hslText(aussehen.bauch)}.`,
  ];
  if (aussehen.muster.kontrast > 0.15) teile.push(`Pattern: ${aussehen.muster.typ}.`);
  if (aussehen.hornTyp) teile.push(`Horns: ${aussehen.hornTyp}.`);
  if (aussehen.kamm && aussehen.kamm > 0) teile.push('Visible head crest.');
  if (aussehen.schillern > 0.1) teile.push('Subtle pearlescent iridescent sheen.');
  return teile.join(' ');
}

/** Maße gemalter Porträts. */
const PORTRAET = { breite: 768, hoehe: 896 } as const;
export const PORTRAET_VERHAELTNIS = PORTRAET.breite / PORTRAET.hoehe;

/** Erzeugt ein Drachen-Porträt über den konfigurierten ComfyUI-Server (Qwen-Image 2.1 Turbo). */
export async function maleDrachenPortraet(konfig: BildserverKonfig, drachenId: string, prompt: string): Promise<string> {
  const seed = Math.floor(Date.now() % 1_000_000);
  const workflow = baueQwenWorkflow({ prompt, ...PORTRAET, seed, turbo: true, praefix: `drachen-portraet-${drachenId}` });
  const blob = await fuehreComfyWorkflowAus(konfig, workflow, `drachen-atelier-${drachenId}`);
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Bild konnte nicht gelesen werden.'));
    reader.readAsDataURL(blob);
  });
  speicherePortraet(drachenId, dataUrl);
  return dataUrl;
}
