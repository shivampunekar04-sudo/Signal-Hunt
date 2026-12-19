"""Render the actual RTL output for the first four capture streams."""
import csv
from pathlib import Path
from xml.sax.saxutils import escape

with open('spectrum.csv') as f:
    labels = next(csv.reader(f))[1:]
with open('trace.csv') as f:
    reader = csv.DictReader(f)
    groups = []
    for label in labels:
        if next(reader)['reset'] != '1':
            raise ValueError('Expected reset between captures')
        samples = [next(reader) for _ in range(40)]
        if any(r['valid'] != '1' for r in samples) or next(reader)['valid'] != '0':
            raise ValueError('Unexpected stall in capture')
        groups.append(samples)

svg = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 540">',
       '<title>Clocked detector response to four simulated carriers</title>',
       '<rect width="1000" height="540" fill="#0c1c29" rx="12"/>',
       '<g font-family="monospace" fill="#e1edf7">']
def label(x, y, text, size=14, color='#c1d5e0'):
    svg.append(f'<text x="{x}" y="{y}" fill="{color}" font-size="{size}">{escape(text)}</text>')

label(28, 38, 'BEACON LOCK   /   RECEIVER TRACE', 22, '#73ebc8')
label(28, 67, '40 accepted symbols per carrier    •    input above, detector pulse below', 15)
for i in range(41):
    x = 150 + i*20
    stroke = '#436476' if i % 10 == 0 else '#193240'
    svg.append(f'<path stroke="{stroke}" d="M{x} 107V495"/>')
    if i in (0,9,19,29,39):
        label(x+1, 100, str(i+1))
for j, rows in enumerate(groups):
    y = 121 + 98*j
    label(28, y+14, labels[j], 17, '#ffffff')
    for k, (key, colour) in enumerate([('symbol','#73ebc8'),('hit','#ffb45a')]):
        base = y+22+36*k
        label(28, base+15, key, 13, colour)
        d = f'M150 {base}'
        for row in rows:
            d += f' V{base-20*int(row[key])} h20'
        svg.append(f'<path d="{d}" fill="none" stroke="{colour}" stroke-width="2.5"/>')
label(28, 520, 'Simulated FFT inputs   /   reset and idle cycles omitted', 13)
svg.append('</g></svg>')
Path('timing.svg').write_text('\n'.join(svg)+'\n',encoding='utf8')
