// Static scan of the Polish UI text: every fixed text in .vue templates (text + placeholder/aria-label/title/label
// attributes) and every literal passed to t()/tr() in src. Used by the English coverage test (t11).
import { readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { parse } from '@vue/compiler-sfc'
const ATTRS = new Set(['placeholder', 'aria-label', 'title', 'label', 'header', 'sub-header', 'message', 'cancel-text', 'done-text'])
const files = (dir, ext) => readdirSync(dir).flatMap(f => { const p = path.join(dir, f); return statSync(p).isDirectory() ? files(p, ext) : ext.test(f) ? [p] : [] })
export function scan(root) {
  const out = new Map() // text → first file
  const add = (s, f) => { s = s.replace(/\s+/g, ' ').trim(); if (s && /[A-Za-zĄ-ż]{3}/.test(s) && !out.has(s)) out.set(s, f) }
  for (const f of files(path.join(root, 'src'), /\.vue$/)) {
    const rel = path.relative(root, f), { descriptor } = parse(readFileSync(f, 'utf8'))
    const walk = n => {
      if (n.type === 1) {
        if (n.props?.some(p => p.name === 'data-no-tr')) return
        for (const p of n.props || []) if (p.type === 6 && ATTRS.has(p.name) && p.value) add(p.value.content, rel)
      }
      // text and {{ }} next to each other become ONE text node on the page: keep them as one, {{ }} = \u0001
      let run = []
      const flush = () => { if (run.some(c => c.type === 2)) add(run.map(c => (c.type === 2 ? c.content : '\u0001')).join(''), rel); run = [] }
      for (const c of n.children || []) { if (c.type === 2 || c.type === 5) run.push(c); else { flush(); walk(c) } }
      flush()
      for (const b of n.branches || []) walk(b)
    }
    if (descriptor.template) walk(descriptor.template.ast)
  }
  const call = /\bt(?:r)?\(\s*(['"`])((?:(?!\1)[^\\$]|\\.)*?)\1\s*\)/g
  for (const f of files(path.join(root, 'src'), /\.(vue|js)$/)) {
    if (/i18n/.test(f)) continue
    for (const m of readFileSync(f, 'utf8').matchAll(call)) add(m[2].replace(/\\(.)/g, '$1'), path.relative(root, f))
  }
  // whole UI texts in code: dialog/toast fields, return values, toast()/msg calls – literal, not glued to anything
  const lit = /(?:\b(?:title|message|text|hint|header|sub|label|msg|note|tip|body)\s*:\s*|\breturn\s+|\b(?:toast|showToast|say)\(\s*|emit\(\s*'msg',\s*)(['"])((?:(?!\1)[^\\\n$]|\\.)*)\1(?!\s*[+?.[])/g
  for (const f of [...files(path.join(root, 'src/views'), /\.vue$/), ...files(path.join(root, 'src/views'), /\.js$/)]) {
    const src = readFileSync(f, 'utf8'), sc = f.endsWith('.vue') ? src.slice(src.indexOf('<script')) : src
    for (const m of sc.matchAll(lit)) if (/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/.test(m[2]) && !/^[a-z]/.test(m[2])) add(m[2].replace(/\\(.)/g, '$1'), path.relative(root, f))
  }
  return out
}
