import type { PlcDiagnostic } from './types';

export type TokenKind =
  | 'IDENT'
  | 'ADDRESS'
  | 'INT'
  | 'REAL'
  | 'TIME'
  | 'BOOL'
  | 'STRING'
  | 'OP'
  | 'PUNC'
  | 'EOF';

export interface Token {
  kind: TokenKind;
  value: string;
  upper: string;
  line: number;
  column: number;
}

export type StDataType =
  | 'BOOL'
  | 'INT'
  | 'DINT'
  | 'REAL'
  | 'TIME'
  | 'TON'
  | 'TOF'
  | 'TP'
  | 'CTU'
  | 'CTD'
  | string;

export interface VarDecl {
  name: string;
  section: 'VAR' | 'VAR_INPUT' | 'VAR_OUTPUT';
  dataType: StDataType;
  address?: string;
  initializer?: Expr;
  line: number;
  column: number;
}

export type Stmt =
  | { kind: 'assign'; target: string; member?: string; value: Expr; line: number; column: number }
  | { kind: 'call_stmt'; callee: string; args: CallArg[]; line: number; column: number }
  | {
      kind: 'if';
      branches: { cond: Expr; body: Stmt[] }[];
      elseBody: Stmt[];
      line: number;
      column: number;
    }
  | {
      kind: 'case';
      expr: Expr;
      cases: { values: { from: Expr; to?: Expr }[]; body: Stmt[] }[];
      elseBody: Stmt[];
      line: number;
      column: number;
    }
  | {
      kind: 'for';
      variable: string;
      from: Expr;
      to: Expr;
      by?: Expr;
      body: Stmt[];
      line: number;
      column: number;
    }
  | { kind: 'while'; cond: Expr; body: Stmt[]; line: number; column: number }
  | { kind: 'repeat'; body: Stmt[]; until: Expr; line: number; column: number }
  | { kind: 'exit'; line: number; column: number }
  | { kind: 'return'; line: number; column: number };

export interface CallArg {
  name?: string;
  value: Expr;
  isOutput?: boolean;
}

export type Expr =
  | { kind: 'literal'; type: 'BOOL' | 'INT' | 'REAL' | 'TIME'; value: boolean | number; line: number; column: number }
  | { kind: 'var'; name: string; line: number; column: number }
  | { kind: 'address'; address: string; line: number; column: number }
  | { kind: 'member'; object: string; property: string; line: number; column: number }
  | { kind: 'unary'; op: 'NOT' | '-' | '+'; operand: Expr; line: number; column: number }
  | { kind: 'binary'; op: string; left: Expr; right: Expr; line: number; column: number }
  | { kind: 'call'; callee: string; args: CallArg[]; line: number; column: number };

export interface FunctionDecl {
  name: string;
  returnType: StDataType;
  vars: VarDecl[];
  body: Stmt[];
  line: number;
}

export interface FunctionBlockDecl {
  name: string;
  vars: VarDecl[];
  body: Stmt[];
  line: number;
}

export interface StProgramAst {
  programName: string;
  functions: FunctionDecl[];
  functionBlocks: FunctionBlockDecl[];
  vars: VarDecl[];
  body: Stmt[];
}

export interface ParseResult {
  ast: StProgramAst | null;
  diagnostics: PlcDiagnostic[];
}

const UNSUPPORTED_KEYWORDS = new Set([
  'POINTER',
  'REF_TO',
  'ARRAY',
  'STRUCT',
  'END_STRUCT',
  'CLASS',
  'END_CLASS',
  'INTERFACE',
  'END_INTERFACE',
  'UNION',
  'ENUM',
  'GOTO',
  'VAR_EXTERNAL',
  'VAR_GLOBAL',
]);

function parseTimeLiteralMs(raw: string): number | null {
  const hashIdx = raw.indexOf('#');
  if (hashIdx === -1) return null;
  const body = raw.slice(hashIdx + 1).toLowerCase();
  const regex = /(\d+(?:\.\d+)?)(ms|s|m|h|d)/g;
  let total = 0;
  let matched = 0;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(body)) !== null) {
    matched += m[0].length;
    const num = Number.parseFloat(m[1]);
    if (!Number.isFinite(num)) return null;
    switch (m[2]) {
      case 'ms':
        total += num;
        break;
      case 's':
        total += num * 1000;
        break;
      case 'm':
        total += num * 60_000;
        break;
      case 'h':
        total += num * 3_600_000;
        break;
      case 'd':
        total += num * 86_400_000;
        break;
    }
  }
  if (matched === 0 || matched !== body.length) return null;
  return Math.round(total);
}

export function tokenizeSt(source: string): { tokens: Token[]; diagnostics: PlcDiagnostic[] } {
  const tokens: Token[] = [];
  const diagnostics: PlcDiagnostic[] = [];
  let i = 0;
  let line = 1;
  let col = 1;
  const n = source.length;

  const advance = () => {
    const ch = source[i++];
    if (ch === '\n') {
      line += 1;
      col = 1;
    } else {
      col += 1;
    }
    return ch;
  };

  while (i < n) {
    const ch = source[i];
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      advance();
      continue;
    }

    // Line comment //
    if (ch === '/' && source[i + 1] === '/') {
      while (i < n && source[i] !== '\n') advance();
      continue;
    }

    // Block comment (* ... *)
    if (ch === '(' && source[i + 1] === '*') {
      const startLine = line;
      const startCol = col;
      advance();
      advance();
      let closed = false;
      while (i < n) {
        if (source[i] === '*' && source[i + 1] === ')') {
          advance();
          advance();
          closed = true;
          break;
        }
        advance();
      }
      if (!closed) {
        diagnostics.push({
          line: startLine,
          column: startCol,
          message: 'Unterminated block comment "(* ... *)".',
          severity: 'error',
        });
      }
      continue;
    }

    // Hardware address %IX0.0, %QX0.0, %MX0.0, %IW0, %QW0
    if (ch === '%') {
      const startLine = line;
      const startCol = col;
      let val = advance();
      while (i < n && /[A-Za-z0-9_.]/.test(source[i])) {
        val += advance();
      }
      if (!/^%([IQM]X\d+\.\d+|[IQM]W\d+)$/i.test(val)) {
        diagnostics.push({
          line: startLine,
          column: startCol,
          endColumn: col,
          message: `Invalid I/O address "${val}". Expected %IX0.0, %QX0.0, %MX0.0, %IW0, or %QW0.`,
          severity: 'error',
        });
      }
      tokens.push({ kind: 'ADDRESS', value: val, upper: val.toUpperCase(), line: startLine, column: startCol });
      continue;
    }

    // TIME literal T#... or TIME#...
    if ((ch === 'T' || ch === 't') && (source.slice(i, i + 2).toUpperCase() === 'T#' || source.slice(i, i + 5).toUpperCase() === 'TIME#')) {
      const startLine = line;
      const startCol = col;
      let val = '';
      while (i < n && /[A-Za-z0-9#._]/.test(source[i])) {
        val += advance();
      }
      if (parseTimeLiteralMs(val) === null) {
        diagnostics.push({
          line: startLine,
          column: startCol,
          endColumn: col,
          message: `Invalid TIME literal "${val}". Example: T#2s, T#500ms, T#1m30s.`,
          severity: 'error',
        });
      }
      tokens.push({ kind: 'TIME', value: val, upper: val.toUpperCase(), line: startLine, column: startCol });
      continue;
    }

    // Number
    if (/[0-9]/.test(ch)) {
      const startLine = line;
      const startCol = col;
      let val = '';
      let isReal = false;
      while (i < n && /[0-9]/.test(source[i])) val += advance();
      if (source[i] === '.' && source[i + 1] !== '.' && /[0-9]/.test(source[i + 1] ?? '')) {
        isReal = true;
        val += advance();
        while (i < n && /[0-9]/.test(source[i])) val += advance();
      }
      tokens.push({
        kind: isReal ? 'REAL' : 'INT',
        value: val,
        upper: val,
        line: startLine,
        column: startCol,
      });
      continue;
    }

    // Identifier / Keyword
    if (/[A-Za-z_]/.test(ch)) {
      const startLine = line;
      const startCol = col;
      let val = '';
      while (i < n && /[A-Za-z0-9_]/.test(source[i])) val += advance();
      const upper = val.toUpperCase();
      if (upper === 'TRUE' || upper === 'FALSE') {
        tokens.push({ kind: 'BOOL', value: val, upper, line: startLine, column: startCol });
      } else {
        tokens.push({ kind: 'IDENT', value: val, upper, line: startLine, column: startCol });
      }
      continue;
    }

    // String literal (not supported for execution; emit clear message)
    if (ch === "'" || ch === '"') {
      const quote = ch;
      const startLine = line;
      const startCol = col;
      let val = advance();
      while (i < n && source[i] !== quote && source[i] !== '\n') val += advance();
      if (source[i] === quote) val += advance();
      diagnostics.push({
        line: startLine,
        column: startCol,
        endColumn: col,
        message: 'STRING literals are not supported in this virtual PLC simulator. Use BOOL, INT, DINT, REAL, or TIME.',
        severity: 'error',
      });
      tokens.push({ kind: 'STRING', value: val, upper: val, line: startLine, column: startCol });
      continue;
    }

    // Two-char operators
    const two = source.slice(i, i + 2);
    if (two === ':=' || two === '=>' || two === '<>' || two === '<=' || two === '>=' || two === '..') {
      const startLine = line;
      const startCol = col;
      advance();
      advance();
      tokens.push({
        kind: two === '..' ? 'PUNC' : 'OP',
        value: two,
        upper: two,
        line: startLine,
        column: startCol,
      });
      continue;
    }

    // Single-char operators & punctuation
    if ('+-*/=<>'.includes(ch)) {
      const startLine = line;
      const startCol = col;
      advance();
      tokens.push({ kind: 'OP', value: ch, upper: ch, line: startLine, column: startCol });
      continue;
    }
    if ('();:,.'.includes(ch)) {
      const startLine = line;
      const startCol = col;
      advance();
      tokens.push({ kind: 'PUNC', value: ch, upper: ch, line: startLine, column: startCol });
      continue;
    }

    diagnostics.push({
      line,
      column: col,
      message: `Unexpected character "${ch}".`,
      severity: 'error',
    });
    advance();
  }

  tokens.push({ kind: 'EOF', value: '', upper: '', line, column: col });
  return { tokens, diagnostics };
}

export function parseSt(source: string): ParseResult {
  const { tokens, diagnostics } = tokenizeSt(source);
  let pos = 0;

  const peek = (offset = 0): Token => tokens[Math.min(pos + offset, tokens.length - 1)];
  const next = (): Token => tokens[Math.min(pos++, tokens.length - 1)];
  const isKw = (kw: string, offset = 0) => {
    const t = peek(offset);
    return t.kind === 'IDENT' && t.upper === kw;
  };
  const isPunc = (v: string, offset = 0) => peek(offset).kind === 'PUNC' && peek(offset).value === v;
  const isOp = (v: string, offset = 0) => peek(offset).kind === 'OP' && peek(offset).value === v;

  const error = (tok: Token, message: string) => {
    diagnostics.push({
      line: tok.line,
      column: tok.column,
      endColumn: tok.column + Math.max(1, tok.value.length),
      message,
      severity: 'error',
    });
  };

  const expectPunc = (v: string, msg?: string) => {
    if (isPunc(v)) return next();
    error(peek(), msg ?? `Expected "${v}" before "${peek().value || 'end of file'}".`);
    return peek();
  };

  const expectKw = (kw: string, msg?: string) => {
    if (isKw(kw)) return next();
    error(peek(), msg ?? `Expected keyword "${kw}" before "${peek().value || 'end of file'}".`);
    return peek();
  };

  const synchronize = () => {
    while (peek().kind !== 'EOF') {
      if (isPunc(';')) {
        next();
        return;
      }
      if (
        isKw('END_IF') ||
        isKw('ELSIF') ||
        isKw('ELSE') ||
        isKw('END_CASE') ||
        isKw('END_FOR') ||
        isKw('END_WHILE') ||
        isKw('END_REPEAT') ||
        isKw('END_VAR') ||
        isKw('END_PROGRAM') ||
        isKw('END_FUNCTION') ||
        isKw('END_FUNCTION_BLOCK')
      ) {
        return;
      }
      next();
    }
  };

  function parseVarSections(): VarDecl[] {
    const decls: VarDecl[] = [];
    while (isKw('VAR') || isKw('VAR_INPUT') || isKw('VAR_OUTPUT')) {
      const secTok = next();
      const section = secTok.upper as VarDecl['section'];
      while (peek().kind !== 'EOF' && !isKw('END_VAR')) {
        if (peek().kind === 'IDENT' && UNSUPPORTED_KEYWORDS.has(peek().upper)) {
          error(peek(), `Keyword "${peek().value}" is not supported in this simulator.`);
          synchronize();
          continue;
        }
        if (peek().kind !== 'IDENT') {
          error(peek(), `Expected variable name inside ${section} block.`);
          synchronize();
          continue;
        }
        const names: Token[] = [next()];
        while (isPunc(',')) {
          next();
          if (peek().kind === 'IDENT') names.push(next());
          else error(peek(), 'Expected variable name after ",".');
        }

        let address: string | undefined;
        if (isKw('AT')) {
          next();
          if (peek().kind === 'ADDRESS') {
            address = next().upper;
          } else {
            error(peek(), 'Expected I/O address (e.g. %IX0.0 or %QX0.0) after AT.');
          }
        }

        expectPunc(':', 'Expected ":" before variable data type.');
        if (peek().kind === 'IDENT' && UNSUPPORTED_KEYWORDS.has(peek().upper)) {
          error(peek(), `Data type "${peek().value}" is not supported in this simulator.`);
          synchronize();
          continue;
        }
        const typeTok = peek().kind === 'IDENT' ? next() : peek();
        if (typeTok.kind !== 'IDENT') {
          error(typeTok, 'Expected data type (BOOL, INT, DINT, REAL, TIME, TON, TOF, TP, CTU, CTD).');
        }
        let initializer: Expr | undefined;
        if (isOp(':=')) {
          next();
          initializer = parseExpr();
        }
        expectPunc(';', 'Expected ";" at the end of variable declaration.');
        for (const nm of names) {
          decls.push({
            name: nm.value,
            section,
            dataType: typeTok.upper,
            address,
            initializer,
            line: nm.line,
            column: nm.column,
          });
        }
      }
      expectKw('END_VAR');
    }
    return decls;
  }

  function parseCallArgs(): CallArg[] {
    const args: CallArg[] = [];
    if (isPunc(')')) return args;
    while (peek().kind !== 'EOF') {
      if (peek().kind === 'IDENT' && (isOp(':=', 1) || isOp('=>', 1))) {
        const nameTok = next();
        const opTok = next();
        const value = parseExpr();
        args.push({ name: nameTok.value, value, isOutput: opTok.value === '=>' });
      } else {
        args.push({ value: parseExpr() });
      }
      if (isPunc(',')) {
        next();
        continue;
      }
      break;
    }
    return args;
  }

  function parseStatements(stopKeywords: string[]): Stmt[] {
    const stmts: Stmt[] = [];
    while (peek().kind !== 'EOF') {
      if (stopKeywords.some((kw) => isKw(kw))) break;
      const before = pos;
      const stmt = parseStatement();
      if (stmt) stmts.push(stmt);
      if (pos === before) {
        error(peek(), `Unexpected token "${peek().value}".`);
        next();
      }
    }
    return stmts;
  }

  function parseStatement(): Stmt | null {
    const tok = peek();
    if (tok.kind === 'IDENT' && UNSUPPORTED_KEYWORDS.has(tok.upper)) {
      error(tok, `Construct "${tok.value}" is not supported in this virtual PLC simulator.`);
      synchronize();
      return null;
    }

    if (isKw('IF')) {
      const start = next();
      const cond = parseExpr();
      expectKw('THEN');
      const body = parseStatements(['ELSIF', 'ELSE', 'END_IF']);
      const branches = [{ cond, body }];
      while (isKw('ELSIF')) {
        next();
        const eCond = parseExpr();
        expectKw('THEN');
        const eBody = parseStatements(['ELSIF', 'ELSE', 'END_IF']);
        branches.push({ cond: eCond, body: eBody });
      }
      let elseBody: Stmt[] = [];
      if (isKw('ELSE')) {
        next();
        elseBody = parseStatements(['END_IF']);
      }
      expectKw('END_IF');
      expectPunc(';');
      return { kind: 'if', branches, elseBody, line: start.line, column: start.column };
    }

    if (isKw('CASE')) {
      const start = next();
      const expr = parseExpr();
      expectKw('OF');
      const cases: { values: { from: Expr; to?: Expr }[]; body: Stmt[] }[] = [];
      while (peek().kind !== 'EOF' && !isKw('ELSE') && !isKw('END_CASE')) {
        const values: { from: Expr; to?: Expr }[] = [];
        while (peek().kind !== 'EOF') {
          const from = parseExpr();
          let to: Expr | undefined;
          if (isPunc('..')) {
            next();
            to = parseExpr();
          }
          values.push({ from, to });
          if (isPunc(',')) {
            next();
            continue;
          }
          break;
        }
        expectPunc(':', 'Expected ":" after CASE label.');
        const body: Stmt[] = [];
        while (
          peek().kind !== 'EOF' &&
          !isKw('ELSE') &&
          !isKw('END_CASE') &&
          !(
            (peek().kind === 'INT' || (isOp('-') && peek(1).kind === 'INT')) &&
            (isPunc(':', 1) || isPunc(',', 1) || isPunc('..', 1) || isPunc(':', 2) || isPunc(',', 2) || isPunc('..', 2))
          )
        ) {
          const before = pos;
          const s = parseStatement();
          if (s) body.push(s);
          if (pos === before) break;
        }
        cases.push({ values, body });
      }
      let elseBody: Stmt[] = [];
      if (isKw('ELSE')) {
        next();
        elseBody = parseStatements(['END_CASE']);
      }
      expectKw('END_CASE');
      expectPunc(';');
      return { kind: 'case', expr, cases, elseBody, line: start.line, column: start.column };
    }

    if (isKw('FOR')) {
      const start = next();
      const varTok = peek().kind === 'IDENT' ? next() : peek();
      if (varTok.kind !== 'IDENT') error(varTok, 'Expected loop variable name after FOR.');
      if (isOp(':=')) next();
      else error(peek(), 'Expected ":=" in FOR loop initialization.');
      const from = parseExpr();
      expectKw('TO');
      const to = parseExpr();
      let by: Expr | undefined;
      if (isKw('BY')) {
        next();
        by = parseExpr();
      }
      expectKw('DO');
      const body = parseStatements(['END_FOR']);
      expectKw('END_FOR');
      expectPunc(';');
      return { kind: 'for', variable: varTok.value, from, to, by, body, line: start.line, column: start.column };
    }

    if (isKw('WHILE')) {
      const start = next();
      const cond = parseExpr();
      expectKw('DO');
      const body = parseStatements(['END_WHILE']);
      expectKw('END_WHILE');
      expectPunc(';');
      return { kind: 'while', cond, body, line: start.line, column: start.column };
    }

    if (isKw('REPEAT')) {
      const start = next();
      const body = parseStatements(['UNTIL', 'END_REPEAT']);
      expectKw('UNTIL');
      const until = parseExpr();
      expectKw('END_REPEAT');
      expectPunc(';');
      return { kind: 'repeat', body, until, line: start.line, column: start.column };
    }

    if (isKw('EXIT')) {
      const start = next();
      expectPunc(';');
      return { kind: 'exit', line: start.line, column: start.column };
    }

    if (isKw('RETURN')) {
      const start = next();
      expectPunc(';');
      return { kind: 'return', line: start.line, column: start.column };
    }

    // Direct hardware address assignment %QX0.0 := TRUE;
    if (tok.kind === 'ADDRESS') {
      const addrTok = next();
      if (isOp(':=')) next();
      else error(peek(), 'Expected ":=" for assignment.');
      const value = parseExpr();
      expectPunc(';');
      return { kind: 'assign', target: addrTok.upper, value, line: addrTok.line, column: addrTok.column };
    }

    // Assignment, member assignment, or function block call
    if (tok.kind === 'IDENT') {
      const idTok = next();
      if (isPunc('(')) {
        next();
        const args = parseCallArgs();
        expectPunc(')');
        expectPunc(';');
        return { kind: 'call_stmt', callee: idTok.value, args, line: idTok.line, column: idTok.column };
      }
      let member: string | undefined;
      if (isPunc('.')) {
        next();
        if (peek().kind === 'IDENT') member = next().value;
        else error(peek(), 'Expected member name after ".".');
      }
      if (isOp(':=')) {
        next();
      } else if (isOp('=')) {
        error(peek(), 'Use ":=" for assignment in Structured Text ("=" is for equality comparison).');
        next();
      } else {
        error(peek(), `Expected ":=" or "(" after "${idTok.value}".`);
        synchronize();
        return null;
      }
      const value = parseExpr();
      expectPunc(';');
      return { kind: 'assign', target: idTok.value, member, value, line: idTok.line, column: idTok.column };
    }

    if (isPunc(';')) {
      next();
      return null;
    }

    error(tok, `Unexpected token "${tok.value}".`);
    synchronize();
    return null;
  }

  function parseExpr(): Expr {
    return parseOr();
  }

  function parseOr(): Expr {
    let left = parseXor();
    while (isKw('OR')) {
      const op = next();
      const right = parseXor();
      left = { kind: 'binary', op: 'OR', left, right, line: op.line, column: op.column };
    }
    return left;
  }

  function parseXor(): Expr {
    let left = parseAnd();
    while (isKw('XOR')) {
      const op = next();
      const right = parseAnd();
      left = { kind: 'binary', op: 'XOR', left, right, line: op.line, column: op.column };
    }
    return left;
  }

  function parseAnd(): Expr {
    let left = parseCompare();
    while (isKw('AND')) {
      const op = next();
      const right = parseCompare();
      left = { kind: 'binary', op: 'AND', left, right, line: op.line, column: op.column };
    }
    return left;
  }

  function parseCompare(): Expr {
    let left = parseAdd();
    while (peek().kind === 'OP' && ['=', '<>', '<', '<=', '>', '>='].includes(peek().value)) {
      const op = next();
      const right = parseAdd();
      left = { kind: 'binary', op: op.value, left, right, line: op.line, column: op.column };
    }
    return left;
  }

  function parseAdd(): Expr {
    let left = parseMul();
    while (peek().kind === 'OP' && (peek().value === '+' || peek().value === '-')) {
      const op = next();
      const right = parseMul();
      left = { kind: 'binary', op: op.value, left, right, line: op.line, column: op.column };
    }
    return left;
  }

  function parseMul(): Expr {
    let left = parseUnary();
    while ((peek().kind === 'OP' && (peek().value === '*' || peek().value === '/')) || isKw('MOD')) {
      const op = next();
      const right = parseUnary();
      left = { kind: 'binary', op: op.upper, left, right, line: op.line, column: op.column };
    }
    return left;
  }

  function parseUnary(): Expr {
    if (isKw('NOT')) {
      const op = next();
      return { kind: 'unary', op: 'NOT', operand: parseUnary(), line: op.line, column: op.column };
    }
    if (isOp('-') || isOp('+')) {
      const op = next();
      return { kind: 'unary', op: op.value as '-' | '+', operand: parseUnary(), line: op.line, column: op.column };
    }
    return parsePrimary();
  }

  function parsePrimary(): Expr {
    const tok = peek();
    if (tok.kind === 'BOOL') {
      next();
      return { kind: 'literal', type: 'BOOL', value: tok.upper === 'TRUE', line: tok.line, column: tok.column };
    }
    if (tok.kind === 'INT') {
      next();
      return { kind: 'literal', type: 'INT', value: Number.parseInt(tok.value, 10), line: tok.line, column: tok.column };
    }
    if (tok.kind === 'REAL') {
      next();
      return { kind: 'literal', type: 'REAL', value: Number.parseFloat(tok.value), line: tok.line, column: tok.column };
    }
    if (tok.kind === 'TIME') {
      next();
      return {
        kind: 'literal',
        type: 'TIME',
        value: parseTimeLiteralMs(tok.value) ?? 0,
        line: tok.line,
        column: tok.column,
      };
    }
    if (tok.kind === 'ADDRESS') {
      next();
      return { kind: 'address', address: tok.upper, line: tok.line, column: tok.column };
    }
    if (tok.kind === 'IDENT') {
      next();
      if (isPunc('(')) {
        next();
        const args = parseCallArgs();
        expectPunc(')');
        return { kind: 'call', callee: tok.value, args, line: tok.line, column: tok.column };
      }
      if (isPunc('.')) {
        next();
        if (peek().kind === 'IDENT') {
          const prop = next();
          return { kind: 'member', object: tok.value, property: prop.value, line: tok.line, column: tok.column };
        }
        error(peek(), 'Expected member name after ".".');
      }
      return { kind: 'var', name: tok.value, line: tok.line, column: tok.column };
    }
    if (isPunc('(')) {
      next();
      const inner = parseExpr();
      expectPunc(')');
      return inner;
    }

    error(tok, `Expected expression before "${tok.value || 'end of file'}".`);
    if (tok.kind !== 'EOF') next();
    return { kind: 'literal', type: 'INT', value: 0, line: tok.line, column: tok.column };
  }

  const functions: FunctionDecl[] = [];
  const functionBlocks: FunctionBlockDecl[] = [];
  let programName = 'Main';
  let vars: VarDecl[] = [];
  let body: Stmt[] = [];
  let hasExplicitProgram = false;

  while (peek().kind !== 'EOF') {
    if (isKw('FUNCTION')) {
      const start = next();
      const nameTok = peek().kind === 'IDENT' ? next() : peek();
      if (nameTok.kind !== 'IDENT') error(nameTok, 'Expected function name.');
      expectPunc(':');
      const retTok = peek().kind === 'IDENT' ? next() : peek();
      const fnVars = parseVarSections();
      const fnBody = parseStatements(['END_FUNCTION']);
      expectKw('END_FUNCTION');
      if (isPunc(';')) next();
      functions.push({
        name: nameTok.value,
        returnType: retTok.upper,
        vars: fnVars,
        body: fnBody,
        line: start.line,
      });
    } else if (isKw('FUNCTION_BLOCK')) {
      const start = next();
      const nameTok = peek().kind === 'IDENT' ? next() : peek();
      if (nameTok.kind !== 'IDENT') error(nameTok, 'Expected function block name.');
      const fbVars = parseVarSections();
      const fbBody = parseStatements(['END_FUNCTION_BLOCK']);
      expectKw('END_FUNCTION_BLOCK');
      if (isPunc(';')) next();
      functionBlocks.push({
        name: nameTok.value,
        vars: fbVars,
        body: fbBody,
        line: start.line,
      });
    } else if (isKw('PROGRAM')) {
      next();
      if (peek().kind === 'IDENT') programName = next().value;
      else error(peek(), 'Expected program name after PROGRAM.');
      hasExplicitProgram = true;
      vars = vars.concat(parseVarSections());
      body = body.concat(parseStatements(['END_PROGRAM']));
      expectKw('END_PROGRAM');
      if (isPunc(';')) next();
    } else if (isKw('VAR') || isKw('VAR_INPUT') || isKw('VAR_OUTPUT')) {
      vars = vars.concat(parseVarSections());
    } else {
      const stmt = parseStatement();
      if (stmt) body.push(stmt);
      else if (peek().kind !== 'EOF' && !hasExplicitProgram) {
        // avoid infinite loop on malformed tokens
        if (isKw('END_PROGRAM')) {
          error(next(), 'Unexpected END_PROGRAM without matching PROGRAM.');
        }
      }
    }
  }

  return {
    ast: diagnostics.some((d) => d.severity === 'error')
      ? null
      : { programName, functions, functionBlocks, vars, body },
    diagnostics,
  };
}
