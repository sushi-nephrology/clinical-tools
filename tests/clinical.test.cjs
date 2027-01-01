const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
let browser;
before(async () => { browser = await chromium.launch({channel:'chrome'}); });
after(async () => { await browser?.close(); });

async function readResults(p, selectors) {
  return (await p.locator(selectors).allTextContents()).join(' ').replace(/\s+/g, ' ').trim();
}
const gasResults = p => readResults(p, '#dxList, #bostonContent, #optionResultsContent');
const steroidResults = p => readResults(p, '#riskBanner, #timelineContainer, #pitfallAlerts');
function check(app, run) {
  for (const width of [390, 1280]) {
    test(app + ' at ' + width + ' / ' + run.name, async t => {
      const p = await browser.newPage({ viewport: {width, height: 844} });
      t.after(() => p.close());
      p.setDefaultTimeout(4000);
      const errors = [];
      p.on('pageerror', e => errors.push(e.message));
      await p.goto(pathToFileURL('apps/' + app + '.html').href);
      const text = id => p.textContent('#' + id);
      const fill = (id, value) => p.fill('#' + id, String(value));
      if(app==='vasopressin'&&!run.name.startsWith('pocket11')) await p.click('#openChecks');
      await run(p, text, fill);
    assert.equal(await p.locator('#btnCopy, #copyBtn, #btnCopyMemo, #chartSummary, #summaryPreview').count(),0);
      assert.deepEqual(errors, []);
    });
  }
}

check('steroid-cover', async function safety(p, text, fill) {
  assert.match(await text('riskTitle'), /中間/);
  for (const v of ['', -1, 0]) {
    await fill('doseInput', v);
    assert.match(await text('riskTitle'), /保留/);
    assert.equal(await text('timelineContainer'), '');
    assert.equal(await text('timelineContainer'), '');
  }
  await p.click('[data-val="primary_ai"]');
  assert.match(await text('riskTitle'), /高リスク/);
  await p.click('[data-val="exogenous"]');
  for (const [v, risk] of [[5,/中間/],[10,/中間/],[20,/高リスク/]]) {
    await fill('doseInput', v);
    assert.match(await text('riskTitle'), risk);
    assert.notEqual(await text('timelineContainer'), '');
  }
  await fill('cortisolInput', -1);
  assert.equal(await text('timelineContainer'), '');
});

check('abg-analyzer', async function safety(p, text, fill) {
  const results = () => gasResults(p);
  await fill('inPh', 7.29);
  await fill('inPco2', 26);
  await fill('inHco3', 12);
  assert.match(await results(), /AG分類不能/);
  assert.doesNotMatch(await text('dxList'), /NAGMA/);
  await fill('inNa', 140);
  assert.match(await results(), /AG分類不能/);
  await fill('inCl', 100);
  assert.match(await results(), /HAGMA/);
  await fill('inCl', 116);
  assert.match(await results(), /NAGMA/);
  await fill('inAlb', 2);
  assert.match(await results(), /cAG\)\s*17/);
  await p.click('[data-acc="accOxy"]');
  await fill('inPo2', 80);
  for (const v of [40, 0, 0.2, 1.1]) {
    await fill('inFio2', v);
    assert.equal(await text('dxList'), '');
    assert.equal(await results(), '');
  }
  for (const [v, pf] of [[0.21,381],[1,80],[0.4,200]]) {
    await fill('inFio2', v);
    assert.match(await text('optionResultsContent'), new RegExp('P/F 比\\s*' + pf + '\\s'));
  }
  await fill('inCl', '');
  await fill('inPco2', 55);
  assert.doesNotMatch(await results(), /NAGMA/);
  await fill('inPh', '');
  assert.equal(await text('dxList'), '');
});

check('acs-checklist', async function safety(p, text, fill) {
  const badge = () => text('nitrateStatusBadge');
  assert.match(await badge(), /未確認/);
  await fill('bpRight', 89);
  assert.match(await badge(), /投与禁忌/);
  await fill('bpRight', 120);
  await fill('bpLeft', 120);
  await fill('vitalHr', 80);
  assert.match(await badge(), /未確認/);
  for (const id of ['chkRvInfarct','chkPde5']) {
    await p.selectOption('#' + id, 'yes');
    assert.match(await badge(), /投与禁忌/);
    await p.selectOption('#' + id, 'no');
  }
  await fill('baselineSbp',120);
  await p.selectOption('#rio','no');
  await p.selectOption('#severeAS','no');
  assert.match(await badge(), /該当なし/);
  for (const v of [49,101]) {
    await fill('vitalHr', v);
    assert.match(await badge(), /投与保留/);
  }
  await fill('vitalHr', '');
  assert.match(await badge(), /未確認/);
  await p.click('#btnOpenReset');
  await p.click('#btnConfirmReset');
  assert.equal(await p.inputValue('#chkPde5'), '');
  assert.match(await badge(), /未確認/);
});

check('gamma-calc', async function safety(p, text, fill) {
  assert.equal(await text('resultBig'), '2.50');
  for (const [id, good] of [['drugMgInput',3],['volumeMlInput',50],['weightInput',50],['gammaInput',0.1]]) {
    for (const v of ['',-1,...(id === 'gammaInput' ? [] : [0])]) {
      await fill(id, v);
      assert.equal(await text('resultBig'), '—');
      assert.equal(await text('resultBig'), '—');
    }
    await fill(id, good);
  }
  assert.equal(await text('resultBig'), '5.00');
  await p.click('#tabMlToGamma');
  assert.equal(await text('resultBig'), '0.1000');
  await fill('rateInput', '');
  assert.equal(await text('resultBig'), '—');
  await p.click('#tabGammaToMl');
  assert.equal(await p.inputValue('#gammaInput'), '');
  await fill('gammaInput', 0);
  assert.equal(await text('resultBig'), '0.00');
});

check('abg-analyzer', async function regression(p, text, fill) {
  for (const key of ['dka_vomit','sepsis_lowalb','drta','copd_ae','triple']) {
    await p.click('[data-case="' + key + '"]');
    assert.notEqual(await text('dxList'), '');
    assert.doesNotMatch(await gasResults(p), /NaN|Infinity/);
    await p.click('#btnReset');
    assert.equal(await gasResults(p), '');
  }
});

check('acs-checklist', async function regression(p, text, fill) {
  for (const [v, label] of [[89,/投与適応/],[90,/ルーチン不要/],[93,/ルーチン不要/],[94,/ルーチン不要/],[101,/入力エラー/]]) {
    await fill('vitalSpo2', v);
    assert.match(await text('oxygenStatusBadge'), label);
  }
  await fill('patientWeight', 50);
  assert.doesNotMatch(await text('heparinCalcPanel'), /3,000/);
  await p.selectOption('#ufhStrategy','initial');
  await p.selectOption('#priorAC','none');
  await clearCommonRisk(p);
  await p.selectOption('#ufhSafety','clear');
  assert.match(await text('heparinCalcPanel'), /3,000.*600/);
  await fill('patientWeight', 251);
  assert.match(await text('heparinCalcPanel'), /範囲/);
  await fill('bpRight', 120);
  await fill('bpLeft', 100);
  assert.match(await text('badgeBpDiff'), /解離警戒/);
});

check('steroid-cover', async function regression(p, text, fill) {
  await fill('doseInput', 0);
  await p.click('[data-val="stopped1y"]');
  assert.match(await text('riskTitle'), /中間/);
  await p.click('#resetBtn');
  assert.equal(await p.inputValue('#doseInput'), '10');
  for (const [v, label] of [[4.9,/中間/],[5,/中間/],[17.9,/中間/],[18,/中間/]]) {
    await fill('cortisolInput', v);
    assert.match(await text('riskTitle'), label);
  }
});

check('gamma-calc', async function regression(p, text, fill) {
  for (const [g, rate] of [[0.01,'0.50'],[0.05,'2.50'],[0.2,'10.00'],[0.3,'15.00']]) {
    await fill('gammaInput', g);
    assert.equal(await text('resultBig'), rate);
  }
  await fill('weightInput', 251);
  assert.equal(await text('resultBig'), '—');
  await fill('weightInput', 50);
  for (const chip of await p.locator('.drug-chip').all()) {
    await chip.click();
    assert.notEqual(await text('resultBig'), '—');
    assert.ok(Number(await text('resultBig')) > 0);
  }
});

check('steroid-cover', async function equivalents(p, text, fill) {
  await p.click('[data-val="iv"]');
  for (const [psl, mp] of [[2.5,'2.0'],[1,'0.8'],[3,'2.4'],[5,'4.0']]) {
    await fill('doseInput', psl);
    assert.ok((await steroidResults(p)).includes('mPSL ' + mp + ' mg/日'));
  }
  await fill('doseInput', 40);
  await p.click('[data-stress="minor"]');
  assert.doesNotMatch(await text('timelineContainer'), /160 mg 静注/);
  assert.match(await steroidResults(p), /単回量ではありません/);
  await p.click('[data-stress="major"]');
  assert.match(await steroidResults(p), /初回.*100 mg.*別.*200 mg/);
  assert.doesNotMatch(await text('timelineContainer'), /標準レジメン（計 200/);
});

check('steroid-cover', async function discontinued(p, text) {
  await p.click('[data-val="stopped1y"]');
  for (const stress of ['minor','moderate','major']) {
    await p.click('[data-stress="' + stress + '"]');
    for (const mode of ['po','iv']) {
      await p.click('[data-val="' + mode + '"]');
      for (const id of ['timelineContainer']) {
        const s = await text(id);
        assert.match(s, /中止/);
        assert.doesNotMatch(s, /戻す|0\.0 mg）を当日|通常量を継続/);
      }
    }
  }
  await p.click('[data-val="ge3w"]');
  assert.equal(await p.inputValue('#doseInput'), '');
  assert.equal(await text('timelineContainer'), '');
});

check('gamma-calc', async function reverseSwitch(p, text, fill) {
  await p.click('#tabMlToGamma');
  await fill('rateInput', 15);
  await p.click('[data-id="dob"]');
  assert.equal(await p.inputValue('#rateInput'), '');
  assert.equal(await p.inputValue('#weightInput'), '50');
  assert.equal(await text('resultBig'), '—');
  assert.equal(await text('resultBig'), '—');
  await fill('rateInput', 3);
  assert.equal(Number(await text('resultBig')), 3);
  assert.notEqual(await text('resultBig'), '—');
});

check('gamma-calc', async function preparation(p, text) {
  for (const drug of ['dob','doa','ntg']) {
    await p.click('[data-id="' + drug + '"]');
    assert.doesNotMatch(await text('presetSelect'), /1200mg|ミリスロール注 (バッグ|シリンジ)/);
  }
  await p.click('[data-id="hanp"]');
  assert.match(await text('presetSelect'), /全量20mL/);
  assert.equal(await p.inputValue('#volumeMlInput'), '20');
});

check('abg-analyzer', async function compensation(p, text, fill) {
  for (const [id,v] of Object.entries({inPh:7.37,inPco2:55,inHco3:31,inNa:140,inCl:99,inAlb:4})) await fill(id,v);
  assert.match(await text('dxList'), /慢性呼吸性/);
  assert.doesNotMatch(await text('dxList'), /混合性障害/);
  for (const [id,v] of Object.entries({inPh:7.40,inPco2:25,inHco3:15,inCl:113})) await fill(id,v);
  assert.match(await text('dxList'), /混合性障害/);
});

check('abg-analyzer', async function urine(p, text, fill) {
  await p.click('[data-acc="accUrine"]');
  for (const [id,v] of Object.entries({inPh:7.29,inPco2:26,inHco3:12,inNa:140,inCl:116,inUNa:40,inUK:25,inUCl:45,inUOsm:460,inUUn:280})) await fill(id,v);
  const results = () => gasResults(p);
  assert.match(await results(), /尿糖未入力/);
  assert.doesNotMatch(await results(), /推定NH4/);
  await fill('inUGlu', 0);
  assert.match(await results(), /尿OG 230.*不一致/);
  assert.doesNotMatch(await text('optionResultsContent'), /排泄正常|排泄障害/);
  await fill('inUGlu', 1800);
  assert.match(await results(), /尿OG 130/);
  await fill('inUCl', 80);
  assert.doesNotMatch(await results(), /不一致/);
  await fill('inUOsm', 350);
  assert.match(await results(), /尿OG 20.*不一致/);
  await fill('inUGlu', '');
  assert.doesNotMatch(await results(), /尿OG 20/);
});

check('acs-checklist', async function hold(p, text, fill) {
  await fill('patientWeight', 100);
  await fill('bpRight', 120);
  await fill('bpLeft', 100);
  const panel = () => text('heparinCalcPanel');
  assert.match(await panel(), /保留/);
  assert.doesNotMatch(await p.locator('body').innerText(), /6,000|162〜325|60〜70 U/);
  await fill('bpLeft', 101);
  assert.doesNotMatch(await panel(), /6,000/);
  await p.selectOption('#ufhStrategy','pci');
  await p.selectOption('#priorAC','none');
  await clearCommonRisk(p);
  await p.selectOption('#ufhSafety','clear');
  await p.selectOption('#asaRisk','clear');
  await p.check('#asaSafety');
  assert.match(await panel(), /7,000/);
  assert.match(await p.locator('body').innerText(), /162〜325/);
  await p.locator('.dissection-flag').first().check();
  assert.match(await panel(), /保留/);
  await fill('patientWeight', 50);
  assert.doesNotMatch(await panel(), /3,000|3,500/);
  assert.doesNotMatch(await p.locator('body').innerText(), /162〜325/);
  await p.locator('.dissection-flag').first().uncheck();
  assert.equal(await p.inputValue('#ufhSafety'), '');
  assert.ok(!await p.isChecked('#asaSafety'));
  await p.click('#btnOpenReset');
  await p.click('#btnConfirmReset');
  assert.doesNotMatch(await panel(), /保留/);
});

check('steroid-cover', async function usualDose(p, text, fill) {
  await p.click('[data-stress="minor"]');
  await p.click('[data-val="po"]');
  await fill('doseInput', 40);
  assert.equal(await text('pslEquiv'), '40.0');
  assert.equal(await text('hcEquiv'), '160.0');
  assert.match(await text('riskTitle'), /高リスク/);
  async function verify(expected) {
    for (const id of ['timelineContainer']) {
      assert.ok((await text(id)).includes(expected), await text(id));
    }
  }
  await verify('通常量（プレドニゾロン (PSL) 40.0 mg）');
  await p.click('[data-stress="moderate"]');
  await verify('通常の維持量（プレドニゾロン (PSL) 40.0 mg/日）');
  await fill('doseInput', '');
  assert.equal(await text('timelineContainer'), '');
  await fill('doseInput', 2.5);
  await verify('通常の維持量（プレドニゾロン (PSL) 2.5 mg/日）');
  await p.selectOption('#drugSelect', 'mPSL');
  await fill('doseInput', 32);
  await p.click('[data-stress="minor"]');
  await verify('通常量（メチルプレドニゾロン (mPSL) 32.0 mg）');
  await p.click('#resetBtn');
  assert.equal(await p.inputValue('#doseInput'), '10');
  await verify('通常の維持量（プレドニゾロン (PSL) 10.0 mg/日）');
});

check('gamma-calc', async function fixedAdrenaline(p, text, fill) {
  await p.click('[data-id="ad"]');
  await p.selectOption('#indication', 'brady');
  assert.equal(await p.inputValue('#gammaInput'), '');
  assert.equal(await text('resultBig'), '—');
  await fill('gammaInput', 2);
  assert.equal(await text('resultBig'), '2.00');
  await fill('weightInput', 80);
  assert.equal(await text('resultBig'), '2.00');
  assert.doesNotMatch(await text('quickTableBody'), /γ/);
  await p.click('#tabMlToGamma');
  await fill('rateInput', 10);
  assert.equal(Number(await text('resultBig')), 10);
  assert.equal(await text('resultUnit'), 'µg/min');
  assert.doesNotMatch(await text('limitAlert'), /範囲外/);
  await fill('rateInput', 11);
  assert.match(await text('limitAlert'), /範囲外/);
  await p.selectOption('#indication', 'anaphylaxis');
  assert.equal(await p.inputValue('#rateInput'), '');
  assert.equal(await text('resultBig'), '—');
  assert.match(await text('guideCaution'), /筋注/);
  await p.click('[data-id="doa"]');
  await p.selectOption('#indication', 'brady');
  await fill('rateInput', 8);
  assert.equal(Number(await text('resultBig')), 5);
  assert.equal(await text('resultUnit'), 'γ');
});

check('gamma-calc', async function clinicalLimits(p, text, fill) {
  await fill('gammaInput', 0.5);
  assert.match(await text('limitAlert'), /高用量/);
  assert.doesNotMatch(await text('limitAlert'), /上限目安/);
  await p.click('[data-id="nic"]');
  assert.doesNotMatch(await text('presetSelect'), /末梢安全|CV推奨/);
  await fill('gammaInput', 6);
  assert.equal(await text('limitAlert'), '');
  await fill('gammaInput', 6.1);
  assert.match(await text('limitAlert'), /範囲外/);
  await p.selectOption('#indication','hf');
  await fill('gammaInput', 2.1);
  assert.match(await text('limitAlert'), /範囲外/);
  await p.selectOption('#presetSelect','nic-50');
  assert.match(await text('limitAlert'), /濃度/);
  await fill('drugMgInput', 5);
  await fill('gammaInput', 2);
  assert.equal(await text('limitAlert'), '');
  await p.selectOption('#indication','surgery');
  await fill('gammaInput', 8);
  assert.doesNotMatch(await text('limitAlert'), /範囲外/);
  await p.click('[data-id="land"]');
  await fill('gammaInput', 11);
  assert.match(await text('limitAlert'), /範囲外/);
  await p.selectOption('#indication','sepsis');
  await fill('gammaInput', 20);
  assert.doesNotMatch(await text('limitAlert'), /範囲外/);
  assert.match(await text('limitAlert'), /代償性/);
  await fill('gammaInput', 21);
  assert.match(await text('limitAlert'), /範囲外/);
});

check('gamma-calc', async function clinicalWarnings(p, text, fill) {
  await p.click('[data-id="ntg"]');
  assert.match(await text('limitAlert'), /リオシグアト/);
  await p.click('[data-id="hanp"]');
  assert.match(await text('limitAlert'), /ルーチン/);
  assert.equal(await text('resultBig'), '1.50');
  await p.click('[data-id="mil"]');
  await fill('gammaInput', 0.125);
  assert.match(await text('limitAlert'), /透析/);
  assert.match(await text('limitAlert'), /範囲外/);
  await p.click('#tabMlToGamma');
  assert.equal(Number(await text('resultBig')), 0.125);
  await fill('rateInput', 1.875);
  await p.click('#tabGammaToMl');
  assert.equal(await p.inputValue('#gammaInput'), '0.125');
  await p.click('#btnResetStartGamma');
  assert.equal(await p.inputValue('#gammaInput'), '0.25');
  await p.click('[data-id="custom_drug"]');
  assert.doesNotMatch(await text('limitAlert'), /透析/);
});

check('gamma-calc', async function fixedUnitRoundTrip(p, text, fill) {
  await p.click('[data-id="ad"]');
  await p.selectOption('#indication','brady');
  await p.selectOption('#presetSelect','ad-5a');
  await fill('weightInput', '');
  await fill('gammaInput', 4);
  assert.equal(await text('resultBig'), '2.40');
  await p.click('[data-gamma="6"]');
  assert.equal(await text('resultBig'), '3.60');
  await p.click('#tabMlToGamma');
  assert.equal(Number(await text('resultBig')), 6);
  await p.selectOption('#indication','base');
  assert.equal(await text('resultBig'), '—');
  await fill('rateInput', 3.6);
  assert.equal(await text('resultBig'), '—');
  await fill('weightInput', 60);
  assert.equal(Number(await text('resultBig')), 0.1);
  await p.selectOption('#indication','anaphylaxis');
  await p.click('#tabGammaToMl');
  assert.ok(await p.isHidden('#btnResetStartGamma'));
  assert.ok(await p.isHidden('#gammaSlider'));
  assert.equal(await text('resultBig'), '—');
  await p.click('[data-id="ntg"]');
  await p.selectOption('#indication','angina');
  assert.match(await text('guideStart'), /0\.1〜0\.2/);
  assert.ok(await p.isVisible('#btnResetStartGamma'));
});

check('steroid-cover', async function exposure(p, text, fill) {
  await fill('doseInput', 3);
  assert.doesNotMatch(await text('riskTitle'), /低リスク/);
  await p.selectOption('#exposure','none');
  assert.match(await text('riskTitle'), /低リスク/);
  await p.selectOption('#exposure','taper');
  assert.match(await text('riskTitle'), /中間/);
  assert.match(await steroidResults(p), /減量/);
  await p.click('[data-val="lt3w"]');
  assert.doesNotMatch(await text('riskTitle'), /低リスク/);
  await p.click('[data-val="alternate"]');
  await p.click('[data-stress="minor"]');
  assert.match(await steroidResults(p), /隔日/);
  assert.doesNotMatch(await steroidResults(p), /当日朝に内服|通常量を継続/);
  await p.click('#resetBtn');
  assert.equal(await p.inputValue('#exposure'), 'unknown');
});

check('steroid-cover', async function sampling(p, text, fill) {
  await fill('cortisolInput', 18);
  assert.doesNotMatch(await text('riskTitle'), /低リスク/);
  assert.match(await steroidResults(p), /判定に使用せず/);
  await fill('doseInput', 5);
  await p.check('#sampleOk');
  for (const [v, expected] of [[4.9,/回復不十分/],[5,/回復未確定/],[10,/回復未確定/],[10.1,/回復を示唆/]]) {
    await fill('cortisolInput', v);
    assert.match(await steroidResults(p), expected);
  }
  await p.check('#chkCushing');
  assert.match(await text('riskTitle'), /高リスク/);
  await p.uncheck('#chkCushing');
  await fill('doseInput', 40);
  assert.equal(await p.isChecked('#sampleOk'), false);
  assert.match(await text('riskTitle'), /高リスク/);
  await p.selectOption('#drugSelect','DEX');
  await fill('doseInput', 0.75);
  assert.doesNotMatch(await steroidResults(p), /回復を示唆/);
  await p.click('#resetBtn');
  assert.equal(await p.inputValue('#cortisolInput'), '');
});

check('steroid-cover', async function minorStress(p, text, fill) {
  await p.click('[data-stress="minor"]');
  await fill('doseInput', 40);
  for (const id of ['timelineContainer']) {
    assert.match(await text(id), /追加増量は通常不要/);
    assert.doesNotMatch(await text(id), /上乗せ|2倍|カバー必須/);
  }
  await p.check('#anesthesia');
  assert.match(await steroidResults(p), /導入時.*100 mg.*200 mg/);
  await fill('doseInput', 50);
  assert.doesNotMatch(await steroidResults(p), /初回.*100 mg/);
  await p.uncheck('#anesthesia');
  await fill('doseInput', 5);
  assert.match(await steroidResults(p), /総量.*10 mg/);
  await p.click('[data-val="evening_split"]');
  assert.doesNotMatch(await steroidResults(p), /当日朝に内服/);
});

check('steroid-cover', async function adrenalTypes(p, text, fill) {
  await fill('cortisolInput', 20);
  await p.click('[data-val="primary_ai"]');
  assert.match(await steroidResults(p), /原発性/);
  assert.doesNotMatch(await steroidResults(p), /早朝コルチゾール|中枢性/);
  await p.click('[data-val="central_ai"]');
  assert.match(await steroidResults(p), /中枢性/);
  assert.doesNotMatch(await steroidResults(p), /原発性/);
  await p.click('[data-val="exogenous"]');
  await fill('doseInput','');
  await p.check('#crisis');
  assert.match(await text('riskTitle'), /クリーゼ/);
  assert.match(await text('timelineContainer'), /100 mg.*200 mg/);
  assert.match(await text('riskReason'), /入力値/);
  await p.click('#resetBtn');
  assert.equal(await p.isChecked('#crisis'), false);
});

check('steroid-cover', async function nonDailyAndSwitch(p, text, fill) {
  await p.click('[data-val="alternate"]');
  await fill('doseInput', 15);
  assert.match(await text('timelineContainer'), /15\.0 mg\/投与日/);
  assert.doesNotMatch(await steroidResults(p), /15\.0 mg\/日/);
  await p.selectOption('#drugSelect','HC');
  assert.equal(await p.inputValue('#doseInput'),'');
  assert.equal(await text('timelineContainer'), '');
  await p.click('[data-val="morning"]');
  await fill('doseInput', 20);
  await fill('cortisolInput', 12);
  await p.check('#sampleOk');
  assert.match(await text('riskReason'), /回復を示唆/);
  await p.check('#chkTopical');
  assert.doesNotMatch(await text('riskReason'), /回復を示唆/);
  assert.equal(await p.isChecked('#sampleOk'),false);
  await fill('doseInput', 40);
  assert.equal(await p.inputValue('#cortisolInput'),'');
  await p.click('[data-stress="minor"]');
  assert.match(await steroidResults(p), /追加増量は通常不要/);
  await p.click('[data-val="stopped1y"]');
  assert.doesNotMatch(await steroidResults(p), /通常量を継続|自動再開する/);
});

check('steroid-cover', async function emergencyOverride(p, text, fill) {
  await fill('doseInput', 60);
  await p.click('[data-stress="major"]');
  assert.match(await steroidResults(p), /高用量投与中/);
  await p.check('#chkCkdHf');
  await p.check('#crisis');
  assert.match(await steroidResults(p), /副腎クリーゼ.*疑い/);
  assert.match(await steroidResults(p), /100 mg.*200 mg/);
  assert.match(await steroidResults(p), /CKD/);
  assert.doesNotMatch(await steroidResults(p), /高用量投与中|追加増量は通常不要/);
  await p.uncheck('#crisis');
  assert.ok(await p.isHidden('#emergency'));
  await p.click('[data-val="central_ai"]');
  await p.check('#chkFludro');
  assert.doesNotMatch(await steroidResults(p), /休薬可能/);
});

check('abg-analyzer', async function venous(p, text, fill) {
  await p.click('[data-case="sepsis_lowalb"]');
  const results = () => gasResults(p);
  assert.match(await results(), /P\/F 比\s*180/);
  await p.click('#segVBG');
  assert.match(await results(), /PvCO2/);
  assert.match(await results(), /代償判定を保留/);
  assert.match(await results(), /cAG 16\.5/);
  assert.doesNotMatch(await results(), /P\/F|A-aDO2|呼吸性|混合性|PaCO2/);
  assert.doesNotMatch(await text('bostonContent'), /Winter|PaCO2/);
  assert.equal(await p.inputValue('#inPo2'), '');
  await p.click('#segABG');
  assert.equal(await p.inputValue('#inPco2'), '');
  assert.equal(await results(), '');
  assert.equal(await text('dxList'), '');
  await fill('inPco2', 26);
  assert.doesNotMatch(await results(), /P\/F/);
});

check('abg-analyzer', async function oxygenContext(p, text, fill) {
  await p.click('[data-case="sepsis_lowalb"]');
  const results = () => gasResults(p);
  assert.match(await results(), /室内気の年齢/);
  assert.doesNotMatch(await text('optionResultsContent'), /中等症|重症低酸素|正常範囲/);
  if (!await p.isVisible('#inFio2')) await p.click('[data-acc="accOxy"]');
  await fill('inFio2', 0.21);
  await fill('inPo2', 180);
  assert.match(await results(), /負のA-a/);
  await fill('inPo2', 0);
  assert.equal(await text('dxList'), '');
  await fill('inPo2', 80);
  await fill('inPh', 7.1);
  assert.match(await text('consistencyAlert'), /再確認/);
  assert.equal(await text('dxList'), '');
  assert.equal(await results(), '');
  await fill('inPh', 7.42);
  assert.notEqual(await text('dxList'), '');
});

check('acs-checklist', async function strategy(p, text, fill) {
  const panel = () => text('heparinCalcPanel');
  await fill('patientWeight', 100);
  assert.doesNotMatch(await panel(), /6,000|7,000/);
  await p.selectOption('#ufhStrategy', 'initial');
  await p.selectOption('#priorAC', 'none');
  assert.doesNotMatch(await panel(), /4,000/);
  await clearCommonRisk(p);
  await p.selectOption('#ufhSafety', 'clear');
  assert.match(await panel(), /4,000.*1,000/);
  await fill('patientWeight', 50);
  assert.match(await panel(), /3,000.*600/);
  await p.selectOption('#ufhStrategy', 'pci');
  assert.match(await panel(), /3,500.*5,000/);
  await p.selectOption('#priorAC', 'yes');
  assert.match(await panel(), /ACT/);
  assert.doesNotMatch(await panel(), /3,500/);
  await p.selectOption('#priorAC','none');
  await p.selectOption('#ufhSafety','risk');
  assert.doesNotMatch(await panel(), /3,500/);
  await p.click('#btnOpenReset');
  await p.click('#btnConfirmReset');
  for (const id of ['ufhSafety','priorAC','ufhStrategy']) assert.equal(await p.inputValue('#'+id),'');
});

check('acs-checklist', async function safetyContext(p, text, fill) {
  const badge = () => text('nitrateStatusBadge');
  for (const id of ['bpRight','bpLeft']) await fill(id,100);
  await fill('vitalHr',75);
  for (const id of ['chkPde5','chkRvInfarct']) await p.selectOption('#'+id,'no');
  assert.match(await badge(), /未確認/);
  await p.selectOption('#rio','yes');
  assert.match(await text('nitrateSafetyPanel'), /リオシグアト/);
  assert.match(await badge(), /禁忌/);
  await p.selectOption('#rio','no');
  await p.selectOption('#severeAS','yes');
  assert.match(await text('nitrateSafetyPanel'), /大動脈弁/);
  await p.selectOption('#severeAS','no');
  await fill('baselineSbp',130);
  assert.match(await badge(), /該当なし/);
  await fill('baselineSbp',131);
  assert.match(await text('nitrateSafetyPanel'), /30 mmHg/);
  await fill('vitalSpo2',90);
  assert.match(await text('oxygenStatusBadge'), /ルーチン不要/);
  await p.click('#btnOpenReset');
  await p.click('#btnConfirmReset');
  for (const id of ['rio','baselineSbp','severeAS']) assert.equal(await p.inputValue('#'+id),'');
});

async function resetGuide(p) {
  await p.click('#btnOpenReset');
  await p.click('#btnConfirmReset');
}

check('ventilator', async function gasAndSize(p, text, fill) {
  await fill('heightInput', 170);
  assert.ok(await p.isDisabled('#btnApplyInitial'));
  await p.click('#sexMale');
  assert.match(await text('badgePbw'), /66\.0 kg/);
  await p.click('[data-preset="ards"]');
  assert.equal(await text('kpiVt'), '396 mL');
  await p.click('#sexFemale');
  assert.equal(await text('kpiVt'), '369 mL');
  await fill('abgPao2', 80);
  await fill('curFio2', 0.4);
  assert.equal(await text('mPfVal'), '200');
  for (const bad of [40, 0.2, 1.1, '']) {
    await fill('curFio2', bad);
    assert.equal(await text('mPfVal'), '—');
  }
  await fill('curFio2', 1);
  assert.equal(await text('mPfVal'), '80');
  await p.click('#btnApplyInitial');
  assert.equal(await p.inputValue('#abgPao2'), '');
  assert.equal(await text('mPfVal'), '—');
  await resetGuide(p);
  assert.equal(await p.inputValue('#heightInput'), '');
  assert.ok(await p.isDisabled('#btnApplyInitial'));
});

check('ventilator', async function mechanics(p, text, fill) {
  await fill('curVt', 420);
  await fill('pPlat', 22);
  await fill('curPeep', 5);
  assert.equal(await text('mDpVal'), '—');
  await fill('peepTot', 8);
  assert.match(await text('mDpVal'), /14\.0/);
  assert.match(await text('mCstVal'), /30\.0/);
  for (const v of [4,22,30,'']) {
    await fill('peepTot',v);
    assert.equal(await text('mCstVal'),'—');
  }
  await fill('peepTot', 8);
  await fill('pPeak', 18);
  assert.equal(await text('mDpVal'), '—');
  await fill('pPeak', 25);
  assert.match(await text('mDpVal'), /14\.0/);
  await fill('sbtRr', 21);
  await fill('sbtVt', 200);
  assert.equal(await text('rsbiVal'), '105.0');
  assert.doesNotMatch(await text('rsbiBadge'), /成功|失敗/);
});

async function prepareAdult(fill) {
  for (const [id,v] of Object.entries({weightInput:60,heightInput:170,ageInput:45,sbpInput:120,dbpInput:60,hrInput:75})) await fill(id,v);
}
check('rsi', async function doseAndConcentration(p,text,fill) {
  await prepareAdult(fill);
  assert.match(await text('doseKetamine'), /保留/);
  await p.selectOption('#ketSafety','clear');
  await p.check('#doseReady');
  assert.match(await text('doseKetamine'), /60〜120 mg.*6〜12 mL/);
  assert.match(await text('doseFentanyl'), /60〜120 µg.*6〜12 mL/);
  assert.match(await text('doseRocuronium'), /36 mg.*3\.6 mL/);
  await p.check('#rocProtocol');
  assert.match(await text('doseRocuronium'), /国内上限超過.*60〜72 mg/);
  await p.selectOption('#concFentanyl','50');
  assert.equal(await p.isChecked('#rocProtocol'),false);
  assert.match(await text('doseFentanyl'), /保留/);
  await p.check('#doseReady');
  assert.match(await text('doseFentanyl'), /1\.2〜2\.4 mL/);
  await fill('sbpInput', 80);
  await p.check('#doseReady');
  assert.match(await text('dosePropofol'), /回避/);
  assert.match(await text('doseKetamine'), /30〜60 mg/);
  await fill('sbpInput', 160);
  await p.check('#doseReady');
  assert.match(await text('doseKetamine'), /禁忌/);
  await resetGuide(p);
  assert.equal(await p.inputValue('#weightInput'),'');
  assert.equal(await p.inputValue('#concFentanyl'),'10');
  assert.equal(await p.isChecked('#doseReady'),false);
});

check('rsi',async function limits(p,text,fill) {
  await prepareAdult(fill);
  for (const [id,bad,good] of [['weightInput',500,60],['ageInput',6,18],['weightInput','',60],['hrInput',0,75],['sbpInput','',120],['heightInput',130,170]]) {
    await fill(id,bad);
    await p.check('#doseReady');
    assert.match(await text('doseRocuronium'), /保留/);
    await fill(id,good);
    assert.equal(await p.isChecked('#doseReady'),false);
  }
  await fill('kInput',5);
  await p.check('#doseReady');
  assert.match(await text('doseSux'), /回避/);
  assert.match(await text('revSugammadex'), /960 mg/);
  await p.check('#flagRenalHepatic');
  await p.check('#doseReady');
  assert.match(await text('revSugammadex'), /保留/);
  await p.check('#flagAcidosis');
  await p.check('#flagAsthma');
  assert.equal(await text('ventRr'),'個別評価');
});

test('portal includes all thirteen local tools without chart export', () => {
  const fs = require('node:fs');
  const index = fs.readFileSync('index.html','utf8');
  const files = fs.readdirSync('apps').filter(f=>f.endsWith('.html'));
  assert.equal(files.length,13);
  for (const f of files) {
    assert.ok(index.includes('./apps/'+f));
    const body = fs.readFileSync('apps/'+f,'utf8');
    for (const [,href] of body.matchAll(/href="(\.[^"]+\.html)"/g))
      assert.ok(fs.existsSync('apps/'+href),f+' -> '+href);
    assert.doesNotMatch(body,/カルテ|コピー|clipboard|execCommand|chartSummary|summaryPreview/i);
  }
});

check('ventilator', async function lowerBound(p,text,fill) {
  await p.click('#sexMale');
  await fill('heightInput',152.4);
  await fill('curVt',199);
  assert.match(await text('mVtPbwBadge'), /低値/);
  await fill('curVt',200);
  assert.doesNotMatch(await text('mVtPbwBadge'), /低値/);
  await fill('curRr',16);
  await fill('abgPaco2',50);
  await fill('targetPaco2',40);
  assert.equal(await text('mTargetRrVal'),'—');
  await fill('abgPh',7.38);
  assert.match(await text('mTargetRrVal'),/20/);
  await p.check('#flagChronicCo2');
  assert.equal(await text('mTargetRrVal'),'—');
});

test('portal search and guide navigation offline', async t => {
  const p = await browser.newPage({viewport:{width:390,height:844},offline:true});
  t.after(()=>p.close());
  p.setDefaultTimeout(4000);
  await p.goto(pathToFileURL('index.html').href);
  assert.equal(await p.locator('a.app-card').count(),13);
  for (const [term,app] of [['ジゴシン','digoxin'],['PREVENT','ldl'],['メイロン','meylon'],['大腸カメラ','polyp'],['RSI','rsi'],['PBW','ventilator'],['analgosedation','sedation'],['TSH','tsh'],['ピトレシン','vasopressin']]) {
    await p.fill('#searchInput',term);
    await p.click('a.app-card[href="./apps/'+app+'.html"]');
    if(app==='digoxin') {
      await p.click('nav a[href="#tdm"]');
      await p.waitForSelector('#tdm:visible');
      assert.equal(await p.locator('#tdm h2').first().textContent(),'血中濃度測定');
    } else assert.ok(await p.isVisible('#btnOpenReset'));
    await p.click('a.portal-back-link');
    assert.ok(await p.isVisible('#searchInput'));
  }
});

check('rsi', async function midazolamShock(p,text,fill) {
  await prepareAdult(fill);
  await p.check('#doseReady');
  assert.match(await text('doseMidazolam'), /6〜12 mg/);
  await fill('sbpInput',80);
  await p.check('#doseReady');
  assert.match(await text('doseMidazolam'), /ショック.*禁忌/);
  assert.doesNotMatch(await text('doseMidazolam'), /mg|mL/);
  await fill('sbpInput',120);
  await p.check('#flagShock');
  assert.match(await text('doseMidazolam'), /禁忌/);
});

async function ventilated(p,fill) {
  await fill('age',45);
  await fill('kg',60);
  await p.selectOption('#bp','stable');
  await p.selectOption('#block','no');
}
async function drip(p,fill,id,drug,c,rate) {
  await p.selectOption('#'+id+'drug',drug);
  await p.selectOption('#'+id+'conc',String(c));
  await fill(id+'now',rate);
}
check('sedation',async function concurrent(p,text,fill) {
  await ventilated(p,fill);
  await drip(p,fill,'a','f',50,1.2);
  await drip(p,fill,'b','p',10,6);
  await fill('anext',1.5);
  await fill('bnext',1.5);
  assert.match(await text('aresult'),/1 µg\/kg\/h.*60 µg\/h.*1\.8 mL\/h.*90 µg\/h.*増加 0\.6/);
  assert.match(await text('bresult'),/1 mg\/kg\/h.*9 mL\/h/);
  await p.selectOption('#amode','hour');
  assert.equal(await p.inputValue('#anext'),'');
  await fill('anext',30);
  assert.match(await text('aresult'), /減少 0\.6 mL\/h/);
  await p.selectOption('#aconc','10');
  assert.equal(await text('aresult'),'');
  assert.equal(await p.inputValue('#anow'),'');
  assert.match(await text('bresult'),/9 mL\/h/);
  await fill('bnext',3.1);
  assert.match(await text('bwarning'), /範囲外/);
  await fill('kg','');
  assert.equal(await text('bresult'),'');
  await fill('kg',60);
  assert.doesNotMatch(await text('bresult'),/候補/);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
});
check('sedation',async function minute(p,text,fill) {
  await ventilated(p,fill);
  await drip(p,fill,'a','r',50,3.6);
  await fill('anext',0.075);
  assert.match(await text('aresult'),/0\.05 µg\/kg\/min.*180 µg\/h.*5\.4 mL\/h/);
  await fill('anext',0.1);
  assert.match(await text('awarning'),/調節幅/);
  await fill('anow',28.8);
  await fill('anext',0.5);
  assert.match(await text('aresult'),/36 mL\/h/);
  await fill('anext',0.51);
  assert.match(await text('awarning'),/上限超過/);
  assert.doesNotMatch(await text('aresult'),/候補/);
  await p.selectOption('#adrug','f');
  assert.equal(await p.inputValue('#aconc'),'');
  assert.equal(await text('aresult'),'');
});
check('sedation',async function organRisk(p,text,fill) {
  await ventilated(p,fill);
  await drip(p,fill,'b','d',4,6);
  await p.check('#slow');
  assert.match(await text('brisk'),/徐脈/);
  await p.selectOption('#bmode','rate');
  await fill('bnext',10.5);
  assert.doesNotMatch(await text('bresult'),/候補/);
  assert.match(await text('bwarning'),/徐脈/);
  await p.uncheck('#slow');
  await fill('bnext',10.5);
  assert.ok(await p.isVisible('#breview'));
  await p.check('#back');
  assert.match(await text('bresult'),/0\.4 µg\/kg\/h.*0\.7 µg\/kg\/h/);
  assert.equal(await text('bwarning'),'');
  await drip(p,fill,'b','m',1,3);
  await p.check('#renal');
  assert.match(await text('brisk'),/活性代謝物/);
  await fill('bnext',0.06);
  assert.match(await text('bresult'),/0\.05 mg\/kg\/h.*3\.6 mL\/h/);
  await p.selectOption('#bp','shock');
  await fill('bnext',0.06);
  assert.match(await text('brisk'),/禁忌/);
  assert.doesNotMatch(await text('bresult'),/候補/);
  for(const bad of [17,121,18.5,'']) {
    await fill('age',bad);
    assert.equal(await text('bresult'),'');
    assert.match(await text('brisk'),/禁忌/);
  }
  await p.click('#btnOpenReset');
  await p.click('#clear');
  assert.equal(await p.inputValue('#bdrug'),'');
  assert.equal(await p.isChecked('#renal'),false);
  assert.equal(await p.inputValue('#kg'),'');
});
check('sedation',async function reassess(p,text,fill) {
  await ventilated(p,fill);
  await p.click('#form details summary');
  await p.selectOption('#scale','CPOT');
  await p.selectOption('#pain','0');
  await p.selectOption('#goal','-1');
  await p.selectOption('#actual','0');
  assert.match(await text('assessment'),/CPOT 0.*浅い/s);
  await p.selectOption('#block','yes');
  assert.equal(await p.inputValue('#actual'),'');
  assert.ok(await p.isDisabled('#pain'));
  assert.match(await text('patientAlert'),/覚醒/);
  await p.selectOption('#block','no');
  assert.equal(await p.inputValue('#scale'),'');
  await p.selectOption('#actual','-4');
  assert.match(await text('assessment'),/深い/);
});

check('sedation',async function rateChange(p,text,fill) {
  await ventilated(p,fill);
  await drip(p,fill,'a','f',50,1.2);
  await fill('anext',50);
  assert.match(await text('awarning'),/取り違え/);
  assert.doesNotMatch(await text('aresult'),/候補/);
  await p.selectOption('#amode','up');
  await fill('anext',0.3);
  assert.match(await text('aresult'),/1\.5 mL\/h.*75 µg\/h.*25%/);
  await p.selectOption('#amode','down');
  await fill('anext',0.3);
  assert.match(await text('aresult'),/0\.9 mL\/h.*45 µg\/h.*減少/);
  await fill('anext',1.2);
  assert.doesNotMatch(await text('aresult'),/候補/);
  await fill('anow',0);
  await p.selectOption('#amode','up');
  await fill('anext',0.3);
  assert.match(await text('awarning'), /新規開始/);
  await fill('anow',-1);
  assert.equal(await text('aresult'),'');
});

check('sedation',async function preparations(p,text,fill){
  await ventilated(p,fill);
  for(const [c,n,saline,total] of [[10,5,40,50],[20,10,30,50],[25,5,10,20],[50,5,0,10]]){
    await drip(p,fill,'a','f',c,0);
    const prep=await text('aprep');
    assert.ok(prep.includes('2 mL × '+n+'管'));
    assert.ok(prep.includes('生食'+saline+' mL → 全量'+total+' mL'));
    assert.ok((await text('astart')).includes(25/c+' mL/h'));
    await fill('anow',50/c);
    assert.equal(await text('astart'),'');
    assert.ok((await text('astep')).includes('＋'+25/c+' mL/h → '+75/c+' mL/h'));
    assert.ok((await text('astep')).includes('−'+25/c+' mL/h → '+25/c+' mL/h'));
  }
  await fill('anow',4);
  assert.match(await text('astep'),/増量　保留/);
  assert.match(await text('astep'),/減量　−0.5 mL\/h → 3.5/);
  await p.selectOption('#bp','low');
  assert.doesNotMatch(await text('astart'),/mL\/h/);
  assert.equal(await text('astep'),'');
  await p.selectOption('#adrug','r');
  assert.equal(await text('aprep'),'');
});
check('sedation',async function practical(p,text,fill){
  await ventilated(p,fill);
  for(const [drug,c,prep,start,now,step] of [
    ['p',10,'1%製剤','1.8',6,'＋1.8 mL/h → 7.8'],
    ['p',20,'2%製剤','0.9',3,'−0.9 mL/h → 2.1'],
    ['m',1,'生食40 mL','1.8〜3.6',3,'＋0.5 mL/h → 3.5'],
    ['m',5,'生食0 mL','0.36〜0.72',0.6,'−0.1 mL/h → 0.5'],
    ['d',4,'生食48 mL','3',6,'＋1.5 mL/h → 7.5']
  ]){
    await drip(p,fill,'b',drug,c,0);
    await fill('bnow','');
    assert.ok((await text('bprep')).includes(prep));
    assert.ok((await text('bstart')).includes(start+' mL/h'));
    await fill('bnow',now);
    assert.ok((await text('bstep')).includes(step));
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await p.check('#slow');
  assert.equal(await text('bstep'),'');
  await drip(p,fill,'b','m',1,0);
  await p.check('#coma');
  assert.doesNotMatch(await text('bstart'),/mL\/h/);
  assert.equal(await text('bstep'),'');
});
check('sedation',async function remiExamples(p,text,fill){
  await ventilated(p,fill);
  for(const c of [20,50,100]){
    await drip(p,fill,'a','r',c,0);
    assert.ok((await text('aprep')).includes('さらに生食'+(2000/c-2)+' mL'));
    assert.ok((await text('astart')).includes(90/c+' mL/h'));
  }
  await drip(p,fill,'a','r',50,7.2);
  assert.match(await text('astep'),/＋1.8 mL\/h → 9 mL\/h/);
  await fill('anow',28.8);
  assert.match(await text('astep'),/25%　＋7.2 mL\/h → 36 mL\/h/);
  assert.match(await text('astep'),/50%　保留/);
  await fill('kg','');
  assert.equal(await text('astep'),'');
});

check('tsh',async function tshRange(p,text,fill){
  assert.equal(await p.inputValue('#low'),'0.61');
  assert.equal(await p.inputValue('#high'),'4.23');
  assert.ok(await p.isHidden('#low'));
  assert.match(await text('rangeLabel'),/院内基準　0.61〜4.23 μU\/mL/);
  for(const [value,term] of [[0.609,'下限未満'],[0.61,'範囲内'],[4.23,'範囲内'],[4.231,'上限超過'],[0.001,'下限未満'],[105,'上限超過'],[-1,'入力を確認'],['<0.01','入力を確認'],['','現在のTSH']]){
    await fill('current-tsh-input',value);
    assert.ok((await text('status')).includes(term));
  }
  await fill('current-tsh-input',3.2);
  await p.click('#unit-toggle');
  assert.match(await text('status'),/3.2 mIU\/L/);
  await p.click('#unit-toggle');
  assert.match(await text('status'),/3.2 μIU\/mL/);
  await p.click('#rangeSettings summary');
  await fill('low',5);
  assert.match(await text('status'),/入力を確認/);
  assert.ok(await p.isHidden('#meter'));
  await p.selectOption('#profile','very_elderly');
  assert.equal(await p.inputValue('#current-tsh-input'),'');
  assert.equal(await p.inputValue('#high'),'4.23');
  assert.ok(await p.isHidden('#standard'));
  assert.match(await text('target'),/年齢/);
  await p.check('#risk-cardiac');
  await p.check('#risk-bone');
  assert.match(await text('warning'),/心疾患.*骨折/);
  await p.click('#btnOpenReset');
  assert.equal(await text('warning'),'');
  assert.equal(await text('unit'),'μU/mL');
  assert.equal(await p.inputValue('#low'),'0.61');
});
check('tsh',async function pregnancy(p,text,fill){
  for(const key of ['preconception','preg_t1','preg_t23']){
    await p.selectOption('#profile',key);
    if(key==='preconception'){
      assert.equal(await p.inputValue('#low'),'0.61');
      await p.click('#rangeSettings summary');
    }else{
      assert.equal(await p.inputValue('#low'),'');
      assert.equal(await p.inputValue('#high'),'');
      await fill('current-tsh-input',2.5);
      assert.match(await text('status'),/下限と上限/);
    }
    await fill('low',0.1);
    await fill('high',4);
    await fill('current-tsh-input',2.5);
    assert.match(await text('status'),/範囲内.*満たさず/);
    await fill('current-tsh-input',2.49);
    assert.doesNotMatch(await text('status'),/満たさず/);
    await fill('current-tsh-input',0.05);
    assert.match(await text('status'),/下限未満/);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
});
check('tsh',async function specialCases(p,text,fill){
  await p.selectOption('#type','dtc');
  assert.ok(await p.isHidden('#compare'));
  for(const profile of ['excellent','indeterminate','biochemical','structural']){
    await p.selectOption('#profile',profile);
    if(['excellent','indeterminate'].includes(profile)) assert.match(await text('target'),/基準範囲内/);
    else assert.match(await text('target'),/抑制を検討/);
  }
  await p.check('#pregnant');
  assert.match(await text('target'),/個別設定/);
  await p.selectOption('#type','central');
  assert.ok(await p.isHidden('#compare'));
  assert.match(await text('notes'),/FT4/);
  assert.match(await text('follow'),/副腎/);
  await p.click('#tab-table');
  assert.equal(await p.locator('#rows button').count(),13);
  await p.click('#rows button:has-text("一般成人")');
  assert.ok(await p.isVisible('#compare'));
  assert.equal(await p.inputValue('#type'),'primary');
});

check('tsh',async function hospitalDefaults(p,text,fill){
  await fill('current-tsh-input',4.2);
  assert.match(await text('status'),/基準範囲内/);
  await p.click('#rangeSettings summary');
  await fill('high',4);
  assert.match(await text('status'),/基準上限超過/);
  await p.click('#standard');
  assert.match(await text('status'),/基準範囲内/);
  assert.ok(await p.isHidden('#high'));
  await p.click('#clear-tsh-btn');
  assert.equal(await p.inputValue('#low'),'0.61');
  await p.selectOption('#profile','preg_t1');
  await p.selectOption('#profile','adult');
  assert.equal(await p.inputValue('#high'),'4.23');
  await p.selectOption('#type','dtc');
  await p.selectOption('#profile','excellent');
  assert.equal(await p.inputValue('#low'),'0.61');
  await p.check('#pregnant');
  assert.ok(await p.isHidden('#compare'));
  await p.click('#tab-table');
  await p.click('#rows button:has-text("一般成人")');
  await fill('current-tsh-input',4.24);
  assert.match(await text('status'),/基準上限超過/);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
});

check('vasopressin',async function infusion(p,text,fill){
  for(const field of ['vpOn','epiOn','dobOn','hcOn']) await p.selectOption('#'+field,'no');
  const choose=(id,v)=>p.selectOption('#'+id,v);
  const held=async()=>{
    assert.equal(await text('rate'),'');
    assert.ok(await p.isHidden('#calc'));
  };
  await held();
  await choose('shock','yes');
  await choose('nad','up');
  await choose('other','no');
  await fill('map',64);
  await fill('goal',65);
  await choose('mix','1');
  await held();
  await choose('contra','no');
  await held();
  await choose('risk','no');
  assert.match(await text('message'),/目標未達/);
  assert.match(await text('recipe'),/生食49 mL/);
  assert.equal(await text('rate'),'4.5 mL/h');
  await choose('mix','5');
  await held();
  await p.check('#verified');
  assert.match(await text('recipe'),/100単位.*生食45 mL/);
  assert.equal(await text('rate'),'0.9 mL/h');
  assert.ok(await p.isVisible('#rate'));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const x of [65,66]){
    await fill('map',x);
    assert.match(await text('message'),/下限以上/);
  }
  for(const x of ['',0,251,65.5]){
    await fill('map',x);
    await held();
  }
  await fill('map',60);
  await fill('goal',39);
  await held();
  await fill('goal',65);
  for(const [id,bad,good] of [['shock','no','yes'],['nad','none','up'],['nad','flat','up'],['mix','','5'],['contra','yes','no'],['risk','yes','no']]){
    await choose(id,bad);
    await held();
    await choose(id,good);
    if(id==='mix') await p.check('#verified');
    assert.equal(await text('rate'),'0.9 mL/h');
  }
  await choose('contra','yes');
  await fill('map','');
  assert.match(await text('warning'),/投与せず/);
  await p.click('#btnOpenReset');
  for(const id of ['shock','nad','map','goal','mix','contra','risk'])assert.equal(await p.inputValue('#'+id),'');
  await held();
  await p.reload();
  await held();
});

check('vasopressin',async function nadAndWithdrawal(p,text,fill){
  for(const field of ['vpOn','epiOn','dobOn','hcOn']) await p.selectOption('#'+field,'no');
  await p.context().setOffline(true);
  const set=(id,v)=>p.selectOption('#'+id,v);
  async function prepare(trend){
    await set('shock','yes');
    await set('nad',trend);
    await set('other','no');
    await fill('map',65);
    await fill('goal',65);
    await set('contra','no');
    await set('risk','no');
    await set('mix','1');
  }
  await prepare('up');
  for(const [id,v] of Object.entries({kg:60,mg:5,vol:50,flow:10.8})) await fill(id,v);
  await set('other','no');
  assert.match(await text('gamma'),/0.300 γ/);
  assert.equal(await text('rate'),'4.5 mL/h');
  for(const x of ['',0,-1,'1e2','0.001','301','abc']){
    await fill('flow',x);
    assert.match(await text('gamma'),/保留/);
    assert.equal(await text('rate'),'');
    assert.equal(await text('rows'),'');
  }
  for(const x of [7.2,18]){
    await fill('flow',x);
    assert.match(await text('gamma'),x===7.2?/0.200 γ/:/0.500 γ/);
    assert.equal(await text('rate'),'4.5 mL/h');
  }
  await p.check('#wean');
  await p.selectOption('#vpOn','yes');
  assert.equal(await p.inputValue('#flow'),'18');
  assert.equal(await text('rate'),'');
  await prepare('none');
  for(const [id,v] of Object.entries({volume:'ok',poor:'no',pump:'no',tachy:'no'})) await set(id,v);
  assert.equal(await p.inputValue('#flow'),'');
  const rates=()=>p.locator('#rows td:last-child').allTextContents();
  assert.deepEqual(await rates(),['1.5','3.0','4.5','6.0']);
  await fill('current',4.5);
  assert.equal(await text('step'),'');
  await p.check('#stable');
  assert.match(await text('next'),/3.0 mL\/h/);
  await fill('map',64);
  assert.equal(await text('step'),'');
  await fill('map',65);
  assert.equal(await text('step'),'');
  await set('mix','5');
  assert.equal(await p.inputValue('#current'),'');
  assert.deepEqual(await rates(),[]);
  await p.check('#verified');
  assert.deepEqual(await rates(),['0.3','0.6','0.9','1.2']);
  for(const x of ['','0','0.31','0.4','1.3','-1']){
    await fill('current',x);
    assert.ok(await p.isDisabled('#stable'));
    assert.equal(await text('step'),'');
  }
  await fill('current',0.9);
  await p.check('#stable');
  assert.match(await text('next'),/0.6 mL\/h/);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await fill('current',0.3);
  await p.check('#stable');
  assert.match(await text('next'),/中止可否/);
  for(const [id,v,ok] of [['risk','yes','no'],['contra','yes','no'],['nad','up','flat'],['shock','no','yes']]){
    await set(id,v);
    assert.equal(await text('step'),'');
    assert.deepEqual(await rates(),[]);
    await set(id,ok);
    await p.check('#stable');
  }
  await p.click('#btnOpenReset');
  assert.ok(await p.isChecked('#start'));
  assert.equal(await p.inputValue('#current'),'');
  assert.equal(await text('step'),'');
  assert.deepEqual(await rates(),[]);
  assert.ok(!await p.isChecked('#verified'));
});

check('abg-analyzer', async function lowPair(p,text,fill) {
  for (const [key,v] of Object.entries({inPh:7.44,inPco2:30,inHco3:20,inNa:140,inCl:110,inAlb:4})) await fill(key,v);
  assert.match(await text('dxList'),/慢性呼吸性アルカローシスの代償範囲内/);
  assert.doesNotMatch(await text('dxList'),/NAGMA|主病態|混合性障害を疑う/);
  assert.match(await text('bostonContent'),/19\.0〜20\.0/);
  assert.doesNotMatch(await text('bostonContent'),/NAGMA合併示唆/);
  await fill('inCl',106);
  assert.match(await text('bostonContent'),/合併判定は行いません/);
  await fill('inCl',105);
  assert.match(await text('dxList'),/HAGMA/);
  assert.doesNotMatch(await text('bostonContent'),/純粋HAGMA/);
  assert.doesNotMatch(await text('bostonContent'),/合併判定は行いません/);
  await fill('inCl',110);
  await fill('inAlb','');
  assert.match(await text('bostonContent'),/Alb未入力/);
  await fill('inCl','');
  assert.match(await text('dxList'),/AG分類不能/);
  await fill('inPco2','');
  assert.equal(await text('dxList'),'');
  await fill('inPco2',30);
  assert.match(await text('dxList'),/慢性呼吸性/);
  await p.click('#segVBG');
  assert.doesNotMatch(await gasResults(p),/Winter|慢性呼吸性/);
  await p.click('#btnReset');
  assert.equal(await gasResults(p),'');
});

check('ventilator', async function protectCompensation(p,text,fill) {
  await p.click('#sexMale');
  await fill('heightInput',170);
  for (const key of ['standard','acidosis']) {
    await p.click('[data-preset="'+key+'"]');
    for (const [id,v] of Object.entries({preMv:14,curVt:400,curRr:28,abgPh:7.2,abgPaco2:20,targetPaco2:40})) await fill(id,v);
    assert.equal(await text('mTargetRrVal'),'—');
    assert.ok(await p.isDisabled('#btnApplyInitial'));
    assert.match(await text('gasGuard'),/7\.6 mEq\/L.*17\.3〜21\.3.*6\.90.*80%.*保留/);
    await fill('targetPaco2',101);
    assert.doesNotMatch(await text('gasGuard'),/試算pH/);
    await fill('targetPaco2',40);
    await fill('abgPh','');
    assert.equal(await text('mTargetRrVal'),'—');
    assert.doesNotMatch(await text('gasGuard'),/6\.90|Winter/);
  }
  await resetGuide(p);
  assert.equal(await p.inputValue('#preMv'),'');
  assert.doesNotMatch(await text('gasGuard'),/挿管前実測比/);
  for (const key of ['obstructive','copd']) {
    await p.click('[data-preset="'+key+'"]');
    assert.match(await text('kpiTargets'),/90〜93/);
    await p.check('#flagChronicCo2');
    assert.match(await text('kpiTargets'),/88〜92/);
    await p.uncheck('#flagChronicCo2');
  }
  await p.click('[data-preset="standard"]');
  for (const [id,v] of Object.entries({curRr:16,abgPh:7.40,abgPaco2:40,targetPaco2:40})) await fill(id,v);
  assert.equal(await text('mTargetRrVal'),'16 /分');
  await fill('pPlat',31);
  assert.equal(await text('mTargetRrVal'),'—');
  await fill('pPlat',25);
  await fill('curPeep',5);
  await fill('peepTot',6);
  assert.equal(await text('mTargetRrVal'),'—');
  await fill('peepTot','');
  await fill('targetPaco2',50);
  assert.equal(await text('mTargetRrVal'),'—');
});

async function clearCommonRisk(p) {
  for (const id of ['aortaRisk','bleedRisk','plateletRisk']) await p.selectOption('#'+id,'clear');
}

check('acs-checklist',async function sharedSafety(p,text,fill) {
  const asa = () => p.locator('[data-antithrombotic-dose]').isVisible();
  const ufh = async () => /3,000/.test(await text('heparinCalcPanel'));
  await fill('patientWeight',50);
  await p.selectOption('#ufhStrategy','initial');
  await p.selectOption('#priorAC','none');
  assert.ok(await p.isDisabled('#asaSafety'));
  await p.selectOption('#asaRisk','clear');
  for (const key of ['bleedRisk','plateletRisk','aortaRisk']) {
    await clearCommonRisk(p);
    await p.selectOption('#ufhSafety','clear');
    await p.check('#asaSafety');
    assert.ok(await asa() && await ufh());
    await p.selectOption('#'+key,'risk');
    assert.ok(!await asa() && !await ufh());
    assert.ok(await p.isDisabled('#asaSafety'));
    await p.selectOption('#'+key,'clear');
    assert.ok(!await asa() && !await ufh());
  }
  await p.selectOption('#ufhSafety','clear');
  await p.check('#asaSafety');
  await p.selectOption('#ufhSafety','risk');
  assert.ok(!await asa() && !await ufh());
  await p.check('#asaSafety');
  assert.ok(await asa() && !await ufh());
  await p.selectOption('#bleedRisk','risk');
  assert.equal(await p.inputValue('#ufhSafety'),'risk');
  await p.selectOption('#bleedRisk','clear');
  await p.selectOption('#ufhSafety','clear');
  await p.check('#asaSafety');
  await p.selectOption('#asaRisk','risk');
  assert.ok(!await asa() && await ufh());
  await p.selectOption('#asaRisk','clear');
  assert.ok(!await asa());
  await p.check('#asaSafety');
  await fill('bpRight',130);
  await fill('bpLeft',110);
  assert.ok(!await asa() && !await ufh());
  await fill('bpLeft',111);
  assert.equal(await p.inputValue('#aortaRisk'),'');
  await resetGuide(p);
  for (const id of ['aortaRisk','bleedRisk','plateletRisk','asaRisk','ufhSafety']) assert.equal(await p.inputValue('#'+id),'');
  assert.ok(!await asa() && !await ufh());
});

check('rsi',async function ketamineAndRv(p,text,fill) {
  await prepareAdult(fill);
  const held = async () => {
    assert.match(await text('doseKetamine'),/保留/);
    assert.doesNotMatch(await text('doseKetamine'),/mg|mL/);
  };
  await p.check('#doseReady');
  await held();
  await p.selectOption('#ketSafety','clear');
  await fill('sbpInput',150);
  for (const v of [110,100,'',0,150,151]) {
    await fill('dbpInput',v);
    assert.ok(!await p.isChecked('#doseReady'));
    await p.check('#doseReady');
    await held();
    if (v===110) assert.match(await text('doseKetamine'),/拡張期血圧/);
  }
  await fill('dbpInput',99);
  await fill('sbpInput',159);
  await p.check('#doseReady');
  assert.match(await text('doseKetamine'),/60〜120 mg/);
  await p.selectOption('#ketSafety','risk');
  await p.check('#doseReady');
  await held();
  await p.selectOption('#ketSafety','clear');
  await p.check('#flagIcp');
  await p.check('#doseReady');
  await held();
  await p.uncheck('#flagIcp');
  assert.equal(await p.inputValue('#ketSafety'),'');
  await p.check('#flagRv');
  assert.match(await text('scenarioAdviceBox'),/右心不全/);
  assert.equal(await text('ventPeep'),'個別評価');
  await p.uncheck('#flagRv');
  await p.check('#flagAcidosis');
  assert.equal(await text('ventRr'),'個別評価');
  assert.match(await text('scenarioAdviceBox'),/自発呼吸/);
  await resetGuide(p);
  assert.equal(await p.inputValue('#dbpInput'),'');
  assert.equal(await p.inputValue('#ketSafety'),'');
  assert.equal(await text('globalAlertText'),'');
  assert.equal(await text('ventScenarioNote'),'');
});

check('sedation',async function manualSafety(p,text,fill) {
  await ventilated(p,fill);
  await drip(p,fill,'b','p',10,3);
  await p.selectOption('#bp','shock');
  for (const [mode,v] of [['kg',2],['rate',12],['up',9]]) {
    await p.selectOption('#bmode',mode);
    await fill('bnext',v);
    assert.match(await text('bresult'),/現在.*3 mL\/h/);
    assert.doesNotMatch(await text('bresult'),/候補|12 mL\/h/);
    assert.match(await text('bwarning'),/ショック/);
    assert.ok(await p.isHidden('#breview'));
  }
  await p.selectOption('#bmode','down');
  await fill('bnext',1);
  assert.match(await text('bresult'),/候補.*2 mL\/h/);
  await p.selectOption('#bp','stable');
  await p.selectOption('#bmode','rate');
  await fill('bnext',4.5);
  assert.match(await text('bresult'),/候補/);
  await fill('bnext',12);
  assert.match(await text('bchange'),/300%/);
  assert.doesNotMatch(await text('bresult'),/候補/);
  await p.check('#back');
  assert.match(await text('bresult'),/12 mL\/h.*300%/);
  await fill('bnext',11);
  assert.ok(!await p.isChecked('#back'));
  assert.doesNotMatch(await text('bresult'),/候補/);
  await p.selectOption('#block','yes');
  await fill('bnext',4);
  assert.match(await text('bchange'),/筋弛緩/);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.click('#btnOpenReset');
  await p.click('#clear');
  assert.ok(await p.isHidden('#breview'));
  assert.equal(await text('bresult'),'');
});

check('sedation',async function fentanylUnits(p,text,fill) {
  await ventilated(p,fill);
  await drip(p,fill,'a','f',10,15);
  await fill('anext',4);
  assert.match(await text('awarning'),/200 µg\/h/);
  assert.doesNotMatch(await text('aresult'),/候補/);
  await p.selectOption('#amode','hour');
  await fill('anext',200);
  assert.match(await text('aresult'),/候補.*20 mL\/h.*200 µg\/h/);
  await fill('anext',201);
  assert.doesNotMatch(await text('aresult'),/候補/);
  await p.selectOption('#amode','kg');
  assert.equal(await p.inputValue('#anext'),'');
  await fill('anext',2.5);
  assert.match(await text('aresult'),/150 µg\/h.*流量変更なし/);
});

check('gamma-calc', async function simultaneousUnits(p,text,fill) {
  await fill('weightInput',60);
  await fill('gammaInput',0.1);
  assert.match(await text('unitSummary'),/60 kg.*0\.1 γ.*6 µg\/min.*0\.36 mg\/h.*6 mL\/h/);
  assert.match(await text('weightReview'),/体重変更/);
  await p.click('#tabMlToGamma');
  await fill('weightInput',50);
  assert.match(await text('unitSummary'),/0\.12 γ.*6 µg\/min.*6 mL\/h/);
  await fill('rateInput','');
  assert.equal(await text('unitSummary'),'');
  await p.click('#tabGammaToMl');
  await p.click('[data-id="ad"]');
  await p.selectOption('#indication','brady');
  await fill('gammaInput',5);
  await fill('weightInput','');
  assert.match(await text('unitSummary'),/固定量.*5 µg\/min.*0\.3 mg\/h/);
  assert.doesNotMatch(await text('unitSummary'),/γ/);
  assert.ok(await p.isHidden('#weightReview'));
  await fill('weightInput',50);
  await p.click('[data-id="ntg"]');
  assert.equal(await p.inputValue('#gammaInput'),'0.05');
  assert.equal(await text('resultBig'),'0.30');
  await p.click('#ntgHigh');
  assert.equal(await text('resultBig'),'0.60');
  await p.selectOption('#indication','angina');
  assert.equal(await text('unitSummary'),'');
  await p.click('#ntgLow');
  assert.equal(await p.inputValue('#gammaInput'),'0.1');
  await p.click('#ntgHigh');
  assert.equal(await p.inputValue('#gammaInput'),'0.2');
  await p.click('[data-id="mil"]');
  assert.match(await text('routeNote'),/残腎機能/);
  await p.click('#tabMlToGamma');
  await resetGuide(p);
  assert.equal(await text('resultBig'),'2.50');
  assert.match(await text('routeNote'),/漏出/);
  assert.ok(await p.isHidden('#ntgChoices'));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
});

check('gamma-calc',async function tinyRates(p,text,fill) {
  await fill('gammaInput',0.00001);
  assert.match(await text('resultBig'),/未満/);
  await p.click('#tabMlToGamma');
  assert.equal(await p.inputValue('#rateInput'),'');
  assert.equal(await text('unitSummary'),'');
  await fill('rateInput',0.0001);
  assert.match(await text('resultBig'),/桁確認/);
  await p.click('#tabGammaToMl');
  assert.equal(await p.inputValue('#gammaInput'),'');
  assert.equal(await text('resultBig'),'—');
  await fill('gammaInput',0);
  await p.click('#tabMlToGamma');
  assert.equal(await p.inputValue('#rateInput'),'0');
});

check('steroid-cover', async function dailyTotalAndTaken(p, text, fill) {
  await p.click('[data-stress="minor"]');
  await fill('doseInput', 5);
  const read = () => text('timelineContainer');
  assert.doesNotMatch(await read(), /＝ 差/);
  await p.check('#taken');
  assert.match(await read(), /PSL 当日総量例 10 mg − 内服済み 5 mg ＝ 差 5 mg/);
  await fill('doseInput', 9.5);
  assert.equal(await p.isChecked('#taken'), false);
  assert.doesNotMatch(await read(), /＝ 差/);
  await p.check('#taken');
  assert.match(await read(), /差 0\.5 mg/);
  await p.check('#anesthesia');
  assert.doesNotMatch(await read(), /＝ 差/);
  await p.uncheck('#anesthesia');
  assert.equal(await p.isChecked('#taken'), false);
  await fill('doseInput', 10);
  assert.equal(await p.isVisible('#taken'), false);
  await p.selectOption('#drugSelect','HC');
  await fill('doseInput',15);
  await p.check('#taken');
  assert.match(await read(), /HC 当日総量例 40 mg − 内服済み 15 mg ＝ 差 25 mg/);
  await p.click('[data-val="evening_split"]');
  assert.doesNotMatch(await read(), /＝ 差/);
  await p.click('#resetBtn');
  assert.equal(await p.isChecked('#taken'), false);
});

check('steroid-cover', async function separateStress(p, text, fill) {
  await fill('doseInput',5);
  await p.check('#anesthesia');
  const read = () => text('timelineContainer');
  assert.match(await read(), /中等度手術/);
  await p.click('[data-stress="infection"]');
  assert.match(await read(), /入院時.*100 mg.*200 mg/);
  assert.doesNotMatch(await read(), /導入時|術後/);
  await p.click('[data-stress="fever"]');
  assert.match(await read(), /外来発熱.*総量.*10 mg/);
  await p.check('#taken');
  await p.click('[data-stress="bowel"]');
  assert.match(await read(), /前処置/);
  assert.doesNotMatch(await read(), /＝ 差|100 mg|総量例/);
  await p.click('[data-val="iv"]');
  assert.match(await read(), /非経口/);
  await p.check('#crisis');
  assert.doesNotMatch(await read(), /腸管処置/);
  assert.match(await read(), /100 mg.*200 mg/);
  await p.click('#resetBtn');
  assert.equal(await p.isEnabled('#anesthesia'),true);
});

check('steroid-cover', async function pastExposure(p, text, fill) {
  await fill('doseInput',3);
  await p.selectOption('#exposure','taper');
  await fill('peak',40);
  await fill('weeks',8);
  await fill('elapsed',0);
  assert.match(await text('riskReason'), /40 mg\/日、期間 8 週、最終投与から 0 日/);
  assert.match(await text('riskTitle'),/中間/);
  assert.equal(await text('pslEquiv'),'3.0');
  await fill('elapsed',-1);
  assert.match(await text('riskReason'), /最終投与から 要確認/);
  await p.selectOption('#exposure','repeat');
  assert.equal(await p.inputValue('#peak'),'');
  await fill('peak',60);
  await p.click('[data-val="stopped1y"]');
  assert.equal(await p.inputValue('#peak'),'');
  await fill('peak',30);
  await p.click('#resetBtn');
  assert.equal(await p.inputValue('#peak'),'');
  assert.equal(await p.isVisible('#prior'),false);
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
});

check('tsh',async function ageBands(p,text,fill){
  await p.context().setOffline(true);
  await fill('current-tsh-input',3.8);
  for(const [age,key,goal] of [[18,'adult','1.0〜2.5'],[64,'adult','1.0〜2.5'],[65,'elderly','2.4〜4.2'],[74,'elderly','2.4〜4.2'],[75,'older','正常上限付近〜6.0'],[79,'older','正常上限付近〜6.0'],[80,'very_elderly','4.0〜6.0'],[120,'very_elderly','4.0〜6.0']]){
    await fill('age',age);
    assert.equal(await p.inputValue('#profile'),key);
    assert.ok((await text('target')).includes(goal));
    assert.match(await text('status'),/基準範囲内/);
  }
  for(const age of [17,121,70.5,'-5','abc','']){
    await fill('age',age);
    assert.match(await text('target'),/保留/);
    assert.equal(await text('clinical'),'');
  }
  await fill('age',30);
  assert.match(await text('clinical'),/基準範囲内/);
  await p.selectOption('#symptoms','yes');
  assert.match(await text('clinical'),/再検/);
  await p.check('#risk-cardiac');
  assert.doesNotMatch(await text('clinical'),/低めの目標/);
  await p.click('#tab-table');
  await p.click('#unit-toggle');
  assert.match(await text('rows'),/4.0〜6.0 mIU\/L/);
  await p.click('#rows button:has-text("75〜79歳")');
  assert.equal(await p.inputValue('#profile'),'older');
  assert.equal(await p.inputValue('#age'),'');
  assert.equal(await p.inputValue('#current-tsh-input'),'');
  assert.equal(await p.inputValue('#symptoms'),'');
  assert.equal(await p.isChecked('#risk-cardiac'),false);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
});

check('tsh',async function ageAndFt4(p,text,fill){
  await fill('age',85);
  await fill('current-tsh-input',5.5);
  assert.match(await text('status'),/基準上限超過/);
  assert.match(await text('clinical'),/保留/);
  await fill('ft',1);
  assert.match(await text('clinical'),/不完全/);
  await fill('ftLow',0.8);
  await fill('ftHigh',1.6);
  assert.match(await text('clinical'),/保留/);
  await p.selectOption('#symptoms','no');
  assert.match(await text('clinical'),/許容し得/);
  for(const [x,re] of [[0.099,/著明低値/],[0.1,/TSH低値/],[2,/低め/],[4,/参考目標内/],[6,/許容し得/],[6.01,/参考例より高値/],[7.5,/許容し得/],[7.51,/不足/]]){
    await fill('current-tsh-input',x);
    assert.match(await text('clinical'),re);
  }
  await fill('age',79);
  await fill('current-tsh-input',6.01);
  assert.match(await text('clinical'),/不足/);
  await fill('current-tsh-input',6);
  assert.match(await text('clinical'),/許容し得/);
  for(const [v,re] of [[0.79,/下限未満/],[0.8,/範囲内/],[1.6,/範囲内/],[1.61,/上限超過/],['',/確認/],[-1,/確認/]]){
    await fill('ft',v);
    assert.match(await text('ftResult'),re);
    if(v!==0.8&&v!==1.6) assert.doesNotMatch(await text('clinical'),/許容し得/);
  }
  await fill('ft',1);
  await fill('ftLow',1.6);
  assert.match(await text('clinical'),/保留/);
  await p.selectOption('#ftUnit','pmol/L');
  for(const id of ['ft','ftLow','ftHigh']) assert.equal(await p.inputValue('#'+id),'');
  await p.check('#risk-frail');
  assert.match(await text('warning'),/フレイル/);
  await p.click('#rangeSettings summary');
  await fill('high',5);
  assert.match(await text('target'),/個別/);
  await p.click('#clear-tsh-btn');
  assert.equal(await text('clinical'),'');
  await p.selectOption('#profile','preg_t1');
  assert.ok(await p.isHidden('#ageFields'));
  assert.ok(await p.isHidden('#ftFields'));
  assert.equal(await text('warning'),'');
  await p.click('#btnOpenReset');
  assert.equal(await p.inputValue('#ftUnit'),'ng/dL');
  assert.equal(await p.inputValue('#age'),'');
  assert.equal(await p.inputValue('#profile'),'adult');
  assert.equal(await text('ftResult'),'');
});

check('vasopressin',async function sepsis(p,text,fill){
  for(const field of ['vpOn','epiOn','dobOn','hcOn']) await p.selectOption('#'+field,'no');
  await p.context().setOffline(true);
  const pick=k=>p.click('[data-med="'+k+'"]');
  const mix=v=>p.selectOption('#formula',v);
  for(const [k,a,d,r,step] of [
    ['ne','3',0.05,'3','1.2'],['ne','5',0.05,'1.8','0.72'],
    ['epi','3',0.1,'6','3'],['epi','5',0.1,'3.6','1.8'],
    ['dob','50',2.5,'9','9'],['dob','150',2.5,'3','3'],['dob','300',2.5,'1.5','1.5']
  ]){
    await pick(k);
    await mix(a);
    await fill('kg',60);
    await fill('map',k==='dob'?65:60);
    await fill('hr',90);
    if(k==='dob'){
      for(const [id,v] of Object.entries({volume:'ok',poor:'yes',pump:'yes',tachy:'no'})) await p.selectOption('#'+id,v);
    }
    await fill('goal',65);
    await p.selectOption('#nad','none');
    await p.selectOption('#other','no');
    await fill('targetDose',d);
    assert.doesNotMatch(await text('conversion'),/mL\/h/);
    await p.check('#checkedMed');
    assert.ok((await text('conversion')).includes('照合量 '+d+' γ ＝ '+r+' mL/h'));
    if(k==='epi') assert.doesNotMatch(await text('conversion'),/開始例|差分/);
    else assert.ok((await text('conversion')).includes(step+' mL/h（差分）'));
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    for(const x of ['',0,-1,'1e2',k==='dob'?20.001:0.501]){
      await fill('targetDose',x);
      assert.match(await text('conversion'),/保留/);
    }
    await fill('targetDose',k==='dob'?20:0.5);
    assert.match(await text('conversion'),/高用量/);
    await fill('kg','');
    assert.match(await text('conversion'),/保留/);
    await mix('');
    assert.equal(await text('conversion'),'');
    assert.equal(await p.inputValue('#targetDose'),'');
  }
  await pick('hc');
  await p.selectOption('#nad','flat');
  await p.selectOption('#depend','yes');
  await mix('間欠静注');
  await p.check('#checkedMed');
  assert.match(await text('conversion'),/1 mL.*6時間/);
  await mix('持続静注');
  assert.ok(!await p.isChecked('#checkedMed'));
  await p.check('#checkedMed');
  assert.match(await text('conversion'),/2 mL\/h/);
  await pick('vp');
  assert.equal(await text('conversion'),'');
  await pick('ne');
  await mix('3');
  await p.click('#btnOpenReset');
  assert.ok(await p.isHidden('#sheet'));
  assert.equal(await p.inputValue('#formula'),'');
});

check('vasopressin',async function safeguards10A(p,text,fill){
  for(const field of ['vpOn','epiOn','dobOn','hcOn']) await p.selectOption('#'+field,'no');
  await p.context().setOffline(true);
  const set=(id,v)=>p.selectOption('#'+id,v);
  const pick=k=>p.click('[data-med="'+k+'"]');
  assert.equal(await p.locator('#mass').count(),0);
  await fill('kg',60);
  for(const [id,v] of Object.entries({nad:'up',shock:'yes',contra:'no',risk:'no',mix:'1'})) await set(id,v);
  await fill('goal',65);
  await fill('map',65);
  assert.equal(await text('rate'),'');
  await set('other','no');
  assert.equal(await text('rate'),'4.5 mL/h');
  await fill('map',69);
  assert.equal(await text('rate'),'');
  await fill('cap',70);
  for(const n of [69,70,71,150]){
    await fill('map',n);
    assert.equal(await text('rate'),n<=70?'4.5 mL/h':'');
  }
  assert.match(await text('alerts'),/過昇圧/);
  for(const [id,v] of Object.entries({mg:5,vol:50,flow:108})) await fill(id,v);
  assert.match(await text('gamma'),/3.000 γ.*高用量/s);
  await fill('map',60);
  assert.equal(await text('rate'),'');
  for(const n of [10.79,10.8,18,18.01]){
    await fill('flow',n);
    assert.equal((await text('gamma')).includes('高用量'),n>=10.8);
    assert.equal(await text('rate'),n<=18?'4.5 mL/h':'');
  }
  await fill('flow',10.8);
  await pick('epi');
  assert.equal(await text('rate'),'');
  assert.equal(await text('rows'),'');
  assert.ok(await p.isHidden('#vpPanel'));
  assert.equal(await p.inputValue('#kg'),'60');
  for(const k of ['epi','dob','ne']){
    await pick(k);
    await set('formula',k==='dob'?'150':'3');
    await fill('targetDose',k==='dob'?2.5:0.05);
    await set('other','no');
    await p.check('#checkedMed');
    assert.match(await text('conversion'),k==='ne'?/換算保留。現在のNADと選択組成の濃度が異なります。/:/併用禁忌/);
    assert.doesNotMatch(await text('conversion'),/mL\/h/);
  }
  await set('nad','none');
  await set('other','yes');
  await p.check('#checkedMed');
  assert.match(await text('conversion'),/併用禁忌/);
  await set('other','no');
  await p.check('#checkedMed');
  assert.match(await text('conversion'),/3 mL\/h/);
  await fill('kg',90);
  assert.ok(!await p.isChecked('#checkedMed'));
  assert.doesNotMatch(await text('conversion'),/mL\/h/);
  await pick('vp');
  await p.check('#wean');
  await p.selectOption('#vpOn','yes');
  await fill('goal',65);
  await fill('map',65);
  for(const [id,v] of Object.entries({nad:'none',other:'no',shock:'yes',contra:'no',risk:'no',mix:'1'})) await set(id,v);
  await fill('current',4.5);
  for(const [id,v] of Object.entries({volume:'ok',poor:'no',pump:'no',tachy:'no'})) await set(id,v);
  await p.check('#stable');
  assert.match(await text('step'),/3.0 mL\/h/);
  await pick('hc');
  assert.equal(await text('step'),'');
  assert.ok(!await p.isChecked('#stable'));
  await pick('vp');
  assert.equal(await p.inputValue('#current'),'4.5');
  assert.equal(await text('step'),'');
  await p.click('#btnOpenReset');
  for(const id of ['kg','cap','other','map','goal','nad']) assert.equal(await p.inputValue('#'+id),'');
});

check('vasopressin',async function decisions10B(p,text,fill){
  await p.context().setOffline(true);
  const set=(id,v)=>p.selectOption('#'+id,v);
  await fill('map',61);
  await fill('goal',65);
  await fill('kg',50);
  await set('nad','none');
  assert.match(await text('pressure'),/使用状況/);
  for(const id of ['other','vpOn','hcOn','dobOn','epiOn']) await set(id,'no');
  assert.match(await text('pressure'),/第一選択/);
  await set('nad','up');
  await set('depend','yes');
  for(const [id,v] of Object.entries({mg:3,vol:50,flow:12.5,hours:3.99})) await fill(id,v);
  assert.match(await text('pressure'),/バソプレシン/);
  assert.match(await text('hcPlan'),/参考条件は未達/);
  await fill('hours',4);
  assert.match(await text('hcPlan'),/に該当/);
  await fill('flow',12.49);
  assert.match(await text('hcPlan'),/未達/);
  await fill('flow',15);
  await set('contra','yes');
  assert.match(await text('pressure'),/保留/);
  await set('vpOn','yes');
  assert.ok(await p.isChecked('#wean'));
  assert.match(await text('urgent'),/難治性/);
  assert.match(await text('pressure'),/国内NADの併用禁忌/);
  assert.ok(await p.locator('#rescue[open]').count());
  await set('epiOn','yes');
  assert.match(await text('urgent'),/国内併用禁忌/);
  await set('hcOn','yes');
  assert.match(await text('hcPlan'),/HC投与中/);
  assert.doesNotMatch(await text('hcPlan'),/に該当/);
  await set('chronic','yes');
  await set('nad','none');
  assert.equal(await p.inputValue('#hours'),'');
  for(const id of ['epiOn','vpOn','depend']) await set(id,'no');
  assert.doesNotMatch(await text('hcPlan'),/終了可否/);
  await fill('map',65);
  await set('poor','no');
  assert.match(await text('hcPlan'),/終了可否.*急な中止/);
  await fill('map','');
  assert.doesNotMatch(await text('pressure'),/第一選択/);
  await p.click('#btnOpenReset');
  assert.equal(await p.inputValue('#hcOn'),'');
  assert.equal(await p.inputValue('#chronic'),'');
  assert.equal(await p.locator('#rescue[open]').count(),0);
});
check('vasopressin',async function perfusion10B(p,text,fill){
  const set=(id,v)=>p.selectOption('#'+id,v);
  await p.click('[data-med="dob"]');
  await fill('hr',90);
  await fill('kg',60);
  await fill('map',65);
  await fill('goal',65);
  for(const [id,v] of Object.entries({nad:'none',other:'no',epiOn:'no',dobOn:'no',vpOn:'no',volume:'ok',poor:'yes',tachy:'no',formula:'150'})) await set(id,v);
  await fill('targetDose',2.5);
  await p.check('#checkedMed');
  assert.match(await text('outputPlan'),/心エコー/);
  assert.match(await text('conversion'),/保留/);
  await set('pump','yes');
  await p.check('#checkedMed');
  assert.match(await text('outputPlan'),/ドブタミン/);
  assert.match(await text('conversion'),/3 mL\/h/);
  for(const [id,bad,good] of [['tachy','yes','no'],['volume','wet','ok'],['poor','no','yes'],['pump','','yes'],['dobOn','','no']]){
    await set(id,bad);
    await p.check('#checkedMed');
    assert.doesNotMatch(await text('conversion'),/mL\/h/);
    await set(id,good);
  }
  await set('dobOn','yes');
  assert.match(await text('outputPlan'),/DOB投与中/);
  await p.click('[data-med="vp"]');
  assert.equal(await p.inputValue('#dobOn'),'yes');
  assert.match(await text('alerts'),/併用禁忌/);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
});

async function setup10C(p,fill,k){
  const set=(id,v)=>p.selectOption('#'+id,v);
  await p.context().setOffline(true);
  await p.click('[data-med="'+k+'"]');
  await fill('kg',60);
  await fill('map',65);
  await fill('goal',65);
  for(const [id,v] of Object.entries({nad:k==='ne'?'flat':'none',vpOn:'no',hcOn:'no',dobOn:k==='dob'?'yes':'no',epiOn:k==='epi'?'yes':'no',other:'no',tachy:'no',volume:'ok',poor:'no',pump:'no'})) await set(id,v);
  if(k==='ne'){
    await fill('mg',3); await fill('vol',50); await fill('flow',10);
  } else {
    await set(k+'Mix',k==='dob'?'150':'5');
    await fill(k+'Flow',k==='dob'?6:3.6);
  }
  await p.check('#compare');
  await set('direction','down');
  await set('precision','0.1');
  await set('increment',k==='ne'?'0.02':k==='dob'?'1':'0.01');
  return set;
}
check('vasopressin',async function titration10C(p,text,fill){
  const set=await setup10C(p,fill,'ne');
  assert.match(await text('present'),/10 mL\/h ＝ 0.167/);
  assert.equal(await text('afterRate'),'');
  await p.check('#approveDelta');
  assert.match(await text('afterRate'),/8.8 mL\/h ＝ 0.147/);
  await set('increment','0.005');
  assert.equal(await text('afterRate'),'');
  await p.check('#approveDelta');
  assert.match(await text('afterRate'),/9.7 mL\/h/);
  await set('direction','up');
  await p.check('#approveDelta');
  assert.equal(await text('afterRate'),'');
  await fill('map',61);
  await set('increment','0.02');
  await p.check('#approveDelta');
  assert.match(await text('afterRate'),/11.2 mL\/h/);
  for(const f of ['','abc',0,1,17,18,31]){
    await fill('flow',f); await p.check('#approveDelta');
    assert.equal(await text('afterRate'),'');
  }
  await fill('flow',10);
  await set('vpOn','yes');
  assert.match(await text('weanPlan'),/同時変更/);
  await set('epiOn','yes');
  assert.ok(!await p.isChecked('#compare'));
  assert.equal(await text('afterRate'),'');
  await p.check('#compare');
  await set('direction','up');
  await set('increment','0.02');
  await set('precision','0.1');
  await p.check('#approveDelta');
  assert.equal(await text('afterRate'),'');
  assert.match(await text('compareNote'),/併用/);
  await p.click('#btnOpenReset');
  assert.equal(await text('present'),'');
  assert.ok(!await p.isChecked('#approveDelta'));
});
check('vasopressin',async function comparePumps10C(p,text,fill){
  const set=await setup10C(p,fill,'epi');
  assert.match(await text('epiNow'),/0.100 γ/);
  await p.check('#approveDelta');
  assert.match(await text('compareNote'),/刻み/);
  await set('precision','0.01');
  await p.check('#approveDelta');
  assert.match(await text('afterRate'),/3.24 mL\/h/);
  await set('epiMix','3');
  assert.equal(await p.inputValue('#epiFlow'),'');
  assert.equal(await text('afterRate'),'');
  await p.click('#btnOpenReset');
  await setup10C(p,fill,'dob');
  await p.check('#approveDelta');
  assert.match(await text('afterRate'),/4.8 mL\/h ＝ 4.000/);
  await set('poor','yes');
  await p.check('#approveDelta');
  assert.equal(await text('afterRate'),'');
  await set('direction','up');
  await fill('hr',90);
  await set('pump','yes');
  await p.check('#approveDelta');
  assert.match(await text('afterRate'),/7.2 mL\/h/);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await set('dobOn','no');
  assert.equal(await text('dobNow'),'');
  assert.equal(await text('afterRate'),'');
});
check('vasopressin',async function steroidPumps10C(p,text,fill){
  const set=(id,v)=>p.selectOption('#'+id,v);
  await p.click('[data-med="hc"]');
  await set('hcOn','yes');
  for(const [mix,ml,f] of [['100',24,2],['half',48,4]]){
    await set('hcMix',mix);
    assert.equal(await p.inputValue('#hcFlow'),'');
    await fill('hcFlow',f);
    assert.match(await text('hcNow'),/200 mg\/日/);
    await set('formula','100 mg / '+ml+' mL');
    await p.check('#checkedMed');
    assert.ok((await text('conversion')).includes(f+' mL/h。12時間'));
    for(const x of ['',f+'e0',f+'.000','-1','abc']){
      await fill('hcFlow',x);
      await p.check('#checkedMed');
      assert.match(await text('conversion'),/換算保留/);
      assert.doesNotMatch(await text('hcNow'),/mg/);
    }
    await fill('hcFlow',2*f);
    assert.match(await text('hcNow'),/400 mg\/日.*相違/);
    assert.ok(!await p.isChecked('#checkedMed'));
  }
  await set('hcMix','iv');
  assert.equal(await p.inputValue('#hcFlow'),'');
  assert.ok(await p.isHidden('#hcFlow'));
});

check('vasopressin',async function sharedAVP10D(p,text,fill){
  const set=await setup10C(p,fill,'ne');
  await set('vpOn','yes');
  const pick=k=>p.click('[data-med="'+k+'"]');
  await pick('vp');
  for(const [id,v] of Object.entries({other:'no',shock:'yes',contra:'no',risk:'no',mix:'1'})) await set(id,v);
  await fill('current',9);
  assert.match(await text('critical'),/AVP.*超/);
  assert.equal(await text('rows'),'');
  await pick('ne');
  await set('other','no');
  await p.check('#compare');
  await set('direction','down');
  await set('precision','0.1');
  await set('increment','0.02');
  await p.check('#approveDelta');
  assert.match(await text('medList'),/0.06000/);
  assert.match(await text('compareNote'),/AVP.*超/);
  assert.equal(await text('afterRate'),'');
  await pick('vp');
  assert.equal(await p.inputValue('#current'),'9');
  await fill('current','');
  assert.match(await text('critical'),/再照合/);
  await fill('current',4.5);
  assert.ok(await p.isHidden('#critical'));
  for(const [id,v] of Object.entries({other:'no',shock:'yes',contra:'no',risk:'no'})) await set(id,v);
  for(const [id,bad,ok] of [['volume','low','ok'],['poor','','no'],['pump','','no'],['tachy','yes','no']]){
    await p.check('#stable');
    assert.match(await text('step'),/3.0 mL\/h/);
    await set(id,bad);
    assert.ok(await p.isDisabled('#stable'));
    assert.equal(await text('step'),'');
    await set(id,ok);
    assert.ok(!await p.isChecked('#stable'));
  }
});
check('vasopressin',async function doseLock10D(p,text,fill){
  const set=await setup10C(p,fill,'ne');
  await fill('map',71);
  await fill('cap',70);
  assert.match(await text('compareNote'),/上限超過/);
  assert.equal(await text('afterRate'),'');
  await p.check('#approveDelta');
  assert.match(await text('afterRate'),/8.8 mL\/h/);
  await set('direction','up');
  await p.check('#approveDelta');
  assert.equal(await text('afterRate'),'');
  await fill('map',60);
  await p.click('[data-med="vp"]');
  for(const [id,v] of Object.entries({other:'no',nad:'up',shock:'yes',contra:'no',risk:'no',mix:'1'})) await set(id,v);
  await fill('mg',5);
  await fill('flow',18.01);
  assert.match(await text('gamma'),/0\.500278 γ/);
  for(const f of ['18.0','18.','18','1','']) await fill('flow',f);
  for(const id of ['mg','vol','flow']){
    await fill(id,'');
    assert.equal(await text('rate'),'');
    assert.match(await text('critical'),/NAD/);
  }
  for(const [id,n] of Object.entries({mg:5,vol:50,flow:18})) await fill(id,n);
  assert.equal(await text('rate'),'4.5 mL/h');
  await p.click('#btnOpenReset');
  assert.equal(await text('critical'),'');
});
check('vasopressin',async function heartRate10D(p,text,fill){
  const set=await setup10C(p,fill,'dob');
  await set('direction','up');
  await set('poor','yes');
  await set('pump','yes');
  for(const hr of ['',160,121,120]){
    await fill('hr',hr);
    await p.check('#approveDelta');
    if(hr>120) assert.match(await text('critical'),/洞性頻脈/);
    if(hr===120) assert.match(await text('afterRate'),/7.2 mL\/h/);
    else assert.equal(await text('afterRate'),'');
  }
  await set('dobOn','no');
  await p.click('[data-med="epi"]');
  await set('other','no');
  await set('poor','no');
  await set('pump','no');
  await fill('map',75);
  await fill('cap',80);
  await set('formula','3');
  await fill('targetDose',0.05);
  await p.check('#checkedMed');
  assert.match(await text('conversion'),/照合量.*3 mL\/h/);
  assert.doesNotMatch(await text('conversion'),/開始例|差分/);
});
check('vasopressin',async function quick10D(p,text,fill){
  await p.context().setOffline(true);
  await fill('kg',60);
  await p.click('#quick summary');
  for(const [id,d,f] of [['ne3',0.05,3],['epi5',0.1,3.6],['dob150',2.5,3],['avp1',0.03,4.5],['avp5',0.03,0.9],['hc24',200,2],['hc48',200,4],['hc200',200,2]]){
    for(const way of ['dose','flow']){
      await p.selectOption('#qMix',id);
      await p.selectOption('#qWay',way);
      assert.equal(await p.inputValue('#qValue'),'');
      await fill('qValue',way==='dose'?d:f);
      if(id==='avp5'){
        assert.match(await text('qResult'),/確認待ち/);
        await p.check('#qVerified');
      }
      const r=await text('qResult');
      assert.ok(r.includes('\n'+d+' ')&&r.endsWith('≈ '+f+' mL/h'),r);
      assert.doesNotMatch(r,/開始例|変更幅/);
      assert.equal(await text('rate'),'');
    }
  }
  await fill('qValue','2e0');
  assert.match(await text('qResult'),/入力/);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.click('#btnOpenReset');
  assert.equal(await text('qResult'),'');
});

check('vasopressin',async function hcIndication10D(p,text,fill){
  const set=(id,v)=>p.selectOption('#'+id,v);
  await p.click('[data-med="hc"]');
  await fill('map',75);
  await fill('goal',65);
  await fill('cap',80);
  for(const id of ['hcOn','vpOn','dobOn','epiOn','other']) await set(id,'no');
  await set('nad','none');
  for(const form of ['持続静注','間欠静注','100 mg / 24 mL','100 mg / 48 mL']){
    await set('formula',form);
    for(const dep of ['no','','yes']){
      await set('depend',dep);
      await p.check('#checkedMed');
      assert.match(await text('conversion'),/HC開始例を保留/);
      assert.doesNotMatch(await text('conversion'),/mL\/h|6時間/);
      assert.equal(await text('composition'),'');
    }
    await set('nad','flat');
    await p.check('#checkedMed');
    assert.match(await text('conversion'),/参考例.*200 mg\/日/);
    await set('depend','no');
    assert.match(await text('conversion'),/保留/);
    assert.ok(!await p.isChecked('#checkedMed'));
    await set('nad','none');
  }
  await set('hcOn','yes');
  await set('hcMix','200');
  await fill('hcFlow',2);
  await set('formula','持続静注');
  await p.check('#checkedMed');
  assert.match(await text('conversion'),/投与中の処方.*2 mL\/h/);
  assert.match(await text('hcNow'),/200 mg\/日/);
});

check('vasopressin',async function pocket11Flow(p,text,fill){
  await p.context().setOffline(true);
  const set=(id,v)=>p.selectOption('#'+id,v);
  const pick=k=>p.click('[data-page="'+k+'"]');
  assert.ok(await p.isVisible('#pathMenu'));
  assert.ok(await p.isHidden('#fullGuide'));
  assert.equal(await p.locator('[data-page]').count(),5);
  await pick('ne');
  assert.match(await text('pRecipe'),/5 A.*45 mL/);
  await set('pMix','ne5');
  await fill('kg',50);
  const rates=()=>p.locator('#pRates tbody td:last-child').allTextContents();
  assert.deepEqual(await rates(),['1.5','3','6','7.5','9']);
  await set('pWay','flow');
  await fill('pValue',7.5);
  assert.match(await text('pResult'),/0.25 γ/);
  await set('pMix','ne3');
  assert.equal(await text('pResult'),'');
  assert.equal(await p.inputValue('#pValue'),'');
  assert.deepEqual(await rates(),['2.5','5','10','12.5','15']);
  for(const kg of ['',0,'1e2',19.99,300.01,'50.000']){
    await fill('kg',kg);
    assert.deepEqual(await rates(),[]);
    assert.equal(await text('pResult'),'');
  }
  for(const kg of [20,300,50]){
    await fill('kg',kg);
    assert.equal((await rates()).length,5);
  }
  await pick('vp');
  assert.ok(await p.isHidden('#kg'));
  await set('pMix','avp2');
  assert.match(await text('pRecipe'),/2 A.*38 mL.*40 mL/);
  assert.deepEqual(await rates(),['0.6','1.2','1.8']);
  await fill('pValue',0.03);
  assert.match(await text('pResult'),/1.8 mL\/h/);
  await set('pMix','avp5');
  assert.deepEqual(await rates(),[]);
  await p.check('#pVerified');
  assert.deepEqual(await rates(),['0.3','0.6','0.9']);
  await set('pMix','avp1');
  assert.deepEqual(await rates(),['1.5','3','4.5']);
  for(const [k,mix,list] of [['dob','dob150',['1','2','2.5','5','10']],['epi','epi5',['1.5','3','6','9']],['hc','hc200',['2']]]){
    await pick(k);
    assert.equal(await p.inputValue('#pMix'),'');
    assert.deepEqual(await rates(),[]);
    await set('pMix',mix);
    assert.deepEqual(await rates(),list);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await set('pMix','iv');
  assert.match(await text('pRecipe'),/50 mgは1 mL/);
  assert.deepEqual(await rates(),[]);
  await pick('ne');
  await p.click('#moreChecks');
  assert.equal(await p.inputValue('#kg'),'50');
  assert.equal(await p.inputValue('#formula'),'');
  assert.match(await text('activeDrug'),/NAD/);
  await p.click('#openPocket');
  await p.click('#btnOpenReset');
  assert.equal(await p.inputValue('#kg'),'');
  assert.equal(await text('pResult'),'');
  assert.deepEqual(await rates(),[]);
});
check('vasopressin',async function twoAmp11(p,text,fill){
  const set=(id,v)=>p.selectOption('#'+id,v);
  for(const [id,v] of Object.entries({vpOn:'no',hcOn:'no',epiOn:'no',dobOn:'no',other:'no',nad:'up',shock:'yes',risk:'no',contra:'no',mix:'2'})) await set(id,v);
  await fill('goal',65); await fill('map',60);
  assert.match(await text('recipe'),/38 mL.*\n全量40 mL.*1 単位/);
  assert.equal(await text('rate'),'1.8 mL/h');
  await set('vpOn','yes');
  await set('nad','flat');
  await fill('map',65);
  for(const [id,v] of Object.entries({mix:'2',volume:'ok',pump:'no',poor:'no',tachy:'no'})) await set(id,v);
  await fill('current',1.8);
  await p.check('#stable');
  assert.match(await text('step'),/1.2 mL\/h/);
  await fill('current',2.4);
  assert.match(await text('critical'),/虚血/);
  await fill('current',2.5);
  assert.match(await text('critical'),/AVP.*超/);
  assert.equal(await text('step'),'');
  await p.click('#openPocket');
  assert.match(await text('critical'),/AVP.*超/);
  await p.click('#btnOpenReset');
  assert.equal(await text('critical'),'');
  assert.equal(await p.inputValue('#current'),'');
});

test('polyp surveillance intervals, exclusions and reset', async t => {
  const p = await browser.newPage({offline:true});
  t.after(()=>p.close());
  await p.goto(pathToFileURL('apps/polyp.html').href);
  assert.equal(await p.locator('input[type=date]').count(),0);
  const result = async expected => assert.equal(await p.innerText('#answer'),expected);
  for (const [id,value] of Object.entries({risk:'ok',quality:'ok',kind:'ad',hist:'no'}))
    await p.selectOption('#'+id,value);
  await p.fill('#size','9.9');
  for (const [n,r] of [['2','3～5年後'],['3','3年後'],['9','3年後'],['10','1年後'],['','腺腫所見を確認'],['0','腺腫所見を確認'],['1','3～5年後']]) {
    await p.fill('#count',n);
    await result(r);
  }
  for (const [s,r] of [['10','1～3年後'],['19.9','1～3年後'],['20','1年後'],['5','3～5年後']]) {
    await p.fill('#size',s);
    await result(r);
  }
  await p.selectOption('#kind','both');
  await result('入力待ち');
  await p.selectOption('#dys','yes');
  await result('3年後');
  await p.selectOption('#quality','local');
  await result('個別判断');
  await p.click('#btnOpenReset');
  await p.waitForSelector('#answer:text("入力待ち")');
  assert.equal(await p.inputValue('#size'),'');
  for (const width of [390,1280]) {
    await p.setViewportSize({width,height:844});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
});

async function gas12(p,fill){
  await p.context().setOffline(true);
  for(const [id,x] of Object.entries({kg:60,be:-10,ph:7.30,co:31,hc:15}))await fill(id,x);
  for(const [id,x] of Object.entries({sample:'a',cause:'loss'}))await p.selectOption('#'+id,x);
}
check('meylon',async function measured12(p,text,fill){
  await gas12(p,fill);
  assert.match(await text('estimate'),/120 mEq/);
  assert.doesNotMatch(await p.locator('section').first().innerText(),/予測PaCO₂|28.5〜32.5/);
  assert.equal(await p.locator('#loads,#amount,#done7,#done8,#water,#sum,#sodium,#initial').count(),0);
  assert.doesNotMatch(await text('step2'),/初回投与量の換算表|累積Na/);
  await p.click('#btnOpenReset');
  for(const id of ['kg','ph','co','hc','be','cause','sample'])assert.equal(await p.inputValue('#'+id),'');
  for(const id of ['indication','alerts'])assert.equal(await text(id),'');
});
check('meylon',async function hold12(p,text,fill){
  await gas12(p,fill);
  for(const [id,x,ok] of [['be',10,-10],['be','',-10],['kg','1e2',60],['kg',0,60],['kg',300.01,60],['ph',7.35,7.30],['ph','',7.30],['co',32.51,31],['co',28.49,31],['hc',22,15],['hc','.',15],['be',-30,-10]]){
    await fill(id,x);
    if(id==='be'&&x==='')assert.match(await text('estimate'),/SBE推定/);
    else if(x!=='')assert.ok(await text('alerts'));
    await fill(id,ok);
    assert.equal(await text('alerts'),'');
  }
  for(const co of [28.5,32.5]){await fill('co',co);assert.equal(await text('alerts'),'');}
  await p.selectOption('#sample','v');assert.match(await text('alerts'),/静脈血/);
  await p.selectOption('#sample','a');
  for(const cause of ['aki','renal','special','lactic','other','']){
    await p.selectOption('#cause',cause);assert.equal(!!await text('reason'),!!cause);
  }
  for(const [id,x] of Object.entries({be:20,co:20,hc:7.5,ph:7.2}))await fill(id,x);
  await p.click('#neg');assert.match(await text('alerts'),/重症/);assert.match(await text('estimate'),/240 mEq/);
  await fill('ph',7.201);assert.doesNotMatch(await text('alerts'),/重症/);
});
check('meylon',async function dilution12(p,text,fill){
  const firstDose=await p.locator('#step2 p').first().innerText();
  assert.match(firstDose,/UpToDate.*換気が十分な重症例.*8.4%炭酸水素ナトリウム100 mEqまたは1〜2 mEq\/kg.*1〜2分.*30〜60分.*血液ガスと電解質.*国内添文.*7%・8.4%.*緩徐/);
  assert.equal(await p.locator('#step2 .warn').count(),0);
  assert.equal(await p.locator('#step2 table').count(),1);
  assert.equal(await p.locator('#step2 #stock tr').count(),4);
  assert.deepEqual(await p.locator('#stock tr').first().locator('td').allTextContents(),['7% 20 mL','16.66','383','0.97']);
  assert.equal(await p.locator('#product,#method,#review,#stage,#pump,#plan,#follow,#step4 input,#step4 select').count(),0);
  assert.doesNotMatch(await p.locator('body').innerText(),/選択した製剤で照合|再検pH/);
  assert.match(await text('step4'),/7.30.*16 mEq/);
  for(const tr of await p.locator('#maintenance tbody tr').all()){
    const [c,v,w,total,na]=await tr.locator('td').allTextContents();
    assert.equal(+v + +w,+total);assert.ok(Math.abs(+v*(c==='7%'?.833:1)-na)<1e-6);
  }
});
check('meylon',async function tables12b(p,text,fill){
  await p.context().setOffline(true);
  assert.equal(await p.locator('#step3 #maintenance tbody tr').count(),4);
  assert.equal(await p.locator('#maintenance h3').innerText(),'等張液の作成例');
  assert.deepEqual(await p.locator('#maintenance tbody tr').nth(2).locator('td').allTextContents(),['7%','180','820','1000','149.94']);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const [i,m] of [16.66,208.25,20,250].entries()){
    const cells=await p.locator('#stock tr').nth(i).locator('td').allTextContents();
    assert.equal(+cells[1],m);
    assert.equal(+cells[2],Math.round(22.99*m));
    assert.ok(Math.abs(+cells[3]-0.05844*m)<0.0051);
  }
});

check('meylon',async function severe12b(p,text,fill){
  await gas12(p,fill);
  for(const [k,v] of Object.entries({ph:7.09,co:15,hc:4.4,be:-23}))await fill(k,v);
  assert.match(await text('indication'),/重症域/);
  await fill('ph',7.1);assert.doesNotMatch(await text('indication'),/重症域/);
  await fill('ph',7.09);assert.match(await text('indication'),/重症域/);
});
check('meylon',async function guide12c(p,text,fill){
  await p.context().setOffline(true);
  assert.deepEqual(await p.locator('h2').allTextContents(),['重炭酸不足量の計算','メイロンの投与適応','具体的な投与方法 STEP1','具体的な投与方法 STEP2','具体的な投与方法 STEP3','具体的な投与方法 STEP4']);
  assert.equal(await p.locator('#indications tbody tr').count(),4);
  assert.match(await text('indications'),/Grade 2C/);
  await gas12(p,fill);
  await fill('co',35);
  assert.match(await text('alerts'),/呼吸性アシドーシス/);
  assert.equal(await p.locator('#stage').count(),0);
  await fill('co',31);
  assert.doesNotMatch(await text('alerts'),/呼吸性アシドーシス/);
  assert.equal(await p.locator('a[href="#maintenance"]').count(),0);
  assert.equal(await text('indication')==='動脈血の数値と警告を確認。',false);
  await fill('co','');assert.equal(await text('indication'),'');
  assert.ok(await p.locator('#maintenance').isVisible());
});

check('ldl', async function targets(p,text,fill) {
  const choose = async values => {
    for (const [key,value] of Object.entries(values))
      await p.check('input[name="'+key+'"][value="'+value+'"]');
  };
  const additional = async values => {
    for (const [key,value] of Object.entries(values))
      await p.selectOption('#'+key,String(value));
  };
  await fill('age',70);
  await choose({fh:0,cad:2,stroke:0,dm:1,ckd:0,pad:0,smoke:0});
  await additional({other:0,acs:2,severe:0});
  assert.deepEqual(await Promise.all(['target','acc','ut'].map(text)),['70','55','55']);
  for (const val of [54,55,56,69,70,71]) {
    await fill('ldl',val);
    assert.equal(await text('accHit'),val<55?'達成':'未到達');
    assert.equal(await text('targetHit'),val<70?'達成':'未到達');
  }
  await fill('ldl','');
  assert.equal(await text('targetHit'),'');
  await fill('ldl',-1);
  assert.equal(await text('acc'),'—');
  await fill('ldl',100);
  await choose({cad:0,micro:0});
  for(const [stroke,goal] of [[1,'70'],[2,'70'],[3,'120'],[4,'—'],[0,'120']]){
    await choose({stroke});
    if (await p.isVisible("#rmicro")) await choose({micro:0});
    assert.equal(await text('target'),goal);
  }
  await fill('age',50);
  await additional({other:0,severe:0,cac:0,multi:0});
  await choose({hf:0,psex:0,bpTx:1,stat:0});
  await fill('tc',200); await fill('nowHDL',45); await fill('prBP',160); await fill('egfr',90);
  assert.equal(await text('prValue'),'9.2%');
  await fill('egfr',14);
  assert.equal(await text('prValue'),'対象外');
  await fill('egfr',90);
  assert.equal(await text('prValue'),'9.2%');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.click('#btnOpenReset');
  assert.equal(await text('target'),'—');
  assert.equal(await p.inputValue('#age'),'');
  assert.equal(await p.locator('input:checked').count(),0);
});

check('digoxin', async function concentrationGuide(p,text){
  for(const key of ['iv','renal','po','ions','refs','tox','tdm']){
    await p.click('nav a[href="#'+key+'"]');
    await p.waitForSelector('#'+key+':visible');
    assert.equal(await p.locator('main section:visible').count(),1);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  assert.deepEqual(await p.locator('nav a').allTextContents(),['静注','内服','腎機能','採血','K・Mg','中毒','根拠']);
  assert.equal(await p.locator('#tdm article:first-child h2 + h3').textContent(),'通常の採血');
  assert.equal(await p.locator('#tdm article:first-child h2 + h3 + b').textContent(),'次回投与直前（トラフ）が原則。');
  assert.doesNotMatch(await text('tdm'),/短期でも|です。|ます。|ません。/);
  assert.equal(await p.locator('form,input,output,#btnOpenReset,#now').count(),0);
  assert.equal(await p.locator('#refs a[href*="uptodate.com"]').count(),3);
  assert.equal(await p.locator('#tdm h2').first().textContent(),'血中濃度測定');
  assert.match(await text('tdm'),/急性期のみの反復投与/);
  assert.match(await text('tdm'),/中毒疑いは直ちに採血/);
  assert.match(await text('tdm'),/12～24時間/);
  assert.doesNotMatch(await text('tdm'),/最終投与時刻|時刻を更新|計算時刻/);
  await p.click('nav a[href="#iv"]');
  await p.click('#iv summary:has-text("国内添付文書・参考書との違い")');
  const example=p.locator('#iv details[open]:has-text("ある施設での短期使用例")');
  assert.ok(await example.isVisible());
  assert.ok((await example.innerText()).includes('安静時110/分以下が一つの目安。1Aのみでは効果が乏しく，初回2-3Aまでは繰り返し投与を要することが多いが, 1.0mg/日程度までに原則留める．継続投与はせずに，必要時単回投与のみとして，急性期の数日を脱し安定したらβ遮断薬に変更する．'));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.click('nav a[href="#tdm"]');
  await p.waitForSelector('#tdm:visible');
  assert.doesNotMatch(await text('iv'),/参考書 p.123|4.90 μg|洞調律への復帰|上の参考書/);
  assert.doesNotMatch(await text('ions'),/乏尿・腎不全/);
  assert.doesNotMatch(await text('renal'),/重度CKDの減量を重ねて/);
  await p.reload();
  await p.waitForSelector('#tdm:visible');
  await p.click('nav a[href="#tox"]');
  await p.waitForSelector('#tox:visible');
  assert.ok(await p.isVisible('#tox'));
});

check('digoxin', async function renalDosing(p,text,fill){
  await p.click('#iv a[href="#renal"]');
  await p.waitForSelector('#renal:visible');
  const rows=p.locator('#weights tbody tr');
  assert.equal(await rows.count(),4);
  for(const [i,kg] of [40,50,60,70].entries()){
    const cells=await rows.nth(i).locator('th,td').allTextContents();
    assert.deepEqual(cells,[kg+' kg',...['0.12/0.20','0.15/0.25','0.18/0.30','0.21/0.35'][i].split('/').map(x=>x+' mg')]);
  }
  const groups=p.locator('#doses tbody tr');
  assert.equal(await groups.count(),6);
  for(const row of (await groups.allTextContents()).slice(2)) assert.match(row,/3～5 μg.kg0.0625 mg48時間ごと/);
  assert.match(await text('renal'),/透析後の補充投与は原則不要/);
  assert.match(await text('renal'),/無尿で3.5～5日/);
  await p.click('#renal a[href="#tdm"]');
  await p.waitForSelector('#tdm:visible');
  assert.match(await text('tdm'),/1.0 ng.mL超を避ける/);
  assert.match(await text('tdm'),/1.2 未満/);
});
