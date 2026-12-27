// Process footnotes
//
'use strict'

/// /////////////////////////////////////////////////////////////////////////////
// Renderer partials

function render_attrs (token, className, slf) {
  if (!token.attrs) return ` class="${className}"`

  // Merge classes without modifying the token.
  const attrs = [['class', className]]
  for (const attr of token.attrs) {
    if (attr[0] === 'class') attrs[0][1] += ` ${attr[1]}`
    else attrs.push(attr)
  }

  return slf.renderAttrs({ attrs })
}

function render_footnote_anchor_name (tokens, idx, options, env/*, slf */) {
  const n = Number(tokens[idx].meta.id + 1).toString()
  let prefix = ''

  if (typeof env.docId === 'string') prefix = `-${env.docId}-`

  return prefix + n
}

function render_footnote_caption (tokens, idx/*, options, env, slf */) {
  let n = Number(tokens[idx].meta.id + 1).toString()

  if (tokens[idx].meta.subId > 0) n += `:${tokens[idx].meta.subId}`

  return `[${n}]`
}

function render_footnote_ref (tokens, idx, options, env, slf) {
  const id = slf.rules.footnote_anchor_name(tokens, idx, options, env, slf)
  const caption = slf.rules.footnote_caption(tokens, idx, options, env, slf)
  let refid = id

  if (tokens[idx].meta.subId > 0) refid += `:${tokens[idx].meta.subId}`

  const attrs = render_attrs(tokens[idx], 'footnote-ref', slf)
  return `<sup${attrs}><a href="#fn${id}" id="fnref${refid}">${caption}</a></sup>`
}

function render_footnote_block_open (tokens, idx, options) {
  return (options.xhtmlOut ? '<hr class="footnotes-sep" />\n' : '<hr class="footnotes-sep">\n') +
         '<section class="footnotes">\n' +
         '<ol class="footnotes-list">\n'
}

function render_footnote_block_close () {
  return '</ol>\n</section>\n'
}

function render_footnote_open (tokens, idx, options, env, slf) {
  let id = slf.rules.footnote_anchor_name(tokens, idx, options, env, slf)

  if (tokens[idx].meta.subId > 0) id += `:${tokens[idx].meta.subId}`

  const attrs = render_attrs(tokens[idx], 'footnote-item', slf)
  return `<li id="fn${id}"${attrs}>`
}

function render_footnote_close () {
  return '</li>\n'
}

function render_footnote_anchor (tokens, idx, options, env, slf) {
  let id = slf.rules.footnote_anchor_name(tokens, idx, options, env, slf)

  if (tokens[idx].meta.subId > 0) id += `:${tokens[idx].meta.subId}`

  const attrs = render_attrs(tokens[idx], 'footnote-backref', slf)
  /* ↩ with escape code to prevent display as Apple Emoji on iOS */
  return ` <a href="#fnref${id}"${attrs}>\u21a9\uFE0E</a>`
}

// Return the closing bracket of a Pandoc footnote marker [^label], or -1.
function find_footnote_label_end (src, start, max) {
  if (start + 4 > max) return -1
  if (src.charCodeAt(start) !== 0x5B /* [ */) return -1
  if (src.charCodeAt(start + 1) !== 0x5E /* ^ */) return -1

  for (let pos = start + 2; pos < max; pos++) {
    const ch = src.charCodeAt(pos)
    if (ch === 0x5D /* ] */) return pos === start + 2 ? -1 : pos

    // Stop at '[' so successive markers cannot scan the same suffix.
    if (ch === 0x5B /* [ */ || ch === 0x5E /* ^ */) return -1
    if (ch === 0x20 || ch === 0x09 || ch === 0x0A || ch === 0x0D) return -1
  }

  return -1
}

export default function footnote_plugin (md) {
  const parseLinkLabel = md.helpers.parseLinkLabel
  const isSpace = md.utils.isSpace

  md.renderer.rules.footnote_ref = render_footnote_ref
  md.renderer.rules.footnote_block_open = render_footnote_block_open
  md.renderer.rules.footnote_block_close = render_footnote_block_close
  md.renderer.rules.footnote_open = render_footnote_open
  md.renderer.rules.footnote_close = render_footnote_close
  md.renderer.rules.footnote_anchor = render_footnote_anchor

  // helpers (only used in other rules, no tokens are attached to those)
  md.renderer.rules.footnote_caption = render_footnote_caption
  md.renderer.rules.footnote_anchor_name = render_footnote_anchor_name

  // Process footnote block definition
  function footnote_def (state, startLine, endLine, silent) {
    const start = state.bMarks[startLine] + state.tShift[startLine]
    const max = state.eMarks[startLine]
    const labelEnd = find_footnote_label_end(state.src, start, max)
    if (labelEnd < 0 || labelEnd + 1 >= max) return false
    if (state.src.charCodeAt(labelEnd + 1) !== 0x3A /* : */) return false
    if (silent) return true

    if (!state.env.footnotes) state.env.footnotes = {}
    if (!state.env.footnotes.refs) state.env.footnotes.refs = {}
    const label = state.src.slice(start + 2, labelEnd)
    state.env.footnotes.refs[`:${label}`] = -1

    const token_fref_o = new state.Token('footnote_reference_open', '', 1)
    token_fref_o.meta = { label }
    token_fref_o.level = state.level++
    state.tokens.push(token_fref_o)

    const oldBMark = state.bMarks[startLine]
    const oldTShift = state.tShift[startLine]
    const oldSCount = state.sCount[startLine]
    const oldParentType = state.parentType

    const posAfterColon = labelEnd + 2
    const initial = state.sCount[startLine] + posAfterColon - start
    let offset = initial
    let pos = posAfterColon

    while (pos < max) {
      const ch = state.src.charCodeAt(pos)

      if (isSpace(ch)) {
        if (ch === 0x09) {
          offset += 4 - offset % 4
        } else {
          offset++
        }
      } else {
        break
      }

      pos++
    }

    state.tShift[startLine] = pos - posAfterColon
    state.sCount[startLine] = offset - initial

    state.bMarks[startLine] = posAfterColon
    state.blkIndent += 4
    state.parentType = 'footnote'

    if (state.sCount[startLine] < state.blkIndent) {
      state.sCount[startLine] += state.blkIndent
    }

    state.md.block.tokenize(state, startLine, endLine, true)

    state.parentType = oldParentType
    state.blkIndent -= 4
    state.tShift[startLine] = oldTShift
    state.sCount[startLine] = oldSCount
    state.bMarks[startLine] = oldBMark

    const token_fref_c = new state.Token('footnote_reference_close', '', -1)
    token_fref_c.level = --state.level
    state.tokens.push(token_fref_c)

    return true
  }

  // Process inline footnotes (^[...])
  function footnote_inline (state, silent) {
    const max = state.posMax
    const start = state.pos

    if (start + 2 >= max) return false
    if (state.src.charCodeAt(start) !== 0x5E/* ^ */) return false
    if (state.src.charCodeAt(start + 1) !== 0x5B/* [ */) return false

    const labelStart = start + 2
    const labelEnd = parseLinkLabel(state, start + 1)

    // parser failed to find ']', so it's not a valid note
    if (labelEnd < 0) return false

    if (!silent) {
      if (!state.env.footnotes) state.env.footnotes = {}
      if (!state.env.footnotes.list) state.env.footnotes.list = []

      // Reserve this note's id before nested notes add their own entries.
      const list = state.env.footnotes.list
      const note = { content: state.src.slice(labelStart, labelEnd), tokens: [] }
      const token = state.push('footnote_ref', '', 0)
      token.meta = { id: list.length }
      list.push(note)

      if (labelStart < labelEnd) {
        // As in markdown-it's image rule, keep the source and cached bracket
        // positions, but give this note its own tokens and emphasis delimiters.
        const { tokens, tokens_meta, delimiters, _prev_delimiters, level, linkLevel } = state

        state.pos = labelStart
        state.posMax = labelEnd
        state.tokens = note.tokens
        state.tokens_meta = []
        state.delimiters = []
        state._prev_delimiters = []
        state.level = state.pendingLevel = 0
        state.linkLevel = 0

        state.md.inline.tokenize(state)
        for (const rule of state.md.inline.ruler2.getRules('')) { rule(state) }

        state.tokens = tokens
        state.tokens_meta = tokens_meta
        state.delimiters = delimiters
        state._prev_delimiters = _prev_delimiters
        state.level = state.pendingLevel = level
        state.linkLevel = linkLevel
      }
    }

    state.pos = labelEnd + 1
    state.posMax = max
    return true
  }

  // Process footnote references ([^...])
  function footnote_ref (state, silent) {
    if (!state.env.footnotes || !state.env.footnotes.refs) return false

    const max = state.posMax
    const start = state.pos
    const labelEnd = find_footnote_label_end(state.src, start, max)
    if (labelEnd < 0) return false

    const label = state.src.slice(start + 2, labelEnd)
    if (typeof state.env.footnotes.refs[`:${label}`] === 'undefined') return false

    if (!silent) {
      if (!state.env.footnotes.list) state.env.footnotes.list = []

      let footnoteId

      if (state.env.footnotes.refs[`:${label}`] < 0) {
        footnoteId = state.env.footnotes.list.length
        state.env.footnotes.list[footnoteId] = { label, count: 0 }
        state.env.footnotes.refs[`:${label}`] = footnoteId
      } else {
        footnoteId = state.env.footnotes.refs[`:${label}`]
      }

      const footnoteSubId = state.env.footnotes.list[footnoteId].count
      state.env.footnotes.list[footnoteId].count++

      const token = state.push('footnote_ref', '', 0)
      token.meta = { id: footnoteId, subId: footnoteSubId, label }
    }

    state.pos = labelEnd + 1
    state.posMax = max
    return true
  }

  // Glue footnote tokens to end of token stream
  function footnote_tail (state) {
    if (!state.env.footnotes) { return }

    const refTokens = {}
    const body = []
    const parents = []
    let current = body

    // After a definition, resume writing to the document or the enclosing note.
    for (const tok of state.tokens) {
      if (tok.type === 'footnote_reference_open') {
        parents.push(current)
        current = []
        // prepend ':' to avoid conflict with Object.prototype members
        refTokens[`:${tok.meta.label}`] = current
      } else if (tok.type === 'footnote_reference_close') {
        current = parents.pop()
      } else {
        current.push(tok)
      }
    }
    state.tokens = body

    if (!state.env.footnotes.list) { return }
    const list = state.env.footnotes.list

    state.tokens.push(new state.Token('footnote_block_open', '', 1))

    for (let i = 0, l = list.length; i < l; i++) {
      const token_fo = new state.Token('footnote_open', '', 1)
      token_fo.meta = { id: i, label: list[i].label }
      state.tokens.push(token_fo)

      if (list[i].tokens) {
        const token_po = new state.Token('paragraph_open', 'p', 1)
        token_po.block = true

        const token_i = new state.Token('inline', '', 0)
        token_i.children = list[i].tokens
        token_i.content = list[i].content

        const token_pc = new state.Token('paragraph_close', 'p', -1)
        token_pc.block = true

        state.tokens.push(token_po, token_i, token_pc)
      } else if (list[i].label) {
        const tokens = refTokens[`:${list[i].label}`]
        if (tokens) {
          for (const token of tokens) state.tokens.push(token)
        }
      }

      let lastParagraph

      if (state.tokens[state.tokens.length - 1].type === 'paragraph_close') {
        lastParagraph = state.tokens.pop()
      } else {
        lastParagraph = null
      }

      const t = list[i].count > 0 ? list[i].count : 1
      for (let j = 0; j < t; j++) {
        const token_a = new state.Token('footnote_anchor', '', 0)
        token_a.meta = { id: i, subId: j, label: list[i].label }
        state.tokens.push(token_a)
      }

      if (lastParagraph) {
        state.tokens.push(lastParagraph)
      }

      state.tokens.push(new state.Token('footnote_close', '', -1))
    }

    state.tokens.push(new state.Token('footnote_block_close', '', -1))
  }

  md.block.ruler.before('reference', 'footnote_def', footnote_def, { alt: ['paragraph', 'reference'] })
  md.inline.ruler.after('image', 'footnote_inline', footnote_inline)
  md.inline.ruler.after('footnote_inline', 'footnote_ref', footnote_ref)
  md.core.ruler.after('inline', 'footnote_tail', footnote_tail)
};
