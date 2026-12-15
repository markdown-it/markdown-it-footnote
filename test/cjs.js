'use strict'

const assert = require('node:assert')
const { describe, it } = require('node:test')
const fn = require('../')

describe('CJS', () => {
  it('require', () => {
    assert.ok(typeof fn === 'function')
  })
})
