# 医学的根拠の管理台帳

初回記録は既存実装の棚卸しです。全薬剤や診断分岐の医学的検証は未完了です。以下の参考資料は照合候補であり、実装全体の根拠として承認されたものではありません。

| アプリ | 現行の確認対象 | 次回照合する項目 |
| --- | --- | --- |
| 血液ガス | AG = Na − Cl − HCO₃、Alb補正、Winter式 | 施設の基準値、静脈血と混合性障害の扱い |
| ACS | 硝酸薬の警告、未分画ヘパリンの換算 | 院内初期対応手順、PCIとの区別、先行抗凝固 |
| 循環作動薬 | 流量 = γ × kg × 0.06 ÷ 濃度(mg/mL) | 院内採用規格、各添付文書、ポンプ精度 |
| ステロイド | PSL換算、HPA軸、侵襲度別の補充 | 減量歴、採血条件、周術期管理と回復判定の区別 |

- [ESE・Endocrine Society 2024](https://www.endocrine.org/clinical-practice-guidelines/glucocorticoid-induced-adrenal-insufficiency)
- [ACC/AHA/SCAI 2021 冠血行再建資料](https://professional.heart.org/en/-/media/PHD-Files-2/Science-News/2/2021/2021-Coronary-Artery-Revascularization-Guideline-Slide-Set.pdf)

## 医学的変更の記録様式

対象アプリ・版 / 対象患者・除外条件 / 出典名・版・URL・表番号 / 単位・式・丸め / 既存との差 / 独立に確認した期待値 / 担当医・確認日・承認状態

## 第3A弾 · 2026-12-22 · 医師確認待ち

成人を想定した入力・表示の安全対策。下記は変更を検証する架空例で、個別患者への投与指示ではない。基準版 e1b4077。Chromeで tests/clinical.test.cjs を実行する。

### ステロイド

- [ESE・Endocrine Society 2024 表1・表8](https://academic.oup.com/jcem/article/109/7/1657/7667842)。PSL 2.5 mg/日 → HC 10 mg/日 → mPSL 2 mg/日。最低4 mgの切り上げを廃止。表示は従来どおり小数1桁。維持量の換算値を単回静注量に転記しない。高度侵襲の既存案は初回とその後の持続投与を区別する。
- 中止歴は現用量と別扱い。再開や一時補充の終了は自動決定しない。HPA軸の判定閾値、長期投与後の減量歴の評価は未改訂。既知の副腎不全やクリーゼは別途専門的な判断が必要。

### γ換算

- 逆算で薬剤を変更したら実測流量は空欄。体重を保持し、再入力までコピーを禁止する。
- [ハンプ注射用1000 電子添文 第6項](https://www.pmda.go.jp/PmdaSearch/iyakuDetail/ResultDataSetPDF/430574_2179400D1022_3_06)。1 mg／全量20 mLは50 μg/mL。溶解液を含めて全量とする。希釈例は院内手順と照合する。
- [ドブトレックスキット](https://www.pmda.go.jp/PmdaSearch/bookSearch/01/04987058102855)・[ミリスロール](https://www.pmda.go.jp/PmdaSearch/iyakuDetail/ResultDataSetPDF/530191_2171403A1030_1_12)。前者とカコージンDの1200 mg/200 mLは規格未確認のため選択肢から外し、任意入力を残す。後者の容器・プレフィルド表示を撤回。院内採用品、適応別上限は別途照合する。

### 血液ガス

- [代償と混合性障害](https://www.merckmanuals.com/professional/nephrology/acid-base-regulation-and-disorders/acid-base-disorders)。pH 7.37、PaCO₂ 55、HCO₃ 31だけで混合性と断定しない。VBGの代償式は未改訂。
- [NAGMAの鑑別レビュー](https://pmc.ncbi.nlm.nih.gov/articles/PMC5757610/)・[CKDにおけるUAGの限界](https://pubmed.ncbi.nlm.nih.gov/29097482/)。尿糖未入力は0とみなさない。既存のUOG区分とUAGの符号が逆方向を示す例（+20と230など）は解釈保留。この組合せは注意を促すための実装で診断基準ではない。

### ACS

既存の解離警告条件（左右差20 mmHg以上または赤旗あり）と抗血栓薬保留表示を連動。100 kgで警告時は6,000〜7,000単位を表示しない。警告の解除は解離の除外を意味しない。UFHの投与戦略や投与量は未改訂。

## 第3B弾 · 2026-12-23 · 成人の持続静注 · 医師確認待ち

基準版 38dc301。小児、単回静注、心停止時の投与量、筋注、負荷量の計算は対象外。初期値、スライダー端、早見表は換算例。用量範囲の逸脱は実測値の逆算を妨げず、注意をメモにも残す。適応変更時は投与量・流量を消去。院内採用品・希釈・ポンプの設定精度は院内で要照合。

- [AHA 2025 成人徐脈](https://cpr.heart.org/-/media/CPR-Files/CPR-Guidelines-Files/2025-Algorithms/Algorithm-ACLS-Bradycardia-250514.pdf?sc_lang=en#page=1)。アトロピン無効時の選択肢。ドパミン5〜20 µg/kg/minとアドレナリン2〜10 µg/minを分離。体重換算はγ×kg×0.06÷濃度(mg/mL)、固定単位はµg/min×0.06÷濃度。3 mg/全量50 mLで2 µg/minは50 kgでも80 kgでも2 mL/h。ドパミン150 mg/50 mL、80 kg、8 mL/hなら5 γ。
- 急性循環不全の通常域と増量範囲は[イノバン 第6項](https://www.kegg.jp/medicus-bin//japic_med?japic_code=00070853)・[ドブポン 用法用量](https://image.packageinsert.jp/pdf.php?mode=1&yjcode=2119404G5032#page=11)。徐脈手順と区別。
- [SSC 2026](https://sccm.org/clinical-resources/guidelines/guidelines/surviving-sepsis-campaign-international-guidelines-for-management-of-sepsis-and-septic-shock-2026)・[ENLS 薬物療法](https://www.neurocriticalcare.org/Portals/0/ENLS%205.0/ENLS%205.0%20Protocol%20-%20Pharm.pdf#page=23)。敗血症性ショックのノルアドレナリンは増量時のバソプレシン併用検討を表示。0.3・0.5 γは既存の注意閾値で、ガイドライン上の絶対上限ではない。アドレナリンのショック時換算例は徐脈用と区別。[RCUK 難治性アナフィラキシー](https://www.resus.org.uk/sites/default/files/2021-04/Refractory%20anaphylaxis%20algorithm%202021.pdf#page=1)では筋注後の専門管理を明示し、適応変更時に開始量を自動設定しない。
- [ペルジピン 第6項](https://www.kegg.jp/medicus-bin/japic_med?japic_code=00045616)。高血圧性緊急症0.5〜6、手術時異常高血圧の点滴開始2〜10、急性心不全0.5〜2 γ。点滴濃度0.1〜0.2 mg/mLの外では手入力も警告。例として25 mg/50 mLは0.5 mg/mL。
- [ミリスロール 第2・6・10項](https://www.kegg.jp/medicus-bin//japic_med?japic_code=00071097)、[ACS 2025 硝酸薬](https://www.ahajournals.org/doi/pdf/10.1161/CIR.0000000000001309#page=18)。急性心不全と不安定狭心症の開始量を分離。PDE5阻害薬・リオシグアト併用禁忌、右室梗塞疑い等を警告。国内の体重換算のみ。
- [ハンプ 第2・6項](https://rctportal.mhlw.go.jp/drug?id=00008757&sub=001)。[JCS/JHFS 旧版の低用量例](https://www.jstage.jst.go.jp/article/circj/83/10/83_CJ-19-0342/_html/-char/en)と[2025年版のルーチン使用非推奨](https://www.jstage.jst.go.jp/article/circj/advpub/0/advpub_CJ-25-0002/_pdf#page=59)を区別。1 mg/20 mL、50 kg、0.025 γは1.50 mL/h。
- [オノアクト 第5.8〜5.10・6項](https://www.kegg.jp/medicus-bin/japic_med?japic_code=00065350)。心機能低下AF/AFLと敗血症に伴う頻脈性不整脈で上限10・20 γを区別。後者は適切な蘇生後に限り、ショックそのものの治療と混同しない。[STRESS-L](https://pubmed.ncbi.nlm.nih.gov/37877587/)とSSC 2026を参照。
- [ミルリーラ 第6・7.2項](https://www.kegg.jp/medicus-bin/japic_med?japic_code=00026059)。負荷省略の条件、持続0.25〜0.75 γ、腎排泄に注意。0.125 γは範囲外として警告し、自動腎用量は提示しない。10 mg/50 mL、50 kg、1.875 mL/hは0.125 γ。逆算からの切替は表示と同じ小数3桁を保持。流量表示は従来どおり小数2桁。
