---
title: "atenaMaker"
subtitle: "封筒の宛名をラベルでも直接印刷でも作れるWebアプリ"
abstract: "住所録のCSVから、封筒に貼る宛名と差出人のラベルをPDFにします。郵便番号枠つきの封筒への直接印刷にも対応し、住所録は端末の外に送信しません。"
role: "設計・フロントエンド実装・和文組版・PDF生成・デプロイ"
period: "2026"
updatedAt: "2026-12-26"
sortOrder: 6
featured: true
tags:
  - React
  - TypeScript
  - MUI
  - PDF
  - Cloudflare Workers
demoUrl: "https://atena.takumi-tokunaga.com/"
links:
  demo:
    label: "宛名PDFを作る"
    url: "https://atena.takumi-tokunaga.com/"
  github:
    label: "GitHub"
    url: "https://github.com/ttokunaga-ja/atenaMaker"
  article:
    label: "使い方（Zenn）"
    url: "https://zenn.dev/t_tokunaga/articles/2026-12-17-envelope-address-labels"
---

## 概要

atenaMakerは、住所録から封筒の宛名と差出人のPDFを作るWebアプリです。普通紙に印刷して貼る方法と、封筒に直接印刷する方法から選べます。ラベルにする場合も、専用のラベル用紙は不要です。角形2号の宛名はA4用紙を切らずにそのまま貼れます。長形3号なら、A4用紙を横に2回切ると3件分のラベルになります。

![A4用紙に長形3号の宛名を3件並べた印刷プレビュー](paper.png)

## 主な機能

- [CSV作成画面](https://atena.takumi-tokunaga.com/csv)で郵便番号から住所を補完し、個人・法人・法人担当者の住所録を作成
- 同じ住所録から、表面の宛名と裏面左下の差出人を切り替えて出力
- 11種類の封筒とA3・A4・A5・B5の普通紙に対応
- 縦書き・横書きの仕上がりを、封筒に貼った状態と印刷用紙の両方でプレビュー
- 封筒と同じ大きさのPDFを出力し、赤い郵便番号枠に数字を1字ずつ配置
- プリンターに合わせて、180度回転と0.5 mm刻みの位置補正を設定

![長形3号の封筒に貼った法人担当者宛の縦書きラベル](front.png)

![封筒に直接印刷する設定。郵便番号が赤い枠の中に1字ずつ入っている](direct.png)

## 技術構成

画面はReact、TypeScript、MUIで構築しました。印刷用のPDFをpdf-libで生成し、そのPDFをPDF.jsで描画しています。封筒のプレビューには、印刷用紙から該当するラベルを切り出し、貼り付ける向きに戻して表示します。

## 設計で重視したこと

住所録には氏名や自宅の住所が含まれます。郵便番号の検索からCSVの読み込み、PDFの生成までをブラウザ内で処理し、入力した個人情報をサーバーに送らずに使えるようにしました。

宛名の読みやすさを保つため、住所の書き出しと氏名の位置を別々に決めています。短い氏名は文字を大きくして字間を広げ、長い氏名は役職を部署名の後ろに移すなどして、できるだけ一行・一列に収めます。縦書きでは「103号室」を「一〇三号室」と印字します。

直接印刷では、封筒を入れる向きがプリンターによって異なります。回転と位置の補正は利用者が試し刷りを見て決め、その設定だけをブラウザに保存します。長形3号の表と裏は、NEC Color MultiWriter 4F150で実際に印刷して確認しました。

## 公開・運用

[atenaMaker](https://atena.takumi-tokunaga.com/)をCloudflare Workersで公開しています。GitHub Actionsで組版とブラウザ操作をテストし、デプロイ後に本番サイトの配信内容を確認しています。
