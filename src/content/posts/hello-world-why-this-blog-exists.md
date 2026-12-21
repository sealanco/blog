---
title: "Hello, World: Why This Blog Exists"
description: "Every blog begins with a hello world. Here is why this one exists, who writes it, what you will find on it, and why the words are free to share."
pubDate: 2026-08-29
tags: [programming, open-source, linux]
---

Every programmer's first program is a greeting. You type two or three lines, press run, and a machine that was silent a moment ago answers you. `Hello, world.` It is a small thing, but it is the moment the computer stops being a mystery and becomes a tool you can talk to.

Consider this the first line of a longer conversation.

My name is **Sérgio A. A. Coutinho**. I am Portuguese, 45 years old, and a GNU/Linux user. I write software, I read manuals for pleasure, and I have spent enough years around free software to know that the most interesting things are usually one layer below the surface: the shell pipeline that does exactly what you need, the Emacs keybinding you did not know existed, the three lines of C that explain a bug you have been chasing all afternoon.

## Why another blog?

The web does not lack technical writing. It lacks *careful* technical writing — posts written for a person rather than for a search engine, with enough depth to be useful and enough honesty to admit what the author has not figured out yet.

I am writing this blog for three reasons.

**To learn by writing.** There is no better test of whether you understand something than trying to explain it to someone who is smart, curious and short on patience. If a sentence sounds impressive but means nothing, writing forces you to notice.

**To keep a public notebook.** A lot of what I know lives in scattered notes, shell history and half-finished drafts. Publishing turns those notes into something I can link to, revise and share. If a post helps one person avoid an afternoon of frustration, it has paid for itself.

**To show how things fit together.** The tools I love are not separate hobbies. Emacs is written in C and Lisp; Bash glues the GNU tools together; Python is a friendly interface to the same Unix ideas; open source is the social arrangement that makes all of it possible. I want this blog to live at the junction of those things.

## What you will find here

The subjects are the ones I keep returning to:

- **Linux and GNU** — the kernel, the coreutils, the desktop, the small utilities that quietly run the world. I write about all of it: from `sort | uniq -c` to using a decade-old laptop as a daily machine.
- **Emacs** — not as a lifestyle brand, but as the most malleable tool in my digital life. Expect configuration you can read and keys worth learning.
- **Bash** — the art of writing shell scripts that are short, strict and still readable six months later.
- **C** — pointers, memory and the pleasure of knowing exactly what your program is doing. The language is smaller than its reputation.
- **Python** — practical, typed, readable Python for people who value clarity more than cleverness.
- **Open source** — licenses, maintainers, contribution and the unglamorous work of keeping a commons alive.
- **Programming craft** — the habits that apply whatever language you use: naming, testing, debugging, communication.

The posts are longer than a quick tip and shorter than a book. I try to make each one useful on its own, with real examples that I have run on my own machine. When I write about a command or a snippet, I check that it works. When I recommend a tool, it is because I use it.

## How this site is built

In the spirit of the subject matter, this site is simple on purpose. It is a static site generated with Astro, written in plain Markdown and deployed as static files. There is no database, no server-side runtime to patch and no tracking script. Fonts are served from this domain. Search runs entirely in your browser against a small JSON index. That is the whole stack.

The source is public on [GitHub](https://github.com/sealanco/blog). If you spot a typo, a bug or a better way to explain something, open an issue or send a patch. We are all maintaining this commons together.

## Free as in sharing

Everything I write here is licensed under [Creative Commons BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). You can quote it, translate it, remix it and republish it, including commercially, as long as you credit the author and share the result under the same license. Code snippets are under the MIT license, because a snippet you cannot paste into your project is not much use.

No paywall, no cookie banner, no newsletter pop-up that follows you down the page. If you want to follow along, use the [RSS feed](../../rss.xml) — it is the only subscription mechanism this site has, and it works in any feed reader without asking for your email address.

## What happens next

There is no editorial calendar. I will publish when I have something I believe is worth your time: tested, opinionated, and honest about the trade-offs. Some posts will be practical field guides; some will be essays about how software gets made and maintained. The first few are already here, and the [writing archive](../../writing/) has them all.

If you are reading this on the day it goes live, thank you for being early. If you are reading it years later, thank you for digging through the archive. Either way, the terminal is open, the cursor is blinking, and there is plenty more to come.

Hello, world. Let's get to work.
