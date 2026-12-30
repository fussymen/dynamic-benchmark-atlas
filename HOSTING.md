# Serve Atlas alongside DynamicBenchmark

The default Pages site and its portal keep their existing paths and sources. A paired deployment can additionally use the [main repository's hosting kit](https://github.com/fussymen/dynamic-benchmark/tree/main/hosting). Use a revision of that kit which supports `gdelt-ledger-window/1`. Check out both reviewed commits on the build machine. The main tree supplies the stylesheet, Plotly and public bundle under `/dynamic-benchmark/`. The standalone overview remains at `/dynamic-benchmark-atlas/` and the six-page portal at `/dynamic-benchmark-atlas/portal/`.

```sh
cd ../main
DB_PORTAL_SOURCE="$PWD/data/static_bundle.json" DB_PUBLIC_SUMMARY="$PWD/statistics_report/examples/public-v1.json" \
  node --test ../atlas/tests/*.test.mjs
python3 -B hosting/build.py . ../atlas ../release
```

Follow the main hosting guide for deployment, digest checks and rollback. Use matching copies of `automatic.mjs`, `automatic-view.mjs` and `portal.mjs`. Only the generated HTML entries opt in. A URL cannot set a source. Deploy the entire reviewed release together. Never serve either checkout directly.

In this edition the server projects bounded public counts from an existing receiver. The standalone table shows available Events rows in the same verified window used by the two portals. The link below its status opens the matching language and both tables, with timestamps, incomplete intervals, conflicts, digest and download. The data are external inputs. They never create questions, change scores or replace human-selected history. A visitor can request a fresh read of the same local summary. No visitor initiates a source collection. Unavailable and older views remain labelled.

Verify the standalone language switch, month control, SVG and 4K download, then follow the receipt link and compare the automatic JSON digest with the main portal. Check the research, experiment and paper routes in each language. Use a secure origin for the browser's digest verification. Keep Pages as a separate fallback until a public HTTPS origin and an approved read-only mirroring plan exist. No credential, new scheduler or publication change is required by this patch.
