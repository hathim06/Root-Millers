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

  // Replace the old rectangle style with new square style
  const squareStyle = `    /* Professional Logo Global Style */
    img[src*="logo.jpeg"] {
      width: 50px !important;
      height: 50px !important;
      max-height: 50px !important;
      border-radius: 6px !important;
      background: #ffffff !important;
      padding: 4px !important;
      object-fit: contain !important;
      border: 2px solid #ddd !important;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1) !important;
    }`;

  // Match the entire block and replace it
  const regex = /\/\*\s*Professional Logo Global Style\s*\*\/[\s\S]*?img\[src\*\=\"logo\.jpeg\"\]\s*\{[\s\S]*?\}/g;
  
  if (regex.test(content)) {
    content = content.replace(regex, squareStyle);
  }

  // Double check if there are other hardcoded styles for .logo-section img or .brand-logo img
  // In our previous script, we also modified .logo-section img and .brand-logo img.
  // We should also set their width and height to be square.
  content = content.replace(/(\.logo-section\s+img\s*\{[^}]*width:\s*)auto([^}]*height:\s*)45px/g, '$1' + '50px' + '$2' + '50px');
  content = content.replace(/(\.brand-logo\s+img\s*\{[^}]*width:\s*)auto([^}]*height:\s*)60px/g, '$1' + '60px' + '$2' + '60px');

  if (content !== originalContent) {
    fs.writeFileSync(file, content, 'utf8');
    modifications++;
  }
}
console.log('Total files modified to square logo:', modifications);
