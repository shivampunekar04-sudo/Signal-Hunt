// Optional integration with Signal Hunt. Sample each carrier at symbol centres.
'use strict';
const Radio = require('../radio.js');
let seed = 77321;
function rng() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const signals = Radio.round(true, rng).signals;
console.log('symbol,'+signals.map(s => (s.bin * 20)+'Hz').join(','));
for (let i=0; i<40; i++) {
  const fft = Radio.spectrum(signals, (i+0.5)*0.23, true, rng);
  console.log([i,...signals.map(s => fft[s.bin].toFixed(6))].join(','));
}
