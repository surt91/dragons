/** Testhilfen: alle Zahlen eines Objekts einsammeln. */
export function alleZahlen(wert: unknown, pfad = '$', aus: { pfad: string; zahl: number }[] = [], gesehen = new Set<unknown>()): { pfad: string; zahl: number }[] {
  if (typeof wert === 'number') {
    aus.push({ pfad, zahl: wert });
  } else if (wert && typeof wert === 'object') {
    if (gesehen.has(wert)) return aus;
    gesehen.add(wert);
    if (ArrayBuffer.isView(wert)) {
      const arr = wert as unknown as ArrayLike<number>;
      for (let i = 0; i < arr.length; i++) aus.push({ pfad: `${pfad}[${i}]`, zahl: arr[i]! });
    } else if (Array.isArray(wert)) {
      wert.forEach((x, i) => alleZahlen(x, `${pfad}[${i}]`, aus, gesehen));
    } else {
      for (const [k, x] of Object.entries(wert)) alleZahlen(x, `${pfad}.${k}`, aus, gesehen);
    }
  }
  return aus;
}

/**
 * Erste nicht endliche Zahl (oder null), in derselben Reihenfolge wie `alleZahlen`. Bricht beim ersten Fund ab und baut
 * den Pfad erst dann: Die Netze haben Zehntausende Zahlen, eine Liste mit Pfad je Zahl kostete den Großteil der Zeit.
 */
export function ersteUnendliche(wert: unknown): string | null {
  const weg: string[] = [];
  const gesehen = new Set<unknown>();
  const fund = (zahl: number, letzter = ''): string => `$${weg.join('')}${letzter} = ${zahl}`;
  const suche = (w: unknown): string | null => {
    if (typeof w === 'number') return Number.isFinite(w) ? null : fund(w);
    if (!w || typeof w !== 'object' || gesehen.has(w)) return null;
    gesehen.add(w);
    if (ArrayBuffer.isView(w)) {
      const arr = w as unknown as ArrayLike<number>;
      for (let i = 0; i < arr.length; i++) if (!Number.isFinite(arr[i]!)) return fund(arr[i]!, `[${i}]`);
      return null;
    }
    const eintraege: [string, unknown][] = Array.isArray(w) ? w.map((x, i) => [`[${i}]`, x]) : Object.entries(w).map(([k, x]) => [`.${k}`, x]);
    for (const [schritt, x] of eintraege) {
      weg.push(schritt);
      const f = suche(x);
      weg.pop();
      if (f) return f;
    }
    return null;
  };
  return suche(wert);
}
