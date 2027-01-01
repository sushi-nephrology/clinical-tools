# 臨床ツールポータル

[公開ページ](https://sushi-nephrology.github.io/clinical-tools/) から各ツールを選択します。計算・確認の補助用です。患者識別情報を入力せず、実際の判断では院内手順と原典を確認してください。

| アプリ | 主な用途 |
| --- | --- |
| [血液ガス](apps/abg-analyzer.html) | 酸塩基平衡、AG、酸素化 |
| [ACS](apps/acs-checklist.html) | 初期対応、硝酸薬の確認、体重換算 |
| [循環作動薬](apps/gamma-calc.html) | γとmL/hの相互換算 |
| [ステロイド](apps/steroid-cover.html) | HPA軸リスクと補充案 |
| [人工呼吸器](apps/ventilator.html) | 成人のPBW・初期設定例・肺力学・離脱評価 |
| [緊急気管挿管](apps/rsi.html) | 成人RSIの準備・薬剤参考換算・挿管後確認 |
| [挿管後の持続鎮痛・鎮静](apps/sedation.html) | 成人ICUの維持投与、現在量と変更候補の比較、RASS・疼痛評価 |
| [目標TSHナビゲーター](apps/tsh.html) | 成人LT4補充中の基準範囲との比較、妊娠・DTC術後・中枢性の目標確認 |
| [敗血症時の昇圧薬ガイド](apps/vasopressin.html) | 成人ショックの5剤使用状況・灌流評価・調製・流量逆算・変更比較・離脱、ピトレシン禁忌 |
| [大腸ポリープ切除後の次回内視鏡](apps/polyp.html) | 初回全大腸内視鏡後の検査間隔と根拠 |
| [メイロン補正ガイド](apps/meylon.html) | 成人のBEからの不足量、製剤別Na・食塩相当量、持続液組成、再検の目安 |
| [LDLコレステロール管理目標](apps/ldl.html) | 成人の脂質管理目標の比較、久山町スコア、PREVENT-ASCVD 10年リスク |
| [ジゴキシン](apps/digoxin.html) | 成人頻脈性AFの静注・内服、腎機能別用量、透析時の換算と血中濃度測定 |

カルテ用の文章生成・コピー機能は全ツールで使用しません。

## 共同開発

[臨床ツールの共通方針](AGENTS.md#臨床ツールの共通方針) · [初めての編集とPR提出](CONTRIBUTING.md) · [医学的レビュー](MEDICAL_SAFETY.md) · [画面設計](DESIGN_GUIDE.md) · [管理者向けの保護設定](docs/collaboration.md)

保護設定の有効化を確認するまではフォークから変更を提案してください。公開リポジトリに実患者の情報を含めないでください。

## 開発と検証

個別のHTMLはブラウザで直接開けます。ポータルの動作はリポジトリ直下で次を実行し、http://127.0.0.1:8000/ で確認します。キャッシュが残る場合は新しいブラウザプロファイルで確認してください。

    python3 -m http.server 8000 --bind 127.0.0.1

Chrome と Node.js 22 のある環境で以下を実行します。テストはローカルのHTMLと架空データのみを使います。

    npm install --no-save --ignore-scripts playwright@1.56.1
    node --test tests/*.test.cjs

GitHub Actions は codex/ 配下のブランチへの push と main 向けPRでテストします。テスト成功は医学的な承認を意味しません。公開処理とは独立しています。

## アプリの追加

1. apps/ 直下に半角英小文字とハイフンのファイル名で単一HTMLを置きます。下書き・実患者データを置かないでください。
2. title と meta の app-title、app-categories、app-description、app-keywords、app-updated にプレーンテキストで登録情報を記載します。
3. python3 scripts/update_apps.py を実行し、index.html の差分とリンクを確認します。既存カードの説明・版は自動更新されないため、変更時は直接同期します。
4. 臨床根拠・テスト・変更履歴を追加してPRで確認します。対象ファイルが main に入ると既存の公開処理が自動実行されます。

[安全設計](docs/safety-policy.md) · [医学的根拠の管理](docs/medical-references.md) · [変更履歴](CHANGELOG.md)
