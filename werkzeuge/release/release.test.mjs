/** `node --test werkzeuge/release/release.test.mjs` */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aenderungsliste, beurteile, vergleiche, versionenAusTags, zerlege } from './release.mjs';

test('Versionsnummern: nur 1.2.3, nach Zahlen geordnet', () => {
  for (const v of ['1.0', 'v1.0.0', '1.0.0-beta', '01.0.0', '']) assert.equal(zerlege(v), null);
  assert.ok(vergleiche('1.10.0', '1.9.3') > 0);
  assert.deepEqual(versionenAusTags(['v1.9.0', 'v1.10.0', 'vorher', 'v2']), ['1.10.0', '1.9.0']);
});

test('vor 1.0 entsteht kein Release', () => {
  assert.deepEqual(beurteile('0.1.0', [], []), { release: false, tag: 'v0.1.0' });
});

test('ab 1.0 muss die Nummer neu und höher sein; derselbe Commit darf noch einmal', () => {
  assert.deepEqual(beurteile('1.0.0', [], []), { release: true, tag: 'v1.0.0' });
  assert.match(beurteile('1.0.0', ['v1.0.0'], []).fehler, /nicht höher/);
  assert.match(beurteile('1.0.1', ['v1.1.0'], []).fehler, /nicht höher/);
  assert.equal(beurteile('1.0.0', ['v1.0.0'], ['v1.0.0']).release, true);
  assert.match(beurteile('1.0', [], []).fehler, /keine Versionsnummer/);
});

test('die Änderungsliste nennt nur, was Spieler merken', () => {
  assert.equal(
    aenderungsliste(['docs: x', 'fix(app): Siegel stimmt', 'feat(kern,app)!: Gestüte', 'refactor: y', 'fix: Siegel stimmt']),
    '## Neu\n\n- Gestüte\n\n## Behoben\n\n- Siegel stimmt\n',
  );
  assert.equal(aenderungsliste(['docs: x']), 'Kleine Verbesserungen.\n');
});
