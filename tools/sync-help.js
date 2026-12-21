#!/usr/bin/env node
// Copies usage.md / usage.en.md into the <script type="text/markdown"> blocks of index.html,
// so the Help tab works offline from a single file. Run after editing the guides:
//   node tools/sync-help.js           update index.html
//   node tools/sync-help.js --check   exit 1 if index.html is out of date
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const htmlPath = path.join(root, 'index.html');
const check = process.argv.includes('--check');
let html = fs.readFileSync(htmlPath, 'utf8');
let changed = false;

for (const [id, file] of [['help-hu', 'usage.md'], ['help-en', 'usage.en.md']]) {
  const md = fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
  if (/<\/script/i.test(md)) throw new Error(`${file} must not contain "</script"`);
  const re = new RegExp(`(<script type="text/markdown" id="${id}">)[\\s\\S]*?(</script>)`);
  if (!re.test(html)) throw new Error(`<script type="text/markdown" id="${id}"> not found in index.html`);
  const next = html.replace(re, (_, open, close) => `${open}\n${md}${close}`);
  if (next !== html) { changed = true; html = next; }
}

if (check) {
  if (changed) { console.error('index.html is out of date: run node tools/sync-help.js'); process.exit(1); }
  console.log('help is up to date');
} else {
  fs.writeFileSync(htmlPath, html);
  console.log(changed ? 'index.html updated' : 'index.html already up to date');
}
