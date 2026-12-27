import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { describe, it } from 'node:test'
import markdownit from 'markdown-it'
import { generateTests } from './helpers.mjs'

import footnote from '../index.mjs'

describe('footnote.txt', function () {
  const md = markdownit({ linkify: true }).use(footnote)

  // Check that defaults work correctly
  generateTests(fileURLToPath(new URL('fixtures/footnote.txt', import.meta.url)), md)
})

describe('custom docId in env', function () {
  const md = markdownit().use(footnote)

  // Now check that using `env.docId` works to prefix IDs
  generateTests(fileURLToPath(new URL('fixtures/footnote-prefixed.txt', import.meta.url)), md, { docId: 'test-doc-id' })
})

it('renders token attributes on the corresponding footnote elements (#61)', function () {
  const md = markdownit().use(footnote)
  const env = {}
  const tokens = md.parse('^[note]', env)
  const ref = tokens.find(t => t.type === 'inline').children[0]
  const item = tokens.find(t => t.type === 'footnote_open')
  const anchor = tokens.find(t => t.type === 'footnote_anchor')

  ref.attrPush(['class', 'extra'])
  item.attrSet('data-label', 'a & b')
  anchor.attrJoin('class', 'back')
  anchor.attrSet('aria-label', 'Back to text')

  const html = md.renderer.render(tokens, md.options, env)
  assert.match(html, /<sup class="footnote-ref extra"><a href="#fn1" id="fnref1">/)
  assert.match(html, /<li id="fn1" class="footnote-item" data-label="a &amp; b">/)
  assert.match(html, /<a href="#fnref1" class="footnote-backref back" aria-label="Back to text">/)
  assert.equal(ref.attrGet('class'), 'extra')
})

it('keeps the order of inline and referenced footnotes', function () {
  const md = markdownit().use(footnote)
  const tokens = md.parse('^[one] [^ref] ^[three]\n\n[^ref]: two', {})
  const content = tokens.filter(t => t.type === 'inline').map(t => t.content)
  assert.deepEqual(content.slice(1), ['one', 'two', 'three'])
})

it('rejects tabs, opening brackets and carets in footnote labels', function () {
  const md = markdownit().use(footnote)

  for (const label of ['a\tb', 'a[b', 'a^b']) {
    const ref = `[^${label}]`
    assert.equal(md.render(`${ref}: two words`), `<p>${ref}: two words</p>\n`)

    // Check the reference even when the definition was supplied externally.
    const env = { footnotes: { refs: { [`:${label}`]: -1 } } }
    assert.equal(md.renderInline(ref, env), ref)
  }
})

it('shares the inline parser state across nested footnotes', function () {
  const md = markdownit().use(footnote)
  const states = new Set()
  md.inline.ruler2.push('track_states', state => { states.add(state) })

  const html = md.render('*before ^[outer ^[**inner**]] after*')
  assert.equal(states.size, 1)
  assert.match(html, /<em>before .* after<\/em>/)
  assert.match(html, /outer <sup class="footnote-ref"><a href="#fn2"/)
  assert.match(html, /<li id="fn2" class="footnote-item"><p><strong>inner<\/strong>/)
})

describe('Pathological', function () {
  const md = markdownit().use(footnote)

  it('many footnotes', function () {
    const start = performance.now()
    md.render('^[x]'.repeat(50000))
    assert.ok(performance.now() - start < 5000)
  })

  it('many unclosed footnote references', function () {
    const start = performance.now()
    md.render('[^a]: x\n\n' + '[^'.repeat(150000))
    assert.ok(performance.now() - start < 5000)
  })
})
