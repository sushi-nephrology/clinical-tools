# 管理者の初期設定

対象は sushi-nephrology/clinical-tools の main。ファイルのマージだけではGitHubの保護は有効になりません。設定を確認するまで書き込み権限は付与せず、フォーク経由で受け付けます。

## 有効化の順序

1. 管理者が第7弾PRの差分と browser の成功を確認して承認後にマージします。CODEOWNERSは提出先ブランチのファイルが使われます。公開ワークフローの変更を含む場合はマージで公開処理も始まります。
2. [Rulesets](https://github.com/sushi-nephrology/clinical-tools/settings/rules) を開いて既存の競合や重複を確認します。下記JSONを各ファイルの Download raw file で保存し、New ruleset → Import a ruleset から一つずつ読み込みます。対象が main のみ、Enforcement が Active であることを確認して作成します。読み込み時に例外やチェックの実行元が反映されなければ、以下の内容を画面で設定してください。
   - [01-main-checks.json](rulesets/01-main-checks.json) は例外なし。削除・強制プッシュ禁止、最新mainへの追従と GitHub Actions の browser 成功が必須。設定できない場合は最近のテスト実行を確認します。
   - [02-main-review.json](rulesets/02-main-review.json) はPR必須、承認1名以上、コードオーナー承認、新しい変更で古い承認を破棄、未解決スレッドの解消が必須。例外は所有者 @sushi-nephrology のみ、PR経由のみ。所有者自身が作成したPRは自己承認できないため、本人が内容と公開可否を確認後に限りこの例外を使用します。テストの例外は設けていません。
3. [Environments](https://github.com/sushi-nephrology/clinical-tools/settings/environments) の github-pages で Deployment branches and tags を Selected branches and tags にし、Branch の main のみ許可します。タグや他ブランチの許可がないことを確認します。[Pages](https://github.com/sushi-nephrology/clinical-tools/settings/pages) の公開元は GitHub Actions を維持します。
4. [Actions](https://github.com/sushi-nephrology/clinical-tools/settings/actions) で既定権限を読み取りにし、ActionsによるPRの作成・承認を許可しない設定を確認します。フォークPRは実行前に差分を確認します。
5. [適用ルール](https://github.com/sushi-nephrology/clinical-tools/rules) と使い捨ての文書PRで確認します。mainへ直接書き込む実験は行いません。browserが必須となり、共同編集者のPRで所有者の承認待ちになること、追加変更で承認が失効することを確認します。試験PRはマージせず閉じます。

## 招待と公開の境界

[Collaborators](https://github.com/sushi-nephrology/clinical-tools/settings/access) から本人のユーザー名を照合して個別に招待します。権限は定期的に見直します。設定変更やワークフロー編集を含む共同作業では、信頼できる相手にのみ書き込み権限を付与します。

コードオーナー承認後、条件を満たせば共同編集者もマージ可能です。承認を公開許可として扱い、管理者自身がマージします。マージ操作自体を所有者に限定したい場合は書き込み権限を与えず、フォークとPRで運用してください。緊急時もテストと承認を経て取り消しPRを作成します。

- [GitHubのルールセット管理](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/managing-rulesets-for-a-repository)
- [CODEOWNERS](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners)
