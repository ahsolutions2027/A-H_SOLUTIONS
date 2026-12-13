import test from 'node:test';
import assert from 'node:assert/strict';
import {parseFragment} from 'parse5';
import {normalizeSettings,socialRow} from '../apps/web/cms/settings.ts';
import {settingsSchema} from '../apps/web/cms/staffSchemas.ts';

function footerLinks(raw){
  const nav=parseFragment(socialRow(normalizeSettings(raw))).childNodes[0];
  return Object.fromEntries((nav?.childNodes??[]).map(link=>{
    const attributes=Object.fromEntries(link.attrs.map(({name,value})=>[name,value]));
    assert.equal(link.childNodes[0].tagName,'svg');
    assert.equal(attributes.target,'_blank');
    assert.equal(attributes.rel,'noopener noreferrer');
    return [attributes['aria-label'],attributes.href];
  }));
}

test('new and legacy settings show the four starter links while preserving saved destinations',()=>{
  const defaults={
    LinkedIn:'https://www.linkedin.com/',
    WhatsApp:'https://www.whatsapp.com/',
    Facebook:'https://www.facebook.com/',
    Instagram:'https://www.instagram.com/'
  };
  assert.deepEqual(footerLinks(null),defaults);
  assert.deepEqual(footerLinks({social:{linkedin:'',whatsapp:'',facebook:'',instagram:''}}),defaults);
  assert.deepEqual(footerLinks({social:{linkedin:'https://example.com/team',whatsapp:'+91 12345 67890'}}),{
    ...defaults,LinkedIn:'https://example.com/team',WhatsApp:'https://wa.me/911234567890'
  });
});

test('published footer changes replace a destination and hide cleared profiles',()=>{
  const current=normalizeSettings(null);
  const saved=settingsSchema.parse({...current,social:{
    ...current.social,linkedin:'https://example.com/team?source=site&lang=en',whatsapp:'https://wa.me/911234567890',facebook:''
  }});
  assert.deepEqual(footerLinks({...saved,socialLinksConfigured:true}),{
    LinkedIn:'https://example.com/team?source=site&lang=en',
    WhatsApp:'https://wa.me/911234567890',
    Instagram:'https://www.instagram.com/'
  });
  assert.equal(socialRow(normalizeSettings({socialLinksConfigured:true,social:{}})),'');
  assert.equal(settingsSchema.safeParse({...current,social:{...current.social,whatsapp:'javascript:alert(1)'}}).success,false);
});
