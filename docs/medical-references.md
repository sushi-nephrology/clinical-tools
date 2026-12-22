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
