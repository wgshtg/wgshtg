[English](https://github.com/wgshtg) · [繁體中文](./README.zh-TW.md) · **日本語**

# こんにちは、Ting です 👋

**シニアソフトウェアエンジニア**

業務アプリケーション開発 · ソフトウェアアーキテクチャ · ID・アクセス管理 · クラウドと DevOps

> ソフトウェアで、暮らしをもっと自由に、もっと楽しく。

.NET と React を使って、サブスクリプション管理や業務フローの自動化を支えるアプリケーションを開発しています。チームが安心してリリースできるよう、共通ライブラリの開発やリリース前のチェックの自動化にも取り組んでいます。

## 開発経験

- **業務アプリケーション** — サブスクリプションの更新やオプションの追加購入に対応しました。見積書の下書きにアクセス制御を導入し、企業情報を顧客関係管理（CRM）システムと同期できるようにしました。
- **認証とマルチテナント対応** — ユーザーが所属組織を切り替えたり、多要素認証を設定したりできるようにしました。ログイン時には組織ごとのパスワードポリシーを適用しています。
- **システムの刷新** — バックエンドを ASP.NET Core に、フロントエンドを AngularJS から React に移行しました。絞り込み結果を複数の画面で再利用し、重複するリクエストを減らしました。
- **ワークフローとシステム連携** — ワークフローのバージョンや実行ログを確認するツールを開発し、自動処理に Excel ファイルの取り込みを追加しました。承認処理が中断しても、データを二重に登録せずに再試行できるようにしました。
- **クラウドと開発ツール** — 静的ファイルを Azure に配置し、セキュリティスキャンに合格した Docker イメージをそのままデプロイするよう GitLab を設定しました。認証用の開発キット（SDK）を拡張し、.NET Framework と新しい .NET の両方に対応させ、それぞれの自動テストを整備しました。
- **オープンソースへの貢献**
  - **MageBridgeCore** — Magento と連携する Joomla のストアで、[商品のダウンロードと検索候補の表示](https://github.com/akunzai/MageBridgeCore/pull/294)を復旧しました。ダウンロード時に[元のファイル名](https://github.com/akunzai/MageBridgeCore/pull/292)を保持し、Magento へのリクエストに[タイムアウト設定](https://github.com/akunzai/MageBridgeCore/pull/309)が反映されない不具合も修正しました。
  - **Mattermost** — [画面上のメッセージ](https://github.com/mattermost/mattermost/commit/fece6ede01252557bc91f0d3e4bcc708d644aedf)と[コマンドのエラーメッセージ](https://github.com/mattermost/mattermost/commit/71b658c6564ec60241a0fd481934b15b30285415)を繁体字中国語に翻訳しました。

## 主な技術

**プログラミング言語**\
`C#` `TypeScript` `JavaScript` `Java` `PHP`

**バックエンド**\
`.NET` `ABP Framework` `ASP.NET Core` `EF Core` `Spring`

**フロントエンド**\
`React` `Vite` `Bootstrap`

**ID・アクセス管理**\
`OAuth` `多要素認証` `ロールベースのアクセス制御`

**クラウドとインフラ**\
`Azure` `AWS` `Linux` `Docker`

**DevOps とテスト**\
`Git` `GitHub` `GitLab CI/CD` `Playwright`

**オブザーバビリティ**\
`Prometheus` `Grafana` `Alertmanager`

**データベース**\
`MariaDB` `MySQL` `SQLite` `Cosmos DB`

**コンテンツ管理と EC**\
`Magento` `Joomla`

## 最近関心のあるテーマ

- マルチテナントアプリケーションでのデータ分離
- インフラの自動化、GitOps、サービスの信頼性
- オブザーバビリティと DevOps の実践
- AI を活用したソフトウェア開発

## 主なリポジトリ

- [cms-docker-compose-template](https://github.com/wgshtg/cms-docker-compose-template) — MariaDB と Traefik を使った Joomla のローカル開発環境です。
- [programming-notes](https://github.com/wgshtg/programming-notes) — データベース、フレームワーク、開発ツールに関するメモです。
- [coding-style](https://github.com/wgshtg/coding-style) — .NET Web API のコントローラーとアクションメソッドの命名規則をまとめています。

## GitHub での活動

[コントリビューション履歴](https://github.com/wgshtg#js-contribution-activity) · [公開リポジトリ](https://github.com/wgshtg?tab=repositories)
