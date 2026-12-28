import { describe, expect, it } from 'vitest';
import { kopieVeraltet } from '../src/webgl/kopie.ts';

describe('kopieVeraltet', () => {
  it('trifft nur Firefox unter Android', () => {
    expect(kopieVeraltet('Mozilla/5.0 (Android 17; Mobile; rv:162.0) Gecko/162.0 Firefox/162.0')).toBe(true);
    expect(kopieVeraltet('Mozilla/5.0 (X11; Linux x86_64; rv:162.0) Gecko/20100101 Firefox/162.0')).toBe(false);
    expect(kopieVeraltet('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Mobile Safari/537.36')).toBe(false);
  });
});
