/** Loads the app's own TypeScript in plain Node: `require('<app>/load.cjs')('v3/compose')`. The tests run the page's code
 *  with it, and decks (scripts/design/collateral.py) draw with the same drawings as the proposals. */
const fs = require('fs')
const path = require('path')
const Module = require('module')
const ts = require('typescript')

const find = Module._resolveFilename
Module._resolveFilename = (name, ...rest) => find.call(Module, name.startsWith('@/') ? path.join(__dirname, name.slice(2)) : name, ...rest)
const compilerOptions = { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }
for (const kind of ['.ts', '.tsx'])
  require.extensions[kind] = (m, file) => m._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { fileName: file, compilerOptions }).outputText, file)

module.exports = (file) => require(path.join(__dirname, file))
