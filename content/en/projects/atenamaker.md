---
title: "atenaMaker"
subtitle: "Plain-paper address labels for Japanese envelopes"
abstract: "Turn a CSV address book into a PDF of mailing and return labels. One A4 sheet fits three Chou 3 labels. Names and addresses stay on your device."
role: "Product design, frontend development, Japanese typesetting, PDF generation, and deployment"
period: "2026"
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

## Overview

atenaMaker prints address labels for Japanese envelopes on plain paper. For a Kaku 2 envelope, attach the entire A4 sheet without trimming it. For Chou 3 envelopes, two horizontal cuts divide one A4 sheet into three labels.

![Print preview of three Chou 3 labels on one A4 sheet](paper.png)

## Key Features

- Build an address book for individuals, companies and business contacts with postal code lookup in the [CSV editor](https://atena.takumi-tokunaga.com/csv).
- Use the same address book for mailing labels on the front and return labels in the lower left corner on the back.
- Choose from 11 Japanese envelope sizes and A3, A4, A5 or JIS B5 paper.
- Preview vertical or horizontal text on the envelope and on the printed sheet.

![Vertical address label for a company contact on a Chou 3 envelope](front.png)

## Technical Stack

I built the interface with React, TypeScript and MUI. The app generates a print-ready PDF with pdf-lib and renders that same file with PDF.js. For the envelope preview, it crops the selected label from the sheet and rotates it back to its intended orientation.

## Design Focus

Address books can contain home addresses and other personal details. Postal code lookup, CSV processing and PDF generation all run in the browser, keeping names and addresses on the device.

The app positions the address and the recipient’s name independently. It enlarges short names and adjusts spacing. For longer names, it can move a job title next to the department to keep the name on one line or in one column. In vertical text, room numbers such as 103号室 appear as 一〇三号室.

## Publishing and Operations

[atenaMaker](https://atena.takumi-tokunaga.com/) runs on Cloudflare Workers. GitHub Actions tests typesetting and browser interactions before deployment and verifies the files served by the live site afterward.
