import { fileURLToPath } from 'node:url'
import { describe } from 'node:test'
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
