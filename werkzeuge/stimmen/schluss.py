"""Der Schluss einer Aufnahme (läuft auf dem Rechenserver, für rechnen.py und pruefen.py; braucht nur numpy).

Qwen hört beim Klonen gleich nach dem letzten Laut auf, manchmal schon davor. Warum das so ist und was hilft: README.md.
"""
import numpy as np

NACHKLANG = 0.4  # Sekunden Stille am Ende jeder Aufnahme
ABGESCHNITTEN = -40  # dB unter den lauten Stellen; darüber ist der letzte Laut nicht ausgeklungen


def pegel(y, rate):
    """Pegel in dB gegenüber den lauten Stellen, in Stücken von 10 ms, bündig zum Ende."""
    n = rate // 100
    stuecke = np.sqrt((y[len(y) % n :].reshape(-1, n) ** 2).mean(axis=1))
    return 20 * np.log10(stuecke / np.percentile(stuecke, 95) + 1e-6)


def schlusspegel(y, rate):
    """Der lauteste Wert der letzten 30 ms."""
    return float(pegel(y, rate)[-3:].max())


def ohne_stille(y, rate, rest=0.1):
    """Kürzt die Stille am Ende auf `rest` Sekunden."""
    still = int(np.argmax(pegel(y, rate)[::-1] > ABGESCHNITTEN)) / 100
    return y[: len(y) - int(max(0, still - rest) * rate)]


def mit_nachklang(y, rate):
    y, blende = y.copy(), np.linspace(1, 0, int(0.012 * rate))
    y[-len(blende) :] *= blende
    return np.concatenate([y, np.zeros(int(NACHKLANG * rate), dtype=y.dtype)])
