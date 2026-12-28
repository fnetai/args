# @fnet/args

One JSON Schema gives your command-line program its flags, its `--help`, and its validation check — with no separate flag list, help text, or validator to keep in sync.

## Example

```js
import parseArgs from '@fnet/args';

const args = await parseArgs({
  schema: {
    type: 'object',
    required: ['name'],
    properties: {
      name: { type: 'string', description: 'Person to greet' },
      count: { type: 'integer', default: 1, minimum: 1 },
      verbose: { type: 'boolean', description: 'Print extra details' },
    },
  },
  packageCallback: async () => ({ name: 'greet', version: '1.0.0' }),
});
```

- `--name Ada --count 3 --verbose` returns `{ name: 'Ada', count: 3, verbose: true }`.
- `--help` prints the formatted `Usage:`, `Input:`, and `Options:` menu; `--help=schema` prints the JSON Schema.
- Invalid flags and values print one short line per fault to stderr (without echoing user values) and exit with status `1` (pass `exitOnError: false` to receive `{ errors }` instead).
