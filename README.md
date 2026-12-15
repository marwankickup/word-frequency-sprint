# Word Frequency Sprint

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/marwankickup/word-frequency-sprint/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/marwankickup/word-frequency-sprint/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

An entry for the [Fastest Top-10 Word Frequency Sprint in Node](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636) bounty on make.fun: read a text of lowercase a-z words, count how often each word occurs, and write the ten most frequent words with their counts — highest count first, equal counts in ascending lexicographic order, with the tie at 10th place cut by that same order. Least CPU time wins.

## How to run

Requires Node.js 22 or later. No dependencies; pure Node standard library.

```sh
node main.ts
```

This reads the only `*.in` file in `/input` and writes the matching `<id>.out` file to `/output`. To use other directories, set `MAKEFUN_INPUT_DIR` and `MAKEFUN_OUTPUT_DIR`:

```sh
MAKEFUN_INPUT_DIR=/tmp/in MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
```

## How it works

The input is read once and scanned in a single pass. While scanning, each word's first eleven letters are packed into a number (base 27, exact up to 11 letters). A word of at most 11 letters is counted in a custom open-addressing hash table over typed arrays, matched by its exact packed key, so it needs no string allocation at all. A longer word is counted through a Map keyed by the word itself, so equality is always the full word and hash collisions can never merge two different words. The top ten are then picked in one pass over the distinct words, comparing counts first and word order second — packed words compare by their right-padded packed key, which orders exactly like the bytes. Output is deterministic: every run writes the same bytes.
