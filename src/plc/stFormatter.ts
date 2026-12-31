const DEDENT_BEFORE = /^(END_PROGRAM|END_FUNCTION_BLOCK|END_FUNCTION|END_VAR|END_IF|END_CASE|END_FOR|END_WHILE|END_REPEAT|ELSIF|ELSE|UNTIL)\b/i;
const INDENT_AFTER = /^(PROGRAM|FUNCTION_BLOCK|FUNCTION|VAR|VAR_INPUT|VAR_OUTPUT|IF|ELSIF|ELSE|CASE|FOR|WHILE|REPEAT)\b/i;

export function formatStCode(source: string): string {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  let indent = 0;
  let inBlockComment = false;
  const out: string[] = [];

  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!trimmed) {
      if (out.length > 0 && out[out.length - 1] !== '') out.push('');
      continue;
    }

    if (inBlockComment) {
      out.push('  '.repeat(indent) + trimmed);
      if (trimmed.includes('*)')) inBlockComment = false;
      continue;
    }

    if (trimmed.startsWith('(*') && !trimmed.includes('*)')) {
      out.push('  '.repeat(indent) + trimmed);
      inBlockComment = true;
      continue;
    }

    const codeOnly = trimmed.replace(/\/\/.*$/, '').replace(/\(\*[\s\S]*?\*\)/g, '').trim();
    if (DEDENT_BEFORE.test(codeOnly)) {
      indent = Math.max(0, indent - 1);
    }

    out.push('  '.repeat(indent) + trimmed);

    if (INDENT_AFTER.test(codeOnly) && !/\bEND_(IF|CASE|FOR|WHILE|REPEAT|VAR|PROGRAM|FUNCTION|FUNCTION_BLOCK)\b/i.test(codeOnly)) {
      indent += 1;
    }
  }

  return out.join('\n').trimEnd() + '\n';
}
