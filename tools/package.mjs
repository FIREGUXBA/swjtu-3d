import {readFile,writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const base=new URL('../',import.meta.url)
const file=p=>new URL(p,base)
const read=p=>readFile(file(p),'utf8')
const page=(await read('dist/index.html')).replace(/<script id="dev-file-entry">[^<]+<\/script>/,'')
assert(!page.includes('dev-file-entry'))
assert(!/<script[^>]* src=|<link[^>]*stylesheet|\/src\/main.js|\/__proof\//.test(page))
assert(page.includes('data:image/webp;base64')&&page.includes('data:image/jpeg;base64'))
const libraries=['three','lucide','cdt2d','binary-search-bounds','robust-in-sphere','robust-orientation',
  'robust-scale','robust-subtract','robust-sum','two-product','two-sum']
const notices=await Promise.all(libraries.map(async lib=>lib+'\n'+await read('node_modules/'+lib+'/LICENSE')))
notices.unshift(await read('LICENSE'))
const release=page.replace('</body>','<template id="third-party-notices"><pre>'+notices.join('\n\n')+'</pre></template></body>')
await mkdir(file('release/'),{recursive:true})
await writeFile(file('release/漫游犀浦.html'),release)
await writeFile(file('dist/index.html'),release)
console.log('Offline HTML built with all assets and licenses embedded.')
