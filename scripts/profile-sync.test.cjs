const test = require('node:test')
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { files, plan, render, validate } = require('./profile-sync.cjs')

const before = [
  '**English** · [繁體中文](./README.zh-TW.md) · [日本語](./README.ja.md)\n\n# Experience\n\n- Tools\n- Systems\n',
  '[English](https://github.com/wgshtg) · **繁體中文** · [日本語](./README.ja.md)\n\n# 經歷\n\n- 工具\n- 系統\n',
  '[English](https://github.com/wgshtg) · [繁體中文](./README.zh-TW.md) · **日本語**\n\n# 経験\n\n- ツール\n- システム\n'
]
const english = before[0].replace('Tools', 'Testing')
const edits = { 5: ['- 測試', '- テスト'] }

test('only changed rows need translations and reviewed text survives', () => {
  assert.deepEqual(plan(before, english), [{ line: 5, text: '- Testing' }])
  assert.deepEqual(render(before, english, edits), [
    english, before[1].replace('工具', '測試'), before[2].replace('ツール', 'テスト')
  ])
  assert.throws(() => render(before, english, {}), /line numbers/)
  assert.throws(() => render(before, english, { 5: ['- 測試'] }), /Invalid pair/)
})

test('reject a stale locale even when another paragraph was edited', () => {
  const current = render(before, english, edits)
  for (const i of [1, 2]) {
    const stale = current.slice()
    stale[i] = before[i].replace('# ', '# New ')
    assert.throws(() => validate(before, stale), /stale or misplaced/)
  }
  assert.throws(() => validate(before, [english, ...before.slice(1)]), /stale/)
  assert.throws(() => render(before, english, { 5: ['- Testing', '- テスト'] }), /untranslated/)
})

test('insertions, moves and deletions follow the English order', () => {
  const reordered = before[0].replace('- Tools\n- Systems', '- Systems\n- Tools')
  assert.throws(() => validate(before, [reordered, ...before.slice(1)]), /misplaced/)
  const added = reordered + '- Testing\n'
  assert.throws(() => validate(before, [added, ...before.slice(1)]), /content rows/)
  const expanded = render(before, added, { 7: edits[5] })
  assert.match(expanded[1], /系統\n- 工具\n- 測試/)
  const reduced = render(expanded, reordered.replace('- Tools\n', ''), {})
  assert.equal(reduced[2], before[2].replace('- ツール\n', ''))
})

test('allow translation improvements but guard links, navigation, tags and structure', () => {
  validate(before, [before[0], before[1].replace('工具', '開發工具'), before[2]])
  for (const [from, to, problem] of [
    ['README.ja.md', 'README.md', /selector/],
    ['- 工具', '工具', /structure/],
    ['工具', '[工具](https://example.org)', /link targets/],
    ['工具', '\x60Git\x60', /technology tags/]
  ]) {
    assert.throws(() => validate(before, [before[0], before[1].replace(from, to), before[2]]), problem)
  }
})

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'profile-test-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  fs.mkdirSync(path.join(dir, 'scripts'))
  const script = path.join(dir, 'scripts/profile-sync.cjs')
  fs.copyFileSync(path.join(__dirname, 'profile-sync.cjs'), script)
  const write = (i, text) => fs.writeFileSync(path.join(dir, files[i]), text)
  const read = i => fs.readFileSync(path.join(dir, files[i]), 'utf8')
  const run = (bin, ...args) => execFileSync(bin, args, {
    cwd: dir, encoding: 'utf8', stdio: 'pipe', env: { ...process.env, GITHUB_ACTIONS: 'false' }
  })
  const git = (...args) => run('git', ...args)
  const cli = (...args) => run(process.execPath, script, ...args)
  git('init', '-q')
  git('config', 'user.name', 'Profile Test')
  git('config', 'user.email', 'test@example.invalid')
  git('config', 'commit.gpgSign', 'false')
  before.forEach((text, i) => write(i, text))
  git('add', ...files)
  git('commit', '-qm', 'Baseline')
  git('update-ref', 'refs/remotes/origin/main', 'HEAD')
  return { dir, script, git, cli, read, write }
}

test('PR and push checks use the event base even after origin/main advances', t => {
  const { dir, script, git, write } = fixture(t)
  const base = git('rev-parse', 'HEAD').trim()
  write(0, english)
  git('commit', '-qam', 'Source only')
  git('update-ref', 'refs/remotes/origin/main', 'HEAD')
  const eventFile = path.join(dir, 'event.json')
  const check = () => execFileSync(process.execPath, [script, 'check'], {
    cwd: dir, encoding: 'utf8', stdio: 'pipe',
    env: { ...process.env, GITHUB_ACTIONS: 'true', GITHUB_EVENT_PATH: eventFile }
  })
  for (const event of [{ before: base }, { pull_request: { base: { sha: base } } }]) {
    fs.writeFileSync(eventFile, JSON.stringify(event))
    assert.throws(check, /stale/)
  }
  const fixed = render(before, english, edits)
  write(1, fixed[1])
  write(2, fixed[2])
  assert.match(check(), /PASS/)
})

test('CLI checks the complete branch, preserves manual edits and syncs both files', t => {
  const { dir, git, cli, read, write } = fixture(t)
  write(0, english)
  git('commit', '-qam', 'English first')
  assert.throws(() => cli('check'), /stale/)
  assert.deepEqual(JSON.parse(cli('plan')), plan(before, english))
  fs.writeFileSync(path.join(dir, 'pairs.json'), JSON.stringify(edits))
  write(2, before[2].replace('経験', '開発経験'))
  assert.throws(() => cli('sync', 'pairs.json'), /has edits/)
  assert.equal(read(1), before[1])
  assert.match(read(2), /開発経験/)
  write(2, before[2])
  cli('sync', 'pairs.json')
  assert.deepEqual(files.map((_, i) => read(i)), render(before, english, edits))
  assert.match(cli('check'), /PASS/)
})
