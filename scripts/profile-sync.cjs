const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')

const root = path.resolve(__dirname, '..')
const files = ['README.md', 'README.zh-TW.md', 'README.ja.md']
const languages = ['English', '繁體中文', '日本語']
const links = ['https://github.com/wgshtg', './README.zh-TW.md', './README.ja.md']
const navigation = languages.map((_, active) => languages.map((name, i) =>
  i === active ? '**' + name + '**' : '[' + name + '](' + links[i] + ')'
).join(' · '))

// Each profile keeps one paragraph, heading, list item or group of tags per line.
function rows(text) {
  return text.split(/\r?\n/).map((text, i) => ({ text, line: i + 1 }))
    .slice(1).filter(row => row.text.trim())
}

function shape(line) {
  return line.match(/^(?:#{1,6} | *- |> |\*\*|\x60)/)?.[0] || 'paragraph'
}

const urls = line => Array.from(line.matchAll(/\]\(([^)]+)\)/g), m => m[1])
const tags = line => Array.from(line.matchAll(/\x60([^\x60]+)\x60/g), m => m[1])
const terms = {
  'Multi-factor authentication': ['多因素驗證', '多要素認証'],
  'Role-based access control': ['以角色為基礎的存取控制', 'ロールベースのアクセス制御']
}

function key(line) {
  return line.trim().replace(/\\$/, '').replace(/\s+/g, ' ')
}

function memory(before) {
  const [source, ...translations] = before.map(rows)
  const pairs = new Map()
  for (const target of translations) assert.equal(target.length, source.length, 'Unaligned baseline')
  source.forEach((row, i) => {
    const pair = translations.map(target => target[i].text)
    const id = key(row.text)
    if (pairs.has(id)) assert.deepEqual(pairs.get(id), pair, 'Ambiguous translation for ' + id)
    pairs.set(id, pair)
  })
  return pairs
}

function plan(before, english) {
  const pairs = memory(before)
  return rows(english).filter(row => !pairs.has(key(row.text)))
}

function validate(before, current) {
  const [source, ...translations] = current.map(rows)
  const pairs = memory(before)
  const errors = []
  current.forEach((doc, i) => {
    if (doc.split(/\r?\n/, 1)[0] !== navigation[i]) errors.push(files[i] + ': invalid language selector')
  })
  translations.forEach((target, lang) => {
    const file = files[lang + 1]
    if (target.length !== source.length) {
      errors.push(file + ': expected ' + source.length + ' content rows, got ' + target.length)
      return
    }
    const previous = new Map([...pairs].map(([id, pair]) => [key(pair[lang]), id]))
    source.forEach(({text: en, line}, i) => {
      const {text: local, line: localLine} = target[i]
      const fail = reason => errors.push(file + ':' + localLine + ' (README.md:' + line + ') ' + reason)
      if (shape(local) !== shape(en)) fail('different Markdown structure')
      if (JSON.stringify(urls(local)) !== JSON.stringify(urls(en))) fail('different link targets')
      const expectedTags = tags(en).map(tag => terms[tag]?.[lang] ?? tag)
      if (JSON.stringify(tags(local)) !== JSON.stringify(expectedTags)) fail('different technology tags')
      const oldSource = previous.get(key(local))
      if (oldSource && oldSource !== key(en) && key(pairs.get(key(en))?.[lang] || '') !== key(local)) {
        fail('stale or misplaced translation')
      }
      if (shape(en) !== '\x60' && /[a-zA-Z]/.test(en) && key(local) === key(en)) {
        fail('untranslated English text')
      }
    })
  })
  if (errors.length) throw new Error(errors.join('\n'))
}

function render(before, english, edits) {
  const pairs = memory(before)
  const pending = plan(before, english).map(row => String(row.line))
  assert.deepEqual(Object.keys(edits), pending, 'Provide exactly the line numbers listed by plan')
  const result = [english, ...[1, 2].map(lang => english.split(/\r?\n/).map((text, i) => {
    if (i === 0) return navigation[lang]
    if (!text.trim()) return ''
    const pair = pairs.get(key(text)) ?? edits[i + 1]
    assert.ok(Array.isArray(pair) && pair.length === 2 &&
      pair.every(s => typeof s === 'string' && s.trim() && !/[\r\n]/.test(s)), 'Invalid pair at line ' + (i + 1))
    return pair[lang - 1]
  }).join('\n'))]
  validate(before, result)
  return result
}

function baseline() {
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' })
  let base = 'origin/main'
  if (process.env.GITHUB_ACTIONS === 'true') {
    const event = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'))
    base = event.pull_request?.base.sha || event.before || 'origin/main'
    if (/^0+$/.test(base)) base = 'origin/main'
    if (base !== 'origin/main') assert.match(base, /^[a-f0-9]{40}$/)
  }
  const ref = git('merge-base', base, 'HEAD').trim()
  return files.map(file => git('show', ref + ':' + file))
}

function main([command = 'check', editFile]) {
  const before = baseline()
  const current = files.map(file => fs.readFileSync(path.join(root, file), 'utf8'))
  if (command === 'plan') {
    console.log(JSON.stringify(plan(before, current[0]), null, 2))
    return
  }
  if (command === 'sync') {
    const edits = editFile ? JSON.parse(fs.readFileSync(editFile, 'utf8')) : {}
    const result = render(before, current[0], edits)
    for (const i of [1, 2]) {
      assert.ok(current[i] === before[i] || current[i] === result[i],
        files[i] + ' has edits. Preserve them and update affected rows directly, then run check.')
    }
    for (const i of [1, 2]) {
      if (current[i] !== result[i]) fs.writeFileSync(path.join(root, files[i]), result[i])
    }
  } else {
    assert.equal(command, 'check', 'Use plan, sync [translations.json] or check')
    validate(before, current)
  }
  console.log('PASS: profile translations match the source structure and change set')
}

module.exports = { files, languages, plan, render, validate }
if (require.main === module) main(process.argv.slice(2))
