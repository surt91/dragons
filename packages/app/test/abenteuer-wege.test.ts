/** Das eingecheckte Diagramm der Abenteuer passt zu den Spieldaten; das Drehbuch lässt sich schreiben (ADR 0065). */
import { AUSFLUG_SZENEN } from '@drachen/kern';
import { describe, expect, it } from 'vitest';
import wege from '../../../design/systeme/abenteuer-wege.md?raw';
import { drehbuch, wegeAlsMarkdown } from '../../../werkzeuge/abenteuer/abenteuer.ts';

describe('Abenteuer im Überblick', () => {
  it('design/systeme/abenteuer-wege.md ist aktuell (sonst `npm run abenteuer:wege`)', () => {
    expect(wege).toBe(wegeAlsMarkdown());
  });

  it('das Drehbuch enthält jede Szene genau einmal und keine Platzhalter', () => {
    const text = drehbuch();
    for (const { id } of AUSFLUG_SZENEN) expect(text.split(`\n\`${id}\` · `).length - 1, id).toBe(1);
    expect(text).not.toMatch(/[{}]/);
  });
});
