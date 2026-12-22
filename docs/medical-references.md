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
