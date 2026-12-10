import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const sourceLogo = path.resolve('src/assets/images/logo.png');

// Ensure source image exists
if (!fs.existsSync(sourceLogo)) {
  console.error(`Source image not found: ${sourceLogo}`);
  process.exit(1);
}

const resDir = path.resolve('android/app/src/main/res');

// Mipmap launcher icons config
const iconTargets = [
  { dir: 'mipmap-mdpi', iconSize: 48, fgSize: 108 },
  { dir: 'mipmap-hdpi', iconSize: 72, fgSize: 108 },
  { dir: 'mipmap-xhdpi', iconSize: 96, fgSize: 108 },
  { dir: 'mipmap-xxhdpi', iconSize: 144, fgSize: 108 },
  { dir: 'mipmap-xxxhdpi', iconSize: 192, fgSize: 108 },
];

// Splash screen config
const splashTargets = [
  { dir: 'drawable-port-mdpi', width: 320, height: 480 },
  { dir: 'drawable-port-hdpi', width: 480, height: 800 },
  { dir: 'drawable-port-xhdpi', width: 720, height: 1280 },
  { dir: 'drawable-port-xxhdpi', width: 960, height: 1600 },
  { dir: 'drawable-port-xxxhdpi', width: 1280, height: 1920 },
  { dir: 'drawable-land-mdpi', width: 480, height: 320 },
  { dir: 'drawable-land-hdpi', width: 800, height: 480 },
  { dir: 'drawable-land-xhdpi', width: 1280, height: 720 },
  { dir: 'drawable-land-xxhdpi', width: 1600, height: 960 },
  { dir: 'drawable-land-xxxhdpi', width: 1920, height: 1280 },
];

async function generateIconsAndSplashes() {
  console.log('Generating Android icons...');

  for (const target of iconTargets) {
    const targetPath = path.join(resDir, target.dir);
    if (!fs.existsSync(targetPath)) {
      fs.mkdirSync(targetPath, { recursive: true });
    }

    // Standard square launcher icon
    await sharp(sourceLogo)
      .resize(target.iconSize, target.iconSize)
      .png()
      .toFile(path.join(targetPath, 'ic_launcher.png'));

    // Round launcher icon with circular composite mask
    const radius = Math.floor(target.iconSize / 2);
    const circleMask = Buffer.from(
      `<svg width="${target.iconSize}" height="${target.iconSize}"><circle cx="${radius}" cy="${radius}" r="${radius}" fill="#fff"/></svg>`
    );

    const resizedIcon = await sharp(sourceLogo)
      .resize(target.iconSize, target.iconSize)
      .png()
      .toBuffer();

    await sharp(resizedIcon)
      .composite([{ input: circleMask, blend: 'dest-in' }])
      .png()
      .toFile(path.join(targetPath, 'ic_launcher_round.png'));

    // Foreground adaptive icon
    await sharp(sourceLogo)
      .resize(target.fgSize, target.fgSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toFile(path.join(targetPath, 'ic_launcher_foreground.png'));

    console.log(`Updated icons in ${target.dir}`);
  }

  console.log('Generating Android splash screens...');

  for (const splash of splashTargets) {
    const targetPath = path.join(resDir, splash.dir);
    if (!fs.existsSync(targetPath)) {
      fs.mkdirSync(targetPath, { recursive: true });
    }

    const logoSize = Math.floor(Math.min(splash.width, splash.height) * 0.4);
    const resizedLogo = await sharp(sourceLogo)
      .resize(logoSize, logoSize, { fit: 'contain' })
      .png()
      .toBuffer();

    await sharp({
      create: {
        width: splash.width,
        height: splash.height,
        channels: 4,
        background: { r: 2, g: 6, b: 23, alpha: 1 }, // Slate 950 #020617
      },
    })
      .composite([{ input: resizedLogo, gravity: 'center' }])
      .png()
      .toFile(path.join(targetPath, 'splash.png'));

    console.log(`Updated splash in ${splash.dir}`);
  }

  // Also update public folder icons
  console.log('Updating public folder web assets...');
  const publicDir = path.resolve('public');
  if (fs.existsSync(publicDir)) {
    await sharp(sourceLogo).resize(192, 192).png().toFile(path.join(publicDir, 'icon-192.png'));
    await sharp(sourceLogo).resize(512, 512).png().toFile(path.join(publicDir, 'icon-512.png'));
    await sharp(sourceLogo).resize(512, 512).png().toFile(path.join(publicDir, 'pwa-512x512.png'));
    await sharp(sourceLogo).resize(512, 512).png().toFile(path.join(publicDir, 'maskable-icon-512x512.png'));
    await sharp(sourceLogo).resize(180, 180).png().toFile(path.join(publicDir, 'apple-touch-icon.png'));
    await sharp(sourceLogo).resize(512, 512).png().toFile(path.join(publicDir, 'church_logo.png'));
    await sharp(sourceLogo).resize(512, 512).png().toFile(path.join(publicDir, 'logo.png'));
    await sharp(sourceLogo).resize(32, 32).png().toFile(path.join(publicDir, 'favicon.png'));
  }

  console.log('Resource generation complete!');
}

generateIconsAndSplashes().catch((err) => {
  console.error('Resource generation failed:', err);
  process.exit(1);
});
