---
title: "記事を増やすとデプロイできない。Markdown の正規 URL を Workers で返すまで"
publishedAt: "2026-12-18"
abstract: "このサイトで静的ヘッダールールが102件になったとき、どの処理を Worker に移し、何を静的配信に残したかを、確認用コマンドとともに紹介します。"
---

このサイトには同じ記事を HTML と Markdown で読むための URL があります。検索結果で優先したい URL は記事ごとに違います。サイト内で書いた記事はその HTML 版、Zenn から転載した記事は Zenn の原文です。

## 95 件の本文と 7 件の共通ルール

Workers Static Assets へ移したとき、ビルドで生成した _headers には Markdown 用のルールが 95 件、その他が 7 件ありました。合計 102 件。ローカルの dry run は成功しましたが、デプロイ時に静的ルールの上限 100 件を超えました。

一律に拡張子を外して正規 URL を決めると、転載記事までこのサイトが原文になってしまいます。数件を手で減らしても、記事が増えるたびに同じ作業が必要です。

## ビルド時に決めること、リクエスト時に決めること

[実装差分](https://github.com/ttokunaga-ja/portfolio/commit/7dea3ec)では、記事のメタデータが揃うビルド時に Markdown のパスと正規 URL の対応表を作りました。共通の配信設定は静的ファイルに残しています。

Worker は配信結果と対応表を照合します。登録されたパスで取得が成功したときと 304 のときに正規 URL を Link に入れ、Markdown の応答には X-Robots-Tag で noindex を指定します。これで、存在しないファイルに記事の正規 URL を付けずに済みます。

## 公開後に照合する

このページの Markdown 版を例に、応答ヘッダーを表示します。

```sh
curl -sS -D - -o /dev/null \
  https://takumi-tokunaga.com/blog/2026-12-18-markdown-headers.md
```

確認するのはステータス、Content-Type、Link、X-Robots-Tag の四つです。200 でも text/html なら、代替の HTML が返っている可能性があります。Link の宛先はこの記事の末尾がスラッシュの HTML 版です。転載記事でも試すと、同じ形式の応答で宛先だけが Zenn に変わります。
