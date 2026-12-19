import yargsParser from "yargs-parser";

/**
 * CLI utility for parsing and validating command-line arguments based on a JSON Schema, supporting dot notation.
 * Args object properties include schema, argv, validate, initial, and packageCallback.
 * Returns parsed and enriched arguments if valid, otherwise returns the error.
 */
export default async ({ schema, argv = process.argv.slice(2), validate, initial, exitOnError = true, packageCallback }) => {

  // Dynamically import AJV and compile schema for validation if validate function is not provided
  if (!validate) {
    const Ajv = (await import('ajv/dist/2020.js')).default;
    const ajv = new Ajv({
      allErrors: true,
      useDefaults: true,
      strict: false,
    });

    if (typeof schema !== 'object' || schema === null) {
      console.error("Invalid options: 'schema' must be a valid JSON Schema object.");
      if (exitOnError) process.exit(1);
      return null;
    }

    // Compile the schema using AJV for validation
    validate = ajv.compile(schema);
  }

  // Parse command-line arguments using yargs-parser, told by the schema which flags are
  // booleans and which are text (see parserOptions)
  const parsedArgs = yargsParser(argv, parserOptions(schema));
  delete parsedArgs._;  // Remove yargs-parser's "_" property

  // Provide a help menu when --help is requested
  if (parsedArgs.help) {
    if (packageCallback) {
      const { name, version } = await packageCallback();
      console.log(`Usage: ${name} ${version}`);
    }
    await displaySchemaAsYaml(schema);  // Display schema as YAML
    process.exit(0);
  }

  // Provide a version check when --version is requested
  if (parsedArgs.version) {
    if (packageCallback) {
      const { version } = await packageCallback();
      console.log(version);
    }
    process.exit(0);
  }

  // Coerce schema-typed object JSON strings and single-value array flags, then deep-merge over initial
  const coercedArgs = coerceBySchema(parsedArgs, schema, schema);
  const targetArgs = initial ? deepMerge(initial, coercedArgs) : coercedArgs;

  // Validate the arguments
  const valid = validate(targetArgs);

  // If validation fails, handle error reporting and process exiting
  if (!valid) {
    console.error("Validation Errors:");
    print({ data: validate.errors, stream: 'stderr' });
    if (exitOnError) process.exit(1);
    else return { errors: validate.errors };
  }

  // Return the validated and enriched arguments
  return targetArgs;
};

/**
 * What the schema tells the parser. Without it, yargs-parser reads every flag the same way:
 *   --verbose false   gave the text "false", which a boolean property refused
 *   --port 8080       gave the number 8080, which a string property refused
 * With it, a boolean property takes --flag, --no-flag, --flag false, --flag=true; a string
 * property keeps its value as written (8080 stays "8080"). A flag left out is still left out,
 * so the schema's default applies. Nested properties are named with dots (--server.port),
 * as yargs-parser reads them.
 *
 * A property is a boolean (or a string) when its type is that, alone or with null; a property
 * whose type allows several kinds is left to the parser, as before.
 */
const isPlainObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const onlyType = (type, kind) => type === kind || (Array.isArray(type) && type.length > 0 && type.every((t) => t === kind || t === 'null') && type.includes(kind));
const allowsNull = (type) => type === 'null' || (Array.isArray(type) && type.includes('null'));

function resolveRef(node, root, depth = 0) {
  if (!isPlainObject(node) || depth > 8) return node;
  if (typeof node.$ref !== 'string' || !node.$ref.startsWith('#/')) return node;
  let cur = root;
  for (const rawSeg of node.$ref.slice(2).split('/')) {
    const seg = rawSeg.replace(/~1/g, '/').replace(/~0/g, '~');
    if (!isPlainObject(cur) || !Object.prototype.hasOwnProperty.call(cur, seg)) return node;
    cur = cur[seg];
  }
  return resolveRef(cur, root, depth + 1);
}

function sanitizeValue(v) {
  if (Array.isArray(v)) return v.map(sanitizeValue);
  if (!isPlainObject(v)) return v;
  const out = {};
  for (const [k, val] of Object.entries(v)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    out[k] = sanitizeValue(val);
  }
  return out;
}

function deepMerge(base, override) {
  const out = isPlainObject(base) ? sanitizeValue(base) : {};
  if (!isPlainObject(override)) return out;
  for (const [k, v] of Object.entries(override)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    out[k] = isPlainObject(out[k]) && isPlainObject(v) ? deepMerge(out[k], v) : sanitizeValue(v);
  }
  return out;
}

function coerceBySchema(obj, schemaNode, rootSchema, depth = 0) {
  if (!isPlainObject(obj) || depth > 16) return obj;
  const node = resolveRef(schemaNode, rootSchema);
  if (!isPlainObject(node) || !isPlainObject(node.properties)) return sanitizeValue(obj);

  const out = sanitizeValue(obj);
  for (const [key, val] of Object.entries(out)) {
    if (!Object.prototype.hasOwnProperty.call(node.properties, key)) continue;
    const prop = resolveRef(node.properties[key], rootSchema);
    if (!isPlainObject(prop)) continue;

    if (onlyType(prop.type, 'object')) {
      if (typeof val === 'string') {
        try {
          const parsed = JSON.parse(val);
          if (isPlainObject(parsed)) {
            out[key] = coerceBySchema(sanitizeValue(parsed), prop, rootSchema, depth + 1);
          } else if (parsed === null && allowsNull(prop.type)) {
            out[key] = null;
          }
        } catch {
          // Leave raw string so Ajv reports a validation type error.
        }
      } else if (isPlainObject(val)) {
        out[key] = coerceBySchema(val, prop, rootSchema, depth + 1);
      }
      continue;
    }

    if (onlyType(prop.type, 'array')) {
      const itemSchema = resolveRef(prop.items, rootSchema);
      const coerceItem = (item) => {
        if (isPlainObject(itemSchema) && onlyType(itemSchema.type, 'object')) {
          if (typeof item === 'string') {
            try {
              const parsed = JSON.parse(item);
              if (isPlainObject(parsed)) {
                return coerceBySchema(sanitizeValue(parsed), itemSchema, rootSchema, depth + 1);
              }
              if (parsed === null && allowsNull(itemSchema.type)) return null;
            } catch {
              return item;
            }
          } else if (isPlainObject(item)) {
            return coerceBySchema(item, itemSchema, rootSchema, depth + 1);
          }
        } else if (isPlainObject(itemSchema) && onlyType(itemSchema.type, 'boolean') && typeof item === 'string') {
          if (item === 'true') return true;
          if (item === 'false') return false;
        }
        return item;
      };

      if (Array.isArray(val)) {
        const flattened = [];
        const itemsAreArrays = isPlainObject(itemSchema) && onlyType(itemSchema.type, 'array');
        for (const el of val) {
          if (!itemsAreArrays && typeof el === 'string' && el.trimStart().startsWith('[')) {
            try {
              const parsed = JSON.parse(el);
              if (Array.isArray(parsed)) {
                for (const p of parsed) flattened.push(coerceItem(sanitizeValue(p)));
                continue;
              }
            } catch {
              // Fall through as single item.
            }
          }
          flattened.push(coerceItem(el));
        }
        out[key] = flattened;
      } else if (val === null && allowsNull(prop.type)) {
        out[key] = null;
      } else if (typeof val === 'string' && val.trimStart().startsWith('[')) {
        try {
          const parsed = JSON.parse(val);
          if (Array.isArray(parsed)) {
            out[key] = parsed.map((p) => coerceItem(sanitizeValue(p)));
          }
        } catch {
          // Leave raw invalid JSON array string so Ajv reports a validation type error.
        }
      } else {
        out[key] = [coerceItem(val)];
      }
      continue;
    }

    if (isPlainObject(val) && isPlainObject(prop.properties)) {
      out[key] = coerceBySchema(val, prop, rootSchema, depth + 1);
    }
  }
  return out;
}

export function parserOptions(schema) {
  const boolean = [];
  const string = [];
  const walk = (rawNode, prefix, depth) => {
    const node = resolveRef(rawNode, schema);
    if (!node || typeof node !== 'object' || depth > 8) return;
    for (const [key, rawProperty] of Object.entries(node.properties || {})) {
      const property = resolveRef(rawProperty, schema);
      if (!property || typeof property !== 'object') continue;
      const name = prefix ? `${prefix}.${key}` : key;
      if (onlyType(property.type, 'boolean')) boolean.push(name);
      else if (onlyType(property.type, 'string')) string.push(name);
      else if (onlyType(property.type, 'array')) {
        const items = resolveRef(property.items, schema);
        if (items && onlyType(items.type, 'string')) string.push(name);
      } else if (property.properties) walk(property, name, depth + 1);
    }
  };
  walk(schema, '', 0);
  return { boolean, string, configuration: { 'boolean-negation': true } };
}

/**
 * Displays the JSON schema in YAML format using the @fnet/yaml library and highlights it using cli-highlight.
 * Converts JavaScript objects to a human-readable YAML-like format.
 */
async function displaySchemaAsYaml(schema) {
  try {
    // Convert and print schema to YAML format
    print({ data: schema, type: "json-schema" });
  } catch (error) {
    console.error("Error displaying schema as YAML:", error);
  }
}

function colorsEnabled(stream, env = process.env) {
  if (env.FORCE_COLOR !== undefined) {
    const value = String(env.FORCE_COLOR).trim().toLowerCase();
    return value !== '0' && value !== 'false';
  }
  if (env.NO_COLOR !== undefined && env.NO_COLOR !== '') {
    return false;
  }
  if (env.NODE_DISABLE_COLORS !== undefined && env.NODE_DISABLE_COLORS !== '') {
    return false;
  }
  if (!stream || !stream.isTTY) {
    return false;
  }
  if (env.TERM === 'dumb') {
    return false;
  }
  if (typeof stream.hasColors === 'function') {
    return env === process.env ? stream.hasColors() : stream.hasColors(env);
  }
  return true;
}

/**
 * Converts a JavaScript object or JSON Schema to YAML format with colored keys and values,
 * excluding functions. Logs the result to the chosen stream with TTY/NO_COLOR/FORCE_COLOR-aware colors.
 */
async function print({ data, type, stream = 'stdout' }) {
  const targetStream = stream === 'stderr' ? process.stderr : process.stdout;
  const useColors = colorsEnabled(targetStream);

  // ANSI escape codes for neutral colors suitable for both light and dark themes
  const colors = useColors
    ? {
        keyColor: "\x1b[33m",   // Yellow for standard keys
        valueColor: "\x1b[36m", // Cyan for values
        schemaPropertyColor: "\x1b[1m\x1b[35m", // Bold and Purple for property keys under 'properties'
        reset: "\x1b[0m"        // Reset color and bold
      }
    : {
        keyColor: '',
        valueColor: '',
        schemaPropertyColor: '',
        reset: ''
      };

  // Default function for converting a JS object to YAML format
  const defaultConvertToYaml = (obj, indent = 0) => {
    const indentation = '  '.repeat(indent);

    if (Array.isArray(obj)) {
      return obj
        .map(item => `${indentation}- ${defaultConvertToYaml(item, indent + 1).trimStart()}`)
        .join('\n');
    } else if (typeof obj === 'object' && obj !== null) {
      return Object.keys(obj)
        .filter(key => typeof obj[key] !== 'function') // Exclude functions
        .map(key => {
          const value = obj[key];
          if (typeof value === 'object' && value !== null) {
            return `${indentation}${colors.keyColor}${key}:${colors.reset}\n${defaultConvertToYaml(value, indent + 1)}`;
          } else {
            // Primitive value in the same line as the key
            return `${indentation}${colors.keyColor}${key}:${colors.reset} ${colors.valueColor}${value}${colors.reset}`;
          }
        })
        .join('\n');
    } else if (typeof obj !== 'function') {
      return `${indentation}${colors.valueColor}${obj}${colors.reset}`;
    } else {
      return ''; // Exclude functions
    }
  };

  // JSON Schema-specific conversion function
  const jsonSchemaConvertToYaml = (obj, indent = 0, isInProperties = false) => {
    const indentation = '  '.repeat(indent);

    if (Array.isArray(obj)) {
      return obj
        .map(item => `${indentation}- ${jsonSchemaConvertToYaml(item, indent + 1, isInProperties).trimStart()}`)
        .join('\n');
    } else if (typeof obj === 'object' && obj !== null) {
      return Object.keys(obj)
        .filter(key => typeof obj[key] !== 'function') // Exclude functions
        .map(key => {
          const value = obj[key];
          let keyColor = colors.keyColor;

          // Apply special color and bold to property keys in 'properties'
          if (isInProperties && typeof value === 'object') {
            keyColor = colors.schemaPropertyColor;
          }

          // Check for entering 'properties' block
          if (key === 'properties') {
            return `${indentation}${keyColor}${key}:${colors.reset}\n${jsonSchemaConvertToYaml(value, indent + 1, true)}`;
          }

          if (typeof value === 'object' && value !== null) {
            return `${indentation}${keyColor}${key}:${colors.reset}\n${jsonSchemaConvertToYaml(value, indent + 1, false)}`;
          } else {
            // Primitive value on the same line as the key
            return `${indentation}${keyColor}${key}:${colors.reset} ${colors.valueColor}${value}${colors.reset}`;
          }
        })
        .join('\n');
    } else if (typeof obj !== 'function') {
      return `${indentation}${colors.valueColor}${obj}${colors.reset}`;
    } else {
      return ''; // Exclude functions
    }
  };

  // Choose conversion function based on 'type'
  let yamlString;
  if (type === 'json-schema') {
    yamlString = jsonSchemaConvertToYaml(data);
  } else {
    yamlString = defaultConvertToYaml(data); // Default behavior
  }

  if (stream === 'stderr') console.error(yamlString);
  else console.log(yamlString);
};

export { yargsParser as argsParser };