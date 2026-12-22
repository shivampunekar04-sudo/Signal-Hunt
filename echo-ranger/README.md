# Echo Ranger

**Which echo should a sonar trust?** In this simulated underwater scene, the strongest reflection would put the target at 13.5 m. A much weaker copy of the same ping arrived first, at **6 m**. This lab uses an integer C matched filter to find that first arrival.

![Simulated ADC waveform, matched-filter peaks at 6 and 13.5 metres, and declining first-echo recovery as noise rises](echo.svg)

## Run the experiment

Use Linux with Make, a C11 compiler and Python 3.9+ (standard library only). From the extracted project directory, or from `echo-ranger/` in Signal-Hunt, run

```sh
make clean demo test
```

Make generates the reference taps, compiles the receiver and feeds [example.txt](example.txt) to it. Look for this line before the tests.

```text
delay=384 range_mm=6000 score=943
```

The delay counts samples from transmission to reception. At 48 kHz, 384 samples take 8 ms. With an assumed sound speed of 1,500 m/s, the ping travels 12 m in total. Divide by two to get the one-way range.

**Try moving the first reflector.** Predict the range at 512 samples, then compare the estimate with the score trace.

```sh
python3 scene.py --delay 512 | ./replay
python3 scene.py --delay 512 | ./replay --trace > trace.csv
sort -t, -k2,2nr trace.csv | head -5
```

Expect 8,000 mm. The list sorted by score still puts the later reflection near the top. Add `--single` to the scene command to remove that reflection.

## Inside the receiver

1. [chirp.py](chirp.py) generates signed 8-bit sine and cosine references for a 128-sample linear sweep from 4 to 18 kHz. [scene.py](scene.py) mixes transmit leakage, phase-shifted returns and seeded Gaussian noise before rounding and clipping to signed 12-bit samples.
2. [ranger.c](ranger.c) keeps the latest 128 samples in a ring. It checks start delays 144 through 1,536, leaving time for the transmit pulse to end. This window covers 2.25 to 24 m.
3. The two dot products I and Q capture the chirp at different phases. The score is 1,000 times (I² + Q²) divided by the product of the input energy and mean reference energy, rounded and capped at 1,000. Windows below 50 counts RMS score zero. A score measures similarity, not probability.
4. The first score of at least 500 opens a peak search through the next five delays or the end of the frame. The highest score in that interval wins, with ties going to the earlier delay. If nothing qualifies, the program prints `NO_ECHO`.

For a firmware port, initialize a fresh `Ranger r = {0};` for each ping. Call `ranger_push(&r, sample)` 1,664 times starting at transmission. If `ranger_found(&r)` is true, use `range_mm(r.best, 1500)`. The core uses no heap or floating point. The host CLI accepts one signed decimal sample per line, from −2,048 to 2,047.

## Verification and limits

- `make test` checks all 1,393 supported delays in C. Ten Python tests include a direct floating-point comparison of every demo score within one point, 16 signal phases, transmit leakage, interference and invalid input.
- `make sanitize` runs the C tests with AddressSanitizer and UndefinedBehaviorSanitizer on Linux with GCC.
- Reproduce [results.csv](results.csv) with the commands below. The sweep reuses 100 seeded scenes at eight noise levels, pairing each capture with a noise-only control. A delay within one sample counts as a hit.

```sh
make
python3 sweep.py > fresh.csv
diff -u results.csv fresh.csv
```

At a noise standard deviation of 65 ADC counts, all 100 scenes yielded the first echo. At 250 counts, 64 yielded the first and 36 yielded the later one. A confident match can still give the wrong range when the first return is masked. None of the 800 noise-only controls triggered a detection.

This is a host simulation. The 15.625 mm sample spacing is a calculation grid. Physical accuracy and real-time performance remain unmeasured. The model assumes integer delays, fixed sound speed and no Doppler shift. Close or overlapping echoes can merge.
