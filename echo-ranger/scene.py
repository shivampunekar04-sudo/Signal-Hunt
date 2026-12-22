"""Create one synthetic hydrophone capture. No audio input or output."""
import argparse
import math
import random
from chirp import LENGTH, phase

FRAME = 1664
DEMO = [(0, 1800, 0), (384, 360, 1.1), (864, 1350, math.pi)]


def capture(echoes, noise=65, seed=22, tone=0):
    """Each path is (integer sample delay, signed peak counts, radians)."""
    if noise < 0 or not math.isfinite(noise):
        raise ValueError("noise must be finite and nonnegative")
    rng = random.Random(seed)
    data = [rng.gauss(0, noise) + tone * math.sin(2 * math.pi * n / 6)
            for n in range(FRAME)]
    for start, amp, shift in echoes:
        if not 0 <= start <= FRAME - LENGTH:
            raise ValueError("echo does not fit capture")
        for k in range(LENGTH):
            data[start+k] += amp * math.cos(phase(k) + shift)
    return [min(2047, max(-2048, round(v))) for v in data]


def encode(samples):
    return "".join(f"{x}\n" for x in samples)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--delay", type=int, default=384, help="early return in samples")
    parser.add_argument("--noise", type=float, default=65, help="noise standard deviation")
    parser.add_argument("--seed", type=int, default=22)
    parser.add_argument("--single", action="store_true", help="omit the later reflection")
    args = parser.parse_args()
    echoes = [DEMO[0], (args.delay, *DEMO[1][1:])]
    if not args.single:
        echoes.append(DEMO[2])
    try:
        print(encode(capture(echoes, args.noise, args.seed)), end="")
    except ValueError as e:
        parser.error(str(e))
