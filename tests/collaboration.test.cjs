const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const read = path => fs.readFileSync(path,'utf8');
const ruleset = file => JSON.parse(read('docs/rulesets/'+file+'.json'));

test('Every published HTML appears exactly once in the portal',()=>{
  const json = read('index.html').match(/\/\/ APPS_START\s*const APPS = (\[[\s\S]*?\]);\s*\/\/ APPS_END/);
  assert.ok(json);
  const apps = JSON.parse(json[1]);
  const files = fs.readdirSync('apps').filter(n=>n.endsWith('.html'));
  assert.deepEqual(apps.map(a=>a.url).sort(),files.map(n=>'./apps/'+n).sort());
  for(const a of apps){
    assert.ok(a.categories.length && a.title.trim() && a.description.trim(),a.url);
  }
});

test('Review applies to main and every path, with a PR-only owner exception',()=>{
  const review = ruleset('02-main-review');
  for(const r of [review, ruleset('01-main-checks')]){
    assert.equal(r.target,'branch');
    assert.equal(r.enforcement,'active');
    assert.deepEqual(r.conditions.ref_name,{include:['refs/heads/main'],exclude:[]});
  }
  assert.deepEqual(read('.github/CODEOWNERS').split(/\r?\n/).filter(x=>x && !x.startsWith('#')),['* @sushi-nephrology']);
  assert.deepEqual(review.bypass_actors,[{actor_type:'User',actor_id:369400976,bypass_mode:'pull_request'}]);
  const p = review.rules.find(r=>r.type==='pull_request').parameters;
  assert.equal(p.required_approving_review_count,1);
  assert.ok(p.require_code_owner_review && p.dismiss_stale_reviews_on_push && p.required_review_thread_resolution);
});

test('Required browser check matches CI and cannot be bypassed in the template',()=>{
  const checks = ruleset('01-main-checks');
  assert.deepEqual(checks.bypass_actors,[]);
  for(const type of ['deletion','non_fast_forward']) assert.ok(checks.rules.some(r=>r.type===type));
  const p = checks.rules.find(r=>r.type==='required_status_checks').parameters;
  assert.equal(p.strict_required_status_checks_policy,true);
  assert.deepEqual(p.required_status_checks,[{context:'browser',integration_id:15368}]);
  const ci = read('.github/workflows/clinical-tests.yml');
  assert.match(ci,/^  browser:$/m);
  assert.match(ci,/pull_request:\s+branches: \[main\]/);
  assert.ok(ci.includes('node --test tests/*.test.cjs'));
});
