import { inspectSchema } from '@fnet/schema/read';
import { resolveLocalRef } from '@fnet/schema/refs';
import { buildSchemaModel } from '@fnet/schema/model';
import { check } from '@fnet/schema/check';
import { extractFlags, readCliArgs, InputError } from '@fnet/schema/flags';
import { formatFaultLines } from '@fnet/schema/lines';
import { formatHelp } from './help.js';

const isPlainObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);

const onlyType = (type, kind) =>
  type === kind ||
  (Array.isArray(type) &&
    type.length > 0 &&
    type.every((t) => t === kind || t === 'null') &&
    type.includes(kind));

function schemaDeclaresRootProp(table, name) {
  if (!table || !Array.isArray(table.nodes) || table.nodes.length === 0) return false;
  const rootNode = table.nodes[table.root];
  return Boolean(rootNode && rootNode.props.some((p) => p.name === name));
}

function fail(lines, exitOnError, errors) {
  for (const line of lines) console.error(line);
  if (exitOnError) process.exit(1);
  return { errors };
}

function formatInspectionLines(faults) {
  const unique = [];
  const seen = new Set();
  for (const f of faults) {
    const ptr = `#${f.path || ''}`;
    const line = f.invalid
      ? `schema: ${f.message} (${ptr})`
      : `schema: keyword "${f.keyword}" is not supported (${ptr})`;
    if (!seen.has(line)) {
      seen.add(line);
      unique.push(line);
    }
  }
  return unique;
}

/**
 * Parse and validate command-line arguments from a single JSON Schema 2020-12 schema.
 */
export default async ({
  schema,
  argv = process.argv.slice(2),
  validate,
  initial,
  exitOnError = true,
  packageCallback,
} = {}) => {
  if (!isPlainObject(schema) && typeof schema !== 'boolean') {
    console.error("Invalid options: 'schema' must be a valid JSON Schema object.");
    if (exitOnError) process.exit(1);
    return null;
  }

  const graph = extractFlags(schema);

  let res;
  try {
    res = readCliArgs(argv, {
      graph,
      initial,
      enableJsonFlag: false,
      strictInput: true,
      validateInput: true,
    });
  } catch (err) {
    if (err instanceof InputError) {
      return fail(
        [err.message],
        exitOnError,
        [{ instancePath: '', schemaPath: '', keyword: 'input', params: {}, message: err.message }]
      );
    }
    throw err;
  }

  if (res.help === 'schema') {
    console.log(JSON.stringify(schema, null, 2));
    process.exit(0);
  }

  if (res.help === 'text') {
    const pkg = packageCallback ? await packageCallback() : {};
    console.log(formatHelp(schema, pkg, graph));
    process.exit(0);
  }

  if (res.version) {
    if (packageCallback) {
      const pkg = await packageCallback();
      if (pkg?.version !== undefined) console.log(pkg.version);
    }
    process.exit(0);
  }

  if (Array.isArray(res.ignored) && res.ignored.length > 0) {
    for (const pos of res.ignored) {
      console.error(`Ignored argument ${pos}: it belongs to no flag. A value with spaces needs quotes.`);
    }
  }

  const targetArgs = res.input;

  if (typeof validate === 'function') {
    const valid = validate(targetArgs);
    if (!valid) {
      const errs = Array.isArray(validate.errors) ? validate.errors : [];
      const lines = formatFaultLines(errs, { mode: 'flags', value: targetArgs });
      return fail(lines.length > 0 ? lines : ['input: is invalid'], exitOnError, errs);
    }
    return targetArgs;
  }

  const inspection = inspectSchema(schema);
  if (!inspection.ok) {
    return fail(formatInspectionLines(inspection.faults), exitOnError, inspection.faults);
  }

  const faults = check(buildSchemaModel(schema), targetArgs);
  if (faults.length > 0) {
    return fail(formatFaultLines(faults, { mode: 'flags', value: targetArgs }), exitOnError, faults);
  }

  return targetArgs;
};

/**
 * List boolean and string flag paths (with dot notation) from a JSON Schema.
 */
export function parserOptions(schema) {
  const boolean = [];
  const string = [];
  const resolveNode = (node, depth) => {
    if (!isPlainObject(node) || depth > 8) return node;
    if (typeof node.$ref !== 'string' || !node.$ref.startsWith('#/')) return node;
    const res = resolveLocalRef(schema, node.$ref);
    return res.ok ? res.target : node;
  };
  const walk = (rawNode, prefix, depth) => {
    const node = resolveNode(rawNode, depth);
    if (!isPlainObject(node) || depth > 8) return;
    for (const [key, rawProperty] of Object.entries(node.properties || {})) {
      const property = resolveNode(rawProperty, depth + 1);
      if (!isPlainObject(property)) continue;
      const name = prefix ? `${prefix}.${key}` : key;
      if (onlyType(property.type, 'boolean')) boolean.push(name);
      else if (onlyType(property.type, 'string')) string.push(name);
      else if (onlyType(property.type, 'array')) {
        const items = resolveNode(property.items, depth + 1);
        if (isPlainObject(items) && onlyType(items.type, 'string')) string.push(name);
      } else if (property.properties) {
        walk(property, name, depth + 1);
      }
    }
  };
  walk(schema, '', 0);
  return { boolean, string, configuration: { 'boolean-negation': true } };
}

/**
 * Parse raw argv flags without a schema.
 */
export function argsParser(argv = process.argv.slice(2), opts) {
  if (arguments.length > 1 && opts !== undefined) {
    throw new Error(
      'argsParser(argv) does not accept a second options argument in @fnet/args 0.2.0; pass a JSON Schema to the default export instead.'
    );
  }
  const res = readCliArgs(argv, { strictInput: false, validateInput: false, enableJsonFlag: false });
  return { _: res.positionals, ...res.flags };
}
