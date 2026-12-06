/** Cloudflare entry point: the OpenNext site, plus a daily clean-up job (see triggers.crons in wrangler.jsonc). */
// @ts-ignore The generated worker only exists after `pnpm worker:build`.
import handler from './.open-next/worker.js';
import {purgeExpired} from './server/retention';
import {savePublished} from './server/published';
import {useKv} from './server/kv';

// @ts-ignore Re-exported so Cloudflare finds the classes OpenNext declares.
export {DOQueueHandler,DOShardedTagCache,BucketCachePurge} from './.open-next/worker.js';

export default {
  fetch:(handler as {fetch:(...args:unknown[])=>unknown}).fetch,
  /** Runs once a day: removes applications older than 30 days, with their résumés. */
  async scheduled(_event:unknown,env:Record<string,unknown>,ctx:{waitUntil(task:Promise<unknown>):void}){
    useKv(env.SITE_KV as Parameters<typeof useKv>[0]);
    // Scheduled runs do not get the secrets on process.env automatically, so copy them across.
    for(const [name,value] of Object.entries(env))if(typeof value==='string'&&process.env[name]===undefined)process.env[name]=value;
    ctx.waitUntil(purgeExpired().then(async result=>{await savePublished();return result}).then(result=>console.log('retention purge',JSON.stringify(result))).catch(error=>console.error('retention purge failed',error instanceof Error?error.message:error)));
  }
};
