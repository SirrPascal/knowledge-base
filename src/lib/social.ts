import sharp from 'sharp';
import profile from '../config/profile.json';
const escape = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
export async function social(title: string, subject: string) {
  const lines = [''];
  for (const word of title.split(' ')) {
    const last = lines.length - 1;
    if (lines[last] && lines[last]!.length + word.length > 24) lines.push(word);
    else lines[last] = (lines[last] + ' ' + word).trim();
  }
  const size = Math.min(
    78,
    Math.floor(288 / lines.length),
    Math.floor(1540 / Math.max(...lines.map((l) => l.length))),
  );
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
 <rect width="1200" height="630" fill="#fcfcfb"/>
 <path d="M0 0H1200" stroke="#205acb" stroke-width="24"/>
 <g transform="translate(1060 90)" stroke="#205acb" stroke-width="8" stroke-linejoin="round" fill="none">
 <path fill="#205acb" d="M0 -24 50 1 0 26 -50 1Z"/><path d="M-50 25 0 50 50 25M-50 50 0 75 50 50"/></g>
 <text x="80" y="107" fill="#205acb" font-family="monospace" font-weight="bold" letter-spacing="4" font-size="26">${escape(subject.toUpperCase())}</text>
 <g font-family="Georgia,serif" font-weight="bold" fill="#171e2c" font-size="${size}">${lines.map((l, i) => `<text x="80" y="${325 + size * 0.34 + (i - (lines.length - 1) / 2) * size * 1.16}">${escape(l)}</text>`).join('')}</g>
 <path d="M80 497H1120" stroke="#c4ccd9" stroke-width="2"/>
 <text x="80" y="562" font-family="sans-serif" font-size="32" fill="#414c60">${escape(profile.name)}</text></svg>`;
  const bytes = await sharp(Buffer.from(svg)).png().toBuffer();
  return new Response(new Uint8Array(bytes), { headers: { 'Content-Type': 'image/png' } });
}
