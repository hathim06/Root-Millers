const cp = require('child_process');
try {
  let log = cp.execSync("git log -p -- .env", {encoding: 'utf8'});
  let lines = log.split('\\n');
  let results = [];
  lines.forEach(line => {
    if (line.includes('EMAIL_USER=') || line.includes('EMAIL_PASS=')) {
      results.push(line.trim());
    }
  });
  console.log(Array.from(new Set(results)).join('\\n'));
} catch(e) {
  console.error('Error or no git log');
}
