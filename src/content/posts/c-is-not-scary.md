---
title: "C Is Not Scary: A Field Guide to Memory, Pointers and Not Shooting Yourself in the Foot"
description: "A practical, tested introduction to modern C: a small growable string array, a one-owner rule for memory, the footguns everyone hits, and the compiler flags, sanitizers, Valgrind and GDB that catch them first."
pubDate: 2026-11-08
tags: [c, programming, linux, open-source]
---

C has a reputation as a language for cowboys and masochists: segfaults, buffer overflows, mystery leaks. It is also the language underneath Linux, the GNU tools, SQLite, Git, Python's interpreter and practically every runtime you depend on. Both things are true, and the gap between them is smaller than the folklore suggests.

C is not hard because its syntax is complicated — it is a tiny language. C is demanding because it trusts you with memory. Everything that makes C dangerous is also what makes it honest: when you allocate memory, you decide when it is freed; when you index an array, nobody checks the bounds for you. That honesty is a feature. It is also a responsibility you can learn.

We will build one small, real program together, then look at the tooling that catches the mistakes before your users do.

## The smallest real program

Save this as `hello.c`:

```c
#include <stdio.h>

int main(void)
{
    puts("hello, world");
    return 0;
}
```

Compile it with a modern C standard and all the warnings you can reasonably stomach:

```bash
$ gcc -std=c17 -Wall -Wextra -Wpedantic -O2 hello.c -o hello
$ ./hello
hello, world
```

That command is a small assembly line. The preprocessor pulls in `stdio.h`; the compiler translates C into assembly; the assembler turns that into an object file; the linker connects your `puts` call to the C library and produces the `hello` executable. `-std=c17` picks the language standard, `-Wall -Wextra -Wpedantic` asks the compiler to be honest with you, and `-O2` enables optimisation.

My advice: add `-Werror` on your own projects while learning. Treating every warning as an error feels harsh for a week and then becomes a habit that saves you repeatedly.

## A real program: sort lines from standard input

Reading lines of unknown length, storing an unknown number of them and sorting them exercises almost everything that makes C feel tricky. Here is a complete, tested program — around seventy lines including blank lines.

```c
#define _POSIX_C_SOURCE 200809L
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/types.h>

struct strvec {
    char **items;
    size_t len;
    size_t cap;
};

static void die(const char *msg)
{
    perror(msg);
    exit(EXIT_FAILURE);
}

static void strvec_push(struct strvec *v, char *line)
{
    if (v->len == v->cap) {
        size_t new_cap = v->cap ? v->cap * 2 : 16;
        char **new_items = realloc(v->items, new_cap * sizeof *new_items);
        if (!new_items)
            die("realloc");
        v->items = new_items;
        v->cap = new_cap;
    }
    v->items[v->len++] = line;
}

static void strvec_free(struct strvec *v)
{
    for (size_t i = 0; i < v->len; i++)
        free(v->items[i]);
    free(v->items);
}

static int cmp_str(const void *a, const void *b)
{
    const char *const *sa = a;
    const char *const *sb = b;
    return strcmp(*sa, *sb);
}

int main(void)
{
    struct strvec lines = {0};
    char *line = NULL;
    size_t cap = 0;
    ssize_t nread;

    while ((nread = getline(&line, &cap, stdin)) != -1) {
        if (nread > 0 && line[nread - 1] == '\n')
            line[nread - 1] = '\0';
        char *copy = strdup(line);
        if (!copy)
            die("strdup");
        strvec_push(&lines, copy);
    }
    free(line);

    if (lines.len > 1)
        qsort(lines.items, lines.len, sizeof *lines.items, cmp_str);
    for (size_t i = 0; i < lines.len; i++)
        puts(lines.items[i]);

    strvec_free(&lines);
    return 0;
}
```

Compile and run it:

```bash
$ gcc -std=c17 -Wall -Wextra -Wpedantic -Werror -g \
    -fsanitize=address,undefined lines.c -o lines
$ printf 'zeta\nalpha\nlong line without newline' | ./lines
alpha
long line without newline
zeta
```

`getline` and `strdup` are POSIX functions rather than ISO C, which is why the file starts with `#define _POSIX_C_SOURCE 200809L`. They are available on GNU/Linux and practically every Unix-like system, and they make line reading and string duplication dramatically less error-prone than hand-rolled `fgets` loops and `malloc` + `strcpy`.

## Pointers and ownership in plain English

Forget the asterisk anxiety for a moment. A pointer is just a variable that holds a memory address. `char *copy` holds the address of a block of characters. The `*` in a declaration says "pointer"; the `*` in an expression dereferences it, meaning "the thing at this address". That is the whole syntax.

The hard part is not the syntax. It is **ownership**: who is responsible for freeing each block of memory, and when.

This program uses one simple rule: **the `strvec` owns every string pushed into it.** `strdup` allocates a copy of the line; `strvec_push` takes ownership of that pointer; `strvec_free` walks the array and frees every string, then frees the array itself. There is exactly one place that allocates each string and one place that frees it. You can verify the rule by reading thirty lines of code.

A few related truths worth internalising:

- **An array is not a pointer.** In most expressions an array decays into a pointer to its first element, but `sizeof arr` is the total byte size of the array, while `sizeof ptr` is the size of a pointer (8 bytes on a 64-bit machine). Inside a function that receives `char **items`, `sizeof items` tells you nothing about the original array.
- **`realloc` may move your memory.** Always assign the result to a temporary pointer first. If you write `v->items = realloc(v->items, ...)` and `realloc` fails, you have leaked the old block and lost the only pointer to it. Our `new_items` temporary is not a style preference; it is the difference between a clean exit and a leak.
- **Strings end with `'\0'`.** `strlen("abc")` is 3, but the array needs 4 bytes. Functions like `strcpy`, `strcat` and `sprintf` do not know your buffer's size; functions like `snprintf` do, if you pass it correctly.
- **Free once.** Double frees, use-after-free and freeing a non-heap pointer are undefined behaviour. Setting a pointer to `NULL` after freeing it is cheap insurance against accidental reuse.
- **Growing arrays use amortised doubling.** `strvec_push` doubles capacity when full, so appending *n* items costs O(n) total time, not O(n²). Each item is still copied once when the array moves; the array stores pointers, not the strings themselves, so the strings never move.

## The footguns, and how to disarm them

Every C programmer has a greatest-hits album of bugs. Here are the classics and the habits that keep them off the playlist.

**Uninitialised variables.** A local variable in C contains whatever bytes happened to be on the stack. `struct strvec lines = {0};` zeroes every field. Get in the habit of initialising at declaration; if you cannot, you probably declared it too early.

**Off-by-one errors and buffer overflows.** Valid indices for an array of `n` elements are `0` through `n - 1`. When writing into a buffer of size `n`, reserve one byte for the terminator: `char buf[64]; snprintf(buf, sizeof buf, "%s", text);`. Never use `gets` (it no longer exists in modern C libraries for good reason), and avoid `strcpy`/`strcat` on untrusted input.

**`atoi` and friends.** `atoi("12abc")` returns `12`; `atoi("99999999999999999999")` is undefined behaviour. Use `strtol` or `strtoul`, check `errno` and verify that the end pointer reached the end of the string:

```c
char *end;
errno = 0;
long value = strtol(text, &end, 10);
if (errno != 0 || end == text || *end != '\0') {
    /* not a valid integer */
}
```

**Signed/unsigned confusion.** `size_t` is unsigned. Comparing `int i < v->len` works until `i` goes negative, at which point it becomes a huge unsigned value. Use `size_t` for sizes and indices, and compile with `-Wsign-compare` (part of `-Wextra`).

**Integer overflow.** Signed overflow is undefined behaviour, and an attacker-controlled length can turn `malloc(count * sizeof *ptr)` into a tiny allocation followed by a huge copy. Check before you multiply: `if (count > SIZE_MAX / sizeof *ptr) die("too large");`.

**Ignoring return values.** `malloc`, `realloc`, `fopen`, `write` and most system calls can fail. Check them, and fail loudly with context via `perror` or `strerror(errno)`.

## Your new best friends: sanitizers, Valgrind and GDB

The single biggest upgrade to my C experience was not a language feature. It was running my programs under tools that find mistakes at the moment they happen.

**AddressSanitizer and UndefinedBehaviorSanitizer** are compiler instrumentation passes. Add the flags at compile time and they catch buffer overflows, use-after-free, leaks, signed overflow and more, with a stack trace pointing at the exact line:

```bash
$ gcc -std=c17 -Wall -Wextra -Wpedantic -g \
    -fsanitize=address,undefined lines.c -o lines
$ ./lines < input.txt
```

The runtime overhead is modest enough for development and testing; do not ship binaries built with `-fsanitize=address`, but absolutely run your tests with it. Clang supports the same flags, and `-fsanitize=thread` is there when you start writing multithreaded code.

**Valgrind** is a slower, heavier alternative that does not require recompiling. It is excellent for leak checking and for catching uninitialised reads:

```bash
$ gcc -std=c17 -Wall -Wextra -g lines.c -o lines
$ valgrind --leak-check=full --show-leak-kinds=all --error-exitcode=1 ./lines < input.txt
```

If Valgrind reports `All heap blocks were freed -- no leaks are possible`, you have earned a small moment of peace.

**GDB** is the debugger. Knowing five commands is enough to start: `gdb ./lines` launches it; `run < input.txt` starts the program; `bt` prints a backtrace after a crash; `frame 2` selects a stack frame; `print v->len` inspects a value; `list` shows source; `next` and `step` move line by line; `break strvec_push` stops at a function. Seeing the exact state of memory at the moment of failure beats staring at code every time.

Two more habits worth adopting: compile with `-fanalyzer` (GCC's static analyser) for another pair of eyes at build time, and keep tests small and deterministic. A simple `tests/` directory with shell scripts or a tiny C test harness gives sanitizers something to chew on.

## When C is the right tool — and when it is not

C is a superb choice when you are building an operating system, a kernel module, an embedded program, a language runtime, a database engine, a small command-line utility that must run everywhere, or a library with a stable C ABI. It is also unbeatable as a learning tool: writing a hash table or a parser in C teaches you what your high-level language is doing underneath.

It is usually the wrong choice for web back ends, text processing scripts, quick data analysis or anything where a memory-safety bug could cost someone their afternoon. Python is not "less serious" than C; it is a different tool with a garbage collector and bounds checks. Picking C for a problem that does not need manual memory management is not toughness, it is friction.

The fear around C comes from treating memory as magic. It is not magic. It is a budget: every allocation is a promise, every pointer is an address you can inspect, and every bug can be reproduced under a tool that tells you exactly where it happened. Learn the ownership rule, turn on the warnings, run the sanitizers, and C stops being scary. It becomes what it always was — small, fast, honest, and entirely under your control.
