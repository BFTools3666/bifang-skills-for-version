import assert from 'node:assert/strict';
import test from 'node:test';
import { summarizeProjectVersions, verifyReleaseVersion } from '../.agents/skills/bifang-workflow-version/scripts/project-version.mjs';

test('checks release versions at the existing component bounds', () => {
  const maximum = '18446744073709551615.99.99';
  assert.equal(verifyReleaseVersion(maximum), maximum);
  assert.equal(verifyReleaseVersion('0.0.0'), '0.0.0');
  for (const version of [null, 'v1.2.3', '01.2.3', '1.02.3', '1.2.03', '1.2.3-beta.1', '202611301812']) {
    assert.throws(() => verifyReleaseVersion(version), /发布版本须使用 x\.y\.z/u);
  }
  assert.throws(() => verifyReleaseVersion('18446744073709551616.0.0'), /major must be within/u);
  for (const version of ['1.100.0', '1.0.100']) {
    assert.throws(() => verifyReleaseVersion(version), /minor and patch components must be within/u);
  }
});

test('checks that project adapters have matching version sources', () => {
  const sources = [
    { capability: 'plasmo-extension.adapter', version: '1.0.0' },
    { capability: 'react-web.adapter', version: '1.0.0' },
  ];
  assert.deepEqual(summarizeProjectVersions(sources), { version: '1.0.0', sources });
  assert.throws(() => summarizeProjectVersions([]), /至少一个项目版本来源/u);
  assert.throws(() => summarizeProjectVersions([{ capability: 'rust-server.adapter', version: ' ' }]),
    /rust-server\.adapter 没有返回有效/u);
  assert.throws(() => summarizeProjectVersions([sources[0], { ...sources[1], version: '2.0.0' }]),
    /plasmo-extension\.adapter=1\.0\.0、react-web\.adapter=2\.0\.0/u);
});
