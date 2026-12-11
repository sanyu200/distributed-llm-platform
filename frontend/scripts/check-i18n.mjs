import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const LOCALES = ['en', 'fr', 'ar']
const DIR = 'src/i18n/locales'
const SAME_OK = new Set(['Message', 'Assistant', 'Expertise'])
const errors = []
const warnings = []

/* ---- JSON.parse hides duplicate keys, so scan the raw text ---- */
function findDuplicates(text) {
  const dups = []
  const stack = []
  let i = 0
  const readString = () => {
    let s = ''
    i++
    while (text[i] !== '"') {
      if (text[i] === '\\') { s += text[i] + text[i + 1]; i += 2 } else s += text[i++]
    }
    i++
    return s
  }
  while (i < text.length) {
    const c = text[i]
    const top = stack[stack.length - 1]
    if (c === '"') {
      const s = readString()
      if (top?.type === 'obj' && top.expectKey) {
        if (top.keys.has(s)) dups.push([top.path, s].filter(Boolean).join('.'))
        top.keys.add(s)
        top.lastKey = s
        top.expectKey = false
      }
    } else if (c === '{' || c === '[') {
      const path = top ? (top.type === 'obj' ? [top.path, top.lastKey].filter(Boolean).join('.') : top.path) : ''
      stack.push({ type: c === '{' ? 'obj' : 'arr', keys: new Set(), path, expectKey: c === '{', lastKey: '' })
      i++
    } else if (c === '}' || c === ']') {
      stack.pop()
      i++
    } else {
      if (c === ',' && top?.type === 'obj') top.expectKey = true
      i++
    }
  }
  return dups
}

function flatten(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === 'object') flatten(v, key, out)
    else out[key] = String(v)
  }
  return out
}

const placeholders = (s) => [...s.matchAll(/\{\{\s*\w+\s*\}\}/g)].map((m) => m[0].replace(/\s/g, '')).sort().join(',')
const tags = (s) => [...s.matchAll(/<\/?\w+>/g)].map((m) => m[0]).sort().join(',')
const stripPlaceholders = (s) => s.replace(/\{\{.*?\}\}/g, '').replace(/<\/?\w+>/g, '')

/* ---- load ---- */
const flat = {}
for (const l of LOCALES) {
  const text = readFileSync(join(DIR, `${l}.json`), 'utf8')
  findDuplicates(text).forEach((d) => errors.push(`${l}.json: duplicate key "${d}" (the later one silently wins)`))
  flat[l] = flatten(JSON.parse(text))
}

/* ---- parity ---- */
for (const l of ['fr', 'ar']) {
  for (const key of Object.keys(flat.en)) {
    if (!(key in flat[l])) { errors.push(`${l}.json: missing key "${key}"`); continue }
    if (placeholders(flat.en[key]) !== placeholders(flat[l][key])) errors.push(`${l}.json: placeholders differ at "${key}"`)
    if (tags(flat.en[key]) !== tags(flat[l][key])) errors.push(`${l}.json: tags differ at "${key}"`)

    const en = stripPlaceholders(flat.en[key])
    const val = stripPlaceholders(flat[l][key])
    const letters = (val.match(/[A-Za-z]/g) || []).length
    if (l === 'ar' && letters >= 4 && !/[\u0600-\u06FF]/.test(val)) {
      warnings.push(`ar.json: "${key}" has no Arabic text (untranslated?)`)
    }
    if (l === 'fr' && letters >= 4 && flat[l][key] === flat.en[key] && !SAME_OK.has(en.trim())) {
      warnings.push(`fr.json: "${key}" is identical to English (untranslated?)`)
    }
  }
  for (const key of Object.keys(flat[l])) {
    if (!(key in flat.en)) errors.push(`${l}.json: extra key "${key}" (not in en.json)`)
  }
}

/* ---- keys used in code ---- */
function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, files)
    else if (/\.(js|jsx)$/.test(name)) files.push(p)
  }
  return files
}
const namespaces = new Set(Object.keys(flat.en).map((k) => k.split('.')[0]))
const literal = new RegExp(`['"\`]((?:${[...namespaces].join('|')})\\.[A-Za-z0-9_]+(?:\\.[A-Za-z0-9_]+)*)['"\`]`, 'g')
const i18nKeyAttr = /i18nKey="([^"]+)"/g
for (const file of walk('src')) {
  const code = readFileSync(file, 'utf8')
  for (const re of [literal, i18nKeyAttr]) {
    for (const m of code.matchAll(re)) {
      if (!(m[1] in flat.en)) errors.push(`${file}: key "${m[1]}" is not in en.json`)
    }
  }
}

/* ---- report ---- */
warnings.forEach((w) => console.warn('WARN ', w))
errors.forEach((e) => console.error('ERROR', e))
console.log(`\n${Object.keys(flat.en).length} English keys checked. ${errors.length} error(s), ${warnings.length} warning(s).`)
console.log('Keys built dynamically (e.g. t(`nav.${x}`)) are only checked for parity between languages.')
process.exit(errors.length ? 1 : 0)