const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
let browser;
before(async () => { browser = await chromium.launch({channel:'chrome'}); });
after(async () => { await browser?.close(); });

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
      await run(p, text, fill);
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
    assert.equal(await text('summaryPreview'), '');
    assert.ok(await p.isDisabled('#copyBtn'));
  }
  await p.click('[data-val="primary_ai"]');
  assert.match(await text('riskTitle'), /高リスク/);
  await p.click('[data-val="exogenous"]');
  for (const [v, risk] of [[5,/中間/],[10,/中間/],[20,/高リスク/]]) {
    await fill('doseInput', v);
    assert.match(await text('riskTitle'), risk);
    assert.ok(await p.isEnabled('#copyBtn'));
  }
  await fill('cortisolInput', -1);
  assert.ok(await p.isDisabled('#copyBtn'));
});

check('abg-analyzer', async function safety(p, text, fill) {
  const memo = () => p.inputValue('#chartSummary');
  await fill('inPh', 7.29);
  await fill('inPco2', 26);
  await fill('inHco3', 12);
  assert.match(await memo(), /AG分類不能/);
  assert.doesNotMatch(await text('dxList'), /NAGMA/);
  await fill('inNa', 140);
  assert.match(await memo(), /AG分類不能/);
  await fill('inCl', 100);
  assert.match(await memo(), /HAGMA/);
  await fill('inCl', 116);
  assert.match(await memo(), /NAGMA/);
  await fill('inAlb', 2);
  assert.match(await memo(), /cAG 17/);
  await p.click('[data-acc="accOxy"]');
  await fill('inPo2', 80);
  for (const v of [40, 0, 0.2, 1.1]) {
    await fill('inFio2', v);
    assert.ok(await p.isDisabled('#btnCopy'));
    assert.equal(await memo(), '');
  }
  for (const [v, pf] of [[0.21,381],[1,80],[0.4,200]]) {
    await fill('inFio2', v);
    assert.ok((await memo()).includes('P/F ' + pf));
  }
  await fill('inCl', '');
  await fill('inPco2', 55);
  assert.doesNotMatch(await memo(), /NAGMA/);
  await fill('inPh', '');
  assert.ok(await p.isDisabled('#btnCopy'));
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
      assert.ok(await p.isDisabled('#btnCopyMemo'));
    }
    await fill(id, good);
  }
  assert.equal(await text('resultBig'), '5.00');
  await p.evaluate(() => {
    document.execCommand = () => {
      window.memo = document.activeElement.value;
      return true;
    };
  });
  await p.click('#btnCopyMemo');
  assert.match(await p.evaluate(() => window.memo), /0\.1000 γ ＝ 流量 5\.00 mL/);
  await p.click('#tabMlToGamma');
  assert.equal(await text('resultBig'), '0.1000');
  await fill('rateInput', '');
  assert.ok(await p.isDisabled('#btnCopyMemo'));
  await p.click('#tabGammaToMl');
  assert.equal(await p.inputValue('#gammaInput'), '');
  await fill('gammaInput', 0);
  assert.equal(await text('resultBig'), '0.00');
});

check('abg-analyzer', async function regression(p, text, fill) {
  for (const key of ['dka_vomit','sepsis_lowalb','drta','copd_ae','triple']) {
    await p.click('[data-case="' + key + '"]');
    assert.ok(await p.isEnabled('#btnCopy'));
    assert.doesNotMatch(await p.inputValue('#chartSummary'), /NaN|Infinity/);
    await p.click('#btnReset');
    assert.equal(await p.inputValue('#chartSummary'), '');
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
  assert.ok(await p.isDisabled('#btnCopyMemo'));
  await fill('weightInput', 50);
  for (const chip of await p.locator('.drug-chip').all()) {
    await chip.click();
    assert.ok(await p.isEnabled('#btnCopyMemo'));
    assert.ok(Number(await text('resultBig')) > 0);
  }
});

check('steroid-cover', async function equivalents(p, text, fill) {
  await p.click('[data-val="iv"]');
  for (const [psl, mp] of [[2.5,'2.0'],[1,'0.8'],[3,'2.4'],[5,'4.0']]) {
    await fill('doseInput', psl);
    assert.ok((await text('summaryPreview')).includes('mPSL ' + mp + ' mg/日'));
  }
  await fill('doseInput', 40);
  await p.click('[data-stress="minor"]');
  assert.doesNotMatch(await text('timelineContainer'), /160 mg 静注/);
  assert.match(await text('summaryPreview'), /単回量ではありません/);
  await p.click('[data-stress="major"]');
  assert.match(await text('summaryPreview'), /初回.*100 mg.*別.*200 mg/);
  assert.doesNotMatch(await text('timelineContainer'), /標準レジメン（計 200/);
});

check('steroid-cover', async function discontinued(p, text) {
  await p.click('[data-val="stopped1y"]');
  for (const stress of ['minor','moderate','major']) {
    await p.click('[data-stress="' + stress + '"]');
    for (const mode of ['po','iv']) {
      await p.click('[data-val="' + mode + '"]');
      for (const id of ['summaryPreview','timelineContainer']) {
        const s = await text(id);
        assert.match(s, /中止/);
        assert.doesNotMatch(s, /戻す|0\.0 mg）を当日|通常量を継続/);
      }
    }
  }
  await p.click('[data-val="ge3w"]');
  assert.equal(await p.inputValue('#doseInput'), '');
  assert.ok(await p.isDisabled('#copyBtn'));
});

check('gamma-calc', async function reverseSwitch(p, text, fill) {
  await p.click('#tabMlToGamma');
  await fill('rateInput', 15);
  await p.click('[data-id="dob"]');
  assert.equal(await p.inputValue('#rateInput'), '');
  assert.equal(await p.inputValue('#weightInput'), '50');
  assert.ok(await p.isDisabled('#btnCopyMemo'));
  assert.equal(await text('resultBig'), '—');
  await fill('rateInput', 3);
  assert.equal(Number(await text('resultBig')), 3);
  assert.ok(await p.isEnabled('#btnCopyMemo'));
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
  const memo = () => p.inputValue('#chartSummary');
  assert.match(await memo(), /尿糖未入力/);
  assert.doesNotMatch(await memo(), /推定NH4/);
  await fill('inUGlu', 0);
  assert.match(await memo(), /尿OG 230.*不一致/);
  assert.doesNotMatch(await text('optionResultsContent'), /排泄正常|排泄障害/);
  await fill('inUGlu', 1800);
  assert.match(await memo(), /尿OG 130/);
  await fill('inUCl', 80);
  assert.doesNotMatch(await memo(), /不一致/);
  await fill('inUOsm', 350);
  assert.match(await memo(), /尿OG 20.*不一致/);
  await fill('inUGlu', '');
  assert.doesNotMatch(await memo(), /尿OG 20/);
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
  await p.selectOption('#ufhSafety','clear');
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
    for (const id of ['timelineContainer', 'summaryPreview']) {
      assert.ok((await text(id)).includes(expected), await text(id));
    }
  }
  await verify('通常量（プレドニゾロン (PSL) 40.0 mg）');
  await p.evaluate(() => {
    document.execCommand = cmd => {
      if (cmd !== 'copy') return false;
      window.copied = document.querySelector('textarea').value;
      return true;
    };
  });
  await p.click('#copyBtn');
  assert.equal(await p.evaluate(() => window.copied), await text('summaryPreview'));
  await p.click('[data-stress="moderate"]');
  await verify('通常の維持量（プレドニゾロン (PSL) 40.0 mg/日）');
  await fill('doseInput', '');
  assert.equal(await text('summaryPreview'), '');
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
  assert.ok(await p.isDisabled('#btnCopyMemo'));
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
  await p.evaluate(() => { document.execCommand = () => { window.memo = document.activeElement.value; return true; }; });
  await p.click('#btnCopyMemo');
  const memo = await p.evaluate(() => window.memo);
  assert.match(memo, /徐脈/);
  assert.match(memo, /11 µg\/min/);
  assert.match(memo, /範囲外/);
  assert.doesNotMatch(memo, /γ/);
  await p.selectOption('#indication', 'anaphylaxis');
  assert.equal(await p.inputValue('#rateInput'), '');
  assert.ok(await p.isDisabled('#btnCopyMemo'));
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
  assert.ok(await p.isDisabled('#btnCopyMemo'));
  await fill('weightInput', 60);
  assert.equal(Number(await text('resultBig')), 0.1);
  await p.selectOption('#indication','anaphylaxis');
  await p.click('#tabGammaToMl');
  assert.ok(await p.isHidden('#btnResetStartGamma'));
  assert.ok(await p.isHidden('#gammaSlider'));
  assert.ok(await p.isDisabled('#btnCopyMemo'));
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
  assert.match(await text('summaryPreview'), /減量/);
  await p.click('[data-val="lt3w"]');
  assert.doesNotMatch(await text('riskTitle'), /低リスク/);
  await p.click('[data-val="alternate"]');
  await p.click('[data-stress="minor"]');
  assert.match(await text('summaryPreview'), /隔日/);
  assert.doesNotMatch(await text('summaryPreview'), /当日朝に内服|通常量を継続/);
  await p.click('#resetBtn');
  assert.equal(await p.inputValue('#exposure'), 'unknown');
});

check('steroid-cover', async function sampling(p, text, fill) {
  await fill('cortisolInput', 18);
  assert.doesNotMatch(await text('riskTitle'), /低リスク/);
  assert.match(await text('summaryPreview'), /判定に使用せず/);
  await fill('doseInput', 5);
  await p.check('#sampleOk');
  for (const [v, expected] of [[4.9,/回復不十分/],[5,/回復未確定/],[10,/回復未確定/],[10.1,/回復を示唆/]]) {
    await fill('cortisolInput', v);
    assert.match(await text('summaryPreview'), expected);
  }
  await p.check('#chkCushing');
  assert.match(await text('riskTitle'), /高リスク/);
  await p.uncheck('#chkCushing');
  await fill('doseInput', 40);
  assert.equal(await p.isChecked('#sampleOk'), false);
  assert.match(await text('riskTitle'), /高リスク/);
  await p.selectOption('#drugSelect','DEX');
  await fill('doseInput', 0.75);
  assert.doesNotMatch(await text('summaryPreview'), /回復を示唆/);
  await p.click('#resetBtn');
  assert.equal(await p.inputValue('#cortisolInput'), '');
});

check('steroid-cover', async function minorStress(p, text, fill) {
  await p.click('[data-stress="minor"]');
  await fill('doseInput', 40);
  for (const id of ['timelineContainer','summaryPreview']) {
    assert.match(await text(id), /追加増量は通常不要/);
    assert.doesNotMatch(await text(id), /上乗せ|2倍|カバー必須/);
  }
  await p.check('#anesthesia');
  assert.match(await text('summaryPreview'), /導入時.*100 mg.*200 mg/);
  await fill('doseInput', 50);
  assert.doesNotMatch(await text('summaryPreview'), /初回.*100 mg/);
  await p.uncheck('#anesthesia');
  await fill('doseInput', 5);
  assert.match(await text('summaryPreview'), /総量.*10 mg/);
  await p.click('[data-val="evening_split"]');
  assert.doesNotMatch(await text('summaryPreview'), /当日朝に内服/);
});

check('steroid-cover', async function adrenalTypes(p, text, fill) {
  await fill('cortisolInput', 20);
  await p.click('[data-val="primary_ai"]');
  assert.match(await text('summaryPreview'), /原発性/);
  assert.doesNotMatch(await text('summaryPreview'), /早朝コルチゾール|中枢性/);
  await p.click('[data-val="central_ai"]');
  assert.match(await text('summaryPreview'), /中枢性/);
  assert.doesNotMatch(await text('summaryPreview'), /原発性/);
  await p.click('[data-val="exogenous"]');
  await fill('doseInput','');
  await p.check('#crisis');
  assert.match(await text('riskTitle'), /クリーゼ/);
  assert.match(await text('timelineContainer'), /100 mg.*200 mg/);
  assert.ok(await p.isDisabled('#copyBtn'));
  await p.click('#resetBtn');
  assert.equal(await p.isChecked('#crisis'), false);
});

check('steroid-cover', async function nonDailyAndSwitch(p, text, fill) {
  await p.click('[data-val="alternate"]');
  await fill('doseInput', 15);
  assert.match(await text('summaryPreview'), /15\.0 mg\/投与日/);
  assert.doesNotMatch(await text('summaryPreview'), /15\.0 mg\/日/);
  await p.selectOption('#drugSelect','HC');
  assert.equal(await p.inputValue('#doseInput'),'');
  assert.ok(await p.isDisabled('#copyBtn'));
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
  assert.match(await text('summaryPreview'), /追加増量は通常不要/);
  await p.click('[data-val="stopped1y"]');
  assert.doesNotMatch(await text('summaryPreview'), /通常量を継続|自動再開する/);
});

check('steroid-cover', async function emergencyOverride(p, text, fill) {
  await fill('doseInput', 60);
  await p.click('[data-stress="major"]');
  assert.match(await text('summaryPreview'), /高用量投与中/);
  await p.check('#chkCkdHf');
  await p.check('#crisis');
  assert.match(await text('summaryPreview'), /副腎クリーゼ.*疑い/);
  assert.match(await text('summaryPreview'), /100 mg.*200 mg/);
  assert.match(await text('summaryPreview'), /CKD/);
  assert.doesNotMatch(await text('summaryPreview'), /高用量投与中|追加増量は通常不要/);
  await p.uncheck('#crisis');
  assert.ok(await p.isHidden('#emergency'));
  await p.click('[data-val="central_ai"]');
  await p.check('#chkFludro');
  assert.doesNotMatch(await text('summaryPreview'), /休薬可能/);
});

check('abg-analyzer', async function venous(p, text, fill) {
  await p.click('[data-case="sepsis_lowalb"]');
  const memo = () => p.inputValue('#chartSummary');
  assert.match(await memo(), /P\/F 180/);
  await p.click('#segVBG');
  assert.match(await memo(), /PvCO2/);
  assert.match(await memo(), /代償判定を保留/);
  assert.match(await memo(), /cAG 16\.5/);
  assert.doesNotMatch(await memo(), /P\/F|A-aDO2|呼吸性|混合性|PaCO2/);
  assert.doesNotMatch(await text('bostonContent'), /Winter|PaCO2/);
  assert.equal(await p.inputValue('#inPo2'), '');
  await p.click('#segABG');
  assert.equal(await p.inputValue('#inPco2'), '');
  assert.equal(await memo(), '');
  assert.ok(await p.isDisabled('#btnCopy'));
  await fill('inPco2', 26);
  assert.doesNotMatch(await memo(), /P\/F/);
});

check('abg-analyzer', async function oxygenContext(p, text, fill) {
  await p.click('[data-case="sepsis_lowalb"]');
  const memo = () => p.inputValue('#chartSummary');
  assert.match(await memo(), /室内気の年齢/);
  assert.doesNotMatch(await text('optionResultsContent'), /中等症|重症低酸素|正常範囲/);
  if (!await p.isVisible('#inFio2')) await p.click('[data-acc="accOxy"]');
  await fill('inFio2', 0.21);
  await fill('inPo2', 180);
  assert.match(await memo(), /負のA-a/);
  await fill('inPo2', 0);
  assert.ok(await p.isDisabled('#btnCopy'));
  await fill('inPo2', 80);
  await fill('inPh', 7.1);
  assert.match(await text('consistencyAlert'), /再確認/);
  assert.ok(await p.isDisabled('#btnCopy'));
  assert.equal(await memo(), '');
  await fill('inPh', 7.42);
  assert.ok(await p.isEnabled('#btnCopy'));
});

check('acs-checklist', async function strategy(p, text, fill) {
  const panel = () => text('heparinCalcPanel');
  await fill('patientWeight', 100);
  assert.doesNotMatch(await panel(), /6,000|7,000/);
  await p.selectOption('#ufhStrategy', 'initial');
  await p.selectOption('#priorAC', 'none');
  assert.doesNotMatch(await panel(), /4,000/);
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
