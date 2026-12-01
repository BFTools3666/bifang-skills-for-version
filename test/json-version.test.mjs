import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { renderJsonVersion } from '../.agents/skills/bifang-workflow-version/scripts/project-version.mjs';

test('changes only the authoritative JSON value and root npm lock mirrors', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bifang-version-json-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const manifest = '  { "name": "app",\r\n  "count" : 18446744073709551614, "nested": [1, {"version":"0.1.0"}],\r\n' +
    '  "description" : "quote: \\"version\\" and brackets []{}", "versi\\u006fn" : "0.1.0" }\r\n';
  const lock = '{  "packages": { "node_modules/dependency" : {"version":"0.1.0","a":[{},[1]]},' +
    ' "" : { "version" : "0.1.0", "name":"app"} }, "version":"0.1.0", "integer":9007199254740995}\n';
  const shrink = '{"lockfileVersion":1,"version":"0.1.0", "dependencies": { "version": {} } }';
  const contents = { 'package.json': manifest, 'package-lock.json': lock, 'npm-shrinkwrap.json': shrink };
  const updates = {};
  for (const [name, data] of Object.entries(contents)) fs.writeFileSync(path.join(root, name), data);
  const options = { root, currentVersion: '0.1.0', expectedVersion: '0.2.0', ordinaryPath: path.join,
    editText: (relative, transform) => { updates[relative] = transform(contents[relative]); } };
  renderJsonVersion('package.json', options);
  assert.equal(updates['package.json'], manifest.replace('"0.1.0" }\r\n', '"0.2.0" }\r\n'));
  assert.equal(updates['package-lock.json'], lock.replace('"0.1.0", "name"', '"0.2.0", "name"')
    .replace('"0.1.0", "integer"', '"0.2.0", "integer"'));
  assert.equal(updates['npm-shrinkwrap.json'], shrink.replace('0.1.0', '0.2.0'));
  contents['package-lock.json'] = '{"version":"0.1.0","packages":{"":{"version":"9.9.9"}}}';
  assert.throws(() => renderJsonVersion('package.json', options), /镜像.*package-lock.json/u);
  contents['package.json'] = '{"version":"0.1.0","version":"0.1.0"}';
  assert.throws(() => renderJsonVersion('package.json', options), /字段重复/u);
});
