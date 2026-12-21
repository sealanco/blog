---
title: "Bash Beyond the One-Liner: set -euo pipefail and Other Habits of Effective Shell Scripts"
description: "How to write Bash that survives contact with real filenames, real arguments and future-you: strict mode, quoting, arrays, getopts, traps and a complete tested backup script."
pubDate: 2026-11-24
tags: [bash, linux, programming]
---

Bash gets a bad reputation, and honestly, it has earned some of it. The language is full of sharp edges: word splitting, globbing, exit codes that vanish, variables that quietly expand to nothing. But the alternative — rewriting every twenty-line glue script in Python or Go — is not always better. When the job is moving files, calling other programs and gluing stdin to stdout, Bash is the native language of the system.

The trick is to stop writing one-liners that grew too big for their quotes and start writing **small programs with habits**. This post is a collection of the habits I use in every script that is expected to survive more than a week.

## Start with a template

Every script I write begins like this:

```bash
#!/usr/bin/env bash
set -Eeuo pipefail

readonly PROG="${0##*/}"
readonly SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"

usage() {
  printf 'Usage: %s [-h] SOURCE...\n' "$PROG"
}

die() {
  printf '%s: %s\n' "$PROG" "$*" >&2
  exit 1
}

main() {
  (( $# > 0 )) || { usage >&2; exit 2; }
  printf 'Processing %d item(s) from %s\n' "$#" "$SCRIPT_DIR"
}

main "$@"
```

Let us take the pieces seriously, because each one exists for a reason.

- **`#!/usr/bin/env bash`** finds Bash on `PATH`, which works on GNU/Linux, macOS and BSD without hard-coding `/bin/bash`. If you need a specific version's features, use `#!/bin/bash` or `#!/usr/bin/env -S bash` — but know why.
- **`set -Eeuo pipefail`** is "strict mode" (more on it below).
- **`readonly PROG`** gives you a consistent prefix for error messages. You will thank yourself when three scripts call each other.
- **`SCRIPT_DIR`** resolves the directory containing the script itself, following symlinks as `cd -P` does. Once you have this, you can find configuration files and helper scripts relative to it instead of depending on the caller's current directory.
- **`usage` and `die`** keep the actual logic from drowning in error handling. `die` writes to standard error, prefixes the script name, and exits non-zero.
- **`main "$@"`** puts the whole program in one place and passes the original arguments through unchanged.

For scripts longer than a screen, `main` is not ceremony: it keeps variables local to functions, makes early exits clean, and gives readers an obvious place to start.

## What strict mode actually does

`set -euo pipefail` is three settings in one line, and each has a distinct job.

- **`-e` (errexit):** exit immediately when a command fails. Simple, useful, and misunderstood. Bash does **not** exit when the failing command is part of a condition (`if`, `while`, `until`), part of an `&&` or `||` list except the final command, or in a pipeline except the last command (unless `pipefail` applies).
- **`-u` (nounset):** treat an unset variable as an error instead of silently expanding it to an empty string. This catches typos like `"$BAKUP_DIR"` immediately. Use `${1:-}` when an argument is genuinely optional.
- **`-o pipefail`:** a pipeline's exit status is the status of the last command that failed, not just the last command in the pipeline. Without it, `curl ... | tar ...` can fail while Bash reports success.
- **`-E` (errtrace):** an `ERR` trap is inherited by shell functions, command substitutions and subshells.

Two practical consequences follow. First, strict mode is a safety net, not a substitute for thinking: if a command is *allowed* to fail, say so explicitly with `if ! cmd; then ...; fi` or `cmd || true`. Second, `-e` can surprise you inside functions and subshells, so test failure paths deliberately. Use `bash -x script.sh` when you need to see exactly what ran.

> **Rule of thumb.** If you find yourself writing `set +e` around a block, that block probably wants an explicit `if` instead.

## Quote early, quote often

Almost every "Bash ate my filename" story starts with an unquoted expansion. A filename can contain spaces, tabs, newlines, asterisks or leading dashes. Double quotes stop word splitting and globbing:

```bash
# Fragile: breaks on "my notes.txt" and on a file literally named "*.txt"
for file in $files; do
  cp $file $backup_dir
done

# Better: let the shell expand the glob, and quote every expansion
for file in ./*.txt; do
  [[ -e "$file" ]] || continue
  cp -- "$file" "$backup_dir/"
done
```

The `[[ -e "$file" ]] || continue` guard handles the case where the glob matches nothing and stays literal. The `--` tells `cp` that no more options follow, so a file named `-rf` is treated as a filename rather than an option. That is not paranoia; that is manners.

For lists of things, use arrays. They preserve boundaries, unlike a space-separated string:

```bash
inputs=("$HOME/My Documents" "$HOME/Photos 2026")
for path in "${inputs[@]}"; do
  printf 'Found: %s\n' "$path"
done
```

For files with arbitrary names, let tools speak NUL-delimited and use `mapfile`:

```bash
mapfile -d '' -t markdown_files < <(find . -type f -name '*.md' -print0 | sort -z)
```

And when reading a file line by line, the canonical loop is:

```bash
while IFS= read -r line || [[ -n "$line" ]]; do
  printf 'line: %s\n' "$line"
done < notes.txt
```

`IFS=` stops `read` from trimming leading and trailing whitespace, `-r` stops backslash interpretation, and the `|| [[ -n "$line" ]]` handles a final line without a trailing newline. It is ugly the first time you see it; it is second nature by the third.

## Arguments without pain

The old `$1`, `$2`, `shift` dance gets unreadable quickly. `getopts` is built into Bash, follows the POSIX conventions everyone already knows (`-k 3`, combined flags like `-vk3`), and handles missing option arguments with the leading-colon syntax.

```bash
keep=5

while getopts ':k:h' opt; do
  case "$opt" in
    k) [[ "$OPTARG" =~ ^[1-9][0-9]*$ ]] || die "-k needs a positive integer"; keep="$OPTARG" ;;
    h) usage; exit 0 ;;
    :) die "option -$OPTARG requires an argument" ;;
    \?) die "unknown option -$OPTARG (try -h)" ;;
  esac
done
shift $((OPTIND - 1))
```

A few details that make this pleasant to use:

- The leading `:` in `':k:h'` puts `getopts` in silent mode. Unknown options arrive as `?` and missing arguments as `:`, so you can print your own error messages instead of `getopts`' default noise.
- `OPTARG` holds the option's argument; `OPTIND` is the index of the first non-option argument, so `shift $((OPTIND - 1))` leaves your positional arguments in `$1`, `$2`, and so on.
- Validate immediately and fail with a helpful message. `[[ "$OPTARG" =~ ^[1-9][0-9]*$ ]]` is a clear way to insist on a positive integer.
- Always provide `-h`. Your future self, reading `backup.sh` six months from now, is the main audience.

For long options (`--keep=5`) `getopts` is not enough; hand-rolling a `while (($#)); do case "$1" in ...` loop is fine, but keep it simple and document it. Do not pull in a framework for a hundred-line script.

## Put it together: a backup rotator

Here is a complete, tested script that ties the habits together. It archives the files or directories you pass into `~/backups`, then keeps only the newest *N* archives.

```bash
#!/usr/bin/env bash
set -Eeuo pipefail

readonly PROG="${0##*/}"
BACKUP_DIR="${BACKUP_DIR:-$HOME/backups}"
keep=5

usage() {
  cat <<HELP
Usage: $PROG [-k KEEP] SOURCE...
  Archive SOURCE... into $BACKUP_DIR and keep the newest KEEP archives.
  -k KEEP  positive integer (default: 5)
  -h       show this help
HELP
}

die() { printf '%s: %s\n' "$PROG" "$*" >&2; exit 1; }

while getopts ':k:h' opt; do
  case "$opt" in
    k) [[ "$OPTARG" =~ ^[1-9][0-9]*$ ]] || die "-k needs a positive integer"; keep="$OPTARG" ;;
    h) usage; exit 0 ;;
    :) die "option -$OPTARG requires an argument" ;;
    \?) die "unknown option -$OPTARG (try -h)" ;;
  esac
done
shift $((OPTIND - 1))
(( $# > 0 )) || { usage >&2; exit 2; }

for src in "$@"; do
  [[ -e "$src" ]] || die "no such file or directory: $src"
done

mkdir -p -- "$BACKUP_DIR"
stamp="$(date +%Y%m%d-%H%M%S)"
archive="$BACKUP_DIR/backup-$stamp.tar.gz"

tar -czf "$archive" -- "$@"

# Newest first; everything after the first $keep entries gets removed.
while IFS= read -r old; do
  rm -f -- "$old"
done < <(
  find "$BACKUP_DIR" -maxdepth 1 -type f -name 'backup-*.tar.gz' -printf '%T@ %p\n' \
    | sort -nr \
    | awk -v k="$keep" 'NR > k { sub(/^[^ ]+ /, ""); print }'
)

printf 'Created %s\n' "$archive"
```

Try it with a couple of throwaway files and `-k 2`. You will see the archive appear, and after the third run the oldest one disappears. The rotation pipeline deserves a closer look:

1. `find ... -printf '%T@ %p\n'` prints each archive's modification time in epoch seconds followed by its path. GNU `find` supports `-printf`; this script targets GNU/Linux.
2. `sort -nr` puts the newest archives first.
3. `awk -v k="$keep" 'NR > k { sub(/^[^ ]+ /, ""); print }'` drops the leading timestamp and prints every line after the first `$keep` — the ones to delete.
4. `while IFS= read -r old; do ... done < <( ... )` reads those paths one by one. Process substitution (`< <(...)`) instead of a pipe keeps the loop in the current shell, and quoting handles spaces in `$BACKUP_DIR`.

With strict mode, if `tar` fails, the script stops before the pruning step runs — which is exactly the safe ordering. If a source path is missing, the loop catches it before we create anything.

## Traps, temp files and cleaning up

The moment a script creates temporary files, it needs a cleanup plan. `mktemp` creates a unique file or directory safely; `trap ... EXIT` runs your cleanup whether the script succeeds, fails or is interrupted by `Ctrl-C`:

```bash
scratch="$(mktemp -d)"
cleanup() {
  rm -rf -- "$scratch"
}
trap cleanup EXIT

# From here on, $scratch is removed when the script exits for any reason.
cp -- "$1" "$scratch/input"
```

For error reporting, an `ERR` trap in the strict-mode template gives you the line number and the command that failed:

```bash
trap 'printf "%s: line %s failed: %s\n" "$PROG" "$LINENO" "$BASH_COMMAND" >&2' ERR
```

Do not try to use `trap` to recover and continue after unexpected errors. Let the script fail loudly, clean up, and exit non-zero. Callers depend on that.

## Five habits that prevent most bugs

1. **Declare and assign separately.** `local out="$(some_command)"` hides `some_command`'s exit status, because `local` itself succeeds. Write `local out; out="$(some_command)"` and strict mode can do its job.
2. **Prefer `[[ ]]` over `[ ]`.** It handles empty strings safely, supports `=~` regex matching and `&&`/`||` inside, and does not perform word splitting on its operands.
3. **Use `printf`, not `echo`, for data.** `echo` has flags, backslash quirks and portability differences. `printf '%s\n' "$value"` prints exactly what you give it.
4. **Remember that pipelines run in subshells.** A variable set inside `... | while read ...; do count=$((count + 1)); done` is lost when the loop ends (unless `lastpipe` is enabled). Use process substitution or `mapfile` when the result must survive.
5. **Run ShellCheck.** It is a static analyser for shell scripts, available in every distro's repositories, and it catches quoting bugs, useless `cat`s, misused `$@` and dozens of other traps before your users do.

Bash is at its best when it is small, explicit and boring. The scripts that last are not the cleverest ones; they are the ones where every failure produces a clear message, every path with a space still works, and reading them six months later feels like reading a checklist rather than solving a riddle.
