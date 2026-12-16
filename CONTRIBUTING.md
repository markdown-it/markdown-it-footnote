# Contributing

## Before opening an issue

For footnote parsing bugs, reduce the input to a minimal example and try it in
the [markdown-it demo](https://markdown-it.github.io/) with `CommonMark strict`
disabled. Include a permalink and explain how the result differs from what you
expected. For other bugs, provide a minimal runnable reproduction.

This plugin follows [Pandoc’s footnote syntax](https://pandoc.org/MANUAL.html#footnotes).
Designing new Markdown syntax is outside the scope of this project.

## Before opening a pull request

Open an issue and agree on the scope before starting work. Pull requests without
prior discussion may be closed.

An open issue is neither an assignment nor a specification. Issues describe
symptoms, while the actual fix often lies elsewhere and affects cases the report
does not mention. A change that implements the issue literally, without
understanding why the surrounding code is written the way it is, will be closed.

We do not accept unsolicited cleanup or other trivial mechanical changes.

AI tools may assist, but the submitter must remain the author of the change.
You must understand its context, verify the result, and be able to explain the
decisions made.
