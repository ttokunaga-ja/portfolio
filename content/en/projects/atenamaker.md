---
title: "atenaMaker"
subtitle: "Print address labels for Japanese envelopes on plain paper"
abstract: "Turn a CSV address book into a PDF in your browser. An A4 sheet fits a Kaku 2 envelope without trimming. For Chou 3 envelopes, two cuts divide one A4 sheet into three labels."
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
    label: "Create labels (Japanese)"
    url: "https://atena.takumi-tokunaga.com/"
  github:
    label: "GitHub"
    url: "https://github.com/ttokunaga-ja/atenaMaker"
  article:
    label: "Guide (Japanese, Zenn)"
    url: "https://zenn.dev/t_tokunaga/articles/2026-12-17-envelope-address-labels"
---

## Preview the envelope

Open a CSV file, choose the recipients and select an envelope size. Check line breaks and placement in vertical or horizontal Japanese text. The same address book can also supply return labels for the lower left corner of the back of an envelope.

![Vertical address label for a company contact on a Chou 3 envelope](front.png)

## Fit more labels on each sheet

The app supports 11 envelope sizes and A3, A4, A5 and JIS B5 paper. It rotates individual labels to fit as many as possible at their actual size. Two horizontal cuts separate three Chou 3 labels on one sheet of A4 paper.

![Print preview of three Chou 3 labels on one A4 sheet](paper.png)

## Keep address data on your device

The [CSV editor](https://atena.takumi-tokunaga.com/csv) can fill in Japanese addresses from postal codes. Postal code lookup, CSV processing and PDF generation run in the browser. Names and addresses stay on your device.
