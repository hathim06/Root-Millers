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
console.log('Files found:', files.length);
let modifications = 0;

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  let originalContent = content;

  // Replace style inline where logo image is used (e.g. style=\"width: 40px; ...\")
  content = content.replace(/(<img[^>]*src=[\"']\/images\/logo\.jpeg[\"'][^>]*style=[\"'])([^\"']+)([\"'][^>]*>)/gi, (match, p1, p2, p3) => {
      return p1 + 'width: auto; height: 45px; border-radius: 6px; background: #ffffff; padding: 4px; object-fit: contain; border: 2px solid #ddd; box-shadow: 0 2px 4px rgba(0,0,0,0.1);' + p3;
  });

  // some places don't have style inline. Just replace class .logo-section img block
  content = content.replace(/\.logo-section\s+img\s*\{[^}]+\}/g, '.logo-section img {\n      width: auto;\n      height: 45px;\n      border-radius: 6px;\n      background: #ffffff;\n      padding: 4px;\n      object-fit: contain;\n      border: 2px solid #ddd;\n      box-shadow: 0 2px 4px rgba(0,0,0,0.1);\n    }');

  // Replace class .brand-logo img block
  content = content.replace(/\.brand-logo\s+img\s*\{[^}]+\}/g, '.brand-logo img {\n      width: auto;\n      height: 60px;\n      border-radius: 6px;\n      background: #ffffff;\n      padding: 5px;\n      object-fit: contain;\n      border: 2px solid #ddd;\n      box-shadow: 0 4px 8px rgba(0,0,0,0.1);\n    }');

  if (content !== originalContent) {
    fs.writeFileSync(file, content, 'utf8');
    modifications++;
    console.log('Modified CSS/inline for logo in:', file);
  }
}
console.log('Total files modified:', modifications);
