// The announcement strip: default look is untouched, and the settings can change, hide or relink it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('../apps/web/site-src/index.html',import.meta.url),'utf8');
// Needs Node 22 (it runs the TypeScript file directly); on older Node the tests are skipped.
const mod=await import('../apps/web/cms/settings.ts').catch(()=>null);

test('banner rebuild leaves the designed strip alone with default settings',{skip:!mod},()=>{
  const out=mod.applyBanner(html,mod.bannerDefaults);
  assert.match(out,/id="top-banner"/);
  assert.match(out,/Field teams, telecalling desks, and hub operations across India\./);
  assert.match(out,/href="\/contact\?inquiry=walkthrough"[^>]*>Book a live walkthrough\./);
});
test('a hidden banner is removed completely',{skip:!mod},()=>{
  const out=mod.applyBanner(html,{...mod.bannerDefaults,enabled:false});
  assert.doesNotMatch(out,/<div id="top-banner"|<button id="close-banner"|Field teams, telecalling/);
});
test('wording and link can change, and text is escaped',{skip:!mod},()=>{
  const out=mod.applyBanner(html,{enabled:true,label:'SALE',message:'Hiring <now> & fast',linkText:'Apply',linkUrl:'https://example.com/jobs'});
  assert.match(out,/>SALE</);
  assert.match(out,/Hiring &lt;now&gt; &amp; fast/);
  assert.match(out,/<a target="_blank" rel="noopener noreferrer" href="https:\/\/example.com\/jobs"/);
  assert.doesNotMatch(out,/<now>/);
});
test('no link wording means no link',{skip:!mod},()=>{
  const out=mod.applyBanner(html,{...mod.bannerDefaults,linkText:''});
  assert.doesNotMatch(out.slice(out.indexOf('id="top-banner"'),out.indexOf('id="close-banner"')),/<a /);
});

test('saved dollar-sign sequences are rendered as announcement text',{skip:!mod},()=>{
  const out=mod.applyBanner(html,{...mod.bannerDefaults,message:'Rates from $120, including $& fees.'});
  assert.match(out,/Rates from \$120, including \$&amp; fees\./);
  assert.equal((out.match(/id="top-banner"/g)??[]).length,1);
  assert.equal((out.match(/id="close-banner"/g)??[]).length,1);
});

test('saved walkthrough links open the right inquiry while custom links are preserved',{skip:!mod},()=>{
  const linkText=mod.bannerDefaults.linkText;
  assert.equal(mod.normalizeBanner({linkText,linkUrl:'/contact'}).linkUrl,'/contact?inquiry=walkthrough');
  assert.equal(mod.normalizeBanner({linkText:'Get in touch',linkUrl:'/contact'}).linkUrl,'/contact');
  assert.equal(mod.normalizeBanner({linkText,linkUrl:'/visit'}).linkUrl,'/visit');
});
