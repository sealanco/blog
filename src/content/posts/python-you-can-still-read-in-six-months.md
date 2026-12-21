---
title: "Python You Can Still Read in Six Months: A Case for Boring, Explicit Code"
description: "Clever Python is easy to write and expensive to maintain. A complete, tested duplicate-file finder that shows the boring habits worth keeping: dataclasses, type hints, pathlib, argparse and small functions."
pubDate: 2026-10-21
tags: [python, programming, open-source]
---

Every language community has a favourite flex. In Python it is the one-liner: the nested comprehension with a walrus operator inside a `lambda` that computes something impressive and takes ninety seconds to decode. It feels great to write. It feels considerably less great to debug at 23:40 on a Tuesday, six months later, when the data has one more edge case than it did when you were feeling clever.

This is not an argument against expressiveness. Python's readability is its killer feature, and readability is not the same as simplicity for its own sake. It is an argument for **boring, explicit code**: code where a reader can see what happens, in what order, and what could go wrong, without running it in their head first.

We will make the case with a small, real, working program: a duplicate-file finder. It is short enough to read in one sitting and touches the parts of Python where "clever" and "clear" usually fight.

## The program: `dupes.py`

Save this as `dupes.py`. It scans one or more files or directories, finds files with identical contents, and prints them grouped by SHA-256 digest. It runs on Python 3.10 or newer.

```python
#!/usr/bin/env python3
"""Find duplicate files under one or more directories."""
from __future__ import annotations

import argparse
import hashlib
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable, Sequence

CHUNK_SIZE = 1024 * 1024  # 1 MiB


@dataclass(frozen=True)
class DuplicateGroup:
    digest: str
    paths: tuple[Path, ...]
    size: int


def iter_files(roots: Iterable[Path]) -> Iterable[Path]:
    for root in roots:
        if root.is_file():
            yield root
        elif root.is_dir():
            yield from (p for p in root.rglob("*") if p.is_file() and not p.is_symlink())
        else:
            raise FileNotFoundError(root)


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        while chunk := handle.read(CHUNK_SIZE):
            digest.update(chunk)
    return digest.hexdigest()


def find_duplicates(roots: Sequence[Path]) -> list[DuplicateGroup]:
    by_size: dict[int, list[Path]] = defaultdict(list)
    for path in iter_files(roots):
        try:
            by_size[path.stat().st_size].append(path)
        except OSError as exc:
            print(f"skipping {path}: {exc}")

    groups: list[DuplicateGroup] = []
    for size, candidates in by_size.items():
        if len(candidates) < 2:
            continue
        by_digest: dict[str, list[Path]] = defaultdict(list)
        for path in candidates:
            try:
                by_digest[sha256(path)].append(path)
            except OSError as exc:
                print(f"skipping {path}: {exc}")
        for digest, paths in by_digest.items():
            if len(paths) > 1:
                groups.append(DuplicateGroup(digest, tuple(sorted(paths)), size))

    return sorted(groups, key=lambda group: (-group.size, str(group.paths[0])))


def format_size(num_bytes: int) -> str:
    size = float(num_bytes)
    for unit in ("B", "KiB", "MiB", "GiB"):
        if size < 1024 or unit == "GiB":
            return f"{size:.0f} {unit}" if unit == "B" else f"{size:.1f} {unit}"
        size /= 1024
    raise AssertionError("unreachable")


def parse_args(argv: Sequence[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("roots", nargs="+", type=Path, help="files or directories to scan")
    return parser.parse_args(argv)


def main(argv: Sequence[str] | None = None) -> int:
    args = parse_args(argv)
    try:
        groups = find_duplicates(args.roots)
    except FileNotFoundError as exc:
        raise SystemExit(f"error: no such path: {exc}") from None

    if not groups:
        print("No duplicate files found.")
        return 0

    for group in groups:
        print(f"\n{format_size(group.size)}  sha256:{group.digest[:12]}")
        for path in group.paths:
            print(f"  {path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

A quick run on a small tree shows the shape of the output:

```text
$ python3 dupes.py sample
13 B  sha256:f953bbd204bb
  sample/a.txt
  sample/docs/b.txt
```

Nothing in this file is exotic. That is the point. Let us walk through the decisions that make it easy to live with.

## Boring choice 1: small functions with obvious names

The program has five functions, and each one can be described in a single sentence without using the word "and":

- `iter_files` yields the files under the given roots.
- `sha256` returns the hex digest of one file.
- `find_duplicates` groups files with identical contents.
- `format_size` turns a byte count into something readable.
- `main` parses arguments, calls the others and prints the result.

When a function needs the word "and" to describe it, that is usually a sign it is doing two jobs. Splitting it is not about line-count purity; it is about testing and debugging. When the output looks wrong, you can check each sentence in isolation. Does `iter_files` yield the files you expect? Does `sha256` match `sha256sum`? Is the grouping correct?

Notice also that `find_duplicates` does not print anything. It returns data. Printing is `main`'s job. That separation is what makes the function pleasant to test and reuse.

## Boring choice 2: types as signposts, not ceremony

Type hints in Python do not change runtime behaviour. What they do is let a reader — and your editor — see the shape of the data without tracing every call. `roots: Sequence[Path]` says "anything indexable and iterable of `Path` objects". `-> list[DuplicateGroup]` says exactly what comes back. `DuplicateGroup` is a frozen dataclass, so it is immutable, comparable, and has a useful `repr` for free.

```python
@dataclass(frozen=True)
class DuplicateGroup:
    digest: str
    paths: tuple[Path, ...]
    size: int
```

Three fields, no boilerplate, no custom `__init__`. A `tuple[Path, ...]` rather than a `list[Path]` inside a frozen dataclass is a deliberate choice: the group is a value, and values should not change under your feet. If someone needs a mutable list, they can build one.

I prefer built-in generics (`list[Path]`, `dict[str, list[Path]]`) over the older `typing.List` spellings; they read better and work at runtime since Python 3.9. I do not annotate every local variable. I annotate function signatures and non-obvious containers, which is where the reader actually needs the help. If you want a machine to check the hints, run `mypy` or `pyright` in CI; both are happy with this file.

## Boring choice 3: `pathlib` instead of string paths

The program never concatenates paths with `+` and never imports `os.path`. Everything is a `Path` object:

- `root.rglob("*")` walks a directory tree recursively.
- `path.is_file()` and `path.is_symlink()` read like English.
- `path.open("rb")` opens the file in binary mode and returns a context manager.
- `path.stat().st_size` gives the size in bytes.
- Printing a `Path` prints a normal path string, so the f-strings stay clean.

`pathlib` removes a whole class of platform bugs around separators and makes the code shorter at the same time. The one place I still drop down to strings is when sorting paths with `sorted(paths)`: `Path` objects are orderable, so even that works without fuss.

## Boring choice 4: explicit error handling

Filesystem code is full of things that can go wrong: permissions, broken symlinks, files that vanish between listing and reading. The program handles this with two small, deliberate decisions.

First, `iter_files` raises `FileNotFoundError` immediately when a root does not exist. That is a programming error in the invocation, not something to skip silently, and `main` catches it and turns it into a friendly message with a non-zero exit through `raise SystemExit(...) from None`.

Second, per-file `OSError`s while stating or hashing are caught, reported with the offending path, and skipped. A single unreadable file in a backup directory should not abort a scan of ten thousand others. Catching `OSError` — not bare `except:` — makes the intent explicit: we know exactly what we are tolerating.

```python
try:
    by_size[path.stat().st_size].append(path)
except OSError as exc:
    print(f"skipping {path}: {exc}")
```

A bare `except:` would swallow `KeyboardInterrupt` and typos in variable names, both of which should crash loudly. Being specific is the difference between resilience and hiding bugs.

## Boring choice 5: hash only when it matters

The algorithm is deliberately simple:

1. Group files by size. A file with a unique size cannot have a duplicate.
2. Within each group of two or more files with the same size, compute the SHA-256 digest.
3. Files with the same size and the same digest form a duplicate group.

Step one is the kind of optimisation that is also a simplification: most files never need to be read at all. Step two reads in fixed 1 MiB chunks, so a 5 GiB video does not need 5 GiB of RAM. The walrus operator in

```python
while chunk := handle.read(CHUNK_SIZE):
    digest.update(chunk)
```

is one of the few places where a slightly newer Python feature genuinely earns its keep: it keeps the read and the test in one expression without repeating the call. If your team finds it opaque, the three-line variant with `chunk = handle.read(...)` before the loop is perfectly fine. Boring is allowed to mean older.

One honest caveat: this compares file contents, not metadata. Two identical copies with different permissions are still duplicates; an empty file in ten places is also ten identical files. That is the correct definition for "same contents". If you need a different one, change the sentence before you change the code.

## Boring choice 6: a test that fits on a napkin

The return value of `find_duplicates` is just data, so testing it does not require mocking the filesystem or capturing stdout. With `pytest` installed (`python -m pip install pytest`), this test runs in milliseconds:

```python
from pathlib import Path
from dupes import find_duplicates


def test_finds_duplicates(tmp_path: Path) -> None:
    (tmp_path / "a.txt").write_text("same")
    (tmp_path / "b.txt").write_text("same")
    (tmp_path / "c.txt").write_text("different")

    groups = find_duplicates([tmp_path])

    assert len(groups) == 1
    assert groups[0].paths == (tmp_path / "a.txt", tmp_path / "b.txt")
```

The built-in `tmp_path` fixture gives each test a fresh directory, so tests do not interfere with each other or with your real files. Run `pytest -q` and you are done. No test framework cleverness, no fixtures hidden in a `conftest.py` three directories away — just inputs, a call, and assertions.

## What I deliberately left out

Just as telling as what is in the program is what is not:

- **No nested comprehensions.** The one generator expression (`p for p in root.rglob("*") if ...`) is a single filter. If it needed two more conditions, it would become a loop.
- **No global mutable state.** `CHUNK_SIZE` is a constant. Everything else is passed in or returned.
- **No custom class hierarchies.** A frozen dataclass does the job. There is no `AbstractFileScannerFactory`.
- **No manual `open`/`close`.** The `with` statement guarantees the file is closed even if reading raises.
- **No `sys.exit` scattered through the logic.** `main` returns an integer and the `if __name__ == "__main__":` block converts it into a process exit code. That guard also means `import dupes` from a test does not run the CLI.
- **No premature async.** SHA-256 hashing is CPU work with blocking I/O; `asyncio` would add complexity without making a local scan faster. If you later want concurrency, `concurrent.futures.ThreadPoolExecutor` is a small, isolated change around the hashing step.

None of this is a ban on advanced features. Metaclasses, descriptors, decorators and async generators are the right tool for some jobs. The skill is noticing when a job does not need them.

## A short checklist for code future-you can read

Before you call a Python module finished, ask:

- Can each function be described in one sentence without "and"?
- Are the names of things specific enough that you do not need a comment to explain them?
- Do functions return data, with I/O and printing pushed to the edges?
- Are errors caught specifically, and do failures include the path, value or key that caused them?
- Are resources opened with `with`?
- Does importing the module do nothing except define things?
- Is there at least one test that runs in under a second?

Code that passes these questions is not simplistic. It is considerate — of your colleagues, of the next maintainer, and of the version of yourself who will open the file six months from now with no memory of writing it. Write for that person. They will be grateful.
