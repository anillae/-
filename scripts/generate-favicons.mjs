/**
 * Генерация PNG и ICO из favicon.svg (нужен sharp: npm install sharp --save-dev)
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const svgPath = path.join(root, 'favicon.svg');
const iconsDir = path.join(root, 'icons');

async function main() {
  let sharp;
  try {
    sharp = (await import('sharp')).default;
  } catch {
    console.error('Установите sharp: npm install sharp --save-dev');
    process.exit(1);
  }

  if (!fs.existsSync(iconsDir)) fs.mkdirSync(iconsDir, { recursive: true });

  const svg = fs.readFileSync(svgPath);
  const sizes = [
    { name: 'favicon-16x16.png', size: 16 },
    { name: 'favicon-32x32.png', size: 32 },
    { name: 'apple-touch-icon.png', size: 180 },
    { name: path.join('icons', 'icon-192.png'), size: 192 },
    { name: path.join('icons', 'icon-512.png'), size: 512 },
  ];

  for (const { name, size } of sizes) {
    const out = path.join(root, name);
    await sharp(svg).resize(size, size).png().toFile(out);
    console.log('✓', name);
  }

  const png32 = await sharp(svg).resize(32, 32).png().toBuffer();
  const png16 = await sharp(svg).resize(16, 16).png().toBuffer();
  await sharp(png16).toFile(path.join(root, 'favicon-16x16.png'));
  await sharp(png32).toFile(path.join(root, 'favicon.ico'));
  console.log('✓ favicon.ico');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
