import test from 'node:test';
import assert from 'node:assert/strict';
import {publishable,resolveClaim} from '../packages/domain/claims.mjs';
const record={id:'example',kind:'testimonial',text:'Example',owner:'Editor',status:'confirmed',evidence:'record',approved_by:'Reviewer',approved_at:'2025-01-01',expires_at:'2027-01-01',consent_proof:'signed'};
const now=new Date('2026-01-01');
test('publication requires current evidence and consent',()=>{assert.ok(publishable(record,now));for(const change of [{consent_proof:''},{expires_at:'2025-12-01'},{status:'illustrative'},{approved_at:'2027-01-01'},{evidence:''}])assert.equal(resolveClaim([{...record,...change}],record.id,true,now),null)});
