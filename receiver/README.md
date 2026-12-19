# Beacon Lock RTL

Can a digital receiver tell the rescue beacon from a steady carrier and two pulsing decoys? This lab runs simulated FFT measurements from Signal Hunt through a threshold detector and a clocked Verilog pattern matcher.

![Simulated timing diagram. Only the 520 Hz row produces hit pulses at symbols 20, 30 and 40.](timing.svg)

## Run the experiment

Use Icarus Verilog with SystemVerilog support, Python 3.9+ and Make. On Debian or Ubuntu, install the packages with `sudo apt install iverilog python3 make`. From the directory containing this README and beacon_lock.v, run the following.

```sh
make stream       # Check the receiver and generate trace.csv and timing.svg
make exhaustive   # Compare the combinational circuit with a separate oracle
make clean        # Remove intermediate simulation files
```

The checked-in spectrum.csv contains everything needed for these two simulations. To verify where it came from, run `make check-capture` with Node.js 20+ and Signal Hunt's radio.js one directory above capture.js. This optional step regenerates the seeded FFT magnitudes and compares them with the fixture.

## Example results

| Simulated carrier | Observed pulses in 40 symbols |
|---|---|
| 520 Hz, rescue | 20, 30 and 40 |
| 960 Hz, steady | None |
| 1920 Hz, long bursts | None |
| 300 Hz, alternating | None |

The input frequencies belong to this seeded example. The RTL never receives a frequency or carrier identity. Python reads each FFT magnitude at the symbol centre and supplies a one when it reaches 0.45. Each channel is replayed separately after reset.

## Design

The rescue pattern is `1010111000`, sent most significant bit first. Two copies form a 20-bit reference. Store the previous 19 accepted symbols and append the current one. XOR this window with the reference to find the mismatch mask D. The expression `D & (D - 1)` clears the lowest set bit. A zero result means zero or one mismatch across both copies.

| Input or output | Behavior at the rising clock edge |
|---|---|
| reset | Synchronous active-high reset clears history and hit, even when valid is high |
| valid | High accepts one symbol. Low freezes history and deasserts hit |
| symbol | One thresholded bit from the selected channel |
| hit | One-cycle pulse on a matching window, only after 20 accepted bits |

The sliding window tolerates an unknown starting frame position. It assumes synchronized symbol timing and does not recover missing symbols. A pause in valid must mean no bit was delivered. Clear the receiver when changing channels.

## Verification

- **tb_match.sv** independently counts mismatches in every 20-bit candidate. Exactly 21 out of 1,048,576 qualify, comprising the exact pattern and its 20 one-bit variants.
- **vectors.py and tb_stream.sv** check each clock against an independent Python reference. The 69,664-cycle run includes ten starting phases, every one-bit and two-bit corruption of the double frame, stalls, simultaneous reset and valid, partial frames and seeded random data. The full suite produces 46 hit pulses, including the three from the sample beacon.
- **timing.py** draws the first four channels from the DUT output in trace.csv. It omits reset and idle cycles.

These are RTL simulations. No antenna, RF front end, FPGA timing closure or physical measurements are involved. The matcher detects a known pattern and can also accept a coincidental match in noise.

## Try it

In the first 20 symbols of the 520 Hz example, flip one bit and then two. Predict the hit at symbol 20. The one-bit case still passes and the two-bit case fails. To inspect the built-in cases, look for the flip loop in vectors.py. For a harder variation, compare the acceptance count with an exact-match-only circuit.
