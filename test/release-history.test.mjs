import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { calculateReleaseVersion, nextProductVersion } from '../.agents/skills/bifang-workflow-version/scripts/project-version.mjs';

function repository(t) {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'bifang-versions-'));
  t.after(() => fs.rmSync(scratch, { recursive: true, force: true }));
  const root = path.join(scratch, 'repository');
  fs.mkdirSync(root);
  const globalConfig = path.join(scratch, 'gitconfig');
  fs.writeFileSync(globalConfig, '');
  const env = { ...process.env, GIT_CONFIG_GLOBAL: globalConfig, GIT_CONFIG_NOSYSTEM: '1' };
  const git = (...args) => execFileSync('git', ['-C', root, ...args], { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  git('init', '--initial-branch=main', '--template=');
  git('config', 'user.name', '版本测试');
  git('config', 'user.email', 'tester@example.invalid');
  function commit(file, message, content = message) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), content);
    git('add', '--', file);
    git('commit', '-m', message);
    return git('rev-parse', 'HEAD');
  }
  commit('README.md', 'chore: 建立版本基线');
  const plan = (overrides = {}) => calculateReleaseVersion({ repositoryRoot: root, currentVersion: '1.2.7', ...overrides });
  return { root, git, commit, plan };
}

test('increments at most once and retains the existing component bounds and carries', () => {
  assert.equal(nextProductVersion('1.2.7', ['feature', 'feature', 'fixed']), '1.3.0');
  assert.equal(nextProductVersion('1.2.99', ['fixed', 'fixed']), '1.3.0');
  assert.equal(nextProductVersion('1.99.5', ['feature']), '2.0.0');
  assert.equal(nextProductVersion('1.99.99', ['fixed']), '2.0.0');
  assert.equal(nextProductVersion('18446744073709551614.99.99', ['fixed']), '18446744073709551615.0.0');
  assert.throws(() => nextProductVersion('18446744073709551615.99.99', ['fixed']), /major must be within/u);
});

test('identifies incoming PRs from merged history after deletion and skips a reverted feature', t => {
  const { git, commit, plan } = repository(t);
  assert.equal(plan().action, 'initial');
  assert.equal(plan().buildNumberIncrement, null);
  git('tag', 'v1.2.7');
  git('switch', '-c', 'feature-2026-12-01-search');
  commit('search.js', 'test: 覆盖搜索流程');
  git('switch', 'main');
  commit('reader.js', 'fix(reader): 修复翻页');
  git('merge', '--no-ff', 'feature-2026-12-01-search', '-m', 'Merge pull request #4 from team/feature-2026-12-01-search');
  const merge = git('rev-parse', 'HEAD');
  git('branch', '-d', 'feature-2026-12-01-search');
  assert.deepEqual(plan().changes, ['feature', 'fixed']);
  assert.equal(plan().expectedVersion, '1.3.0');
  git('revert', '--no-edit', '-m', '1', merge);
  assert.deepEqual(plan().changes, ['fixed']);
  assert.equal(plan().expectedVersion, '1.2.8');
  const refactor = commit('reader.js', 'chore: 整理模块\n\nBifang-Change-Type: reconstructor', '重构');
  git('tag', 'v1.2.8-beta.20261201', refactor);
  assert.equal(plan({ channel: 'beta' }).action, 'unchanged');
  assert.equal(plan({ channel: 'release' }).action, 'promote');
  assert.equal(plan({ channel: 'release' }).buildNumberIncrement, 0);
  commit('reader.js', 'refactor: 提取读操作');
  assert.deepEqual(plan().changes, ['reconstructor']);
  assert.equal(plan().action, 'unchanged');
  assert.equal(plan().buildNumberIncrement, 0);
});

test('uses member-specific baselines, tracked custom tags and consumed shared libraries', t => {
  const { git, commit, plan } = repository(t);
  const member = { id: 'web', directory: 'web' };
  const custom = 'web/custom-1.4.2';
  const context = { project: 'web', tag: custom, channel: 'release', version: '1.4.2' };
  commit('.harness/projects/web/release-context.json', 'chore(release): 发布 v1.4.2', JSON.stringify(context));
  git('tag', custom);
  git('tag', 'api/v9.9.9');
  git('tag', 'web/unrelated-9.9.9');
  git('switch', '-c', 'unused');
  commit('web/unused.js', 'feat: 尚未合并');
  git('tag', 'web/v2.0.0');
  git('switch', 'main');
  commit('api/something', 'feat: 添加接口');
  const options = { member, sharedPaths: ['framework/core'] };
  assert.equal(plan(options).action, 'unchanged');
  commit('.harness/projects/api/stages.json', 'feat: 新增其他成员门禁');
  assert.equal(plan(options).action, 'unchanged');
  commit('.harness/projects/web/stages.json', 'fix: 修正本成员验证命令');
  assert.deepEqual(plan(options).changes, ['fixed']);
  git('commit', '--allow-empty', '-m', 'feat: 无文件变更');
  commit('framework/core/lib.rs', 'chore: 修复共享业务逻辑\n\nBifang-Change-Type: fixed');
  assert.deepEqual(plan(options), { previousVersion: '1.4.2', baselineTag: custom, baselineHead: git('rev-parse', custom),
    changes: ['fixed'], expectedVersion: '1.4.3', buildNumberIncrement: 1, action: 'bump' });
  git('tag', '-d', custom);
  assert.throws(() => plan(options), /同步完整发布历史/u);
});

test('recommends one build number increment for changes to every public version component', t => {
  const { git, commit, plan } = repository(t);
  for (const [previousVersion, change, expectedVersion] of [
    ['1.2.3', 'fix: 修复翻页', '1.2.4'],
    ['1.2.99', 'fix: 修复搜索', '1.3.0'],
    ['1.3.8', 'feat: 添加筛选', '1.4.0'],
    ['1.99.99', 'fix: 修复筛选', '2.0.0'],
  ]) {
    git('tag', 'v' + previousVersion);
    commit('reader.js', change);
    const result = plan({ currentVersion: expectedVersion });
    assert.equal(result.expectedVersion, expectedVersion);
    assert.equal(result.buildNumberIncrement, 1);
  }
});

test('recognizes a squash title and ignores features that leave no net change', t => {
  const { git, commit, plan } = repository(t);
  git('tag', 'v1.2.7');
  commit('feature', 'feat: 开放新入口 (#12)');
  assert.equal(plan().expectedVersion, '1.3.0');
  git('revert', '--no-edit', 'HEAD');
  assert.deepEqual(plan().changes, []);
  assert.equal(plan().action, 'unchanged');
});

test('does not infer a patch if another effective change is unclassified', t => {
  const { git, commit, plan } = repository(t);
  git('tag', 'v1.2.7');
  commit('known.js', 'fix: 修复已知错误');
  commit('unknown.js', '修改业务规则');
  assert.throws(() => plan(), /发布差异缺少需求分类/u);
});

test('reverting a merged feature in the same file retains only an independent fix', t => {
  const { git, commit, plan } = repository(t);
  const lines = Array.from({ length: 20 }, (_, i) => 'line ' + i).join('\n') + '\n';
  commit('shared', 'chore: 准备共享文件', lines);
  git('tag', 'v1.2.7');
  git('switch', '-c', 'feature-20261201-entry');
  commit('shared', 'feat: 新增条目', lines.replace('line 0', 'feature'));
  git('switch', 'main');
  commit('shared', 'fix: 修复同文件另一处', lines.replace('line 19', 'fixed'));
  git('merge', '--no-ff', 'feature-20261201-entry', '-m', 'Merge pull request #7 from team/feature-20261201-entry');
  git('revert', '--no-edit', '-m', '1', 'HEAD');
  assert.deepEqual(plan().changes, ['fixed']);
});

test('requires a previously published channel commit to reach another maintainer’s main', t => {
  const { git, commit, plan } = repository(t);
  const sourceHead = git('rev-parse', 'HEAD');
  git('switch', '-c', 'release');
  commit('.harness/release-context.json', 'chore(release): 发布 v1.2.7',
    JSON.stringify({ sourceHead, version: '1.2.7', tag: 'releases/custom-1.2.7', channel: 'release' }));
  git('tag', 'releases/custom-1.2.7');
  git('switch', 'main');
  commit('fixed', 'fix: 更新边界');
  assert.throws(() => plan(), /已有发布标签.*经 PR 合入主分支/u);
  git('merge', '--no-ff', 'release', '-m', 'Merge branch release');
  assert.equal(plan().expectedVersion, '1.2.8');
});

test('reads the standard change trailer even with a custom Git trailer separator', t => {
  const { git, commit, plan } = repository(t);
  git('tag', 'v1.2.7');
  git('config', 'trailer.separators', '=');
  commit('search.js', '增加搜索入口\n\nBifang-Change-Type: feature');
  const result = plan();
  assert.deepEqual(result.changes, ['feature']);
  assert.equal(result.expectedVersion, '1.3.0');
  assert.equal(git('config', '--get', 'trailer.separators'), '=');
});
