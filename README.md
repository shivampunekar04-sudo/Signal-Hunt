# Signal Hunt

A rescue beacon is transmitting somewhere in North Sound. A steady carrier and several pulsing decoys share the band. You have three receiving stations and one dispatch. Can you get the rescue boat within 320 metres?

**[Download the offline game](https://raw.githubusercontent.com/shivampunekar04-sudo/Signal-Hunt/main/Signal-Hunt.html)** · Save the file as `Signal-Hunt.html` and open it in a modern browser. If the link displays source, use Save As. No installs, radio hardware or microphone permissions are required.

## Try the hardware receiver in simulation

The [Beacon Lock RTL lab](receiver/README.md) feeds the same simulated FFT signals into a Verilog pulse detector. Run the self-checking tests or inspect the timing diagram to see why a decoy fails. The offline game works independently.

## Your first rescue

1. **Tune.** Tap a peak in the spectrum. Look for a repeating short, short, long pattern in the waterfall. The dot and optional sound follow your channel.
2. **Aim.** Tap the map or sweep the heading slider. Maximize the reading at station A. For example, −52 dB is stronger than −67 dB. Use the arrow keys for one-degree adjustments.
3. **Log.** Save the bearing and repeat at B on the same frequency. The mint lines should cross. Add C if they run nearly parallel. To replace a bad reading, select that station and log again.
4. **Dispatch.** The diamond marks the estimated position. The circle around it shows the allowed error. After dispatch, the orange ring reveals the actual beacon.

| Mode | Stations required | Decoys | Radius | Clock |
| --- | ---: | ---: | ---: | --- |
| Training | 2 | 1, identified | 650 m | Unlimited |
| Expert | 3 | 3, unmarked | 320 m | 120 s |

Expert timing starts on the first tuning, heading or logging action. Opening the guide pauses the clock. Accuracy and time remaining earn points. Scores last for the current session.

## What the receiver calculates

- **Spectrum.** Each frame contains 256 synthetic real samples at a nominal 5,120 samples/s. A radix-2 FFT gives 20 Hz per bin. The carriers sit on bin centres, and the keying envelope changes between frames. The display shows successive amplitude spectra with added noise.
- **Direction.** The map uses clockwise bearings from north. The directional meter combines inverse-distance amplitude with a shaped cosine antenna response. It holds the predicted peak through silent gaps. In Expert each station has a fixed angular bias of up to 0.7°. The wideband spectrum and directional meter are separate models.
- **Position.** A bearing line with heading θ has a unit normal (cos θ, sin θ) in screen coordinates. The solver minimizes the sum of squared perpendicular distances to the logged lines. It rejects nearly parallel geometries and fixes behind a receiver. Every map unit represents 20 m.
- **Fairness.** Each candidate round must permit a three-station fix within 240 m using the nearest integer peak headings. This leaves margin for the Expert radius. No solution is shown until you log your own bearings.

This is a simulation. Geographic features are fictional and do not attenuate the signals. The tone is synthesized from the selected carrier. The game uses known channel IDs to check the rescue. It does not demodulate real-world radio transmissions.

## Run from source

Open `index.html` with its sibling files present, or run the following commands from the repository root with Node.js 20 or newer.

```sh
node --test radio.test.js game.test.js
node build.js
```

The second command rebuilds the portable HTML from the source modules. There are no npm dependencies. The 11 tests include an independent direct DFT check, peak detection under noise, seeded simulations of 10,000 Expert layouts, and game-state tests using DOM doubles. These tests do not measure real antenna accuracy.

## Try a harder experiment

Log a bearing a few degrees off the peak. Compare the estimated position after two bearings and after adding the third. Why does the same angular mistake cause a bigger position error when two lines are almost parallel?


## Measure distance with a ping

[Echo Ranger](echo-ranger/) is a companion DSP experiment. Switch from radio bearings to simulated underwater sonar and see why a louder reflection can give the wrong range. Run `cd echo-ranger && make demo` with a C11 compiler, Make and Python 3.9+. The game runs independently.
