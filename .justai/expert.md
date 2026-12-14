---
tags:
  - args
  - flownet
  - index
  - cli
  - flags

summary: |
  The index for `@fnet/args` (repo `fnetai/args`): the node every Flownet command line program
  reads its flags with, against the project's input schema. It names the reference.

queries:
  - "What is the fnetai/args repo?"
  - "Where is the documentation of @fnet/args?"
  - "Which node reads the flags of a Flownet program?"
  - "@fnet/args"
---

# `@fnet/args`

The node a Flownet program reads its command line with: `yargs-parser`, told by the project's
input schema (`input:`) which flags are booleans and which are text; then the values are checked
against that schema; `--help` prints it; `--version` prints the program's version. The CLI's
templates call it for every node and flow project (`@fnet/args` `^0.1`), so a new version reaches
a project at its next build.

The documents describe `@fnet/args` 0.1.35, built with the Flownet CLI 1.44.0.

| Document | Holds |
| --- | --- |
| `expert/reference/args.md` | how a flag is read: booleans, text and digits, numbers, lists, nested properties with dots, `--help`, `--version`, a config file (`--fargs`), errors; what changed in 0.1.35 |
