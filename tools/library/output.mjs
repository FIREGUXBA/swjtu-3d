import {mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

// Resolve from this module so running a generator from another directory
// never creates a second asset tree in the caller's working directory.
const root=new URL('../../src/assets/library/',import.meta.url)

export function texturePath(name){
  const file=new URL(name,root)
  mkdirSync(new URL('.',file),{recursive:true})
  return fileURLToPath(file)
}
