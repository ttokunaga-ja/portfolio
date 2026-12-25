---
title: "atenaMaker"
subtitle: "Print addresses on Japanese envelopes, directly or as labels"
abstract: "Turn a CSV address book into a PDF of labels, or print directly on envelopes with preprinted postal code boxes. Names and addresses stay on your device."
role: "Product design, frontend development, Japanese typesetting, PDF generation, and deployment"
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

atenaMaker turns an address book into PDFs of mailing and return addresses for Japanese envelopes. Users can print labels on plain paper or print directly on the envelope. For a Kaku 2 envelope, attach the entire A4 sheet without trimming it. For Chou 3 envelopes, two horizontal cuts divide one A4 sheet into three labels.

![Print preview of three Chou 3 labels on one A4 sheet](paper.png)

## Key Features

- Build an address book for individuals, companies and business contacts with postal code lookup in the [CSV editor](https://atena.takumi-tokunaga.com/csv).
- Use the same address book for mailing labels on the front and return labels in the lower left corner on the back.
- Choose from 11 Japanese envelope sizes and A3, A4, A5 or JIS B5 paper.
- Preview vertical or horizontal text on the envelope and on the printed sheet.
- Export envelope-sized PDFs with one postal code digit in each preprinted red box.
- Match the printer with a 180-degree rotation option and position offsets in 0.5 mm steps.

![Vertical address label for a company contact on a Chou 3 envelope](front.png)

![Direct printing settings with each postal code digit inside a red box](direct.png)

## Technical Stack

I built the interface with React, TypeScript and MUI. The app generates a print-ready PDF with pdf-lib and renders that same file with PDF.js. For the envelope preview, it crops the selected label from the sheet and rotates it back to its intended orientation.

## Design Focus

Address books can contain home addresses and other personal details. Postal code lookup, CSV processing and PDF generation all run in the browser, keeping names and addresses on the device.

The app positions the address and the recipient’s name independently. It enlarges short names and adjusts spacing. For longer names, it can move a job title next to the department to keep the name on one line or in one column. In vertical text, room numbers such as 103号室 appear as 一〇三号室.

Printers differ in how they feed envelopes, so users choose the rotation and offsets after a test print. The browser saves only those printer settings. I confirmed direct printing on the front and back of Chou 3 envelopes with an NEC Color MultiWriter 4F150.

## Publishing and Operations

[atenaMaker](https://atena.takumi-tokunaga.com/) runs on Cloudflare Workers. GitHub Actions tests typesetting and browser interactions before deployment and verifies the files served by the live site afterward.
