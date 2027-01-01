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

## 第3C弾 · 2026-12-24 · 成人の副腎不全とストレス補充 · 医師確認待ち

基準版 72fe737。成人用。小児・妊娠分娩、特殊な内視鏡前処置、個別の漸減処方・負荷試験の解釈は対象外。既存の抗炎症力価換算を維持。HC換算は鉱質作用、投与間隔、吸収まで保証しない。以下は院内手順との照合用であり、用量例を一律の処方指示としない。

### HPA軸

- [ESE/Endocrine Society 2024 R2.1、2.4〜2.12、3.1〜3.2](https://www.endocrine.org/clinical-practice-guidelines/glucocorticoid-induced-adrenal-insufficiency)・[本文](https://academic.oup.com/jcem/article/109/7/1657/7667842)。リスクは連続的。目安は3〜4週以上かつ生理量超。既存の3週区分とPSL換算20 mg以上の注意表示は保守的な運用上の分類で診断閾値ではない。
- [周術期レビュー](https://pmc.ncbi.nlm.nih.gov/articles/PMC9760550/)。朝単回5 mg未満の低リスク目安を使う際に過去の累積曝露を確認。5 mgちょうど、減量歴・反復・未確認、隔日、長時間作用薬等で低リスクと即断しない。中止後1年以内は既存の入力区分。1年で回復すると推定しない。
- 回復評価は中止検討時の安定した朝単回、3週以上、PSL 4〜6、HC 15〜25、mPSL 3〜5 mg/日に実装を限定。朝8〜9時・最終投与から24時間以上・干渉等の確認が必要。DEX/BET等は自動判定外。5 μg/dL未満は回復不十分を示唆、5〜10は未確定、10超は回復を示唆。連続値であり測定系、交差反応、低アルブミン血症・ネフローゼ等で解釈が変わる。旧来の単一18 μg/dLでの低リスク判定を撤回。検査目的の休薬・原疾患治療中止は自動指示しない。

### ストレス補充

- [同指針 表8](https://academic.oup.com/view-large/455344321)・[NICE NG243 §1.4](https://www.nice.org.uk/guidance/ng243/resources/adrenal-insufficiency-identification-and-management-pdf-66143954919877)。軽度・循環安定・吸収良好でPSL 40 mg朝単回は通常量表示、倍量やHC追加は案内しない。抑制が疑われ維持量が少ない場合のPSL 10 mgまたはHC 40 mgは当日の総量例。既知の副腎不全では個人の緊急指示と既投与量を優先。
- 全身・区域麻酔または高度ストレスで補充を要する場合、初回HC 100 mgと後続200 mg/24時間を分離。従来の中等度手術一律50 mg案を撤回。低用量の実務案もあるため、麻酔・絶食時間・既投与量を確認し院内手順を優先。PSL 50 mg/日、HC 200 mg/日相当以上やDEX 6 mg以上は別途個別照合。重複加算しない。経口再開後48時間の記載は合併症のない術後の目安。
- [原発性](https://www.endocrine.org/clinical-practice-guidelines/primary-adrenal-insufficiency)と[中枢性 §2.4](https://www.endocrine.org/clinical-practice-guidelines/hormone-replacement-in-hypopituitarism)を区別。換算値によるフルドロコルチゾンの休薬指示を廃止。[副腎クリーゼ](https://www.endocrinology.org/clinical-practice/clinical-guidance/adrenal-crisis/)疑いでは通常案より緊急対応を優先。入力不備時はコピー不可でも緊急表示を維持。
- 架空例の境界・期待値は tests/clinical.test.cjs。スマートフォン幅とPC幅のChromeを対象。実機Safari、院内製剤・麻酔科手順、検査室の測定法は別途確認。

## 第3D弾（2026-12-24 照合、医師レビュー待ち）

### 血液ガス

- [Bloomらの系統的レビュー](https://pubmed.ncbi.nlm.nih.gov/23903783/)で末梢静脈血と動脈血のPCO₂には個人差が大きい。PvCO₂は実測値として残し、動脈血を前提とした代償・呼吸性・混合性判定と酸素化評価を保留。静脈血でも電解質由来の指標は残す。採血部位、循環状態、同時採血かを確認。
- [酸塩基評価](https://www.merckmanuals.com/professional/nephrology/acid-base-regulation-and-disorders/acid-base-disorders)の整合性確認では同一検体の実測pHとPCO₂・actual HCO₃からの計算値を比較。差の絶対値0.04以上は既存の入力確認用の目安。診断閾値ではない。生化学の総CO₂やstandard HCO₃との取り違えを確認。再入力まで判定とコピーを停止。
- [肺胞気式](https://www.msdmanuals.com/professional/pulmonary-disorders/tests-of-pulmonary-function-pft/measurement-of-gas-exchange)は海面気圧、呼吸商0.8の近似。A-aの年齢目安は室内気のみ。推定FiO₂や負値は要確認。[ARDSの定義](https://pubmed.ncbi.nlm.nih.gov/37487152/)には経過・画像・呼吸補助条件等も必要。P/F単独の重症度表示を削除。[浸透圧ギャップ](https://pubmed.ncbi.nlm.nih.gov/8433417/)のみで中毒を除外しない。
- 架空例 sepsis_lowalb でP/F 180、静脈血に変更後は補正AG 16.5を維持しP/Fを消去。pH 7.10、PCO₂ 26、HCO₃ 16.5の組合せでコピー停止。

### 成人ACS

- [ACC/AHA 2025](https://www.ahajournals.org/doi/10.1161/CIR.0000000000001309)の未分画ヘパリン参考換算。非血栓溶解の初期治療では60単位/kg（上限4,000）と12単位/kg/時（上限1,000）、以降aPTT等で調整。先行抗凝固のないPCI時は70〜100単位/kgをACT管理下で使用する場面に限定。[JCS](https://www.jstage.jst.go.jp/article/circj/83/5/83_CJ-19-0133/_html/-char/en)も参照。両案を加算しない。透析時のヘパリン等を含む先行抗凝固、[出血・HIT歴](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=a3041c04-0ea8-4d36-81ce-c5091c906316)等は個別判断。院内の初回量・製剤・追加投与・検査目標の確認が必要。
- 架空例50 kgで初期3,000単位と600単位/時、PCI時3,500〜5,000単位。100 kgの初期は両方上限。先行投与あり・未確認は初回量なし。解離警告時はアスピリンとヘパリンの用量を隠す。警告がなくても解離を否定できない。
- ACC/AHAのSpO₂ 90%境界はACSのみを理由とする酸素投与の目安。他の適応を別途評価。硝酸薬は収縮期血圧90未満、平時から30 mmHg超低下、右室梗塞、PDE5阻害薬等を確認。[国内製剤情報](https://www.kegg.jp/medicus-bin/japic_med?japic_code=00052507)のリオシグアト、[ESC 2023](https://academic.oup.com/ehjacc/article/13/1/55/7280662)の重症AS・著明な徐脈や頻脈も参照。心拍数50未満・100超は再評価を促す運用上の目安。全禁忌を網羅せず、投与可否を保証しない。

## 成人の呼吸管理・気管挿管（2026-12-24、医師確認待ち）

### 人工呼吸器

- [ARDSNet原表](https://icu.smhs.gwu.edu/sites/g/files/zaskib1161/files/2025-01/ardsnet_protocol_card.pdf)のPBW式と低・高PEEP表を照合。表は組み合わせの例。低PEEP表のFiO₂ 1.0では18〜24を2刻みで表示。性別の既定値を撤去。170 cmなら男性66.016 kg、女性61.516 kg、6 mL/kgで396、369 mL。成人の侵襲的人工呼吸のみ。身長100〜230 cm、PBW 25 kg未満は保留。
- [ATS 2024](https://doi.org/10.1164/rccm.202311-2011ST)、[AARC 2024](https://www.aarc.org/wp-content/uploads/2024/10/patient-ventilator-assessment-aarc-cpg.pdf)。ARDSのVtは4〜8 mL/kg PBW、Pplat 30未満を目標に評価。4 mL/kg未満を適正とする旧表示を撤去。ΔP 15は警告用。受動換気での実測総PEEPを必要とし、圧の矛盾時は差分を保留。Vt 420、Pplat 22、総PEEP 8ならΔP 14、Cstat 30。設定PEEPを総PEEPの代用にしない。
- FiO₂ 40を誤って実数として扱いPaO₂ 80でP/F 2となる旧動作を再現。0.21〜1に制限し0.4なら200。P/F単独でARDS重症度や治療を決めない。設定例の反映で旧条件の圧・ABGを消去。目標PaCO₂は個別入力。RR試算はVt・死腔・CO₂産生一定の近似。慢性高CO₂等では保留。
- [AARCのSBT指針](https://www.aarc.org/wp-content/uploads/2023/11/CPG2024SpontaneousBreathingTrial.pdf)。RR 21、Vt 200 mLならRSBI 105。単独の成功・失敗予測を撤去。病態別のRR、酸素、PEEP、離脱チェックは原案の運用例で、全疾患共通の推奨値ではない。

### 成人RSI

- [SCCM 2023](https://www.sccm.org/clinical-resources/guidelines/guidelines/guidelines-rapid-sequence-intubation)、[RSII総説](https://pmc.ncbi.nlm.nih.gov/articles/PMC9669739/)、[救急気道管理](https://pmc.ncbi.nlm.nih.gov/articles/PMC6773646/)。原案は小児年齢・上限外体重でも成人量を表示。18〜120歳、体重・身長・収縮期血圧・脈拍および確認欄を必須化。BMI 30以上は投与体重を個別評価。年齢やSI等での減量幅は原案の参考例。全薬剤の承認用法を保証しない。入力・濃度・リスク変更時は換算を保留し再確認。
- [ロクロニウム国内製剤](https://www.kegg.jp/medicus-bin/japic_med?japic_code=00066890)。60 kg、10 mg/mLで国内通常0.6 mg/kgは36 mg、3.6 mL。上限0.9 mg/kg。海外例1〜1.2 mg/kg（60〜72 mg）は上限超過を表示し院内手順確認時のみ。国内通常量で海外RSI例の発現時間を保証しない。
- [ケタラール静注](https://www.kegg.jp/medicus-bin/japic_med?japic_code=00058297)の禁忌に留意。収縮期160以上、頭蓋内圧等のリスク選択時は換算保留。拡張期、痙攣歴等は手動確認。ショック時のプロポフォール自動用量と昇圧薬の急速静注希釈表を撤去。60 kgの標準例でフェンタニル60〜120 µg、10 µg/mLなら6〜12 mL、50 µg/mLなら1.2〜2.4 mL。表示は小数2桁までの換算で、シリンジでの丸めは別途確認。
- [スキサメトニウム](https://www.kegg.jp/medicus-bin/japic_med?japic_code=00068042)はK未入力・5以上、リスク・腎肝障害・確認不足で換算保留。5は本ツールの注意値。[スガマデクス](https://www.pmda.go.jp/PmdaSearch/iyakuDetail/ResultDataSetPDF/170050_3929409A1023_1_13)は筋弛緩深度と緊急回復を区別。腎肝障害チェック時の保留は本ツールの制限。16 mg/kgはロクロニウム挿管用量投与直後の緊急回復に限る。[困難気道](https://pmc.ncbi.nlm.nih.gov/articles/PMC4650961/)では拮抗を待って酸素化・緊急気道確保を遅らせない。[PUMA](https://doi.org/10.1111/anae.15817)の持続呼気CO₂確認を参照。
- 医師確認事項は製剤・希釈、鎮静薬の範囲と減量、投与体重、重度腎障害・透析時の個別判断、困難気道対応の施設手順。静的解説の全項目・実機・実患者は未検証。

## 第5弾 · 挿管後の持続鎮痛・鎮静（2026-12-24 照合、医師確認待ち）

- 成人の侵襲的人工呼吸中の維持投与。導入・負荷・ボーラス・離脱・小児は除外。1剤ずつの処方照合に使い、併用や同時変更を推奨しない。[PADIS 2018](https://www.sccm.org/SCCM/media/SCCM/PDFs/PADIS-Guidelines-Japanese-2019.pdf) と [2025更新](https://sccm.org/clinical-resources/guidelines/guidelines/focused-update-padis-guideline)、[疼痛・鎮静スケール](https://pmc.ncbi.nlm.nih.gov/articles/PMC8918705/)、[筋弛緩中の管理](https://pmc.ncbi.nlm.nih.gov/articles/PMC8212158/)を参照。筋弛緩残存未確認・ありでは行動評価を保留。目標は個別に設定。点数だけでは投与量を決めない。
- 濃度Cは調製後のµg/mLまたはmg/mL。流量Q（mL/h）× C ÷ 投与体重W（kg）で毎時体重当たり量を算出。レミフェンタニルはさらに60で割る。逆算は逆順。流量の増減率は現流量基準。内部値で比較し表示のみ小数第4位まで。前後で同濃度・同体重を仮定。範囲外も実投与量は表示し、変更比較を制限。年齢18〜120、体重1〜250、流量0〜999等は入力制限で、医学的な安全域ではない。
- [フェンタニル](https://www.kegg.jp/medicus-bin/japic_med?japic_code=00058028)は術後痛等の用法を一般ICU全例に外挿しない。[J-PADのオピオイド比較表](https://www.jsicm.org/pdf/2015-J-PAD-guideline.pdf)記載域の上端10 µg/kg/h超は単位誤認対策で変更流量を非表示。承認上限や投与目標を示す値ではない。60 kg、50 µg/mL、1.2 mL/hなら60 µg/h、1 µg/kg/h。0.3 mL/h増なら75 µg/h、25%増。
- [レミフェンタニル第一三共](https://www.kegg.jp/medicus-bin/japic_med?japic_code=00066143)の集中治療時の用法・用量を参照。60 kg、50 µg/mL、3.6 mL/hで0.05 µg/kg/min。0.075なら5.4 mL/h。0.5超・調節幅外・0.1の境界を跨ぐ変更は保留。経過時間と終了手順は自動判定しない。適応のある製剤と肥満時の投与体重を確認。
- [プロポフォール](https://www.kegg.jp/medicus-bin/japic_med?japic_code=00068388)の成人ICU通常例0.3〜3 mg/kg/h。[注入症候群](https://pmc.ncbi.nlm.nih.gov/articles/PMC4410753/)にも留意。60 kg、10 mg/mL、6 mL/hなら1 mg/kg/h。
- [デクスメデトミジン](https://www.kegg.jp/medicus-bin/japic_med?japic_code=00067723)の成人ICU維持量0.2〜0.7 µg/kg/h。60 kg、4 µg/mL、6 mL/hなら0.4 µg/kg/h。徐脈・血圧低下、肝障害に注意。
- [ミダゾラム](https://www.kegg.jp/medicus-bin/japic_med?japic_code=00051825)の成人ICU維持開始0.03〜0.06、推奨範囲0.03〜0.18 mg/kg/h。[腎機能低下時の代謝物蓄積](https://pmc.ncbi.nlm.nih.gov/articles/PMC13379294/)に注意。60 kg、1 mg/mL、3 mL/hなら0.05 mg/kg/h。ショック・昏睡入力時は変更流量を表示しない。禁忌や相互作用の全項目は評価していない。
- 既存RSIで60 kg、収縮期血圧80の架空例でミダゾラム3〜6 mgの旧表示を再現。[ドルミカム電子添文2.5](https://www.kegg.jp/medicus-bin/japic_med?japic_code=00051314)に従いショック禁忌を明記し、手動・自動の循環不安定警告でも換算保留。自動警告はショックの確定診断ではない。旧挿管後の固定目標も撤去。
- 製剤別適応・希釈条件、ポンプ精度、1剤ごとの投与体重、透析時の個別判断、実機と施設手順の照合は別途必要。例示濃度以外は使用しない。

## 目標TSHナビゲーター · 院内基準の初期設定

- 依頼医申告の検査基準 0.61〜4.23 μU/mL（2026-12-25）。[国内ハーモナイゼーション資料](https://www.japanthyroid.jp/doctor/img/tsh_harmo.pdf)の20〜60歳の値と数値は一致。院内検査票そのものは未照合。μU/mLを院内TSH表記として扱い、表示単位の変更で数値は変えない。
- 従来の手入力・参考値ボタンから自動入力に変更。0.61と4.23は範囲内、0.609は下限未満、4.231は上限超過。丸めずに判定。非妊娠の比較可能な分岐でのみ使い、高齢者の個別目標や癌術後の抑制目標を規定しない。妊娠中は時期別基準を優先。中枢性はTSHで判定しない。医師確認待ち。

## 第8弾 · ピトレシン開始ガイド 2026-12-25 · 担当医確認待ち

成人の初期蘇生後の血管拡張性敗血症性ショック、NAD増量時の併用検討用。妊産婦・小児・他病型は対象外。新設、既存薬剤計算の変更なし。以下を2026-12-25に参照。

- [SSC 2026](https://www.sccm.org/clinical-resources/guidelines/guidelines/surviving-sepsis-campaign-international-guidelines-for-management-of-sepsis-and-septic-shock-2026) MAP・Vasopressors、[J-SSCG 2024 CQ3-7](https://www.jsicm.org/pdf/cq/J-SSCG2024/J-SSCG2024_Main.pdf#page=77)。NADの増量時に検討。目標維持に増量を要する例も含める。MAP下限は手入力。入力制約は誤入力対策で治療閾値ではない。
- [SSC 2021 Vasoactive agents](https://pmc.ncbi.nlm.nih.gov/articles/PMC8486643/) の通常固定量例。 [UpToDate 成人の敗血症管理](https://www.uptodate.com/contents/evaluation-and-management-of-suspected-sepsis-and-septic-shock-in-adults) 昇圧薬の公開抜粋のみ照合。NAD節減の位置づけ。原文全体・改訂版日は未確認。
- [国内電子添文 2022年12月 第2版](https://www.pmda.go.jp/PmdaSearch/iyakuDetail/ResultDataSetPDF/672212_2414402A1035_2_02) 第2・3・4・11項。国内適応外。第2項禁忌、未確認、虚血や低心拍出疑いでは換算停止。慢性腎炎の禁忌をCKD全体に拡張しない。
- [国内調製資料](https://kyoudou-hp.com/DInews/2024/660a-2.pdf) ピトレシン欄の5 A例。[CHEO 希釈濃度](https://outreach.cheo.on.ca/manual/1731) は0.4単位/mLの参考のみ。1 A例は算術上の換算例。施設標準、適合性、安定性、経路、ポンプ精度、固定開始方式は医師・薬剤師と要確認。
- 架空例 0.03単位/分 × 60 = 1.8単位/時。20単位1 mL＋生食49 mLなら4.5 mL/h、100単位5 mL＋生食45 mLなら0.9 mL/h。体重非依存、小数1桁で両例とも端数なし。逆算 4.5×0.4＝0.9×2＝1.8。MAP 64/65/66、目標下限65なら64のみ未達。

## 第8B弾 · 2026-12-25 · 担当医・薬剤師確認待ち

第8弾と同じ成人対象・除外条件。固定量と禁忌を維持。以下は同日、公開抜粋に加え契約者向け該当本文を照合。院内標準としては未承認。

- [UpToDate 成人敗血症管理 2026-12-21](https://www.uptodate.com/contents/evaluation-and-management-of-suspected-sepsis-and-septic-shock-in-adults) Vasopressors、[VASSPR, JAMA 2026](https://pubmed.ncbi.nlm.nih.gov/42872917/)、SSC 2026。NAD増量を評価。0.2–0.5 γは薬剤情報の例に限り、表示丸めや閾値で投与を決定しない。任意入力は総mg × 1000 × mL/h ÷ 全量mL ÷ 60 ÷ kg。5 mg/50 mL、60 kg、10.8 mL/h＝18 µg/分＝0.300 γ（小数3桁、0.001未満は区別）。各入力の範囲は誤入力対策で治療域ではない。
- [UpToDate バソプレシン薬剤情報](https://www.uptodate.com/contents/vasopressin-drug-information) Adult dosing / Septic shock、Kidney impairment、調製の項。0.03単位/分固定例、0.01–0.04の比較のみ。心臓術後用の漸増法は流用しない。腎障害、HD、PD、CRRTで通常の用量補正不要という薬物動態上の扱いと国内添文禁忌を区別。5 A/50 mLは国内例で海外の成人調製例より高濃度。院内採用・安定性・経路・ポンプ精度要確認。
- [UpToDate 昇圧薬総論 2026-03-25](https://www.uptodate.com/contents/use-of-vasopressors-and-inotropes) Vasopressinと上記薬剤情報の離脱項。先行中止後の低血圧に注意し順序は固定しない。30–60分ごとに0.01単位/分ずつの漸減例。1段階0.6単位/時。0.4単位/mLで4.5→3.0、2単位/mLで0.9→0.6 mL/h。ポンプ値は小数1桁の早見表に一致するときのみ。最終段階は中止の可否を再評価。入力更新で安定確認を解除。

## 第9A弾　成人の動脈血・侵襲的換気（2026-12-25確認）

- [UpToDate Simple and mixed acid-base disorders](https://www.uptodate.com/contents/simple-and-mixed-acid-base-disorders) の呼吸性アルカローシスの代償、[Approach to the adult with metabolic acidosis](https://www.uptodate.com/contents/approach-to-the-adult-with-metabolic-acidosis) の低重炭酸血症の鑑別とWinter式、[MSD Manual 代償表](https://www.msdmanuals.com/professional/multimedia/table/primary-changes-and-compensations-in-simple-acid-base-disorders)。各オンライン版。pH 7.35〜7.45、PaCO₂ <35、HCO₃⁻ <22で明らかなAG開大なしの場合、急性はPaCO₂ 10低下で約2、慢性は4〜5 mEq/L低下を比較。7.44/30/20、Na 140、Cl 110、Alb 4ならAG 10、慢性予測19〜20。単独と混合を断定しない。既存のcAG >14のみΔ-Δ判定。施設AG基準とAlbを要確認。静脈血は除外。
- [UpToDate 閉塞性肺疾患の侵襲的換気](https://www.uptodate.com/contents/invasive-mechanical-ventilation-in-adults-with-acute-exacerbations-of-asthma) オンライン版 Oxygenation、[RSI](https://www.uptodate.com/contents/rapid-sequence-intubation-in-adults-for-emergency-medicine-and-critical-care) の重症代謝性アシドーシス、[フランス専門家指針 2019 R3.14](https://pmc.ncbi.nlm.nih.gov/articles/PMC6695455/)。安定後の喘息・COPDはSpO₂ 90〜93%、基礎に慢性高CO₂貯留があれば88〜92%の例。蘇生時や非挿管の酸素療法には転用しない。
- Henderson–Hasselbalch式で HCO₃⁻ = 0.03 × PaCO₂ × 10^(pH−6.1)。HCO₃⁻一定で目標時pH = 現pH + log10(現PaCO₂/目標PaCO₂)。7.20/20→40なら約6.90。RR 28→14の出力を保留。分時換気量比は死腔・自発努力を反映しない。Winter式は治療目標ではない。
- 本ツール独自の保守的な保留条件。pH欠測、代謝性アシドーシス選択、推定HCO₃⁻ <22、pH <7.35、試算でのアシデミア悪化、整数RRでの試算pHが7.35〜7.50外、Pplat >30、ΔP ≥15、総PEEPだけの入力など。許容性高CO₂の否定や人工呼吸器の指示ではない。代謝性アシドーシス選択、推定HCO₃⁻ <22またはpH <7.35では初期設定例の一括反映も保留。院内手順・患者別目標・医師の確認待ち。

## 第9B弾　成人RSI・ACS初期評価（2026-12-25確認）

- [ケタラール静注用50/200 mg 電子添文 §2](https://www.pmda.go.jp/PmdaSearch/iyakuDetail/ResultDataSetPDF/430574_1119400A1031_4_01)。成人のみ。従来のSBP ≥160 mmHg・頭蓋内圧亢進疑いに加え、DBP ≥100、DBP不明、固有の禁忌あり・未確認でケタミン換算を保留。いずれか一方の血圧基準で表示を止めるのは本ツールの安全策。150/110で非表示、159/99で禁忌なし・全条件確認済み、45歳・170 cm・60 kg・HR 75なら従来の60〜120 mg。DBP ≥ SBPは入力矛盾として全薬剤の換算を保留。外来患者の扱いは院内確認を要する。
- [UpToDate 成人RSI](https://www.uptodate.com/contents/rapid-sequence-intubation-in-adults-for-emergency-medicine-and-critical-care) の無呼吸不耐・右心不全・代謝性アシドーシス、[The Physiologically Difficult Airway 2015](https://pmc.ncbi.nlm.nih.gov/articles/PMC4703154/) の代謝性アシドーシス・右心不全の節。右心負荷では定型のRRとPEEP、重症代謝性アシドーシスでは定型のRRを保留。陽圧移行時の循環と代償換気を再評価。既存SI閾値・用量は変更なし。
- [UpToDate 成人ACS初期評価](https://www.uptodate.com/contents/initial-evaluation-and-management-of-suspected-acute-coronary-syndrome-myocardial-infarction-unstable-angina-in-the-emergency-department) の大動脈解離の鑑別とアスピリン、[バイアスピリン錠100 mg §2](https://www.pmda.go.jp/PmdaSearch/iyakuDetail/ResultDataSetPDF/630004_3399007H1021_1_22)、[ヘパリンNa注モチダ §9](https://www.pmda.go.jp/PmdaSearch/iyakuDetail/ResultDataSetPDF/790005_3334401A5062_1_06)、[ASH HIT診療資料](https://www.hematology.org/-/media/hematology/files/clinicians/guidelines/vte/ash-teaching-slide-setvtehitpdffinal71923.pdf)。両剤共通のリスクは解離疑い、活動性出血等、重度血小板減少。未評価・懸念時に両方の例を隠し、解除後は再確認が必要。HIT等の懸念ではUFHを保留しアスピリンを別途評価。アスピリン固有の禁忌だけではUFHは停止しない。血栓溶解療法は対象外。50 kgの初期治療で全条件を満たせば従来の3,000単位・600単位/時。
- オンライン版参照。表示保留は絶対禁忌や実投与の中止指示を意味しない。出血の程度、血小板数、HIT病期、PCIの緊急度による個別判断と院内手順は医師確認待ち。投与確認の履歴は安全確認欄と区別。

## 第9C弾　成人の持続鎮痛・鎮静と循環作動薬（2026-12-26確認）

- [UpToDate 成人人工呼吸中の鎮痛・鎮静](https://www.uptodate.com/contents/sedative-analgesia-in-ventilated-adults-management-strategies-agent-selection-monitoring-and-withdrawal) の薬剤選択・筋弛緩中の評価、[プロポフォール1%](https://www.kegg.jp/medicus-bin/japic_med?japic_code=00068388)・[デクスメデトミジン](https://www.kegg.jp/medicus-bin/japic_med?japic_code=00067723)の国内電子添文（循環抑制、徐脈・伝導障害の注意）。成人の挿管後持続投与に限る。導入・急速投与・離脱や小児には適用しない。現投与量の照合は維持。ショック・疑いでプロポフォール、徐脈・伝導障害でデクスメデトミジンの増量候補を非表示。60 kg、プロポフォール10 mg/mL、3 mL/hから2 mg/kg/hへは計算上12 mL/hだがショック時には候補を出さない。
- 手入力の変更幅が現流量の50%超、循環不安定時の増量、筋弛緩残存時の変更では再確認。50%は操作ミス対策の独自条件で、医学的上限や推奨調整幅ではない。フェンタニルは既存の米UConn施設例を使い、総量200 µg/h超への増量候補を保留。従来の10 µg/kg/h超の単位確認も維持。投与中の中止指示ではない。開始量・調整幅・薬剤別の再評価間隔、濃度・丸めは従来のまま。
- [ミリスロール電子添文 第2版 §6](https://pins.japic.or.jp/pdf/newPINS/00071097.pdf)。急性心不全の換算初期値を0.2から0.05 γへ。不安定狭心症は0.1 γを換算例とし、適応変更時は空欄。両適応とも開始域の両端を選択可能。適応別の開始量・維持量は変更なし。
- [UpToDate 昇圧薬・強心薬](https://www.uptodate.com/contents/use-of-vasopressors-and-inotropes) 末梢投与・血管外漏出、[末梢投与研究 Appendix 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC7648440/)、[ミルリノン静注液NIG §7.2・9.2](https://www.pmda.go.jp/PmdaSearch/iyakuDetail/ResultDataSetPDF/581120_2119408A1067_1_05)。漏出時は該当ラインの投与停止と代替ルートの確保、腎機能低下時の蓄積を注意表示。各オンライン版参照。60 kg、3 mg/50 mL、0.1 γなら6 µg/min、0.36 mg/h、6 mL/h。固定µg/minは体重を掛けない。単位併記は小数4桁まで。微量で主表示が0に丸まる場合は桁確認または未満表示。院内の薬剤運用、漏出対応手順、保留・再確認条件は医師・薬剤師確認待ち。

## 第9D弾　成人ステロイドカバー（2026-12-26 確認）

- 対象は apps/steroid-cover.html。外因性ステロイド使用者の術前評価、軽度ストレス、感染、腸管処置を再点検。独立した医師レビューは未実施。
- [UpToDate, The management of the surgical patient taking glucocorticoids](https://www.uptodate.com/contents/the-management-of-the-surgical-patient-taking-glucocorticoids)（2026-02-03更新）本文のHPA軸抑制区分・周術期管理および Table 2（Graphic 69479 v5.0）を閲覧。安定した局所麻酔小手術で維持量のみ、中等度で侵襲別の短期補充という考え方を注意文に反映。別方式の量を併記・合算しない。長期のPSL換算ちょうど20 mgは本ツールでは従来の保守的な高リスク扱いを維持し、確定診断には使わない。
- [ESE / Endocrine Society, Diagnosis and Therapy of Glucocorticoid-induced Adrenal Insufficiency, 2024](https://doi.org/10.1093/ejendo/lvae029) R3.1・Table 8。既存の学会指針例を優先。prednisoneからPSLは既存の概算等力価を使用。通常量込の当日総量と追加投与を区別。全身・区域麻酔や重症感染で初回と持続を区別し、重症感染には術後指示を出さない。非全麻・非区域麻酔の腸管処置では連日投与中の通常薬と絶食時の代替を確認。
- 限界と確認例。成人、抑制を否定できない朝単回、経口吸収良好で通常量のみ既服の場合、小手術でPSL 10−5＝5 mg、HC 40−15＝25 mgは差の検算用。投与時刻や分割は決定しない。PSL 10以上、分割・隔日、中止、既知副腎不全、クリーゼ疑い等では算術差を出さない。過去の最高量、期間、経過日数を現在量や回復判定に流用しない。施設内の麻酔科・内分泌科の方針を優先。

## 第9E弾　成人の原発性甲状腺機能低下症（2026-12-26、医師レビュー待ち）

- apps/tsh.html。安定した非妊娠成人の外来LT4補充中に限定。未治療・急性重症期には使用しない。妊娠希望・妊娠、DTC術後、中枢性の目標は従来どおり。検査値から薬剤用量を指示しない。
- [UpToDate, Treatment of primary hypothyroidism in adults](https://www.uptodate.com/contents/treatment-of-primary-hypothyroidism-in-adults) 2026-04-13更新、2026年11月までレビュー。Goal TSH、Persistent symptoms、Adverse effects を購読画面で確認。若年成人は施設基準内を基本とし、症状持続かつ上限付近の再確認後に低めを検討。高齢者は上半分や軽度高値を考慮。
- [ATA 2014 §4b, 4c, 6a](https://doi.org/10.1089/thy.2014.0028) 高齢者の4〜6、TSH 0.1未満の過剰補充に注意、変更後4〜6週。[ETA 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12323320/) 高齢者の目標緩和。[NICE NG145 §1.4](https://www.nice.org.uk/guidance/ng145/chapter/recommendations) 残存症状とFT4。
- [Burch 2014](https://pubmed.ncbi.nlm.nih.gov/24527720/) は診療実態調査。[Walsh 2006](https://pubmed.ncbi.nlm.nih.gov/16670161/) では低めの目標の優位性は未確立。[SORTED 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC7024859/) は80歳以上での短期の実施可能性試験。長期の安全域を決める研究ではない。
- 以前は65〜79歳と80歳以上で共通の年齢別説明と一般成人基準を表示。今回の区分と数値はアプリ上の参考例であり、院内の正式な治療プロトコルや一律の指針ではない。18〜64歳の1.0〜2.5は任意の例。65〜74歳は(0.61+4.23)/2=2.42から4.23を概算表示し2.4〜4.2。75〜79歳は正常上限付近〜6（2.42未満は低めの注意のみ）。80歳以上は4〜6。7.5は年齢別上限の報告を踏まえた条件付き参考値で治療目標ではない。年齢18〜120歳はUIの入力制限。単位は院内TSH表記 μU/mL、mIU/L、μIU/mLで同一数値。
- 院内基準の上限超過で年齢別に許容し得る表示はFT4正常・残存症状なしの場合のみ、経過安定の確認を条件とする。FT4の院内基準は未確認。検査票の上下限と同一単位で比較、単位変更時は消去。TSHの個別基準へ変更時は院内用の年齢例を自動適用しない。
- 架空例。30歳3.8は院内基準内、85歳5.5は院内上限超過かつFT4・症状不明なら保留。FT4 1.0（仮の0.8〜1.6 ng/dL）・症状なしなら85歳7.5は条件付き、7.51は追加評価。79歳では6.0と6.01で区別。0.099は著明低値。医師に区分・年齢別の目安・併存症関連の注意と院内運用の確認を依頼。

## 第10弾 · 成人敗血症性ショック · 2026-12-26 照合・担当医未承認

第8弾のAVP計算・除外条件を維持。非妊娠成人、心停止を除く。従来は単独照合できなかった4剤を追加。腎代替療法に応じた自動補正なし。

- [SSC 2026](https://sccm.org/clinical-resources/guidelines/guidelines/surviving-sepsis-campaign-international-guidelines-for-management-of-sepsis-and-septic-shock-2026) Vasopressors / Inotropes、[J-SSCG 2024](https://www.jsicm.org/pdf/cq/J-SSCG2024/J-SSCG2024_Main.pdf) 初期蘇生・低用量HC、[SSC 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8486643/) Corticosteroids。HC 200 mg/日と旧版の開始目安を分離。UpToDate Vasopressin drug information 486.0 Adult / Septic shock・Kidney impairmentも再確認。
- 国内電子添文 第2・3・4・6・10項等（2026-12-26閲覧） [ノルアドリナリン](https://www.kegg.jp/medicus-bin/japic_med?japic_code=00054875) [ボスミン](https://www.kegg.jp/medicus-bin/japic_med?japic_code=00057227) [ドブタミン](https://www.kegg.jp/medicus-bin/japic_med?japic_code=00071577) [ソル・コーテフ](https://www.kegg.jp/medicus-bin/japic_med?japic_code=00055578)。NADの他カテコールアミン併用禁忌を優先。海外提案を併用指示にしない。
- [Augusta ICU](https://web1.augusta.edu/mcg/center-for-digital-health/documents/adult_cc_iv_titration.pdf) Norepinephrine / Dobutamine の調節幅・間隔を参照。第10D弾では同資料のDobutamine欄（p.8）の医師連絡基準 HR >120 bpm を参考に、AD・DOBの開始・増量例を保留する表示上の注意基準を設定。ADへの適用は本ツール独自の保守的な設計であり、禁忌・一律の中止基準ではない。[国内ドブタミン電子添文 8.2, 8.4](https://www.kegg.jp/medicus-bin/japic_med?japic_code=00071577) も参照。単純換算と薬剤別の適応評価は別に行う。AVP離脱時の入力条件・過昇圧時の再測定確認もツール独自の表示制御、DOB上限は国内20 γ。[米国用量例](https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=ef556382-9d19-4f0e-9dbe-fcecc772a3e2) Septic shock。NAD開始・濃度は既存gamma-calcを参照。NAD・DOBの減量幅は増減幅を参考にした例。NAD・ADの0.5 γは表示制限。全国の採用頻度未確認。高濃度・適応外使用、溶媒・交換時間・HCの溶解後実容量と安定性は院内確認必須。
- 架空60 kg、流量はγ×kg×60÷濃度（µg/mL）、表示小数3桁まで。NAD 3 A＋生食47 mLで0.05 γ→3 mL/h、0.02 γ幅→1.2 mL/h。AD 5 A＋5%糖45 mLで0.1 γ→3.6 mL/h。DOB 150 mg/50 mLで2.5 γ→3 mL/h。HC 50 mgを6時間毎または200 mg/全量48 mLを2 mL/h。AVPは第8弾参照。

## 第10A弾 · 2026-12-26 · 医師確認待ち

第10弾と同じ対象・原典・用量。国内NADとボスミンの第2・10項、SSC 2026 Vasopressorsを再照合。国内禁忌と海外提案を区別。薬剤の併用有無は自己申告。選択薬以外のカテコールアミンあり・不明では昇圧薬と強心薬の開始・変更換算を保留。HCは別評価。NAD逆算は参照可。現用NADの濃度と照合濃度が違うときは換算保留。

MAPが下限超過なら個別の許容上限を要求。下限以上120以下は既存の目標入力範囲を踏襲したUI制約で、推奨血圧ではない。未確認・超過・不整合で変更例を保留。既存0.3 γ以上の注意と0.5 γ超の換算制限をNAD逆算にも適用し、現在量のみ残す。丸め前で比較。AVPのNAD逆算は任意で、入力しないと用量由来の警告は出せない。離脱時も不整合で自動候補を止め、担当医の評価を優先。投与中の薬剤を自動停止しない。

架空例 60 kg・NAD 5 mg/50 mL・108 mL/h = 3 γ、MAP 150/目標下限65で旧版のAVP 4.5 mL/hを抑止。10.8で0.3 γ、18で0.5 γ、18.01で表示制限。AVP離脱4.5→3 mL/h後に他剤選択で旧候補を消去。確認操作と体重は患者変更時リセット必須。

## 第10B弾 · 2026-12-26 · 医師確認待ち

対象・除外・単位・調製は第10弾を継承。上記SSC 2026 Vasopressors / Inotropes / Corticosteroids、J-SSCG 2024 初期蘇生・低用量HC、国内ノルアドリナリン注2・10項を確認。5剤の使用状況は手入力。MAP未達時の第一選択、NAD増量時のAVP適否、NAD＋AVPで未達時の再評価、血圧と容量確保後も心機能低下・低拍出を伴う低灌流で強心薬評価を分離。SSCのAD・DOB併用案を国内で自動指示しない。血圧・低灌流・不整脈などの照合保留は本画面の安全制限。HR 1–300、経過0–9999時間は入力制約で薬剤選択の閾値ではない。

HCは別評価。SSC 2021 Corticosteroidsの参考条件のうちNADのみ、開始から4時間以上かつ現在量0.25 γ以上を丸め前で比較。必須条件でも4時間の持続量判定でもない。AD換算・総カテコラミン量の推計なし。副腎不全・長期使用時に急な中止を避ける。終了可否は担当医判断。

架空50 kgで3 mg/全量50 mLを12.5 mL/hなら0.25 γ、15なら0.30 γ。MAP 61/65でNAD増量中＋AVP使用中なら難治性の再評価。60 kgでDOB 150 mg/50 mLの2.5 γは3 mL/h、低拍出未確認・頻脈性不整脈等では保留。実薬・実機・院内手順未検証。

## 第10C弾 · 2026-12-26 · 担当医・薬剤師未承認

第10弾〜10Bの対象・除外、国内NAD第2・10項、DOB第6項、SSC 2026 Inotropes、Augusta成人ICU・米国AD用量例を参照。院内採用確認が必要な算術比較。NAD 0.005/0.01/0.02、AD 0.01/0.025/0.05、DOB 0.5/1/2.5 γ。最大の各幅は既存例で、小幅は低用量の計算用。調節幅を自動推奨しない。NADとADの0.3 γ以上への増量、各照合範囲外、変更率50%超、0.1/0.01 mL/hの指定刻みで表現不能な変更は保留。これらは医療上の絶対限界ではない。方向・安定性は手入力。DOB回復時のみ低灌流と低拍出の解消を確認して減量比較。離脱順は一律に決定しない。

現在γ＝流量×濃度（µg/mL）÷60÷kg。丸め前の現在流量にγ差×体重×60÷濃度を加減。表示γは小数3桁、AVPは実測×濃度÷60で表外は小数5桁概算。架空60 kgでNAD 3 mg/50 mL 10 mL/h ±0.02 γ→8.8/11.2。AD 5 mg/50 mL 3.6から−0.01 γ→3.24、0.1刻み不可。DOB 150 mg/50 mL 6から−1 γ→4.8。

ソル・コーテフ100 mg電子添文14項参照。100 mg/全量24または48 mLを2または4 mL/hで12時間×2本＝200 mg/日。溶解後は速やかに使用。保存期限は特定の混合・容器・投与環境での安定性や無菌性を保証しない。調製、交換、ポンプ最小流量・精度、専用経路は院内で別途確認。


## 第11弾 · 成人敗血症性ショックの早見表 · 2026-12-26 · 医師・薬剤師確認待ち

小児・妊産婦・心停止を除外。提供資料 pp.72–80（書名・版未確認）の治療図と各薬の調製例を独自に要約。画像・本文の転載なし。[SSC 2026 成人簡易版](https://sccm.org/SCCM/media/SCCM/PDFs/SSC-Adult-Quick-Guide-Infographic-2026.pdf) 循環管理、上記第8・10弾の国内電子添文（NAD 2・10、AVP 2・3、DOB 3・6、HC 14）、米国AD用量・Augusta例と区別。初期MAP 65は目安。NAD増量中にAVP、昇圧薬依存持続時にHCを並行評価。国内併用禁忌を優先。フラッシュ、HC 100 mg一律負荷を採用せず、ADの溶媒は既存例、DOBは150 mg/50 mL等の製剤。薬剤の自動提案なし。

早見表のNADは提供資料pp.72–74の開始・調節0.05–0.10 γ、増量時5–10分、離脱30–60分の例。詳細照合は従来の開始0.02–0.05 γと小幅比較を維持。各幅は一律の指示ではない。DOB開始2 γと維持上端15 γはp.76例、電子添文の必要時20 γと区別。AD開始0.05–0.10 γはpp.77–78例。HCは間欠と持続を分け、全量を明示。いずれも調製・速度・配合安定性・ポンプ精度・経路は院内確認が必要。

p.74のAVP 2 A（20単位/1 mL×2）＋生食38 mL＝全量40 mL、1単位/mL。0.03単位/分×60＝1.8 mL/h、0.01単位/分の差は0.6 mL/h。1 A/50 mL、5 A/50 mLと区別。早見表は0.03まで。詳細の計算上端0.04を増量目標にしない。架空50 kgでNAD 5 mg/50 mLなら0.05 γ＝1.5 mL/h、0.25 γ＝7.5 mL/h。濃度切替で入力クリア。早見表は適応判定なし、詳細画面で患者別に評価。

## 大腸ポリープ切除後の次回内視鏡（2026-12-31 照合）

[日本消化器内視鏡学会 2020年版](https://www.jstage.jst.go.jp/article/gee/62/8/62_1519/_html/-char/ja) Figure 1、CQ16～18、SSL切除後の項。無症状成人の初回高品質検査・完全切除後が対象。非進行腺腫1～2個で3～5年、3～9個で3年。進行腺腫は1～3年、腺腫10個以上、20 mm以上または治癒切除後のTisは1年を優先。SSLは異型なし3～5年、異型あり3年。併存例で短い方を表示するのは実装上の判断。分割切除や浸潤癌等は個別評価。

## 第12弾 · メイロン補正ガイド · 2026-12-28 確認 · 医師・薬剤師レビュー待ち

成人急性代謝性アシドーシス用。小児、妊産婦、DKA、心停止、中毒、慢性定期補正を除外。体重20–300 kg、BE ±40 mEq/L、pH 6.5–7.8、PCO₂ 5–150 mmHg、actual HCO₃⁻ 1–60 mEq/Lは入力制限。判定・再検・投与は担当医が行う。

- PMDA 2023年8月第1版 [7%](https://www.pmda.go.jp/PmdaSearch/iyakuDetail/ResultDataSetPDF/180079_3929400A3238_1_05)・[8.4%](https://www.pmda.go.jp/PmdaSearch/iyakuDetail/ResultDataSetPDF/180079_3929400A7063_1_05) 3・6・9・11・14項。−BE ×0.2×kg。負のBEだけで概算し全量投与を指示しない。Na・HCO₃各833/1000 mEq/L、20/250 mL。Na 22.99 mg、NaCl換算58.44 mg/mEq。[大塚FAQ](https://www.otsukakj.jp/med_nutrition/qa/dikj/product/000297.php) 希釈。Ca含有液と配合不可。細い静脈では希釈緩徐。小児の速度記載を成人に転用しない。
- [英国8.4% SmPC 4.2](https://www.medicines.org.uk/emc/product/15216/smpc) 初回半量と1.5 mmol/kg/h上限。半量をmEqで比較し、この速度を超える試算を保留する独自設計。7%にも適用。国内規定でも個別の安全速度でもない。5%ブドウ糖液の希釈後全量・時間は手入力。原液0.1–500 mL、全量1–1000 mL、1–1440分、500 mL/h以下はUIの範囲。表示は概算、原液量比較は表示小数2桁まで。使用容器数への切上げなし。
- [仏専門家指針2019 R1.1・R3.5等](https://pmc.ncbi.nlm.nih.gov/articles/PMC6695455/) 消化管・腎性喪失の耐容不良、混合性障害、腎代替療法。[SSC 2026 Sodium bicarbonate](https://sccm.org/clinical-resources/guidelines/guidelines/surviving-sepsis-campaign-international-guidelines-for-management-of-sepsis-and-septic-shock-2026) 敗血症性ショック、pH ≤7.2、AKIN 2/3は条件付き。[BICARICU-2](https://pubmed.ncbi.nlm.nih.gov/41159812/) 90日死亡改善なし。他の病態・VBG・乏尿等では定型例を表示しない。
- [Winter式](https://www.msdmanuals.com/professional/nephrology/acid-base-regulation-and-disorders/acid-base-disorders)、[SBE近似式](https://www.medigraphic.com/pdfs/inge/ib-2013/ib132e.pdf) 。推定SBEのみでは補正例を出さない。HH式との差>2、BEとSBE差>4、予測代償外、pH≥7.35、HCO₃≥22の保留は入力照合用の独自条件。適応や診断を保証しない。
- 架空60 kg、BE −10で120 mEq、分割参考値60 mEq。7%で72.03 mL（20 mL×3＋12.03）、8.4%で60 mL。7% 20 mLはNa16.66 mEq≒383 mg、食塩相当0.974 g。調製後の濃度・経路・安定性、肥満・浮腫時の体重設定、施設の投与速度上限は未確認。

## 第12B弾 メイロン（2026-12-31照合）

- [UpToDate Approach to the adult with metabolic acidosis](https://www.uptodate.com/contents/2291) 2026-11-05更新、Indications / Dosing and administration of bicarbonate therapy。対象・除外は第12弾を継承。動脈血pH<7.1かつHCO₃⁻≤6は弱い提案。呼吸性併存を評価。自動半量表示を廃し、担当医の確認と明示選択で英国半量例または重症の経験量（1または2 mEq/kg、固定100 mEqのいずれか）を比較。後者はBE不要。重複不可。7%は国内濃度での算術換算。急速投与は国内添文14.3.3と異なるため採用しない。
- 初回30–60分後、pH≥7.30またはHCO₃⁻≥16で終了を評価。再検値・回数区分は独立入力。再検のpH>7.2またはHCO₃⁻>13で追加例を控えるのは独自制限。腎障害・容量負荷時はKRT評価。持続例150 mEq/L 1 Lを2–4時間は海外記載で英国製剤速度例超過の可能性。自動設定なし。500 mLは濃度比較のみ。
- 架空例60 kg、pH7.09、PaCO₂15、HCO₃⁻4.4、BE−23。1 mEq/kgで60 mEq、固定100 mEqで7%約120.05 mL。7%180 mL＋5%糖液820 mLは149.94 mEq/L。累計は7%20＋8.4%50＋糖液450 mLで520 mL・Na 66.66 mEq。他輸液は対象外。実機、医師・薬剤師による確認待ち。

## 第12C弾（2026-12-31）
- 第12B弾と同じ対象・出典・計算・保留条件。上記UpToDateの成人急性代謝性アシドーシスの適応と投与法を4行の参考表と4段階に整理。pH>7.2の行は個別判断を促す要約。1〜2分の海外急速投与例は国内添文14.3.3と異なり計算に採用しない。予測PaCO₂数値を非表示に変更。例としてHCO₃⁻15、PaCO₂35では引き続き呼吸性障害を警告。

## 第12D弾（2026-12-31）
- 対象、出典、製剤濃度、各表の数値は第12C弾と同一。STEP2の個別補正量・速度判定とSTEP4の再検入力・追加判断を廃止。原液量のみのNa換算は濃度の取り違えに注意し、20 mLなら7% 16.66 mEqと8.4% 20 mEqを並記。合算しない。実投与累計は独立して入力する。医師確認待ち。

## 第12E弾（2026-12-31）
- 適応、根拠、BE不足量式と警告条件は第12D弾と同一。初回量換算表と任意量・累積量の計算を廃止。製剤別Na表、持続液の4組成は数値を維持。実機・医学レビュー待ち。

## 第12F弾（2026-12-31）
- 第12B弾掲載のUpToDate「Dosing and administration of bicarbonate therapy」参照。換気が十分な重症成人での8.4%の初回例（100 mEqまたは1〜2 mEq/kg、1〜2分）と再検（30〜60分）を一段落に統合。国内メイロン7%・8.4%の電子添文14.3.3はともに緩徐な静注を指示。7%への急速投与の外挿はしない。計算例は変更なし。独立した医師・薬剤師の確認待ち。

## LDLコレステロール管理目標（2026-12-31 照合）

- 新規。18〜79歳を自動比較の対象とし、FH疑い・ホモ接合体、家族性III型高脂血症などは個別評価。妊娠・特殊病態の治療判断や処方は対象外。明示した数値未満を達成とし、薬物療法の適否・低下率は評価しない。
- [JAS 2022 図3-1・3-2、表3-2・3-3](https://www.j-athero.org/jp/wp-content/uploads/publications/pdf/GL2022_s/jas_gl2022_3_230210.pdf#page=71) と [成人FH 2025 図12](https://www.j-athero.org/jp/wp-content/uploads/publications/pdf/JAS_FH_GL2025.pdf#page=14)。久山町スコアは40〜79歳。脳梗塞の病型・アテローム所見を区別する。厳格目標の考慮と通常値を併記。
- [ACC/AHA 2026](https://www.jacc.org/doi/10.1016/j.jacc.2025.11.016) の成人一次・二次予防、糖尿病、CKD、重症高LDL-C、冠動脈石灰化の各推奨。[PREVENT原著](https://pubmed.ncbi.nlm.nih.gov/37947085/) のASCVD 10年基本モデル。30〜79歳、未丸めで3・5・10%を区分、原則小数1桁表示。日本への外挿・反復イベントや複数の適用条件は臨床判断が必要。
- [UpToDate 二次予防](https://www.uptodate.com/contents/management-of-low-density-lipoprotein-cholesterol-ldl-c-in-the-secondary-prevention-of-cardiovascular-disease) の目標選択、ACS、CACを参照。軽度CACでも70 mg/dL未満を選好する点が米国指針と異なる。一般一次予防は数値未確認のため原典参照。自動更新なし。
- 架空例。70歳、心筋梗塞歴、糖尿病、LDL-C 65 mg/dLでは日本の厳格目標70未満を達成し、米国の超高リスク55未満は未達。[検算例](https://martingmayer.com/preventr/) の50歳女性、降圧薬使用、SBP 160、TC 200、HDL-C 45、糖尿病、非喫煙、スタチンなし、eGFR 90で10年ASCVD 9.2%。独立した医師の全分岐レビューは未確認。


## ジゴキシン（2026-12-31 照合、医師確認待ち）

新設。成人頻脈性AF、小児・妊娠中の投与設計を除外。腎障害・透析は個別設計。提供参考書「ジゴキシン」p.123と次頁（書名・版未確認）の施設例は静注調製と短期使用の解説。EF単独での第一選択や一律複数A負荷は採用しない。国内注射剤の急速飽和法と施設上限を区別。錠の添文維持量より少ない開始例は心不全指針・英国資料による。K・Mg目安は静注利尿中の施設例。原液0.25 mg/1 mL＋生食50 mLなら公称51 mL、約4.90 μg/mL、20分なら計算上153 mL/h。実液量は院内確認。流量・体重別用量算出なし。

- [PMDA ジゴシン注 2026年3月版 §§2,6–10,13](https://www.pmda.go.jp/PmdaSearch/iyakuDetail/ResultDataSetPDF/431010_2113400A1032_2_05)
- [ジゴシン錠 電子添文 §§6–8](https://www.kegg.jp/medicus-bin/japic_med?japic_code=00048845)
- [JCS 心不全診療 2025 §2.1.10 ジゴキシン](https://j-circ.or.jp/cms/wp-content/uploads/2025/03/JCS2025_Kato.pdf)
- [JCS 薬物血中濃度 2015 ジゴキシン採血時期](https://www.j-circ.or.jp/cms/wp-content/uploads/2020/02/JCS2015_aonuma_d.pdf#page=15)
- [米国AF指針 2023 §7.2 心拍数調節](https://www.guidelinecentral.com/guideline/6955/)
- [米国 Digoxin Injection §§2,12 換算・薬理](https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9b9a4b3c-5f08-475a-a74d-0c7ebba40644)
- [英国 Digoxin SmPC §4.2 希釈・維持量](https://www.medicines.org.uk/emc/product/5462/smpc)
- [Michigan Medicine 2022 利尿中の検査・補正](https://www.ncbi.nlm.nih.gov/books/NBK589894/)
- [AHA 成人二次救命処置 2025 AF・粗動](https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-advanced-life-support/)
- [中毒診療コンセンサス 2023 表1・2](https://pmc.ncbi.nlm.nih.gov/articles/PMC10599802/)

### UpToDate 本文照合（2026-12-31）
- [投与設計・採血と腎機能（2026-09-08）](https://www.uptodate.com/contents/treatment-with-digoxin-initial-dosing-monitoring-and-dose-modification)
- [心不全のないAFの心拍数調節（2025-12-05）](https://www.uptodate.com/contents/atrial-fibrillation-in-adults-rate-control-in-patients-without-heart-failure)
- [心不全合併AFの急性期・維持療法（2026-09-25）](https://www.uptodate.com/contents/atrial-fibrillation-and-heart-failure-management)

Rapid digoxin loading、Maintenance digoxin dosing、血清濃度測定の各節を参照。海外の分割負荷例（6時間間隔）は国内の2～4時間法と併用しない。AF単独の濃度について同記事の維持量節と濃度節で数値に幅があり、一律の目標域は設けず米国AF指針の測定時上限と心不全指針の範囲を区別。腎障害時は採血時刻と定常状態までの日数の両方を考慮。心不全の有無別に安静・運動時の効果と非代償期のβ遮断薬開始・増量回避を照合。

### 腎機能タブと静注・採血の追補（2026-12-31、医師確認前）

- 成人の頻脈性AF。依頼者提供の要約と上記 UpToDate「Treatment with digoxin: Initial dosing, monitoring, and dose modification」（2026-09-08更新）Rapid digoxin loading、Loading dose adjustments / Renal impairment、Patients requiring hemodialysis、Maintenance digoxin dosing / Ventricular rate control の確認内容に基づく。正常腎機能で除脂肪体重10～12 μg/kg、一般的な総量0.75～1.5 mgは到達目標ではない。重度CKDは負荷量も約1/3～1/2以上減量。G5、HD、CAPD、CRRTは他剤優先で、使用する場合の参考値を総負荷量3～5 μg/kg、維持0.0625 mg/48時間とした。G5・透析への重複減量を避け、CRRTは残存腎機能・条件・TDMで個別化。投与量を自動選択しない。透析後の補充不要。実測体重を体液過剰・肥満時に流用しない。
- 分割投与の合計量の算術例（mg）。40/50/60/70 kg × 3 μg/kg → 0.12/0.15/0.18/0.21、× 5 μg/kg → 0.20/0.25/0.30/0.35。投与推奨やアンプル単位への丸めなし。
- 効果発現/最大効果の主表示を米国製剤情報の5～30分/1～4時間からUpToDateの15～30分/1～5時間に変更し、米国値は詳細に保持。米国製剤情報 §12.3 無尿時半減期3.5～5日、透析除去困難。AF維持量節の1.0 ng/mL超回避は同記事の血中濃度節の記載と幅があり、米国AF指針の1.2未満、国内心不全指針の0.5～0.9と区別。個別の有効濃度を判定しない。
- [Chanら 2010](https://pmc.ncbi.nlm.nih.gov/articles/PMC3013530/) は低い透析前Kと死亡の関連に関する観察研究。透析後低Kへの注意は提供要約に基づき、透析後の特定の補正目標は設定しない。[AFと心不全の薬剤選択に関する総説](https://pmc.ncbi.nlm.nih.gov/articles/PMC5490978/)も参照。

### 採血画面の簡素化（2026-12-31）
最終投与時刻の入力・計算を廃止。成人AFで短期の反復投与のみなら、濃度を一定値へ厳密に調整する必要がない旨を明記。上記UpToDateのAF維持量節と[NHS SPS Digoxin monitoring（測定を検討する状況）](https://www.sps.nhs.uk/monitorings/digoxin-monitoring/)を踏まえ、短期でも腎機能悪化・相互作用・累積量等で過量が懸念される場合の測定と中毒疑い時の即時採血を維持。調製後濃度は依頼により画面上から外し、検算は本台帳に保持。用量と採血間隔の数値は変更なし。

### ある施設での短期使用例（2026-12-31）
提供参考書 p.123 と依頼者指定の要約。ジゴシン注0.25 mg/1 mLの2～3 Aは合計0.5～0.75 mg、4 Aは1.0 mg。短期の必要時投与を示す施設例で、2～3 Aの一括投与や全員への反復を推奨するものではない。従来の施設上限と書中上限の併記を、施設の原則1.0 mg/日程度と安定後のβ遮断薬移行の記載に変更。国内添文・UpToDateの用量表は変更なし。医師確認待ち。
