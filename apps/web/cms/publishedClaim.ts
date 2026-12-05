import {resolveClaim} from '../../../packages/domain/claims.mjs';
import claims from '../../../packages/content/claims.json';
export async function publishedClaim(key:string):Promise<string|null>{
  return resolveClaim(claims.filter(claim=>claim.published),key,true)?.text??null;
}
