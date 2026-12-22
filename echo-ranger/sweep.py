"""Repeatable synthetic stress test. Run after make and redirect stdout to CSV."""
import csv
import math
import random
import sys
from scene import capture
from test_replay import estimate


def trial(noise, seed):
    rng = random.Random(seed)
    delay = rng.randint(190, 1050)
    second = delay + rng.randint(160, 420)
    paths = [(0, 1800, 0), (delay, 360, rng.uniform(0, math.tau)),
             (second, 1350, rng.uniform(0, math.tau))]
    result = estimate(capture(paths, noise, seed))
    empty = estimate(capture([], noise, seed))
    if result is None:
        label = "miss"
    elif abs(result[0] - delay) <= 1:
        label = "first"
    elif abs(result[0] - second) <= 1:
        label = "later"
    else:
        label = "other"
    return label, int(empty is not None)


def main():
    output = csv.writer(sys.stdout, lineterminator="\n")
    output.writerow(["noise_sigma", "trials", "first", "later", "other", "miss", "noise_only_hits"])
    for noise in (0, 65, 150, 225, 250, 300, 450, 1000):
        labels, flags = zip(*(trial(noise, s) for s in range(100)))
        counts = [labels.count(key) for key in ("first", "later", "other", "miss")]
        output.writerow([noise, len(labels), *counts, sum(flags)])


if __name__ == "__main__":
    main()
