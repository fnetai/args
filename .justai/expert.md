---
tags:
  - args
  - flownet
  - index
  - cli
  - flags

summary: |
  The index for `@fnet/args` (repo `fnetai/args`): turns one JSON Schema 2020-12 schema into
  command-line flags, `--help` / `--help=schema`, and runtime validation on `@fnet/schema`.

queries:
  - "What is the fnetai/args repo?"
  - "Where is the documentation of @fnet/args?"
  - "How does @fnet/args 0.2.0 work?"
  - "@fnet/args"
---

# `@fnet/args`

`@fnet/args` turns one JSON Schema 2020-12 schema into command-line flags, curated `--help`
output (`--help=schema` prints the JSON schema), and runtime validation using `@fnet/schema`.
It builds both ES module and CommonJS outputs on the Bun runtime (`features.cjs: true`).

The documents describe `@fnet/args` 0.2.0.

| Document | Holds |
| --- | --- |
| `expert/reference/args.md` | how flags, booleans, text/digits, numbers, lists, objects, `-h`/`--help`/`--help=schema`, `--version`, `argsParser`, `parserOptions`, uncovered keywords, and single-line errors work in 0.2.0 |
