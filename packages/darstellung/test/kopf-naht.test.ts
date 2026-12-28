/**
 * Naht zwischen Hals und geschnittenem Kopf (Gliederfigur, Hals von hinten): Der Rückenkamm reicht bis an den Hinterkopf
 * und nicht hinein (geprüft: nicht hinein), und die Querkoordinate des Kopfes setzt die des Halses fort (Nacken oben, Bauchlasur an der Kehle).
 */
import { type Aussehen, type ArtId, REFERENZ_AUSSEHEN } from '@drachen/kern';
import { describe, expect, it } from 'vitest';
import { bauen } from '../src/geometrie/bauen.ts';
import type { Punkt } from '../src/geometrie/vektor.ts';
import { KIEFER, TEILE } from '../src/teile/index.ts';
import { KOPF_SCHNITT, SKELETT_KOPF_SCHNITT, type KopfSchnitt, schnittAbstand, schnittFlaeche } from '../src/teile/kopf-schnitt.ts';
import type { UV } from '../src/teile/manifest.ts';
import { type Befehl, KOPF_TEIL, geschnittenerKopf, zeichenplan } from '../src/webgl/plan.ts';

const ARTEN = Object.keys(REFERENZ_AUSSEHEN) as ArtId[];
const GRAUSCHWINGE: Aussehen = { ...REFERENZ_AUSSEHEN.glutdrache, kopfTyp: 'schlank' };
const FAELLE = [
  ...ARTEN.map((art) => ({ name: art, a: REFERENZ_AUSSEHEN[art], skelett: false })),
  { name: 'Grauschwinge', a: GRAUSCHWINGE, skelett: true },
];
const KAMM = /^(stachel|platte|maehne)(\d+)$/;

/** Starre Abbildung Kopfbild → Welt aus drei Ecken des Kopfnetzes (mit Hals von hinten ist der Kopf ungebogen). */
function kopfAbbildung(kopf: Befehl): (uv: UV) => Punkt {
  const { pos, uv } = kopf.netz;
  const n = uv.length / 2, ecke = (k: number): [UV, Punkt] => [[uv[2 * k]!, uv[2 * k + 1]!], [pos[2 * k]!, pos[2 * k + 1]!]];
  const [[a, A], [b, B], [c, C]] = [ecke(0), ecke(Math.floor(n / 2) + 7), ecke(n - 1)];
  const det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
  return ([u, v]) => {
    const s = ((u - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (v - a[1])) / det;
    const t = ((b[0] - a[0]) * (v - a[1]) - (u - a[0]) * (b[1] - a[1])) / det;
    return [A[0] + s * (B[0] - A[0]) + t * (C[0] - A[0]), A[1] + s * (B[1] - A[1]) + t * (C[1] - A[1])];
  };
}

function imPolygon(p: Punkt, poly: readonly Punkt[]): boolean {
  let drin = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!, [xj, yj] = poly[j]!;
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) drin = !drin;
  }
  return drin;
}

/** Höhe v der Maullinie in der Spalte u (an den Enden festgehalten). */
function maulHoehe(linie: readonly UV[], u: number): number {
  const l = [...linie].sort((a, b) => a[0] - b[0]);
  const j = l.findIndex((p) => p[0] >= u);
  if (j <= 0) return (j === 0 ? l[0]! : l.at(-1)!)[1];
  const [a, b] = [l[j - 1]!, l[j]!];
  return a[1] + ((b[1] - a[1]) * (u - a[0])) / Math.max(1e-9, b[0] - a[0]);
}

describe('Kopf-Hals-Naht', () => {
  for (const f of FAELLE) {
    for (const pose of ['stehend', 'fliegend'] as const) {
      const geo = geschnittenerKopf(f.a, bauen(f.a, { pose }), f.skelett);
      const plan = zeichenplan(f.a, { geometrie: geo, skelett: f.skelett });
      const kopf = plan.befehle.find((b) => b.name === 'kopf')!;
      const teil = KOPF_TEIL[f.a.kopfTyp]!;
      const schnitt: KopfSchnitt = f.skelett ? SKELETT_KOPF_SCHNITT : KOPF_SCHNITT[teil];
      const seiten = TEILE[teil].breite / TEILE[teil].hoehe, flaeche = schnittFlaeche(schnitt.linie);
      const welt = kopfAbbildung(kopf);
      const behalten = TEILE[teil].meta.kontur.filter(([u, v]) => schnittAbstand(u, v, schnitt.linie, flaeche, seiten) < 0);
      const umriss = behalten.map(welt);

      it(`${f.name} ${pose}: kein Kammelement wächst aus dem Kopf`, () => {
        const gezeichnet = plan.befehle.flatMap((b) => {
          const m = KAMM.exec(b.name);
          return m ? [geo.ruecken[Number(m[2])]!] : [];
        });
        if (gezeichnet.length === 0) return;
        for (const r of gezeichnet) expect(imPolygon(r.basis, umriss), `Element an Stelle ${r.index}`).toBe(false);
      });

      it(`${f.name} ${pose}: Querkoordinate am Kopf von 0 im Nacken bis zur Bauchlasur an der Kehle`, () => {
        const { uv, q } = kopf.netz;
        const naechste = (ziel: UV): number => {
          let beste = 0, d = Infinity;
          for (let k = 0; k < q.length; k++) {
            const du = (uv[2 * k]! - ziel[0]) * seiten, dv = uv[2 * k + 1]! - ziel[1];
            if (schnittAbstand(uv[2 * k]!, uv[2 * k + 1]!, schnitt.linie, flaeche, seiten) >= 0) continue;
            if (du * du + dv * dv < d) { d = du * du + dv * dv; beste = k; }
          }
          return q[beste]!;
        };
        expect(naechste(schnitt.linie[0]!)).toBeLessThan(0.15);
        expect(naechste(schnitt.linie.at(-1)!)).toBeGreaterThanOrEqual(kopf.material.bauchAb!);
      });

      it(`${f.name} ${pose}: Bauchlasur bleibt vorn an der Schnauze unter der Maullinie`, () => {
        const { uv, q } = kopf.netz, { schnauzeAb } = TEILE[teil].meta;
        const maul = KIEFER[teil].maullinie;
        let geprueft = 0;
        for (let k = 0; k < q.length; k++) {
          const u = uv[2 * k]!, v = uv[2 * k + 1]!;
          if (u < schnauzeAb || v >= maulHoehe(maul, u) || !imPolygon([u, v], TEILE[teil].meta.kontur)) continue;
          geprueft++;
          // 0,05: halbe Breite des Übergangs der Bauchlasur im Shader
          expect(q[k]!, `Ecke ${u.toFixed(2)}, ${v.toFixed(2)}`).toBeLessThanOrEqual(kopf.material.bauchAb! - 0.05);
        }
        expect(geprueft).toBeGreaterThan(50);
      });
    }
  }
});
