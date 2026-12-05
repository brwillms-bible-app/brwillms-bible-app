# Scripture accuracy checker

Compares scripture in this checkout against an independent official Berean
Standard Bible file (https://bereanbible.com/bsb.txt). The app’s own
`src/data/bsb-*.json` files are checked against that copy and are not used
as the reference.

Default official cache: `/workspace/bsb-source/bsb.txt` (override with
`--bsb` or `BSB_SOURCE`). See `/workspace/bsb-source/SOURCE.md` for the
fetch date and SHA-256.

```bash
python3 scripts/scripture-accuracy-check.py --repo . --bsb /workspace/bsb-source/bsb.txt --md report.md
```

`--fail-on-hard` exits 1 when wording, reference, or attribution mismatches
are found. Punctuation/quote-mark-only differences are reported but do not
fail that flag.

`tests/scripture-accuracy.test.ts` runs the checker. It requires the official
BSB cache (or `BSB_SOURCE`) to be present.
