[![make.fun](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636) [![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/muhammadaldy198/tally-sprint-7452/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard) [![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/muhammadaldy198/tally-sprint-7452/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

# tally-sprint

A top-ten word counter built for make.fun:
https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636

Run it with `node main.ts`. It reads the one file under `/input`, counts
every word in it, and writes the ten commonest into `/output` as
`word count` rows. Bigger counts come first; equal counts sort byte by
byte, a shorter prefix ahead of the word it begins. Only Node's own
library is loaded.

## How it stays fast

The score is whole-process CPU with an empty entry subtracted, so startup
and compile time count as much as the counting loop.

- The program hides inside one template literal handed to `new Function`,
  so type stripping walks a single token instead of the whole source.
- Counting, table growth, long-word ends, and top-ten selection are
  separate functions. Only the hot counting loop is warmed and compiled
  with Maglev, and only when the input is big enough to repay it; small
  inputs skip the warmup entirely. TurboFan stays off.
- Words up to three letters never touch a hash table: they pack five
  bits per letter into a flat array index.
- Words up to twelve letters pack into two integers, six letters each,
  so matching a repeat costs two integer compares and builds no strings.
  The hash mix is inlined in the probe path.
- Longer words find their end with native search, then key on the packed
  head, the length, and three sampled bytes. Hits still compare every
  byte, so crafted hash collisions can never merge two different words.
- Selection rejects tied candidates on their first byte before paying
  for a full byte-by-byte compare.
- A sentinel space past the end of the buffer removes end checks from
  the scan loops, and the process exits without teardown work.

## Checking it

`node test.js` feeds 71 synthetic inputs through the program: ties,
prefix ordering, the word constructor, mixed whitespace, long words
sharing a prefix, counts beyond 65535, an empty file, and 60 seeded
fuzz texts whose words run to 80 letters. Every output is compared with
a plain Map-based oracle, and the script prints ALL PASS only when all
71 agree.
