import neostandard from 'neostandard'

export default [
  ...neostandard(),
  {
    ignores: ['dist/**', 'coverage/**']
  },
  {
    rules: {
      camelcase: 'off'
    }
  },
  {
    files: ['lib/**', 'index.mjs'],
    languageOptions: { ecmaVersion: 2015 }
  }
]
