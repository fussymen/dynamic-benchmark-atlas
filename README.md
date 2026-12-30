# DynamicBenchmark · Release atlas

[Host Atlas and the portal on one origin · 同源托管](HOSTING.md)

[Paper results](portal/research/paper.html?lang=en) · [论文实测](portal/research/paper.html) · [Sources and checks](portal/research/README.md)

[Interactive site](https://fussymen.github.io/dynamic-benchmark-atlas/) · [中文](https://fussymen.github.io/dynamic-benchmark-atlas/?lang=zh) · [English](https://fussymen.github.io/dynamic-benchmark-atlas/?lang=en) · [Aggregate data](summary.json)

**How much of a larger benchmark represents distinct intents?** Explore 36 observed months and compare five question forms on a separate, fixed set. The original portal remains [here](https://fussymen.github.io/dynamic-benchmark/).

[![Monthly input, admission and cluster counts with a fixed evaluation alongside](overview-en.png)](overview-en.svg)

[中文矢量图](overview-zh.svg) · [中文 4K](overview-zh.png) · [English SVG](overview-en.svg) · [English 4K](overview-en.png)

## Read the figures

- **Library** — The last mixed-source snapshot contains 3,600 candidates, 1,120 active items and 803 estimated clusters. The history groups records by published month. Months without observations are skipped. Switching from [June](https://fussymen.github.io/dynamic-benchmark-atlas/?lang=en&month=202406) to [July 2024](https://fussymen.github.io/dynamic-benchmark-atlas/?lang=en&month=202407) adds 2,361 candidates, including 2,338 from external sets. Cluster count increases by 119.
- **Fixed comparison** — The primary v1.0 table reports 123 intents across seven models. The denominator is returned responses per form. Direct has 4/854 flagged responses, while the two news forms have 23/856 and 40/852. The two stress forms are aggregated for comparison only. A paired effect cannot be inferred from the marginal totals. These figures do not change with the month.
- **Provenance** — [Public source revision](https://github.com/fussymen/dynamic-benchmark/tree/8a35825dc687e129b60226381d4611a132fbe6dd), archived 2026-12-16 UTC. Actual evaluation date unavailable. [The builder](tools/build.py) verifies month, active status, category and source totals and extracts only numeric aggregates. Cluster counts come from the upstream `unique_intents` field. No inference or reclustering is performed here.

## External input monitor

Open the [portal input panel](portal/?overview=202604-en&intake=1#/overview) to inspect up to eight consecutive quarter-hours. The [main project workflow](https://github.com/fussymen/dynamic-benchmark/actions/workflows/public-intake.yml) reads the public GDELT source independently of visitors. Both portals verify the same [automatic summary](https://raw.githubusercontent.com/fussymen/dynamic-benchmark/public-intake-v1/latest.json). The portal flags missing or conflicting inputs and timestamps older than 45 minutes. If the shared channel is unavailable, the manually reviewed archive below it and the local browser monitor remain separate. [Source, schema and recovery](https://github.com/fussymen/dynamic-benchmark/blob/main/intake/README.md).

The reviewed quality report retains its original observation time. Deltas require adjacent complete pairs. A missing or unverified slot is distinct from zero. Input counts do not change the historical evaluation.

Data for the monitor and all portal intake receipts comes from [The GDELT Project](https://www.gdeltproject.org/). Please retain this credit and link if sharing the aggregates.

The [full portal preview](portal/?overview=202604-en&intake=1#/overview) also shows selected receipts from an independent scheduled collector. These are static aggregates. Events and GKG count different units and cannot be added or used as intent counts. The portal verifies each file against the selected SHA-256 and schema. The [receipt index](portal/overview/receipts/index.json) can retain earlier, verified batches for recovery. Collection on the receiver continues when the browser closes. There is no direct connection from the public page to that receiver.

The browser polls the [GDELT Project](https://www.gdeltproject.org/data.html) [event manifest](https://data.gdeltproject.org/gdeltv2/lastupdate.txt) every five minutes while open. It retrieves the latest export and at most one preceding export, checks the file size and ZIP integrity, validates the batch clock and counts distinct event IDs within each file. See the [official codebook](https://data.gdeltproject.org/documentation/GDELT-Event_Codebook-V2.0.pdf).

Only aggregate counts, timestamps and a file digest are kept in a browser-local IndexedDB ledger of up to 96 batches. A matching version and digest is a retry. A changed digest under a known version produces an error. The source clock is the HTTP Last-Modified time because the batch label can lead wall time. Source age over 45 minutes is marked stale. Failed reads retain the last successful view. Browsers can throttle background tabs. Clearing site data removes this device's local history.

This is an external input count. No screening, admission, model run or change to the released benchmark is triggered. The monitor does not provide shared server persistence or push notifications. An internet connection and a recent browser with IndexedDB, Web Crypto and raw deflate support are needed for updates. The historical view is self-contained and downloads as SVG or 3840 × 2160 PNG for the selected language and month.

## 本地运行与验证

历史版本按公开记录的发布时间回溯。候选、入库和意图簇采用不同口径。外部事件只统计本浏览器读到的批次，不会自动进入题库。固定评测沿用已有的汇总表，未复跑模型。可用月份选择器、键盘或点击曲线切换版本，再下载图表。源站不可用时仍可查看历史数据。

From this repository root, run a local server with Python 3.10+ in a clean checkout, then visit [localhost](http://127.0.0.1:8766/). Run tests with Node.js 22+.

```sh
python -m http.server 8766 --bind 127.0.0.1
```

```sh
node --test tests/atlas.test.mjs
python tools/build.py ../dynamic-benchmark --check
```

The optional last command requires a local clone of [the source repository](https://github.com/fussymen/dynamic-benchmark) containing the pinned commit. No dependencies or keys are required. The [offline SQLite exercise](https://github.com/fussymen/dynamic-benchmark/pull/1) uses synthetic outcomes and is separate from the charts and GDELT monitor.

This repository hosts an independent static project page. A normal revert of the page update restores a previous version without touching the original portal.
