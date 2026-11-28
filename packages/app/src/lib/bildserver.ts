/**
 * Anbindung des optionalen lokalen Bildservers (ComfyUI) für das Atelier der Malerin (Kern-1.0, kuenstler.md).
 *
 * Konfiguration und gemalte Drachenporträts liegen bewusst außerhalb des Spielstands (localStorage), sodass jeder
 * Spielstand auch ohne Bildserver vollständig gültig bleibt.
 */
import type { Aussehen } from '@drachen/kern';

const KONFIG_SCHLUESSEL = 'drachen:bildserver-v1';
const PORTRAET_SCHLUESSEL = 'drachen:atelier-portraets-v1';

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

function basisUrl(adresse: string): string {
  return adresse.trim().replace(/\/+$/, '');
}

function headerFuer(konfig: BildserverKonfig): Record<string, string> {
  const h: Record<string, string> = {};
  const zeile = konfig.kopfzeile?.trim();
  if (zeile) {
    const idx = zeile.indexOf(':');
    if (idx > 0) h[zeile.slice(0, idx).trim()] = zeile.slice(idx + 1).trim();
  }
  return h;
}

export function ladeBildserver(): BildserverKonfig | null {
  const raw = speicher()?.getItem(KONFIG_SCHLUESSEL);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<BildserverKonfig>;
    if (typeof parsed.adresse === 'string' && parsed.adresse.trim().length > 0) {
      return { adresse: basisUrl(parsed.adresse), ...(parsed.kopfzeile ? { kopfzeile: parsed.kopfzeile } : {}) };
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
    adresse: basisUrl(konfig.adresse),
    ...(konfig.kopfzeile?.trim() ? { kopfzeile: konfig.kopfzeile.trim() } : {}),
  };
  s.setItem(KONFIG_SCHLUESSEL, JSON.stringify(sauber));
}

export function ladePortraets(): Record<string, string> {
  const raw = speicher()?.getItem(PORTRAET_SCHLUESSEL);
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

export function ladePortraet(drachenId: string): string | null {
  return ladePortraets()[drachenId] ?? null;
}

export function speicherePortraet(drachenId: string, dataUrl: string): void {
  const s = speicher();
  if (!s) return;
  const alle = ladePortraets();
  alle[drachenId] = dataUrl;
  try {
    s.setItem(PORTRAET_SCHLUESSEL, JSON.stringify(alle));
  } catch {
    // Speicher voll: still ignorieren, Original-Renderer bleibt verfügbar
  }
}

export function entfernePortraet(drachenId: string): void {
  const s = speicher();
  if (!s) return;
  const alle = ladePortraets();
  delete alle[drachenId];
  s.setItem(PORTRAET_SCHLUESSEL, JSON.stringify(alle));
}

/** Prüft die Erreichbarkeit eines ComfyUI-Servers über `GET /system_stats`. */
export async function pruefeBildserver(konfig: BildserverKonfig): Promise<PruefErgebnis> {
  const url = basisUrl(konfig.adresse);
  if (!url) return { ok: false, meldung: 'Bitte eine Server-Adresse angeben (z. B. http://localhost:8188).' };
  try {
    const antwort = await fetch(`${url}/system_stats`, { headers: headerFuer(konfig) });
    if (!antwort.ok) return { ok: false, meldung: `Server antwortet mit Status ${antwort.status}.` };
    return { ok: true, meldung: 'Bildserver erreichbar – die Malerin öffnet ihr Atelier.' };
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

/** Erzeugt ein Drachen-Porträt über den konfigurierten ComfyUI-Server (sofern dieser einen Standard-Text-zu-Bild-Endpunkt bedient). */
export async function maleDrachenPortraet(konfig: BildserverKonfig, drachenId: string, prompt: string): Promise<string> {
  const url = basisUrl(konfig.adresse);
  const headers = { ...headerFuer(konfig), 'Content-Type': 'application/json' };
  const workflow = {
    prompt: {
      '1': { class_type: 'CLIPTextEncode', inputs: { text: prompt } },
    },
    client_id: `drachen-atelier-${drachenId}`,
  };
  const start = await fetch(`${url}/prompt`, { method: 'POST', headers, body: JSON.stringify(workflow) });
  if (!start.ok) throw new Error(`Auftrag abgelehnt (Status ${start.status}).`);
  const daten = (await start.json()) as { prompt_id?: string };
  if (!daten.prompt_id) throw new Error('Server lieferte keine Auftragsnummer.');

  const h = headerFuer(konfig);
  for (let i = 0; i < 45; i++) {
    await new Promise((r) => setTimeout(r, 1500));
    const hist = await fetch(`${url}/history/${daten.prompt_id}`, { headers: h });
    if (!hist.ok) continue;
    const eintrag = (await hist.json()) as Record<string, { outputs?: Record<string, { images?: { filename: string; subfolder?: string; type?: string }[] }> }>;
    const ausgabe = eintrag[daten.prompt_id]?.outputs;
    if (!ausgabe) continue;
    for (const knoten of Object.values(ausgabe)) {
      const bild = knoten.images?.[0];
      if (!bild) continue;
      const params = new URLSearchParams({ filename: bild.filename, subfolder: bild.subfolder ?? '', type: bild.type ?? 'output' });
      const res = await fetch(`${url}/view?${params.toString()}`, { headers: h });
      if (!res.ok) throw new Error('Gemaltes Bild konnte nicht geladen werden.');
      const blob = await res.blob();
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Bild konnte nicht gelesen werden.'));
        reader.readAsDataURL(blob);
      });
      speicherePortraet(drachenId, dataUrl);
      return dataUrl;
    }
  }
  throw new Error('Die Farbe ist noch nicht trocken – bitte später erneut versuchen.');
}
