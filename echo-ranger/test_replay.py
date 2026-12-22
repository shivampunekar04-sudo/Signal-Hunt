"""Black box regression tests against synthetic captures and a float model."""
import math
from pathlib import Path
import re
import subprocess
import unittest

from chirp import I, Q, LENGTH
from scene import DEMO, FRAME, capture, encode

ROOT = Path(__file__).resolve().parent


def run(data, *options, check=True):
    return subprocess.run([str(ROOT / "replay"), *options], text=True, input=data,
                          capture_output=True, timeout=10, check=check)


def estimate(samples):
    output = run(encode(samples)).stdout.strip()
    if output == "NO_ECHO":
        return None
    match = re.fullmatch(r"delay=(\d+) range_mm=(\d+) score=(\d+)", output)
    if not match:
        raise ValueError(output)
    return tuple(map(int, match.groups()))


def trace(samples):
    rows = run(encode(samples), "--trace").stdout.splitlines()
    return [tuple(map(int, row.split(","))) for row in rows[1:]]


def reference(window):
    # Direct, non-circular, complex inner product in floating point.
    taps = [complex(i, q) for i, q in zip(I, Q)]
    energy = sum(x*x for x in window)
    if energy / len(window) < 50**2:
        return 0
    dot = sum(v * z for v, z in zip(window, taps))
    ref_energy = sum(abs(z)**2 for z in taps) / 2
    return min(1000, int(1000 * abs(dot)**2 / (energy * ref_energy) + 0.5))


class ReplayTests(unittest.TestCase):
    def test_fixture(self):
        raw = (ROOT / "example.txt").read_text()
        self.assertEqual(encode(capture(DEMO)), raw)
        self.assertEqual(run(raw).stdout, "delay=384 range_mm=6000 score=943\n")

    def test_strongest_is_not_first(self):
        data = capture(DEMO)
        self.assertEqual(max(trace(data), key=lambda x: x[1])[0], 864)
        self.assertEqual(estimate(data)[0], 384)

    def test_all_scores(self):
        data = capture(DEMO)
        actual = trace(data)
        self.assertEqual([d for d, s in actual], list(range(144, 1537)))
        for d, s in actual:
            self.assertLessEqual(abs(s - reference(data[d:d+LENGTH])), 1)

    def test_rotated_phase(self):
        for step in range(16):
            data = capture([(512, 500, step * math.pi / 8)], noise=30)
            self.assertEqual(estimate(data)[:2], (512, 8000))

    def test_no_target(self):
        for noise in (0, 50, 250, 700):
            self.assertIsNone(estimate(capture([], noise=noise)))

    def test_tone(self):
        self.assertIsNone(estimate(capture([], noise=50, tone=1300)))

    def test_below_floor(self):
        self.assertIsNone(estimate(capture([(512, 48, 0)], noise=0)))

    def test_transmit_leakage(self):
        self.assertIsNone(estimate(capture([DEMO[0]], noise=0)))

    def test_invalid_captures(self):
        for data in ("0\n"*(FRAME-1), "0\n"*(FRAME+1), "1s\n", "2048\n",
                     "-2049\n", "\n", "1"*100+"\n"):
            self.assertEqual(run(data, check=False).returncode, 2)

    def test_simulation_limits(self):
        for d in (-1, 1537):
            with self.assertRaises(ValueError):
                capture([(d, 500, 0)])
        with self.assertRaises(ValueError):
            capture([], noise=-1)


if __name__ == "__main__":
    unittest.main()
