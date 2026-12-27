4.2.0 / 2026-12-27
------------------

- This release relies on recent fixes in `markdown-it`. Please upgrade to
  the latest 15.x or 14.x release.
- [Security] Fix quadratic processing time when collecting footnotes at the
  end of a document.
- [Security] Prevent quadratic scanning of unclosed footnote references.
- [Security] Avoid repeated scans when parsing nested inline footnotes.
- Reject tabs, `[` and `^` in footnote labels to match Pandoc.
- Preserve the content of nested inline footnotes and give each its own number.


4.1.0 / 2026-12-17
------------------

- Render attributes from `footnote_ref`, `footnote_open` and `footnote_anchor`
  tokens, #61.
- Fix lost or misplaced content around nested footnote definitions, #68.


4.0.0 / 2023-12-06
------------------

- Rewrite to ESM.
- Remove `dist/` from repo (build on package publish).


3.0.3 / 2021-05-20
------------------

- Fix crash on nested footnotes, #42.


3.0.2 / 2019-07-09
------------------

- Fix URLs in inline footnotes, #33.


3.0.1 / 2016-08-05
------------------

- Fix anchor links in duplicate footnotes, #13.


3.0.0 / 2016-06-28
------------------

- Add `env.docId` support to guarantee unique ancors for differenet docements.
- Add overridable helpers: `md.renderer.rules.footnote_anchor_name`
  & `md.renderer.rules.footnote_caption` to simplify templating.
- Fixed anchor symbol display on iOS, #11.


2.0.0 / 2015-10-05
------------------

- Markdown-it 5.0.0 support. Use 1.x version for 4.x.


1.0.0 / 2015-03-12
------------------

- Markdown-it 4.0.0 support. Use previous version for 2.x-3.x.


0.1.0 / 2015-01-04
------------------

- First release.
