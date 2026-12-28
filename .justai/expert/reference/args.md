---
tags:
  - args
  - flownet
  - cli
  - flags
  - reference

summary: |
  How `@fnet/args` 0.2.0 reads flags from a JSON Schema 2020-12 schema, prints `--help` and
  `--help=schema`, checks values with `@fnet/schema`, reports one-line faults without echoing
  values, refuses uncovered schema keywords, and handles `argsParser` and `parserOptions`.

queries:
  - "How does @fnet/args read a flag?"
  - "How do I pass a boolean flag to @fnet/args?"
  - "How do I pass a list or object flag?"
  - "What does --help and --help=schema print in @fnet/args?"
  - "How does @fnet/args report validation errors?"
  - "What changed in @fnet/args 0.2.0?"
  - "@fnet/args"
---

# `@fnet/args` reference (0.2.0)

One JSON Schema 2020-12 schema defines the flags, the `--help` output, and the runtime check.
Everything runs on `@fnet/schema` with zero extra runtime dependencies and no dynamic code
evaluation.

## What a flag becomes

| Schema type | Written | Result / behavior |
| --- | --- | --- |
| `boolean` | `--flag`, `--flag true`, `--flag=true` | `true` |
| | `--no-flag`, `--flag false`, `--flag=false` | `false` |
| | `--flag yes`, `--no-flag=false` | exit `1`: `--flag: must be true or false` / `--no-flag: takes no value` |
| `string` | `--port 8080`, `--code 007` | `"8080"`, `"007"` (kept as text) |
| | `--name` (no value) | exit `1`: `--name: needs a value` (`--name=` and `--name ""` stay `""`) |
| `integer` / `number` | `--port 8080` | `8080` |
| `object` | `--opts '{"a":5}'` | `{ a: 5 }` deep-merged over `initial` |
| `array` | `--tags x`, `--tags '["a","b"]'`, `--tags a --tags b` | `["x"]`, `["a", "b"]` |
| nested (`properties`) | `--server.port 8080` | `{ server: { port: 8080 } }` |
| repeated scalar | `--name a --name b` | exit `1`: `--name: takes one value, but was given more than once` |
| unsafe name | `--__proto__.x 1`, `--=1` | exit `1`: `--__proto__.x: is not allowed as a name` / `"": is not allowed as a name` |

`--json`, `--cli-mode`, `--cli-error-format`, and similar names are ordinary flags in
`@fnet/args` — they are not reserved.

## `--help`, `-h`, `--help=schema`, and `--version`

- `--help` and bare `-h` print `<name> <version>`, optional description, `Usage:`, curated
  `Input:` flags (with types, `(required)`, descriptions, defaults, and enums, capped at 500 lines),
  and `Options:`, then exit `0`.
- `-h localhost` stays an ordinary short flag (`{ h: "localhost" }`).
- `--help=schema` prints the JSON Schema as pretty JSON and exits `0`.
- `-V` / `--version` prints the package version from `packageCallback` and exits `0`.

## Errors and uncovered schema keywords

- Faults print one short line per fault to stderr (without ANSI codes and without echoing user
  values) and exit `1`:
  - `--port: must be an integer`
  - `--name: is required`
  - `--nmae: is not known here`
  - `--nums: item 1 must be an integer`
- With `exitOnError: false`, the same lines print to stderr and `{ errors }` is returned.
- Uncovered schema keywords (such as `unevaluatedProperties`) fail with exit `1` and name the
  keyword and location: `schema: keyword "unevaluatedProperties" is not supported (#/properties/a)`.

## Exports

- `default({ schema, argv, validate, initial, exitOnError, packageCallback })`
- `parserOptions(schema)` — returns `{ boolean, string, configuration: { 'boolean-negation': true } }`.
- `argsParser(argv)` — parses raw flags without a schema. Passing a second options argument
  throws an error in 0.2.0.

## What changed in 0.2.0

- Built on `@fnet/schema` (zero extra runtime dependencies).
- Curated `--help` layout plus `--help=schema` JSON output.
- One-line, terminal-safe error messages for both flag reading and schema checks.
- Strict booleans, required missing-value errors, refused unsafe names, and refused uncovered
  schema keywords.
- `-h <value>` stays an ordinary flag while bare `-h` prints help.
- `argsParser(argv)` refuses a second options argument.
- Built on the Bun runtime with `features.cjs: true` so both ESM and CJS exports stay available.
