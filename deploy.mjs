import { readFileSync } from "node:fs"
import { execFileSync } from "node:child_process"
const source = JSON.parse(readFileSync("wrangler.jsonc","utf8"))
const built = JSON.parse(readFileSync("dist/server/wrangler.json","utf8"))
const db = source.d1_databases[0]
if (!db.database_id || db.database_id.startsWith("00000000-0000-") || db.database_id !== built.d1_databases?.[0]?.database_id) {
  throw Error("Configure your D1 database UUID in wrangler.jsonc and rebuild before deploying.")
}
function wrangler(...args) {
  execFileSync(process.execPath, ["node_modules/wrangler/bin/wrangler.js",...args], {stdio:"inherit"})
}
wrangler("d1","migrations","apply","DB","--remote","--config","wrangler.jsonc")
wrangler("deploy","--config","dist/server/wrangler.json")
