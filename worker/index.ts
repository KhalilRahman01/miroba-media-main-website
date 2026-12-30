import handler from 'vinext/server/fetch-handler'
import { processPending } from './google-form.js'

export default {
  ...handler,
  async scheduled(_event: ScheduledController, env: Cloudflare.Env) {
    if (import.meta.env.PROD && env.DB) await processPending(env.DB)
  },
}
