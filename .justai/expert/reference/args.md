---
tags:
  - args
  - flownet
  - cli
  - flags
  - program
  - reference

summary: |
  How the command line program of a Flownet project reads its flags (`@fnet/args`): what a flag
  becomes by the type the project's input schema gives it, booleans (--flag, --no-flag,
  --flag false), text that is made of digits, numbers, lists, nested properties with dots, a
  flag left out and the schema's default, --help, --version, a config file, the errors, and
  what changed in 0.1.35.

queries:
  # Questions
  - "How do I pass a boolean flag to a Flownet program?"
  - "How do I set a boolean flag to false?"
  - "Why is --flag false refused with must be boolean?"
  - "Why is a value made of digits refused with must be string?"
  - "How do I pass a port or an id made of digits as text?"
  - "How do I pass a list on the command line?"
  - "How do I pass a nested property on the command line?"
  - "What does --help of a Flownet program show?"
  - "What does --version of a Flownet program print?"
  - "Which node reads the flags of a Flownet program?"

  # Noun/keyword phrases
  - "@fnet/args"
  - "--no-flag boolean negation"
  - "--flag=false"
  - "input schema flags"
  - "yargs-parser"

  # Imperative/task forms
  - "Pass false to a boolean flag"
  - "Keep digits as text"

  # Symptoms
  - "must be boolean"
  - "must be string"
  - "Validation Errors:"
---

# How a Flownet program reads its flags

The command line program of a Flownet project (`fnode cli`, `fnet cli`, a built or compiled
program) reads its flags with `@fnet/args`, against the project's input schema (`input:` in the
project file). The schema says what each flag is; the values are then checked against it.

## What a flag becomes

The type the schema gives a property decides how its flag is read (since 0.1.35):

| The property is | Written | Becomes |
| --- | --- | --- |
| `type: boolean` | `--system`, `--system true`, `--system=true` | `true` |
| | `--no-system`, `--system false`, `--system=false` | `false` |
| `type: string` | `--port 8080`, `--code 007` | `"8080"`, `"007"`: text, as written |
| | `--name` with no value | `""` |
| `type: integer` / `number` | `--port 8080` | `8080` |
| `type: object` | `--opts '{"a":5}'` | `{ a: 5 }` (parsed as JSON and deep-merged over initial/`--json` values; invalid JSON fails validation instead of merging character by character) |
| `type: array` | `--tags x`, `--tags '["a","b"]'`, `--tags a --tags b` | `["x"]`, `["a", "b"]` (single value is wrapped into a 1-element array; `items: { type: string }` keeps digits as text) |
| another type, or several (`[string, number]`) | | as `yargs-parser` reads it: digits become a number |
| any, written twice | `--tag a --tag b` | `["a", "b"]` |
| nested (`properties` inside a property) | `--server.port 8080` | `{ server: { port: … } }`, by the nested type |

A type with `null` beside it (`[boolean, null]`) is read as that type.

**A flag left out is left out.** The schema's `default` applies: with `system: { type: boolean,
default: true }`, no flag gives `true`, and only `--no-system` (or `--system false`) gives
`false`.

## `--help`, `--version`

- `--help` prints the program's name and version and the input schema, then exits.
- `--version` prints the version and exits. The program reads it from the `package.json` it finds
  from its own file upward: run from its project (`fnode cli --version`) that is the version of
  the build. A program compiled into one executable finds none and prints `Unknown` today
  (fnetai/cli#191).

## A config file and errors

- `--fargs <name>` (when the project says `features.cli.fargs`) reads `<name>.fnet` with
  `@fnet/config` and takes its content as the starting arguments; the flags are merged over
  them.
- Values that do not fit the schema print `Validation Errors:` and each error to **stderr** (leaving stdout empty, with ANSI colours only when stderr is a TTY without `NO_COLOR`, or when `FORCE_COLOR` enables them — since 0.1.36, fnetai/cli#265), and the program exits with 1.

## What changed in 0.1.35

Up to 0.1.34 the parser was not told the schema:

| Written | Up to 0.1.34 | 0.1.35 |
| --- | --- | --- |
| `--system false` / `--system=false` (boolean) | the text `"false"`: refused, `must be boolean` | `false` |
| `--port 8080` (string) | the number `8080`: refused, `must be string` | `"8080"` |
| `--name` with no value (string) | `true`: refused | `""` |
| `--no-system`, `--system` | `false`, `true` | the same |

So a schema no longer needs to leave `type: string` off a value that can be all digits, and a
boolean can be written as `--flag false`. Every other flag reads as before. A project takes
0.1.35 at its next build (the templates ask for `^0.1`).

## What changed in 0.1.36

Validation errors (`Validation Errors:` and the formatted error list) are written to **stderr**
instead of splitting the header on stderr and the list on stdout (fnetai/cli#265). ANSI colours
are emitted only when the target stream is a TTY and `NO_COLOR` is unset (`FORCE_COLOR` overrides).
`--help` continues to write to stdout.

## What changed in 0.1.37

- `type: object` flags given as a JSON object string (`--opts '{"a":5}'`) are parsed as JSON and
  deep-merged over `initial` / `--json` instead of being merged character by character; invalid
  JSON fails validation with `must be object` (fnetai/cli#272).
- `type: array` flags given a single value (`--tags x`) are wrapped as a 1-element array (`["x"]`),
  JSON array strings (`--tags '["a","b"]'`) are parsed, and `items: { type: string }` preserves
  digit strings like `"007"`.

## What it was tried with

`test/flags.test.js` against the built library: each way of writing a boolean, a boolean left
out and its default, a nested boolean, digits for a string property (top level and nested), a
number property, a property of several types, the options the schema gives, and a value the
schema still refuses.
