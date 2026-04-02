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

  // We change border-radius to strict square (4px for slight anti-aliasing look)
  // Fulfill means padding: 0 and object-fit: cover
  // Add border means border: 2px solid
  const newStyle = `    /* Professional Logo Global Style */
    img[src*="logo.jpeg"] {
      width: 50px !important;
      height: 50px !important;
      max-height: 50px !important;
      border-radius: 4px !important;
      background: #ffffff !important;
      padding: 0 !important;
      object-fit: cover !important;
      border: 2px solid #ffffff !important;
      box-shadow: 0 4px 8px rgba(0,0,0,0.15) !important;
      outline: none !important;
      clip-path: inset(1px) !important;
    }`;

  const regex = /\/\*\s*Professional Logo Global Style\s*\*\/[\s\S]*?img\[src\*\=\"logo\.jpeg\"\]\s*\{[\s\S]*?\}/g;
  
  if (regex.test(content)) {
    content = content.replace(regex, newStyle);
  }

  if (content !== originalContent) {
    fs.writeFileSync(file, content, 'utf8');
    modifications++;
  }
}
console.log('Total files modified to square fulfilled logo with border:', modifications);
