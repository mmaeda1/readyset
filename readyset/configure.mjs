// Run from the repository root. Public URLs only, no credentials.
import { readFileSync, writeFileSync } from 'node:fs'
const [pages,worker,...extra] = process.argv.slice(2)
if (!pages || extra.length || !/^https:\/\/[a-z0-9-]+\.pages\.dev\/?$/.test(pages) ||
    (worker !== undefined && !/^https:\/\/readyset-api\.[a-z0-9-]+\.workers\.dev\/?$/.test(worker))) {
  console.error('Usage: node configure.mjs https://PROJECT.pages.dev [https://readyset-api.SUBDOMAIN.workers.dev]')
  process.exit(1)
}
const configPath='worker/wrangler.jsonc'
const htmlPath='public/index.html'
const config=JSON.parse(readFileSync(configPath,'utf8'))
const html=readFileSync(htmlPath,'utf8')
const pattern=/^const API = '[^']+'$/gm
if(html.match(pattern)?.length!==1) throw Error('Expected exactly one API setting')
config.vars.ALLOWED_ORIGIN=new URL(pages).origin
writeFileSync(configPath,JSON.stringify(config,null,2)+'\n')
console.log('Allowed Pages origin:', config.vars.ALLOWED_ORIGIN)
if(worker){
  const api=new URL('/api/generate',worker).href
  writeFileSync(htmlPath,html.replace(pattern,"const API = '"+api+"'"))
  console.log('Frontend endpoint:',api)
}
