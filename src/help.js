import { extractFlags } from '@fnet/schema/flags';

const HELP_MAX_LINES = 500;

function sanitizeHelpText(str) {
  return String(str)
    .replace(/[\u0000-\u001f\u007f-\u009f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatTypeLabel(types, nullable, isCycleRef = false) {
  const parts = nullable ? [...types, 'null'] : [...types];
  if (parts.length > 0) return parts.join('|');
  return isCycleRef ? 'object' : 'any';
}

function flagHelpLinesFromTable(table) {
  if (!table || !Array.isArray(table.nodes) || table.nodes.length === 0) return [];
  const entries = [];
  let truncated = false;

  function walk(nodeIdx, prefix, openNodes) {
    const node = table.nodes[nodeIdx];
    if (!node) return;
    const nextOpen = new Set(openNodes);
    nextOpen.add(nodeIdx);

    for (const prop of node.props) {
      if (entries.length >= HELP_MAX_LINES) {
        truncated = true;
        return;
      }
      const target = table.nodes[prop.node];
      if (!target) continue;
      const isCycle = nextOpen.has(prop.node);
      const fullKey = prefix ? `${prefix}.${prop.name}` : prop.name;

      let typeLabel = isCycle
        ? 'object'
        : formatTypeLabel(target.types, target.nullable, false);
      if (!isCycle && typeLabel === 'array' && target.items !== null) {
        const itemNode = table.nodes[target.items];
        if (itemNode) {
          const itemParts = itemNode.nullable ? [...itemNode.types, 'null'] : itemNode.types;
          if (itemParts.length > 0) typeLabel = `${itemParts.join('|')}[]`;
        }
      }

      const reqTag = prop.required ? ' (required)' : '';
      const left = `  --${fullKey} <${typeLabel}>${reqTag}`;

      const details = [];
      if (prop.description) {
        const desc = sanitizeHelpText(prop.description);
        if (desc) details.push(desc);
      }
      if (prop.default !== undefined) {
        details.push(`[default: ${sanitizeHelpText(JSON.stringify(prop.default))}]`);
      }
      if (!isCycle && Array.isArray(target.choices) && target.choices.length > 0) {
        details.push(`[enum: ${target.choices.map((v) => sanitizeHelpText(JSON.stringify(v))).join(', ')}]`);
      }
      entries.push({ left, right: details.join(' ') });

      if (!isCycle && target.props.length > 0) {
        walk(prop.node, fullKey, nextOpen);
        if (truncated) return;
      }
    }
  }

  walk(table.root, '', new Set());
  if (entries.length === 0) return [];
  const padWidth = Math.min(42, Math.max(...entries.map((e) => e.left.length)) + 2);
  const lines = entries.map(({ left, right }) => (
    right ? `${left}${' '.repeat(Math.max(2, padWidth - left.length))}${right}` : left
  ));
  if (truncated) {
    lines.push(`  ... (more flags omitted after ${HELP_MAX_LINES} lines; pass --help=schema for the full schema)`);
  }
  return lines;
}

/**
 * Format curated `--help` output matching Flownet CLI programs.
 *
 * @param {object|boolean} schema
 * @param {{ name?: string, version?: string, description?: string }} [pkg]
 * @param {object} [table]
 * @returns {string}
 */
export function formatHelp(schema, pkg = {}, table) {
  const name = pkg?.name ? sanitizeHelpText(pkg.name) : 'program';
  const version = pkg?.version ? sanitizeHelpText(pkg.version) : '';
  const description = pkg?.description ? sanitizeHelpText(pkg.description) : '';

  const out = [version ? `${name} ${version}` : name];
  if (description) out.push(description);
  out.push('');
  out.push('Usage:');
  out.push(`  ${name} [--<key> <value> ...] [--json '<object>']`);
  out.push('');

  const inputLines = flagHelpLinesFromTable(table ?? extractFlags(schema));
  if (inputLines.length > 0) {
    out.push('Input:');
    out.push(...inputLines);
    out.push('');
  }

  out.push('Options:');
  out.push('  --json <json>               Pass raw JSON object as input');
  out.push('  -V, --version               Print version');
  out.push('  -h, --help                  Print help (--help=schema prints the schema as JSON)');
  return out.join('\n');
}
