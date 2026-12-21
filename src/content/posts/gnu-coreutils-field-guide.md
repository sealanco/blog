---
title: "The GNU Coreutils Field Guide: Ten Small Tools, One Serious Workbench"
description: "A practical tour of GNU coreutils — stat, wc, sort, uniq, cut, paste, tr, comm, join, shuf, date and numfmt — with tested pipelines you can steal today."
pubDate: 2026-12-09
tags: [gnu, linux, bash]
---

There is a moment in every GNU/Linux user's life when the command line stops being a list of tricks to memorise and becomes a workbench. It usually happens because of a pipeline: three or four tiny programs, connected by `|`, doing in one line what a spreadsheet would take an afternoon to do.

Most of those tiny programs come from **GNU coreutils**, a package that has been part of the GNU project since the late 1980s. It ships the essentials — file handling, text filtering, sorting, dates, checksums — and almost every one of them follows the Unix philosophy: do one thing, read from standard input, write to standard output, and get out of the way.

This is not an exhaustive reference. It is a field guide to the ten coreutils I reach for most often, with examples you can run as-is. (And yes, `find` and `xargs` occasionally sneak in below; they live in `findutils`, not coreutils, but they are old friends.)

## 1. `stat` — see what the filesystem really knows

`ls -l` shows you a file. `stat` shows you its paperwork.

```bash
$ stat -c '%n | %s bytes | mode %a | modified %y' access.log
access.log | 249 bytes | mode 644 | modified 2026-12-21 13:52:54.407811236 +0000
```

The `-c` (or `--format`) flag lets you pick exactly the fields you want. Ownership and permissions across a directory?

```bash
$ stat -c '%a %U:%G %n' *
644 sealanco:sealanco access.log
755 sealanco:sealanco scripts
```

Useful format specifiers include `%n` (name), `%s` (size in bytes), `%a` (permissions in octal), `%U`/`%G` (owner/group), `%y` (human-readable mtime) and `%Y` (mtime as Unix seconds). When a script needs a file's size or timestamp, `stat` is cleaner than parsing `ls`.

## 2. `wc` — count things

`wc` counts lines, words and bytes. With no options it prints all three; with options it becomes a precise little measuring tape.

```bash
$ wc -l -w -c access.log
  7  35 249 access.log

$ printf 'one two three\n' | wc -w
3
```

A file without a trailing newline is not counted as a complete line, which is usually what you want and occasionally a source of confusion. `wc -l` counts newline characters, not "logical lines". If you are counting Markdown files, remember that shell globs only match what exists:

```bash
$ find . -name '*.md' -print0 | xargs -0 wc -l | tail -n 1
  1842 total
```

The `-print0` / `-0` pair is the safe way to pass filenames with spaces or newlines. If filenames are plain, `wc -l ./*.md` is simpler.

## 3. `sort` — put the world in order

`sort` is the quiet workhorse behind half of all shell pipelines. By default it sorts whole lines lexicographically, which is why `10` comes before `2`. Tell it how to compare:

```bash
$ printf 'ada 36\nlinus 56\ngrace 85\n' | sort -k2,2n
ada 36
linus 56
grace 85
```

Key options worth keeping in your fingers:

- `-n` — numeric sort (`2` before `10`).
- `-h` — human-readable numbers (`1.2K` before `900M`).
- `-V` — version sort (`file2` before `file10`).
- `-r` — reverse.
- `-u` — unique output (drops duplicate lines).
- `-t,` — set the field delimiter to a comma.
- `-k3,3nr` — sort numerically and in reverse by field 3 only.
- `-s` — stable sort: lines that compare equal keep their input order.

One subtlety that bites everyone eventually: `sort` respects your locale's collation rules by default. For deterministic, byte-oriented sorting in scripts, set `LC_ALL=C`:

```bash
$ LC_ALL=C sort -t, -k2,2n scores.csv
```

This also matters for `uniq`, `comm` and `join`, as you are about to see.

## 4. `uniq` — find runs, count repeats, drop clones

Here is the single most important thing to know about `uniq`: **it only looks at adjacent lines.** It does not search the whole file. That is why it is almost always preceded by `sort`.

Given this access log:

```text
2026-12-01 GET /posts/emacs 200 1842
2026-12-01 GET /posts/bash 200 2310
2026-12-02 GET /posts/c 404 512
2026-12-02 GET /posts/emacs 200 1904
2026-12-03 GET /posts/python 200 3055
2026-12-03 GET /posts/c 404 498
2026-12-04 GET /posts/emacs 200 2011
```

count requests per path with the classic three-stage pipeline:

```bash
$ cut -d' ' -f3 access.log | sort | uniq -c | sort -nr
      3 /posts/emacs
      2 /posts/c
      1 /posts/python
      1 /posts/bash
```

And responses by status code:

```bash
$ cut -d' ' -f4 access.log | sort | uniq -c
      2 404
      5 200
```

`uniq -d` prints only lines that repeat, `uniq -u` prints only lines that appear once, and `uniq -i` ignores case. `uniq -c` prefixes each run with its count — which you then sort numerically in reverse to get a leaderboard.

## 5. `cut` and `paste` — columns, both directions

`cut` slices columns out of text. Give it a delimiter with `-d` and a field list with `-f`:

```bash
$ cut -d: -f1,7 /etc/passwd | head -n 3
root:/bin/bash
daemon:/usr/sbin/nologin
bin:/usr/sbin/nologin
```

Fields can be a range (`-f2-4`), an open range (`-f3-`), or a comma-separated list. You can also slice by character position with `-c1-12`, which is handy for fixed-width formats.

One limitation: `cut -d` takes a *single* character, and consecutive delimiters produce empty fields. For logs separated by runs of spaces, either squeeze spaces first with `tr -s ' '` or reach for `awk`. Do not fight `cut`; it is a scalpel, not a Swiss army knife.

`paste` is `cut`'s mirror image: it merges files line by line.

```bash
$ cat names.txt
ada
linus
grace

$ cat places.txt
Portugal
Finland
United States

$ paste -d, names.txt places.txt
ada,Portugal
linus,Finland
grace,United States
```

The `-s` flag serialises instead of merging: `paste -sd' ' -` joins all lines from standard input into a single space-separated line. That is the clean way to collapse a list into one line without `tr '\n' ' '` (which leaves a trailing space).

## 6. `tr` — character-level plumbing

`tr` translates, squeezes or deletes characters. It only reads from standard input and writes to standard output, so use redirection or a pipe.

```bash
$ printf 'Grüße\n' | tr '[:lower:]' '[:upper:]'   # ASCII case mapping
GRüßE

$ printf '  hello   world  \n' | tr -s ' '
 hello world

$ tr -d '\r' < windows-file.txt > unix-file.txt
```

Three reliable uses: converting case (`tr '[:lower:]' '[:upper:]'`), squeezing repeated characters (`tr -s ' '` or `tr -s '\n'`), and deleting junk (`tr -d '\r'` for Windows line endings). `tr -d '\n'` removes newlines entirely; `tr '\n' ' '` turns them into spaces.

If you need to replace a *string* rather than individual characters, you want `sed` or your shell's `${var//old/new}` expansion, not `tr`.

## 7. `comm` and `join` — set operations and relational joins

These two are the reason coreutils feels like a tiny database engine. Both require their inputs to be **sorted with the same collation** — use `LC_ALL=C sort` when in doubt.

`comm` compares two sorted files line by line and prints three columns: lines only in the first file, lines only in the second, and lines in both. You almost always suppress the columns you do not want:

```bash
$ printf 'ada\nlinus\nken\n' | LC_ALL=C sort > a.txt
$ printf 'ada\ngrace\nken\n' | LC_ALL=C sort > b.txt

$ comm -12 a.txt b.txt     # in both
ada
ken

$ comm -23 a.txt b.txt     # only in a.txt
linus

$ comm -13 a.txt b.txt     # only in b.txt
grace
```

`join` is the relational join: it combines lines from two sorted files that share a key. By default the key is field 1 and fields are separated by whitespace; `-t:` switches to a colon delimiter.

```bash
$ cat ages.txt
ada:36
linus:56

$ cat locs.txt
ada:Portugal
linus:Finland

$ join -t: ages.txt locs.txt
ada:36:Portugal
linus:56:Finland
```

Picture `comm` as set intersection, difference and symmetric difference, and `join` as SQL's `JOIN ... ON key`. The price of admission is sorted input; the reward is not writing another throwaway script.

## 8. `shuf` — controlled randomness

`shuf` shuffles lines or generates random numbers. Pick a random article to reread, a random winner for a giveaway, or six numbers for a lottery ticket:

```bash
$ shuf -n 3 -e emacs bash gcc python make
bash
emacs
make

$ shuf -i 1-49 -n 6 | sort -n
30
33
36
37
39
41
```

`-n` limits the number of lines, `-e` treats the remaining arguments as the input list, `-i LO-HI` generates a numeric range, and `-r` allows repetition. One warning: `shuf` is not cryptographically secure. For passwords, tokens or anything security-sensitive, use `openssl rand`, `gpg --gen-random` or your language's secure random generator.

## 9. `date` — dates, epochs and log-file names

GNU `date` can format the current time, parse human descriptions, and convert between epoch seconds and calendar dates.

```bash
$ date -u +'%Y-%m-%dT%H:%M:%SZ'
2026-12-21T13:52:55Z

$ date -u -d '2026-01-01 00:00:00' +%s
1767225600

$ date -u -d @1767225600 +'%Y-%m-%d %H:%M:%S UTC'
2026-01-01 00:00:00 UTC

$ date -u -d 'next friday 09:00' +'%A %Y-%m-%d %H:%M'
Friday 2026-12-25 09:00
```

Useful format specifiers: `%F` (`2026-12-21`), `%T` (`13:52:55`), `%s` (epoch seconds), `%Y%m%d-%H%M%S` (sortable timestamps for filenames). Always pass `-u` when you need UTC. The `-d` flag is a GNU extension — it is one of the reasons scripts that work on Linux break on macOS or BSD, where `date` uses `-j -f` instead.

## 10. `numfmt` — numbers that humans can read

`numfmt` converts between raw numbers and human-friendly units. If you have ever squinted at `du -sb` output, this is for you.

```bash
$ numfmt --to=iec-i --suffix=B 1048576
1.0MiB

$ numfmt --from=iec 2G
2147483648

$ du -sb big2.bin big1.bin access.log | sort -nr | numfmt --to=iec-i --suffix=B --field=1
5.0MiB big2.bin
1.5MiB big1.bin
249B access.log
```

`--to=iec-i` uses binary prefixes with an `i` (`KiB`, `MiB`, `GiB`); `--to=iec` drops the `i`; `--to=si` uses powers of 1000 (`kB`, `MB`, `GB`). `--from` parses those strings back into raw numbers, and `--field=1` formats only the first whitespace-separated field. It is a small convenience that makes shell reports much nicer to read.

## Quick-fire: five more worth knowing

- **`sha256sum file`** — cryptographic checksum for downloads and backups. Compare with `sha256sum -c checksums.txt`.
- **`realpath -m ./a/../b/c`** — resolve a path to its canonical absolute form, even if the final component does not exist yet.
- **`timeout 5s long-command`** — run a command with a wall-clock limit. Exit status `124` means it timed out.
- **`seq -w 1 10`** — zero-padded number sequences (`01` … `10`), handy for generating test fixtures.
- **`factor 2026`** — prime factorisation for no practical reason whatsoever: `2026: 2 1013`. Every toolbox needs one toy.

## How to actually learn them

Reach for `--help` first for a reminder of the flags, then `man <tool>` for the details, and `info coreutils` for the manual when you want to understand the design. Almost every coreutil follows the same conventions, so time spent learning one pays off across the whole family.

The real lesson is not memorising ten commands. It is noticing when a task can be decomposed into tiny, single-purpose steps that pass plain text to each other. That instinct — more than any particular flag — is what turns a terminal into a workbench.
