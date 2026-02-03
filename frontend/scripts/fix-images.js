const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const imagesToFix = [
  './assets/images/icon.png',
  './assets/images/adaptive-icon.png'
];

async function fixImage(imagePath) {
  const fullPath = path.resolve(__dirname, '..', imagePath);
  
  if (!fs.existsSync(fullPath)) {
    console.log(`⚠️  ${imagePath} not found, skipping...`);
    return;
  }

  try {
    // Get image metadata
    const metadata = await sharp(fullPath).metadata();
    console.log(`📷 ${imagePath}: ${metadata.width}x${metadata.height}`);
    
    if (metadata.width === 512 && metadata.height === 512) {
      console.log(`✅ ${imagePath} is already 512x512, skipping...`);
      return;
    }

    // Resize to 512x512, cropping from center if needed
    await sharp(fullPath)
      .resize(512, 512, {
        fit: 'cover',
        position: 'center'
      })
      .toFile(fullPath + '.tmp');

    // Replace original with fixed version
    fs.renameSync(fullPath + '.tmp', fullPath);
    console.log(`✅ Fixed ${imagePath} to 512x512`);
  } catch (error) {
    console.error(`❌ Error fixing ${imagePath}:`, error.message);
  }
}

async function main() {
  console.log('🔧 Fixing image dimensions...\n');
  
  for (const image of imagesToFix) {
    await fixImage(image);
  }
  
  console.log('\n✨ Done!');
}

main().catch(console.error);
