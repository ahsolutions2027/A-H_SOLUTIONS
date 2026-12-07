import test from 'node:test';
import assert from 'node:assert/strict';
import {currentResultDates,homepageResultInput,publicHomepageResult} from '../apps/web/cms/homepageResult.ts';

const now=new Date('2026-12-08T04:00:00Z');
const draft={
  result:'Backlog cleared within four working days',
  context:'The team reviewed open files and transferred exceptions to the client.',
  measuredOn:'2026-11-21',reviewOn:'2027-02-01',
  image:'ah-solutions/site/fixture',photoAlt:'Staff reviewing files',photoCaption:'Operations team at work',
  evidence:'Internal QA report QA-42'
};
const entry={...draft,publishedBy:'fixture-admin',publishedAt:'2026-12-07T05:00:00.000Z'};

test('homepage result requires evidence, an approved media-library selection and confirmation',()=>{
  assert.equal(homepageResultInput.safeParse({...draft,confirmed:true}).success,true);
  for(const fields of [{image:''},{evidence:''},{confirmed:false},{measuredOn:'2026-02-30'}]){
    assert.equal(homepageResultInput.safeParse({...draft,confirmed:true,...fields}).success,false);
  }
  assert.equal(currentResultDates({...draft,measuredOn:'2026-12-09'},now),false);
});

test('only current, published case-study content reaches the homepage',()=>{
  assert.equal(publicHomepageResult(null,now),null);
  assert.equal(publicHomepageResult({homepageResult:entry},now),null);
  assert.equal(publicHomepageResult({homepageResult:entry,homepageResultHidden:true},now),null);
  const settings={homepageResult:entry,homepageResultHidden:false};
  const published=publicHomepageResult(settings,now);
  assert.ok(published);
  assert.equal(published.result,entry.result);
  assert.equal(Object.hasOwn(published,'evidence'),false);
  assert.equal(Object.hasOwn(published,'publishedBy'),false);
  assert.equal(publicHomepageResult(settings,new Date('2027-01-31T18:30:00Z')),null);
});
