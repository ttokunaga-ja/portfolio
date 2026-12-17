---
title: "atenaMaker"
subtitle: "普通紙に印刷して封筒に貼れる宛名ラベル"
abstract: "住所録から宛名と差出人のPDFをブラウザ内で作成できます。角形2号ならA4用紙をそのまま貼れます。長形3号ならA4用紙1枚に3件を印刷し、2回の裁断で切り分けられます。"
updatedAt: "2026-12-17"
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

## 封筒に貼った仕上がりを確認する

住所録のCSVを開き、送り先と封筒の規格を選ぶと、宛名の位置や改行を確認できます。縦書きと横書きに対応し、同じ住所録から裏面の左下に貼る差出人ラベルも作れます。

![長形3号の封筒に貼る法人担当者宛の縦書きラベル](front.png)

## 普通紙を無駄なく使う

封筒11規格とA3・A4・A5・B5に対応しています。ラベルの実寸を保ち、向きを組み合わせて1枚に収まる件数を最大にします。長形3号の宛名なら、A4を横に2回切るだけで3枚に分けられます。

![A4の紙面を3等分する長形3号の印刷プレビュー](paper.png)

## 住所録を端末で管理する

[CSV作成画面](https://atena.takumi-tokunaga.com/csv)では郵便番号から住所を補完できます。郵便番号の検索、住所録の読み込み、PDF生成はすべてブラウザ内で行い、入力した住所や氏名をサーバーに送信しません。
