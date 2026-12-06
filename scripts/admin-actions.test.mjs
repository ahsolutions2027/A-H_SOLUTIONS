// Guards against a whole class of regression: an admin screen that calls an action the server no longer has
// (the symptom is a screen that silently shows "not connected" or fails to save).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';

const root=new URL('../apps/web/',import.meta.url).pathname;
const files=dir=>readdirSync(dir).flatMap(name=>{const path=join(dir,name);return statSync(path).isDirectory()?files(path):/\.tsx?$/.test(name)?[path]:[]});

test('every action the admin screens send exists in the staff API', () => {
  const route=readFileSync(join(root,'app/api/staff/route.ts'),'utf8');
  const served=new Set([...route.matchAll(/action==='([A-Za-z]+)'/g)].map(m=>m[1]));
  const used=new Set(files(join(root,'app/(admin)')).flatMap(file=>[...readFileSync(file,'utf8').matchAll(/action:\s*'([A-Za-z]+)'/g)].map(m=>m[1])));
  assert.ok(served.size>=25,'the staff API should serve at least 25 actions, found '+served.size);
  assert.ok(used.size>=25,'the admin should use at least 25 actions, found '+used.size);
  const missing=[...used].filter(name=>!served.has(name));
  assert.deepEqual(missing,[],'The admin sends actions the server does not handle: '+missing.join(', '));
});
