---
title: "Emacs From Zero: A Sane init.el for People Who Value Their Weekends"
description: "A calm, dependency-free way to start with GNU Emacs: one readable init.el, built-in modes worth enabling, Org mode basics, and the keys that get you home."
pubDate: 2026-12-18
tags: [emacs, linux, open-source, programming]
featured: true
---

Emacs has a reputation problem. Mention that you use it and someone will assume you spend your evenings rebinding keys instead of writing code. There is a grain of truth in the joke — Emacs *can* absorb unlimited tinkering — but it does not have to. A useful, comfortable Emacs is about forty lines of configuration and one afternoon of curiosity.

This is the setup I wish someone had handed me: no third-party packages, no framework, nothing to reinstall when you move to a new machine. Just built-in Emacs, a small `init.el` you can read in two minutes, and the handful of habits that make it stick.

Everything below was tested on **GNU Emacs 30.1** on GNU/Linux. If you are on Emacs 28 or 29, almost all of it works too; the only line to check is `which-key-mode`, which ships with Emacs 30 but lives in ELPA on older releases.

## The three rules

Before the code, the philosophy. It fits in three bullets:

1. **Start from stock Emacs.** Learn what is already there before you install anything. Emacs 30 is enormous out of the box.
2. **Configure what annoys you, not what impresses strangers.** If a setting does not solve a problem you actually had this week, it can wait.
3. **Keep `init.el` in version control.** Your configuration is code. Give it comments, keep it small, and you will never fear breaking it.

Emacs itself encourages rule three. The variable `user-init-file` tells you which file Emacs actually loaded (`C-h v user-init-file`), and since Emacs 27 the default location follows the XDG convention:

```text
~/.config/emacs/init.el
```

Older tutorials still say `~/.emacs` or `~/.emacs.d/init.el`. Those work, but on a modern Linux box `~/.config/emacs/init.el` is the tidiest place.

## A small init.el you can actually read

Create the directory if it does not exist, drop this file in, and restart Emacs. Every line has a job.

```elisp
;;; init.el --- A sane starting point -*- lexical-binding: t; -*-

;; 1. Quiet, predictable defaults.
(setq create-lockfiles nil
      make-backup-files nil
      auto-save-default nil
      inhibit-startup-screen t
      ring-bell-function 'ignore
      use-short-answers t
      sentence-end-double-space nil
      fill-column 80)

(setq-default tab-width 4
              indent-tabs-mode nil)

;; 2. Grown-up editing defaults.
(delete-selection-mode 1)       ; typing replaces the selection
(electric-pair-mode 1)          ; close parens, brackets and quotes
(show-paren-mode 1)             ; highlight the matching paren
(global-auto-revert-mode 1)     ; reload files changed on disk
(save-place-mode 1)             ; reopen files where I left off
(savehist-mode 1)               ; remember minibuffer history
(recentf-mode 1)                ; track recently opened files
(global-display-line-numbers-mode 1)
(column-number-mode 1)
(fido-vertical-mode 1)          ; vertical, type-to-filter completion
(which-key-mode 1)              ; show available keys after a prefix

;; 3. A theme that is kind to my eyes after sunset.
(load-theme 'modus-vivendi t)

;; 4. Text conventions.
(set-language-environment "UTF-8")
(global-set-key (kbd "C-x C-b") #'ibuffer)

;; 5. Org: notes and agenda without leaving the editor.
(setq org-directory "~/org"
      org-default-notes-file (expand-file-name "inbox.org" org-directory)
      org-agenda-files (list org-directory)
      org-capture-templates
      '(("t" "Todo" entry (file+headline org-default-notes-file "Tasks")
         "* TODO %?\n  %a")))
(global-set-key (kbd "C-c a") #'org-agenda)
(global-set-key (kbd "C-c c") #'org-capture)
```

That is the whole file. No `package-initialize` gymnastics, no use-package declarations, no compilation step. Emacs reads it in milliseconds.

## What each block buys you

The first block removes the small friction points that make stock Emacs feel like it was designed in 1985 for someone else's workflow. Lock files and backup files are useful in theory and noisy in a Git repository; `create-lockfiles nil` and `make-backup-files nil` keep your working tree clean. `inhibit-startup-screen t` skips the splash page. `ring-bell-function 'ignore` spares your nerves. `use-short-answers t` lets you type `y` and `n` instead of `yes` and `no`.

The second block switches on modes that most people end up enabling anyway. Two are worth calling out for newcomers:

- **`fido-vertical-mode`** changes Emacs' completion UI from a stuttering horizontal buffer into a vertical list you can filter by typing. It uses only built-ins and makes commands like `M-x` and `C-x C-f` feel modern immediately.
- **`which-key-mode`** waits a moment after a prefix key and shows you what can follow. Forget whether splitting a window is `C-x 2` or `C-x 3`? Press `C-x` and look.

The third block gives you the **Modus Vivendi** theme, which has shipped with Emacs since version 28. It is carefully designed for contrast and long sessions — no retina-searing whites, no muddy grays — and it makes the built-in Org, Dired and Magit faces look coherent.

Block four sets UTF-8 as the language environment, which is what you want on a modern system, and rebinds `C-x C-b` to `ibuffer`, a much better buffer list than the default. Try it with a few files open: you get a sortable table where `n` moves to the next line, `m` marks buffers, and `D` kills the ones you no longer need.

## Org mode in five minutes

Org mode is the part of Emacs that turns "I use an editor" into "I keep my life in here." You do not need to learn it all. You only need two commands and one file.

With the config above, `C-c c` opens a capture buffer for a new TODO. Type something like `Renew the domain`, press `C-c C-c`, and Emacs writes it to `~/org/inbox.org` under a `Tasks` heading, with a link back to where you were. `C-c a` opens the agenda: press `a` for the day's view, `t` for all TODO entries, or `w` for the week. Press `q` inside the agenda to close it.

Org files are plain text. A minimal one might look like this:

```org
#+TITLE: Inbox
#+STARTUP: overview

* Tasks
** TODO Write the next blog post
DEADLINE: <2026-12-24 Thu>
** DONE Read the GNU Coreutils manual
CLOSED: [2026-12-19 Sat 18:40]
```

Because it is plain text, it works with Git, `grep`, `rsync` and any backup tool you already trust. Because it is inside Emacs, it also gives you agendas, deadlines, clocking and export. That is the Emacs pattern in miniature: simple files underneath, superpowers on top.

## Keys worth memorising first

Do not try to learn all of Emacs at once. Learn these, and let which-key teach you the rest by accident.

| Key | What it does |
| --- | --- |
| `C-x C-f` | Find file — open an existing file or create a new one |
| `C-x C-s` | Save the current buffer |
| `C-x C-c` | Quit Emacs (it will offer to save unsaved buffers) |
| `C-g` | Cancel the current command, minibuffer prompt or selection |
| `M-x` | Run any command by name; completion works here |
| `C-h k` | Describe what a key sequence does — press it, then press the keys |
| `C-h v` | Describe a variable, including its current value and where it is set |
| `C-x b` | Switch to another buffer |
| `C-x C-b` | Open `ibuffer` (our rebind) |
| `C-s` | Search forward incrementally; press again for the next match |
| `M-%` | Query replace, with prompts for each match |
| `C-x 2` / `C-x 3` | Split the window below / to the right |
| `C-x 1` | Keep only the current window; `C-x 0` closes this one |
| `C-c a` / `C-c c` | Org agenda / Org capture (from the config above) |

If you only remember one thing, remember **`C-h`**. Emacs documents itself better than almost any other program ever written. `C-h k` followed by any key combination explains the command bound to it. `C-h v` explains a variable. `C-h f` explains a function. Every help buffer has a link to the relevant manual section. You are never more than two keystrokes from the answer.

> **A note on the Meta key.** `M-x` means hold Meta and press `x`. On most keyboards Meta is Alt. If `M-x` is awkward, press `Esc`, release it, then press `x` — same thing.

## When you are ready for packages

Stay on the built-in setup for a week or two. When you notice a repeated annoyance, that is the signal to install a package for it. A few additions are worth their weight for almost everyone:

- **Vertico** makes minibuffer completion behave like a modern fuzzy picker. It replaces the built-in `fido-vertical-mode`, so use one or the other, not both.
- **Magit** is the best Git interface ever made, full stop. If you use Git, you will wonder how you lived without it.
- **Consult** adds powerful search and preview commands that sit on top of the completion system. Its `consult-ripgrep` command needs the `rg` binary from [ripgrep](https://github.com/BurntSushi/ripgrep) installed.

The modern way to manage those is the built-in `use-package` macro, which has shipped with Emacs since 29. Put this at the top of `init.el`:

```elisp
(require 'package)
(add-to-list 'package-archives '("melpa" . "https://melpa.org/packages/") t)
(package-initialize)
(unless package-archive-contents
  (package-refresh-contents))

(require 'use-package)
(setq use-package-always-ensure t)
```

Then each package gets a small, self-contained declaration:

```elisp
(use-package vertico
  :init (vertico-mode 1))

(use-package consult
  :bind (("C-x b"   . consult-buffer)
         ("M-g g"   . consult-goto-line)
         ("M-s r"   . consult-ripgrep)))

(use-package magit
  :bind ("C-x g" . magit-status))
```

`use-package` expands into ordinary Emacs Lisp, so when something goes wrong you can ask Emacs to explain it: put point on the form and run `M-x pp-macroexpand-last-sexp`, or use `C-h f` on the package's command. No magic, no hidden layer.

> **Rule of thumb.** Add one package at a time, use it for a few days, and write a comment in `init.el` saying *why* it is there. If you cannot remember why it is there a year from now, remove it.

## Where to go next

Once the basics feel natural, follow your curiosity:

- **Dired** (`C-x d`) for file management without leaving Emacs.
- **TRAMP** for editing files on a remote server as if they were local: `C-x C-f /ssh:user@host:/etc/hosts`.
- **Org export** (`C-c C-e`) to turn notes into HTML, PDF or Markdown.
- **Emacs Lisp** with `M-x ielm`, an interactive REPL that lives inside Emacs. Change a variable, evaluate it, watch your editor change immediately.

The secret nobody tells you about Emacs is that you do not graduate to some final, perfect configuration. You just keep noticing small things, fixing them, and suddenly ten years have passed and your editor fits your hands like an old pair of boots. Start small. Keep it readable. Enjoy the weekends.
