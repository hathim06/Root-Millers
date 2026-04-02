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

const styleToInject = `
  <style>
    /* Professional Logo Global Style */
    img[src*="logo.jpeg"] {
      width: auto !important;
      height: 45px !important;
      max-height: 45px !important;
      border-radius: 6px !important;
      background: #ffffff !important;
      padding: 4px !important;
      object-fit: contain !important;
      border: 2px solid #ddd !important;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1) !important;
    }
  </style>
</head>`;

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  let originalContent = content;

  if (content.includes('</head>') && !content.includes('Professional Logo Global Style')) {
    content = content.replace(/<\/head>/i, styleToInject);
  }

  if (content !== originalContent) {
    fs.writeFileSync(file, content, 'utf8');
    modifications++;
  }
}
console.log('Total files injected with logo styles:', modifications);

// Now patch userHome.ejs for the carousel issue specifically
const userHomeFile = path.join('views', 'userHome.ejs');
if (fs.existsSync(userHomeFile)) {
  let uhContent = fs.readFileSync(userHomeFile, 'utf8');
  
  if (!uhContent.includes('.hero-carousel-wrap .carousel-item {')) {
     // this CSS might already be there, let's just append the fix to </style>
  }
  
  // We'll append a CSS block to silence the border flash in carousel
  const carouselFix = `
    /* Mobile Carousel Border Flash Fixes */
    .hero-carousel-wrap .carousel,
    .hero-carousel-wrap .carousel-inner,
    .hero-carousel-wrap .carousel-item,
    .hero-carousel-wrap .carousel-item.active {
      border: none !important;
      outline: none !important;
      background: transparent !important;
      box-shadow: none !important;
    }
    
    .hero-carousel-wrap {
      border: none !important;
      outline: none !important;
      background: transparent !important;
    }

    .carousel-fade .carousel-item {
      will-change: opacity;
    }
  </style>
`;
  if (!uhContent.includes('Mobile Carousel Border Flash Fixes')) {
    uhContent = uhContent.replace(/<\/style>/i, carouselFix);
    fs.writeFileSync(userHomeFile, uhContent, 'utf8');
    console.log('userHome.ejs patched for carousel mobile border flash');
  }
}

