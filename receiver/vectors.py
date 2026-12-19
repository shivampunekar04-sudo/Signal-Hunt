"""Generate a cycle-level scoreboard, independent of the Verilog bit trick."""
import csv
import random
from itertools import combinations
from pathlib import Path

KEY = '1010111000'
TARGET = KEY * 2


def cases():
    with Path('spectrum.csv').open() as source:
        rows = list(csv.reader(source))
    assert len(rows) == 41 and len(rows[0]) == 5
    for col in range(1, 5):
        bits = ''.join('1' if float(row[col]) >= 0.45 else '0' for row in rows[1:])
        yield rows[0][col], bits, 3 if col == 1 else 0
    for phase in range(10):
        yield 'phase%d' % phase, (KEY * 6)[phase:phase+40], 3 if not phase else 2
    for errors in range(3):
        for flips in combinations(range(20), errors):
            bits = list(TARGET)
            for i in flips:
                bits[i] = str(1 - int(bits[i]))
            yield 'flip', ''.join(bits), int(errors <= 1)
    yield 'short', TARGET[:-1], 0
    yield 'long_idle', '0' * 1000, 0
    rng = random.Random(77)
    yield 'random', ''.join(rng.choice('01') for _ in range(50000)), None


def generate():
    rng = random.Random(19)
    history = ''
    with open('stimulus.txt', 'w') as out:
        def cycle(reset, valid, bit):
            nonlocal history
            hit = 0
            if reset:
                history = ''
            elif valid:
                history = (history + bit)[-20:]
                if len(history) == 20:
                    hit = int(sum(a != b for a, b in zip(history, TARGET)) <= 1)
            print(reset, valid, bit, hit, file=out)
            return hit

        for index, (name, bits, expected) in enumerate(cases()):
            cycle(1, 1, '1')  # Reset takes precedence over an offered symbol.
            hits = 0
            for bit in bits:
                if index >= 4 and rng.random() < 0.24:
                    cycle(0, 0, str(rng.randrange(2)))
                hits += cycle(0, 1, bit)
            cycle(0, 0, '0')
            if expected is not None and hits != expected:
                raise AssertionError((name, hits, expected))
            if index < 4:
                print(name, 'expected pulses', hits)
        # A word split across reset must never be joined by the receiver.
        for chunk in (TARGET[:11], TARGET[11:]):
            cycle(1, 0, '0')
            for bit in chunk:
                cycle(0, 1, bit)


if __name__ == '__main__':
    generate()
