// Sets the release version in every file that carries it.
// Release tool only: not compiled by the build and not packed into plugin.zip.
//
//   npm run set-version -- 1.2.3

const fs = require('node:fs');
const path = require('node:path');

const version = process.argv[2];
if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version || '')) {
  console.error('Usage: npm run set-version -- <major.minor.patch>');
  process.exit(1);
}

const root = path.join(__dirname, '..');
const next = `$1${version}$2`;
const manifestVersion = /^(\s*"version":\s*")[^"]*(")/m;

// [file, pattern, number of matches expected]
const targets = [
  ['trek-plugin.json', manifestVersion, 1],
  ['package.json', manifestVersion, 1],
  // The root package's own two entries, which follow its name.
  ['package-lock.json', /("name": "travel-passport",\s*"version": ")[^"]*(")/g, 2],
  ['client/index.html', /(\.js\?v=)[\d.]+(")/g, 4],
];

// Work out every change before writing, so a failure leaves all files untouched.
const changes = targets.map(([file, pattern, expected]) => {
  const fullPath = path.join(root, file);
  const content = fs.readFileSync(fullPath, 'utf8');
  const all = new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`);
  const found = (content.match(all) || []).length;
  if (found !== expected) {
    console.error(`${file}: expected ${expected} version string(s), found ${found}. Nothing changed.`);
    process.exit(1);
  }
  return [fullPath, content.replace(pattern, next)];
});

for (const [fullPath, content] of changes) fs.writeFileSync(fullPath, content);
console.log(`Version set to ${version}. Next: npm run validate && npm test`);
