const fs = require('fs');
const path = require('path');

function getFiles(dir, files = []) {
  try {
    const list = fs.readdirSync(dir);
    for (const file of list) {
      if (file.startsWith('.')) continue; // skip dotfiles
      const fullPath = path.join(dir, file);
      const stat = fs.statSync(fullPath);
      if (stat.isDirectory()) {
        getFiles(fullPath, files);
      } else if (file.endsWith('.ejs')) {
        files.push(fullPath);
      }
    }
  } catch(e) {}
  return files;
}

const files = getFiles('views');
let modifications = 0;

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  let originalContent = content;

  // We completely strip borders, paddings, and shadow. Cover makes it 'fulfill' the square.
  const newStyle = `    /* Professional Logo Global Style */
    img[src*="logo.jpeg"] {
      width: 50px !important;
      height: 50px !important;
      max-height: 50px !important;
      border-radius: 6px !important;
      background: #ffffff !important;
      padding: 0 !important;
      object-fit: cover !important;
      border: none !important;
      box-shadow: none !important;
      outline: none !important;
    }`;

  const regex = /\/\*\s*Professional Logo Global Style\s*\*\/[\s\S]*?img\[src\*\=\"logo\.jpeg\"\]\s*\{[\s\S]*?\}/g;
  
  if (regex.test(content)) {
    content = content.replace(regex, newStyle);
  }

  // Double check if there are other hardcoded styles for .logo-section img or .brand-logo img
  // Setting padding and border to zero
  content = content.replace(/padding:\s*4px/g, 'padding: 0');
  content = content.replace(/padding:\s*5px/g, 'padding: 0');
  content = content.replace(/border:\s*2px\s*solid\s*#ddd/g, 'border: none');
  content = content.replace(/box-shadow:\s*0\s*(2px|4px)\s*(4px|8px)\s*rgba\(0,0,0,0\.1\)/g, 'box-shadow: none');

  // If the image physically has a black border, let's use clip-path to trim 1px off the edges just in case.
  if(!content.includes('clip-path: inset')) {
      content = content.replace(/object-fit:\s*cover([^;]*;)/g, 'object-fit: cover$1 clip-path: inset(2px) !important;');
  }

  if (content !== originalContent) {
    fs.writeFileSync(file, content, 'utf8');
    modifications++;
  }
}
console.log('Total files modified to fulfill logo without black lines:', modifications);
