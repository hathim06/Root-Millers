const cp = require('child_process');
try {
  let log = cp.execSync("git log -p .env", {encoding: 'utf8'});
  let lines = log.split('\\n');
  lines.forEach(line => {
    if (line.includes('EMAIL_USER') || line.includes('EMAIL_PASS')) {
      console.log(line);
    }
  });
} catch(e) {
  console.error(e);
}
