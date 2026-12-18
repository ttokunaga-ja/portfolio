---
title: "宛名作成画面がオフラインで開けない。キャッシュに残った転送を調べる"
publishedAt: "2026-12-18"
abstract: "atenaMaker の CSV 画面を再読み込みすると、HTML がキャッシュにあるのに失敗する。保存された Response の見分け方と修正後の確認手順を紹介します。"
---

[atenaMaker の CSV 画面](https://atena.takumi-tokunaga.com/csv)を開き、通信を切って再読み込みする。ローカルのプレビューで通ったこの操作が、Workers Static Assets と同じ配信環境では失敗しました。住所を入力する前の空の画面で再現できます。

## 200 が返っても確認したい二つの値

配信先では /index.html が / に転送されます。Service Worker がインストール時に転送をたどると、保存した応答のステータスは 200 でも redirected は true です。転送を許さないナビゲーションにその応答を返すと、ブラウザは読み込みを拒否します。

開発者ツールのコンソールで、保存先と応答の最終 URL を比べます。次のコードはキャッシュを読み取るだけです。

```js
for (const path of ["/", "/index.html"]) {
  const hit = await caches.match(path);
  console.log(path, hit?.status, hit?.url, hit?.redirected);
}
```

両方とも undefined なら、まず Service Worker のインストール完了とキャッシュの中身を確認します。/index.html だけに応答があり、末尾が true なら、キャッシュを作るときの取得先を調べます。

## 取得先とビルド時のファイル名を分ける

[修正差分](https://github.com/ttokunaga-ja/atenaMaker/commit/83d4504)では取得先を / に揃えました。一方、更新判定のためにビルド時に読むファイルは dist/index.html です。さらに Service Worker 自身の変更もキャッシュのバージョンに反映させ、画面が同じでも古い取得方法が残らないようにしました。

## 再確認の手順

1. オンラインで開き、更新した Service Worker がページを制御していることを確認します。以前のタブが残っていたら閉じて開き直します。
2. 上のコードで / が 200、redirected が false になることを確認します。
3. 開発者ツールでオフラインにして /csv を再読み込みします。CSV の読み込み操作が表示されるところまで確認します。
4. [印刷ガイド](https://atena.takumi-tokunaga.com/guide)でも繰り返します。どちらでも同じ初期 HTML から、それぞれの画面が開けば成功です。

オフラインで開けるのはアプリ本体です。編集中の宛名を残す場合は、再読み込みの前に CSV を保存してください。
