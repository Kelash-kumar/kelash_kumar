// Makes the public images from the raw screenshots: covers private data, then builds the gallery panels.
// Run from this folder: node scripts/prepare-screens.mjs
// If you replace a raw screenshot, check the covered areas below still line up before publishing.
import path from 'node:path';
import sharp from 'sharp';

const RAW = '../project screen shot';
const OUT = 'content/screens';
const cover = (x1, x2, y, h = 30, bg = '#fff') => `<rect x="${x1}" y="${y - h / 2}" width="${x2 - x1}" height="${h}" fill="${bg}"/>`;
const bar = (x1, x2, y, h = 12) => `<rect x="${x1}" y="${y - h / 2}" width="${x2 - x1}" height="${h}" rx="${h / 2}" fill="#d5d9e2"/>`;
const hide = (x1, x2, y, h = 24, bg) => cover(x1, x2, y, h, bg) + bar(x1 + 4, x2 - 4, y);

// Contacts: names, phone numbers, emails and totals of real customers.
const rows = [364, 411, 457, 503, 549, 595, 642, 688, 734];
const contacts = rows.map((y, i) =>
  cover(384, 578, y, 40) + cover(594, 790, y, 40) + cover(804, 1003, y, 40) +
  `<circle cx="401" cy="${y}" r="14" fill="#dfe3f6"/>` + bar(424, 500 + (i * 37) % 60, y) + bar(600, 740, y) + bar(812, 920 + (i * 53) % 70, y),
).join('') + cover(322, 1853, 770, 24) + hide(572, 696, 249, 24, '#edf3ff') + hide(330, 445, 807, 28);

// Sales report: resort names and monthly percentages.
const labels = [
  [573, 684, 383], [485, 598, 424], [418, 523, 559], [470, 593, 738], [840, 940, 773], [961, 1033, 636], [959, 1043, 520], [946, 1017, 491], [930, 1006, 463], [905, 990, 435], [866, 970, 406], [764, 861, 378],
  [1302, 1414, 378], [1247, 1360, 406], [1205, 1310, 449], [1157, 1272, 516], [1171, 1271, 636], [1243, 1320, 715], [1285, 1357, 744], [1342, 1421, 773], [1498, 1596, 378], [1600, 1703, 406], [1636, 1721, 435], [1695, 1778, 551],
];
const sales = labels.map(([a, b, y]) => hide(a - 2, b + 2, y, 18)).join('') + cover(887, 1090, 203, 50) + bar(895, 1040, 192, 16) + bar(895, 1020, 216, 16);

const SHOTS = {
  'chatbot-dashboard': ['chatbot plateform/Screenshot 2026-12-25 114339.png', 870, ''],
  'chatbot-editor': ['chatbot plateform/Screenshot 2026-12-25 114440.png', 882, hide(500, 616, 808)],
  'chatbot-users': ['chatbot plateform/Screenshot 2026-12-25 114304.png', 900, hide(499, 700, 712, 20) + hide(499, 703, 793, 20)],
  'stayshare-sales': ['stayshare crm/Screenshot 2026-12-25 114216.png', 830, sales],
  'stayshare-contacts': ['stayshare crm/Screenshot 2026-12-25 114007.png', 867, contacts],
  'intellishare-home': ['intellishare web/Screenshot 2026-12-25 113401.png', 846, ''],
};

const shots = {};
await Promise.all(Object.entries(SHOTS).map(async ([name, [file, height, private_]]) => {
  const { width } = await sharp(path.join(RAW, file)).metadata();
  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${private_}</svg>`);
  shots[name] = await sharp(path.join(RAW, file)).extract({ left: 0, top: 0, width, height }).composite([{ input: svg }]).png().toBuffer();
  await sharp(shots[name]).webp({ quality: 86 }).toFile(`${OUT}/${name}.webp`);
}));

/** One screenshot on a panel: resized, rounded corners, with a flat shadow. */
async function place(input, { left, top, width, crop, radius = 22, shadow }) {
  let image = sharp(input);
  if (crop) image = image.extract(crop);
  const resized = await image.resize({ width }).png().toBuffer({ resolveWithObject: true });
  const { height } = resized.info;
  const shape = (fill, dx = 0) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width + dx}" height="${height + dx}"><rect x="${dx}" y="${dx}" width="${width}" height="${height}" rx="${radius}" fill="${fill}"/></svg>`);
  const rounded = await sharp(resized.data).ensureAlpha().composite([{ input: shape('#fff'), blend: 'dest-in' }]).png().toBuffer();
  return [{ input: shape(shadow, 16), left, top }, { input: rounded, left, top }];
}
const panel = (name, background, layers) =>
  sharp({ create: { width: 1600, height: 1000, channels: 4, background } }).composite(layers.flat()).flatten({ background }).webp({ quality: 88 }).toFile(`${OUT}/panel-${name}.webp`);

const browserBar = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="80"><rect width="1440" height="80" rx="22" fill="#fff"/><g fill="#5b7cff"><circle cx="40" cy="30" r="9"/><circle cx="70" cy="30" r="9"/><circle cx="100" cy="30" r="9"/></g><rect x="150" y="14" width="420" height="32" rx="16" fill="#e6ebff"/></svg>');
await Promise.all([
  panel('chatbot', '#ff6f59', [
    await place(shots['chatbot-dashboard'], { left: 70, top: 90, width: 1360, shadow: '#c93f2b' }),
    await place(shots['chatbot-editor'], { left: 1040, top: 330, width: 480, crop: { left: 1349, top: 254, width: 516, height: 626 }, shadow: '#c93f2b' }),
  ]),
  panel('stayshare', '#2cc7bf', [
    await place(shots['stayshare-sales'], { left: 70, top: 80, width: 1360, shadow: '#0e7f80' }),
    await place(shots['stayshare-contacts'], { left: 520, top: 480, width: 1010, shadow: '#0e7f80' }),
  ]),
  panel('intellishare', '#5b7cff', [
    (await place(shots['intellishare-home'], { left: 80, top: 200, width: 1440, shadow: '#2f49bd' })),
    [{ input: browserBar, left: 80, top: 142 }],
    [{ input: await sharp(shots['intellishare-home']).resize({ width: 1440 }).extract({ left: 0, top: 0, width: 1440, height: 60 }).png().toBuffer(), left: 80, top: 200 }],
  ]),
]);
