import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, '..', 'dist');
const publicDir = path.join(__dirname, '..', 'public');
const extensionDir = path.join(__dirname, '..', '..', '..', 'extension');

// Create extension directory
if (!fs.existsSync(extensionDir)) {
  fs.mkdirSync(extensionDir, { recursive: true });
}

// Copy dist contents to extension folder
function copyDir(src, dest) {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }
  
  const entries = fs.readdirSync(src, { withFileTypes: true });
  
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

// Copy built files
copyDir(distDir, extensionDir);

// Rename index.html to popup.html
const indexPath = path.join(extensionDir, 'index.html');
const popupPath = path.join(extensionDir, 'popup.html');
if (fs.existsSync(indexPath)) {
  fs.renameSync(indexPath, popupPath);
}

// Copy manifest and other extension files from public
const extensionFiles = ['manifest.json', 'background.js', 'content_script.js', 'content_style.css'];
for (const file of extensionFiles) {
  const src = path.join(publicDir, file);
  const dest = path.join(extensionDir, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
  }
}

console.log('✅ Extension built successfully to:', extensionDir);
console.log('📁 Files copied:');
fs.readdirSync(extensionDir).forEach(f => console.log('   -', f));
