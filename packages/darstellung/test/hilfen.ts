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

/** Erste nicht endliche Zahl (oder null). */
export function ersteUnendliche(wert: unknown): string | null {
  const f = alleZahlen(wert).find((z) => !Number.isFinite(z.zahl));
  return f ? `${f.pfad} = ${f.zahl}` : null;
}
