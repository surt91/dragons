import { describe, expect, it } from 'vitest';
import { GrafikFehler, Kontextwache } from '../src/webgl/kontext.ts';

/** Wecker zum Weiterdrehen von Hand: `ablaufen()` löst den gestellten Wecker aus. */
function handwecker(): { wecker: (f: () => void, ms: number) => () => void; gestellt: () => number | null; ablaufen: () => void } {
  let laeuft: { f: () => void; ms: number } | null = null;
  return {
    wecker: (f, ms) => {
      const w = { f, ms };
      laeuft = w;
      return () => {
        if (laeuft === w) laeuft = null;
      };
    },
    gestellt: () => laeuft?.ms ?? null,
    ablaufen: () => {
      const w = laeuft;
      laeuft = null;
      w?.f();
    },
  };
}

/** Stand eines Versprechens nach dem Abarbeiten der Mikroaufgaben. */
async function stand(p: Promise<unknown>): Promise<'offen' | 'erfuellt' | GrafikFehler> {
  let s: 'offen' | 'erfuellt' | GrafikFehler = 'offen';
  p.then(() => (s = 'erfuellt'), (f: GrafikFehler) => (s = f));
  await new Promise((ok) => setTimeout(ok, 0));
  return s;
}

describe('Kontextwache', () => {
  it('bereit: Aufträge laufen sofort', async () => {
    const w = new Kontextwache({ wecker: handwecker().wecker });
    expect(w.zustand).toBe('bereit');
    expect(await stand(w.bereit())).toBe('erfuellt');
  });

  it('Verlust → Rückkehr: Wartende laufen weiter, der Wecker ist abgestellt', async () => {
    const h = handwecker();
    const w = new Kontextwache({ frist: 1234, wecker: h.wecker });
    w.verloren();
    expect(w.zustand).toBe('verloren');
    expect(h.gestellt()).toBe(1234);
    const wartend = w.bereit();
    expect(await stand(wartend)).toBe('offen');
    w.wiederhergestellt();
    expect(w.zustand).toBe('bereit');
    expect(h.gestellt()).toBeNull();
    expect(await stand(wartend)).toBe('erfuellt');
    // ein neuer Verlust beginnt eine neue Frist
    w.verloren();
    expect(h.gestellt()).toBe(1234);
  });

  it('Verlust ohne Rückkehr: Nach der Frist scheitern Wartende und alle späteren Aufträge mit „fehlt“', async () => {
    const h = handwecker();
    const w = new Kontextwache({ wecker: h.wecker });
    w.verloren();
    const wartend = w.bereit();
    h.ablaufen();
    expect(w.zustand).toBe('aufgegeben');
    const f = await stand(wartend);
    expect(f).toBeInstanceOf(GrafikFehler);
    expect((f as GrafikFehler).art).toBe('fehlt');
    const spaeter = await stand(w.bereit());
    expect((spaeter as GrafikFehler).art).toBe('fehlt');
    // kommt der Kontext doch noch, bleibt es beim Aufgeben (der Renderer ist dann schon verworfen)
    w.wiederhergestellt();
    expect(w.zustand).toBe('aufgegeben');
  });

  it('Ein zweiter Verlust während des Wartens verlängert die Frist nicht', () => {
    const h = handwecker();
    const w = new Kontextwache({ wecker: h.wecker });
    w.verloren();
    const erster = h.gestellt();
    w.verloren();
    expect(h.gestellt()).toBe(erster);
    h.ablaufen();
    expect(w.zustand).toBe('aufgegeben');
  });

  it('Aufgeben während des Wartens (Neuaufbau gescheitert) stellt den Wecker ab', async () => {
    const h = handwecker();
    const w = new Kontextwache({ wecker: h.wecker });
    w.verloren();
    const wartend = w.bereit();
    w.aufgeben('Shader-Fehler');
    expect(h.gestellt()).toBeNull();
    expect(((await stand(wartend)) as GrafikFehler).message).toBe('Shader-Fehler');
  });
});
