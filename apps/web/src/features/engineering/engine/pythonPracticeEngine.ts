export interface PythonExecutionOutput {
  ok: boolean;
  stdout: string;
  error?: string;
  warnings: string[];
  compileSteps: string[];
}

type PyTokenType =
  | 'ID'
  | 'NUMBER'
  | 'STRING'
  | 'FSTRING'
  | 'OP'
  | 'PUNCT'
  | 'NEWLINE'
  | 'INDENT'
  | 'DEDENT'
  | 'EOF';

interface PyToken {
  type: PyTokenType;
  val: string | number;
  line: number;
}

class PyDiagnosticError extends Error {
  line: number;
  kind: string;
  constructor(line: number, kind: string, message: string) {
    super(`Line ${line}: ${kind}: ${message}`);
    this.line = line;
    this.kind = kind;
  }
}

class ControlSignal {
  type: 'return' | 'break' | 'continue' | 'raise';
  value?: any;
  excType?: string;
  excMessage?: string;
  constructor(
    type: 'return' | 'break' | 'continue' | 'raise',
    value?: any,
    excType?: string,
    excMessage?: string
  ) {
    this.type = type;
    this.value = value;
    this.excType = excType;
    this.excMessage = excMessage;
  }
}

class PyTuple {
  items: any[];
  constructor(items: any[]) {
    this.items = items;
  }
}

class PySet {
  set: Set<any>;
  constructor(items: Iterable<any>) {
    this.set = new Set(items);
  }
}

class PyDict {
  entries: Array<[any, any]> = [];
  constructor(initial?: Array<[any, any]>) {
    if (initial) {
      for (const [k, v] of initial) this.set(k, v);
    }
  }
  private findIndex(key: any): number {
    return this.entries.findIndex(([k]) => pyEquals(k, key));
  }
  has(key: any): boolean {
    return this.findIndex(key) >= 0;
  }
  get(key: any, fallback?: any): any {
    const idx = this.findIndex(key);
    return idx >= 0 ? this.entries[idx][1] : fallback;
  }
  set(key: any, val: any): void {
    const idx = this.findIndex(key);
    if (idx >= 0) this.entries[idx][1] = val;
    else this.entries.push([key, val]);
  }
  delete(key: any): any {
    const idx = this.findIndex(key);
    if (idx < 0) return undefined;
    const [[, v]] = this.entries.splice(idx, 1);
    return v;
  }
}

class PyClass {
  name: string;
  methods: Map<string, PyFunction> = new Map();
  attrs: Record<string, any> = {};
  constructor(name: string) {
    this.name = name;
  }
}

class PyInstance {
  cls: PyClass;
  attrs: Record<string, any> = {};
  constructor(cls: PyClass) {
    this.cls = cls;
  }
}

interface PyParam {
  name: string;
  defaultNode?: PyExpr;
}

type PyFunction = {
  kind: 'builtin';
  name: string;
  fn: (args: any[], kwargs: Record<string, any>, line: number, interp: PyInterpreter) => any;
} | {
  kind: 'user';
  name: string;
  params: PyParam[];
  body: PyStmt[];
  closure: PyEnv;
} | {
  kind: 'lambda';
  params: PyParam[];
  expr: PyExpr;
  closure: PyEnv;
} | {
  kind: 'bound';
  self: any;
  method: PyFunction;
};

class PyEnv {
  vars: Map<string, any> = new Map();
  parent?: PyEnv;
  constructor(parent?: PyEnv) {
    this.parent = parent;
  }
  get(name: string): { found: boolean; val: any } {
    if (this.vars.has(name)) return { found: true, val: this.vars.get(name) };
    if (this.parent) return this.parent.get(name);
    return { found: false, val: undefined };
  }
  setLocal(name: string, val: any) {
    this.vars.set(name, val);
  }
}

function pyEquals(a: any, b: any): boolean {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'boolean') return a === (b ? 1 : 0);
  if (typeof a === 'boolean' && typeof b === 'number') return (a ? 1 : 0) === b;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, i) => pyEquals(item, b[i]));
  }
  if (a instanceof PyTuple && b instanceof PyTuple) {
    return a.items.length === b.items.length && a.items.every((item, i) => pyEquals(item, b.items[i]));
  }
  if (a instanceof PyDict && b instanceof PyDict) {
    return (
      a.entries.length === b.entries.length &&
      a.entries.every(([k, v]) => b.has(k) && pyEquals(v, b.get(k)))
    );
  }
  return false;
}

function pyTruthy(v: any): boolean {
  if (v === null || v === undefined || v === false) return false;
  if (typeof v === 'number') return v !== 0 && !Number.isNaN(v);
  if (typeof v === 'string') return v.length > 0;
  if (Array.isArray(v)) return v.length > 0;
  if (v instanceof PyTuple) return v.items.length > 0;
  if (v instanceof PySet) return v.set.size > 0;
  if (v instanceof PyDict) return v.entries.length > 0;
  return true;
}

function pyRepr(v: any): string {
  if (v === null || v === undefined) return 'None';
  if (typeof v === 'boolean') return v ? 'True' : 'False';
  if (typeof v === 'number') {
    if (Number.isNaN(v)) return 'nan';
    if (!Number.isFinite(v)) return v > 0 ? 'inf' : '-inf';
    return String(v);
  }
  if (typeof v === 'string') {
    const escaped = v.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    return `'${escaped}'`;
  }
  if (Array.isArray(v)) return `[${v.map(pyRepr).join(', ')}]`;
  if (v instanceof PyTuple) {
    if (v.items.length === 1) return `(${pyRepr(v.items[0])},)`;
    return `(${v.items.map(pyRepr).join(', ')})`;
  }
  if (v instanceof PySet) {
    if (v.set.size === 0) return 'set()';
    return `{${Array.from(v.set).map(pyRepr).join(', ')}}`;
  }
  if (v instanceof PyDict) {
    return `{${v.entries.map(([k, val]) => `${pyRepr(k)}: ${pyRepr(val)}`).join(', ')}}`;
  }
  if (v instanceof PyClass) return `<class '${v.name}'>`;
  if (v instanceof PyInstance) return `<${v.cls.name} object>`;
  if (v && typeof v === 'object' && v.kind) {
    return `<function ${v.name || 'lambda'}>`;
  }
  return String(v);
}

function pyStr(v: any): string {
  if (typeof v === 'string') return v;
  return pyRepr(v);
}

function pyTypeName(v: any): string {
  if (v === null || v === undefined) return 'NoneType';
  if (typeof v === 'boolean') return 'bool';
  if (typeof v === 'number') return Number.isInteger(v) ? 'int' : 'float';
  if (typeof v === 'string') return 'str';
  if (Array.isArray(v)) return 'list';
  if (v instanceof PyTuple) return 'tuple';
  if (v instanceof PySet) return 'set';
  if (v instanceof PyDict) return 'dict';
  if (v instanceof PyInstance) return v.cls.name;
  if (v instanceof PyClass) return 'type';
  return 'function';
}

function toIterable(v: any, line: number): any[] {
  if (Array.isArray(v)) return v;
  if (v instanceof PyTuple) return v.items;
  if (v instanceof PySet) return Array.from(v.set);
  if (v instanceof PyDict) return v.entries.map(([k]) => k);
  if (typeof v === 'string') return Array.from(v);
  throw new PyDiagnosticError(line, 'TypeError', `'${pyTypeName(v)}' object is not iterable`);
}

const MULTICHAR_OPS = ['**=', '//=', '<<=', '>>=', '**', '//', '<<', '>>', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '%=', '->', ':='];
const SINGLE_OPS = new Set(['+', '-', '*', '/', '%', '=', '<', '>', '&', '|', '^', '~', '!', '@']);
const PUNCT_SET = new Set(['(', ')', '[', ']', '{', '}', ':', ',', '.', ';']);

function tokenizePython(src: string): { tokens: PyToken[]; warnings: string[] } {
  const warnings: string[] = [];
  const normalized = src.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const tokens: PyToken[] = [];
  const indentStack: number[] = [0];
  let bracketDepth = 0;
  let openBracketStack: Array<{ ch: string; line: number }> = [];

  let i = 0;
  const len = normalized.length;
  let currentLine = 1;
  let atLineStart = true;

  // Quick validation against common pasted C code or stray braces mismatch later
  for (let idx = 0; idx < lines.length; idx++) {
    const trimmed = lines[idx].trim();
    if (/^#include\s*[<"]/.test(trimmed)) {
      throw new PyDiagnosticError(
        idx + 1,
        'SyntaxError',
        "'#include' is C/C++ syntax, not Python. Use 'import module' in Python or switch the compiler to C."
      );
    }
  }

  while (i < len) {
    const ch = normalized[i];

    // Handle indentation at the start of a physical line (only when outside brackets)
    if (atLineStart) {
      let spaces = 0;
      let sawTab = false;
      let sawSpace = false;
      let j = i;
      while (j < len && (normalized[j] === ' ' || normalized[j] === '\t')) {
        if (normalized[j] === '\t') {
          sawTab = true;
          spaces += 4;
        } else {
          sawSpace = true;
          spaces += 1;
        }
        j++;
      }

      // Skip blank or comment-only lines without changing indentation
      if (j >= len || normalized[j] === '\n' || normalized[j] === '#') {
        if (j < len && normalized[j] === '#') {
          while (j < len && normalized[j] !== '\n') j++;
        }
        if (j < len && normalized[j] === '\n') {
          currentLine++;
          j++;
        }
        i = j;
        atLineStart = true;
        continue;
      }

      if (sawTab && sawSpace) {
        warnings.push(`Line ${currentLine}: Mixed tabs and spaces detected; converted tabs to 4 spaces.`);
      }

      if (bracketDepth === 0) {
        const top = indentStack[indentStack.length - 1];
        if (spaces > top) {
          indentStack.push(spaces);
          tokens.push({ type: 'INDENT', val: 'INDENT', line: currentLine });
        } else if (spaces < top) {
          while (indentStack.length > 1 && indentStack[indentStack.length - 1] > spaces) {
            indentStack.pop();
            tokens.push({ type: 'DEDENT', val: 'DEDENT', line: currentLine });
          }
          if (indentStack[indentStack.length - 1] !== spaces) {
            throw new PyDiagnosticError(
              currentLine,
              'IndentationError',
              'unindent does not match any outer indentation level'
            );
          }
        }
      }

      i = j;
      atLineStart = false;
      continue;
    }

    if (ch === ' ' || ch === '\t') {
      i++;
      continue;
    }

    if (ch === '\\' && normalized[i + 1] === '\n') {
      i += 2;
      currentLine++;
      continue;
    }

    if (ch === '#') {
      while (i < len && normalized[i] !== '\n') i++;
      continue;
    }

    if (ch === '\n') {
      if (bracketDepth === 0 && tokens.length > 0 && tokens[tokens.length - 1].type !== 'NEWLINE') {
        tokens.push({ type: 'NEWLINE', val: '\\n', line: currentLine });
      }
      currentLine++;
      i++;
      atLineStart = true;
      continue;
    }

    // String prefixes: f, r, fr, rf, b
    const prefixMatch = normalized.slice(i).match(/^([fFrRuUbB]{1,2})(?=['"])/);
    let isFString = false;
    let isRaw = false;
    let strStart = i;
    if (prefixMatch) {
      const p = prefixMatch[1].toLowerCase();
      isFString = p.includes('f');
      isRaw = p.includes('r');
      strStart = i + p.length;
    }

    if (normalized[strStart] === '"' || normalized[strStart] === "'") {
      const quote = normalized[strStart];
      const isTriple =
        normalized[strStart + 1] === quote && normalized[strStart + 2] === quote;
      const startLine = currentLine;
      i = strStart + (isTriple ? 3 : 1);
      let strVal = '';
      let closed = false;
      while (i < len) {
        if (isTriple) {
          if (
            normalized[i] === quote &&
            normalized[i + 1] === quote &&
            normalized[i + 2] === quote
          ) {
            i += 3;
            closed = true;
            break;
          }
          if (normalized[i] === '\\' && !isRaw && i + 1 < len) {
            const esc = normalized[i + 1];
            if (esc === 'n') strVal += '\n';
            else if (esc === 't') strVal += '\t';
            else if (esc === 'r') strVal += '\r';
            else strVal += esc;
            if (esc === '\n') currentLine++;
            i += 2;
            continue;
          }
          if (normalized[i] === '\n') currentLine++;
          strVal += normalized[i++];
        } else {
          if (normalized[i] === '\n') break;
          if (normalized[i] === quote) {
            i++;
            closed = true;
            break;
          }
          if (normalized[i] === '\\' && !isRaw && i + 1 < len) {
            const esc = normalized[i + 1];
            if (esc === 'n') strVal += '\n';
            else if (esc === 't') strVal += '\t';
            else if (esc === 'r') strVal += '\r';
            else strVal += esc;
            i += 2;
            continue;
          }
          strVal += normalized[i++];
        }
      }
      if (!closed) {
        throw new PyDiagnosticError(startLine, 'SyntaxError', 'unterminated string literal');
      }
      tokens.push({
        type: isFString ? 'FSTRING' : 'STRING',
        val: strVal,
        line: startLine,
      });
      continue;
    }

    // Numbers (int, float, scientific, 0x, 0b, 0o)
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(normalized[i + 1] || ''))) {
      const start = i;
      if (ch === '0' && /[xXbBoO]/.test(normalized[i + 1] || '')) {
        const baseCh = normalized[i + 1].toLowerCase();
        i += 2;
        const digitRe =
          baseCh === 'x' ? /[0-9a-fA-F_]/ : baseCh === 'b' ? /[01_]/ : /[0-7_]/;
        const bodyStart = i;
        while (i < len && digitRe.test(normalized[i])) i++;
        const cleanDigits = normalized.slice(bodyStart, i).replace(/_/g, '');
        if (!cleanDigits) {
          throw new PyDiagnosticError(currentLine, 'SyntaxError', 'invalid integer literal');
        }
        const radix = baseCh === 'x' ? 16 : baseCh === 'b' ? 2 : 8;
        tokens.push({ type: 'NUMBER', val: parseInt(cleanDigits, radix), line: currentLine });
        continue;
      }
      while (i < len && /[0-9._]/.test(normalized[i])) {
        if (normalized[i] === '.' && normalized.slice(start, i).includes('.')) break;
        i++;
      }
      if ((normalized[i] === 'e' || normalized[i] === 'E') && /[+\-0-9]/.test(normalized[i + 1] || '')) {
        i++;
        if (normalized[i] === '+' || normalized[i] === '-') i++;
        while (i < len && /[0-9_]/.test(normalized[i])) i++;
      }
      const numRaw = normalized.slice(start, i).replace(/_/g, '');
      const parsed = Number(numRaw);
      if (Number.isNaN(parsed)) {
        throw new PyDiagnosticError(currentLine, 'SyntaxError', `invalid numeric literal '${numRaw}'`);
      }
      tokens.push({ type: 'NUMBER', val: parsed, line: currentLine });
      continue;
    }

    // Identifiers & keywords
    if (/[A-Za-z_]/.test(ch)) {
      const start = i;
      while (i < len && /[A-Za-z0-9_]/.test(normalized[i])) i++;
      tokens.push({ type: 'ID', val: normalized.slice(start, i), line: currentLine });
      continue;
    }

    // Multi-char operators
    const twoOrThree = normalized.slice(i, i + 3);
    const matchedMulti = MULTICHAR_OPS.find((op) => twoOrThree.startsWith(op));
    if (matchedMulti) {
      tokens.push({ type: 'OP', val: matchedMulti, line: currentLine });
      i += matchedMulti.length;
      continue;
    }

    if (PUNCT_SET.has(ch)) {
      if (ch === '(' || ch === '[' || ch === '{') {
        bracketDepth++;
        openBracketStack.push({ ch, line: currentLine });
      } else if (ch === ')' || ch === ']' || ch === '}') {
        bracketDepth = Math.max(0, bracketDepth - 1);
        const last = openBracketStack.pop();
        const matching: Record<string, string> = { '(': ')', '[': ']', '{': '}' };
        if (!last || matching[last.ch] !== ch) {
          throw new PyDiagnosticError(currentLine, 'SyntaxError', `unmatched '${ch}'`);
        }
      }
      tokens.push({ type: 'PUNCT', val: ch, line: currentLine });
      i++;
      continue;
    }

    if (SINGLE_OPS.has(ch)) {
      tokens.push({ type: 'OP', val: ch, line: currentLine });
      i++;
      continue;
    }

    throw new PyDiagnosticError(currentLine, 'SyntaxError', `invalid character '${ch}'`);
  }

  if (openBracketStack.length > 0) {
    const unclosed = openBracketStack[openBracketStack.length - 1];
    throw new PyDiagnosticError(
      unclosed.line,
      'SyntaxError',
      `'${unclosed.ch}' was never closed`
    );
  }

  if (tokens.length > 0 && tokens[tokens.length - 1].type !== 'NEWLINE' && tokens[tokens.length - 1].type !== 'DEDENT') {
    tokens.push({ type: 'NEWLINE', val: '\\n', line: currentLine });
  }
  while (indentStack.length > 1) {
    indentStack.pop();
    tokens.push({ type: 'DEDENT', val: 'DEDENT', line: currentLine });
  }
  tokens.push({ type: 'EOF', val: 'EOF', line: currentLine });

  return { tokens, warnings };
}

type PyExpr =
  | { kind: 'literal'; value: any; line: number }
  | { kind: 'fstring'; template: string; line: number }
  | { kind: 'var'; name: string; line: number }
  | { kind: 'list'; items: PyExpr[]; line: number }
  | { kind: 'tuple'; items: PyExpr[]; line: number }
  | { kind: 'set'; items: PyExpr[]; line: number }
  | { kind: 'dict'; entries: Array<{ key: PyExpr; val: PyExpr }>; line: number }
  | { kind: 'comp'; elem: PyExpr; target: string[]; iter: PyExpr; cond?: PyExpr; mode: 'list' | 'set'; line: number }
  | { kind: 'dictComp'; keyExpr: PyExpr; valExpr: PyExpr; target: string[]; iter: PyExpr; cond?: PyExpr; line: number }
  | { kind: 'unary'; op: string; right: PyExpr; line: number }
  | { kind: 'bin'; op: string; left: PyExpr; right: PyExpr; line: number }
  | { kind: 'compare'; left: PyExpr; ops: Array<{ op: string; right: PyExpr }>; line: number }
  | { kind: 'bool'; op: 'and' | 'or'; left: PyExpr; right: PyExpr; line: number }
  | { kind: 'ternary'; body: PyExpr; test: PyExpr; orelse: PyExpr; line: number }
  | { kind: 'call'; callee: PyExpr; args: Array<{ name?: string; value: PyExpr }>; line: number }
  | { kind: 'attr'; obj: PyExpr; name: string; line: number }
  | { kind: 'index'; obj: PyExpr; index?: PyExpr; start?: PyExpr; stop?: PyExpr; step?: PyExpr; isSlice: boolean; line: number }
  | { kind: 'lambda'; params: PyParam[]; body: PyExpr; line: number };

type PyStmt =
  | { kind: 'pass'; line: number }
  | { kind: 'break'; line: number }
  | { kind: 'continue'; line: number }
  | { kind: 'return'; value?: PyExpr; line: number }
  | { kind: 'raise'; value?: PyExpr; line: number }
  | { kind: 'expr'; expr: PyExpr; line: number }
  | { kind: 'assign'; targets: PyExpr[]; value: PyExpr; line: number }
  | { kind: 'augAssign'; target: PyExpr; op: string; value: PyExpr; line: number }
  | { kind: 'if'; branches: Array<{ test: PyExpr; body: PyStmt[] }>; elseBody?: PyStmt[]; line: number }
  | { kind: 'for'; targets: string[]; iter: PyExpr; body: PyStmt[]; elseBody?: PyStmt[]; line: number }
  | { kind: 'while'; test: PyExpr; body: PyStmt[]; elseBody?: PyStmt[]; line: number }
  | { kind: 'def'; name: string; params: PyParam[]; body: PyStmt[]; line: number }
  | { kind: 'class'; name: string; body: PyStmt[]; line: number }
  | { kind: 'try'; body: PyStmt[]; handlers: Array<{ excType?: string; varName?: string; body: PyStmt[] }>; finallyBody?: PyStmt[]; line: number }
  | { kind: 'import'; items: Array<{ module: string; alias?: string }>; fromModule?: string; line: number };

class PyParser {
  tokens: PyToken[];
  pos = 0;

  constructor(tokens: PyToken[]) {
    this.tokens = tokens;
  }

  peek(offset = 0): PyToken {
    return this.tokens[this.pos + offset] || { type: 'EOF', val: 'EOF', line: 1 };
  }

  next(): PyToken {
    return this.tokens[this.pos++] || { type: 'EOF', val: 'EOF', line: 1 };
  }

  match(type: PyTokenType, val?: string): boolean {
    const t = this.peek();
    if (t.type !== type) return false;
    if (val !== undefined && String(t.val) !== val) return false;
    this.next();
    return true;
  }

  expect(type: PyTokenType, val: string | undefined, hint: string): PyToken {
    const t = this.peek();
    if (t.type !== type || (val !== undefined && String(t.val) !== val)) {
      throw new PyDiagnosticError(t.line, 'SyntaxError', hint);
    }
    return this.next();
  }

  skipNewlines() {
    while (this.peek().type === 'NEWLINE') this.next();
  }

  parseProgram(): PyStmt[] {
    const stmts: PyStmt[] = [];
    this.skipNewlines();
    while (this.peek().type !== 'EOF') {
      if (this.peek().type === 'INDENT') {
        throw new PyDiagnosticError(this.peek().line, 'IndentationError', 'unexpected indent');
      }
      stmts.push(...this.parseStatement());
      this.skipNewlines();
    }
    return stmts;
  }

  parseBlock(headerLine: number): PyStmt[] {
    this.expect('PUNCT', ':', "expected ':'");
    if (this.peek().type !== 'NEWLINE') {
      // Single-line suite after colon, e.g. `if x > 0: print(x)`
      const inline = this.parseSimpleStmts();
      this.skipNewlines();
      return inline;
    }
    this.skipNewlines();
    if (this.peek().type !== 'INDENT') {
      throw new PyDiagnosticError(headerLine, 'IndentationError', 'expected an indented block');
    }
    this.next(); // consume INDENT
    const body: PyStmt[] = [];
    while (this.peek().type !== 'DEDENT' && this.peek().type !== 'EOF') {
      this.skipNewlines();
      if (this.peek().type === 'DEDENT' || this.peek().type === 'EOF') break;
      body.push(...this.parseStatement());
      this.skipNewlines();
    }
    if (this.peek().type === 'DEDENT') this.next();
    return body;
  }

  parseStatement(): PyStmt[] {
    const t = this.peek();
    if (t.type === 'ID') {
      const kw = String(t.val);
      if (kw === 'if') return [this.parseIf()];
      if (kw === 'for') return [this.parseFor()];
      if (kw === 'while') return [this.parseWhile()];
      if (kw === 'def') return [this.parseDef()];
      if (kw === 'class') return [this.parseClass()];
      if (kw === 'try') return [this.parseTry()];
      if (kw === 'elif' || kw === 'else' || kw === 'except' || kw === 'finally') {
        throw new PyDiagnosticError(t.line, 'SyntaxError', `'${kw}' without matching block header`);
      }
    }
    return this.parseSimpleStmts();
  }

  parseSimpleStmts(): PyStmt[] {
    const out: PyStmt[] = [];
    out.push(this.parseSimpleStmt());
    while (this.match('PUNCT', ';')) {
      if (this.peek().type === 'NEWLINE' || this.peek().type === 'DEDENT' || this.peek().type === 'EOF') {
        break;
      }
      out.push(this.parseSimpleStmt());
    }
    const end = this.peek();
    if (end.type === 'NEWLINE') this.next();
    else if (end.type !== 'DEDENT' && end.type !== 'EOF') {
      throw new PyDiagnosticError(end.line, 'SyntaxError', `unexpected token '${end.val}'`);
    }
    return out;
  }

  parseSimpleStmt(): PyStmt {
    const t = this.peek();
    if (t.type === 'ID') {
      const kw = String(t.val);
      if (kw === 'pass') {
        this.next();
        return { kind: 'pass', line: t.line };
      }
      if (kw === 'break') {
        this.next();
        return { kind: 'break', line: t.line };
      }
      if (kw === 'continue') {
        this.next();
        return { kind: 'continue', line: t.line };
      }
      if (kw === 'return') {
        this.next();
        if (this.peek().type === 'NEWLINE' || this.peek().type === 'PUNCT' && (this.peek().val === ';' || this.peek().val === ')') || this.peek().type === 'EOF') {
          return { kind: 'return', line: t.line };
        }
        return { kind: 'return', value: this.parseTupleOrExpr(), line: t.line };
      }
      if (kw === 'raise') {
        this.next();
        if (this.peek().type === 'NEWLINE' || this.peek().type === 'EOF') {
          return { kind: 'raise', line: t.line };
        }
        return { kind: 'raise', value: this.parseExpr(), line: t.line };
      }
      if (kw === 'import' || kw === 'from') {
        return this.parseImport();
      }
    }

    const first = this.parseTupleOrExpr();
    if (this.match('OP', '=')) {
      const targets: PyExpr[] = [first];
      while (true) {
        const rhs = this.parseTupleOrExpr();
        if (this.match('OP', '=')) {
          targets.push(rhs);
        } else {
          return { kind: 'assign', targets, value: rhs, line: t.line };
        }
      }
    }

    const augOps = ['+=', '-=', '*=', '/=', '//=', '%=', '**='];
    if (this.peek().type === 'OP' && augOps.includes(String(this.peek().val))) {
      const op = String(this.next().val);
      const val = this.parseTupleOrExpr();
      return { kind: 'augAssign', target: first, op, value: val, line: t.line };
    }

    return { kind: 'expr', expr: first, line: t.line };
  }

  parseImport(): PyStmt {
    const start = this.next();
    if (start.val === 'from') {
      const mod = String(this.expect('ID', undefined, 'expected module name after from').val);
      this.expect('ID', 'import', "expected 'import' after module name");
      const items: Array<{ module: string; alias?: string }> = [];
      do {
        const name = String(this.expect('ID', undefined, 'expected symbol name in import').val);
        let alias: string | undefined;
        if (this.match('ID', 'as')) {
          alias = String(this.expect('ID', undefined, 'expected alias after as').val);
        }
        items.push({ module: name, alias });
      } while (this.match('PUNCT', ','));
      return { kind: 'import', items, fromModule: mod, line: start.line };
    }
    const items: Array<{ module: string; alias?: string }> = [];
    do {
      const mod = String(this.expect('ID', undefined, 'expected module name after import').val);
      let alias: string | undefined;
      if (this.match('ID', 'as')) {
        alias = String(this.expect('ID', undefined, 'expected alias after as').val);
      }
      items.push({ module: mod, alias });
    } while (this.match('PUNCT', ','));
    return { kind: 'import', items, line: start.line };
  }

  parseIf(): PyStmt {
    const start = this.next();
    const branches: Array<{ test: PyExpr; body: PyStmt[] }> = [];
    branches.push({ test: this.parseExpr(), body: this.parseBlock(start.line) });
    while (this.peek().type === 'ID' && this.peek().val === 'elif') {
      const elifTok = this.next();
      branches.push({ test: this.parseExpr(), body: this.parseBlock(elifTok.line) });
    }
    let elseBody: PyStmt[] | undefined;
    if (this.peek().type === 'ID' && this.peek().val === 'else') {
      const elseTok = this.next();
      elseBody = this.parseBlock(elseTok.line);
    }
    return { kind: 'if', branches, elseBody, line: start.line };
  }

  parseFor(): PyStmt {
    const start = this.next();
    const targets: string[] = [];
    do {
      const id = this.expect('ID', undefined, 'expected loop variable name after for');
      targets.push(String(id.val));
    } while (this.match('PUNCT', ','));
    this.expect('ID', 'in', "expected 'in' in for loop");
    const iter = this.parseTupleOrExpr();
    const body = this.parseBlock(start.line);
    let elseBody: PyStmt[] | undefined;
    if (this.peek().type === 'ID' && this.peek().val === 'else') {
      const elseTok = this.next();
      elseBody = this.parseBlock(elseTok.line);
    }
    return { kind: 'for', targets, iter, body, elseBody, line: start.line };
  }

  parseWhile(): PyStmt {
    const start = this.next();
    const test = this.parseExpr();
    const body = this.parseBlock(start.line);
    let elseBody: PyStmt[] | undefined;
    if (this.peek().type === 'ID' && this.peek().val === 'else') {
      const elseTok = this.next();
      elseBody = this.parseBlock(elseTok.line);
    }
    return { kind: 'while', test, body, elseBody, line: start.line };
  }

  parseParamList(): PyParam[] {
    this.expect('PUNCT', '(', "expected '(' in parameter list");
    const params: PyParam[] = [];
    while (!this.match('PUNCT', ')')) {
      const pTok = this.expect('ID', undefined, 'expected parameter name');
      let defaultNode: PyExpr | undefined;
      if (this.match('OP', '=')) {
        defaultNode = this.parseExpr();
      }
      params.push({ name: String(pTok.val), defaultNode });
      if (!this.match('PUNCT', ',')) {
        this.expect('PUNCT', ')', "expected ',' or ')' in parameter list");
        break;
      }
    }
    return params;
  }

  parseDef(): PyStmt {
    const start = this.next();
    const nameTok = this.expect('ID', undefined, 'expected function name after def');
    const params = this.parseParamList();
    const body = this.parseBlock(start.line);
    return { kind: 'def', name: String(nameTok.val), params, body, line: start.line };
  }

  parseClass(): PyStmt {
    const start = this.next();
    const nameTok = this.expect('ID', undefined, 'expected class name after class');
    if (this.match('PUNCT', '(')) {
      while (!this.match('PUNCT', ')') && this.peek().type !== 'EOF') this.next();
    }
    const body = this.parseBlock(start.line);
    return { kind: 'class', name: String(nameTok.val), body, line: start.line };
  }

  parseTry(): PyStmt {
    const start = this.next();
    const body = this.parseBlock(start.line);
    const handlers: Array<{ excType?: string; varName?: string; body: PyStmt[] }> = [];
    while (this.peek().type === 'ID' && this.peek().val === 'except') {
      const exTok = this.next();
      let excType: string | undefined;
      let varName: string | undefined;
      if (this.peek().type === 'ID') {
        excType = String(this.next().val);
        if (this.match('ID', 'as')) {
          varName = String(this.expect('ID', undefined, 'expected exception variable name').val);
        }
      }
      handlers.push({ excType, varName, body: this.parseBlock(exTok.line) });
    }
    let finallyBody: PyStmt[] | undefined;
    if (this.peek().type === 'ID' && this.peek().val === 'finally') {
      const fTok = this.next();
      finallyBody = this.parseBlock(fTok.line);
    }
    if (handlers.length === 0 && !finallyBody) {
      throw new PyDiagnosticError(start.line, 'SyntaxError', "expected 'except' or 'finally' block");
    }
    return { kind: 'try', body, handlers, finallyBody, line: start.line };
  }

  parseTupleOrExpr(): PyExpr {
    const first = this.parseExpr();
    if (!this.match('PUNCT', ',')) return first;
    const items: PyExpr[] = [first];
    if (
      this.peek().type === 'NEWLINE' ||
      this.peek().type === 'EOF' ||
      (this.peek().type === 'OP' && this.peek().val === '=')
    ) {
      return { kind: 'tuple', items, line: first.line };
    }
    items.push(this.parseExpr());
    while (this.match('PUNCT', ',')) {
      if (
        this.peek().type === 'NEWLINE' ||
        this.peek().type === 'EOF' ||
        (this.peek().type === 'OP' && this.peek().val === '=')
      ) {
        break;
      }
      items.push(this.parseExpr());
    }
    return { kind: 'tuple', items, line: first.line };
  }

  parseExpr(): PyExpr {
    if (this.peek().type === 'ID' && this.peek().val === 'lambda') {
      const lTok = this.next();
      const params: PyParam[] = [];
      if (this.peek().type !== 'PUNCT' || this.peek().val !== ':') {
        do {
          const p = this.expect('ID', undefined, 'expected lambda parameter');
          let defaultNode: PyExpr | undefined;
          if (this.match('OP', '=')) defaultNode = this.parseExpr();
          params.push({ name: String(p.val), defaultNode });
        } while (this.match('PUNCT', ','));
      }
      this.expect('PUNCT', ':', "expected ':' in lambda");
      return { kind: 'lambda', params, body: this.parseExpr(), line: lTok.line };
    }

    const body = this.parseOr();
    if (this.peek().type === 'ID' && this.peek().val === 'if') {
      const ifTok = this.next();
      const test = this.parseOr();
      this.expect('ID', 'else', "expected 'else' in conditional expression");
      const orelse = this.parseExpr();
      return { kind: 'ternary', body, test, orelse, line: ifTok.line };
    }
    return body;
  }

  parseOr(): PyExpr {
    let left = this.parseAnd();
    while (this.match('ID', 'or')) {
      left = { kind: 'bool', op: 'or', left, right: this.parseAnd(), line: left.line };
    }
    return left;
  }

  parseAnd(): PyExpr {
    let left = this.parseNot();
    while (this.match('ID', 'and')) {
      left = { kind: 'bool', op: 'and', left, right: this.parseNot(), line: left.line };
    }
    return left;
  }

  parseNot(): PyExpr {
    if (this.peek().type === 'ID' && this.peek().val === 'not') {
      const tok = this.next();
      return { kind: 'unary', op: 'not', right: this.parseNot(), line: tok.line };
    }
    return this.parseCompare();
  }

  parseCompare(): PyExpr {
    const left = this.parseBitOr();
    const ops: Array<{ op: string; right: PyExpr }> = [];
    while (true) {
      const t = this.peek();
      if (t.type === 'OP' && ['==', '!=', '<', '<=', '>', '>='].includes(String(t.val))) {
        this.next();
        ops.push({ op: String(t.val), right: this.parseBitOr() });
      } else if (t.type === 'ID' && (t.val === 'in' || t.val === 'is')) {
        this.next();
        if (t.val === 'is' && this.match('ID', 'not')) {
          ops.push({ op: 'is not', right: this.parseBitOr() });
        } else {
          ops.push({ op: String(t.val), right: this.parseBitOr() });
        }
      } else if (t.type === 'ID' && t.val === 'not' && this.peek(1).type === 'ID' && this.peek(1).val === 'in') {
        this.next();
        this.next();
        ops.push({ op: 'not in', right: this.parseBitOr() });
      } else {
        break;
      }
    }
    if (ops.length === 0) return left;
    return { kind: 'compare', left, ops, line: left.line };
  }

  parseBitOr(): PyExpr {
    let left = this.parseBitXor();
    while (this.match('OP', '|')) {
      left = { kind: 'bin', op: '|', left, right: this.parseBitXor(), line: left.line };
    }
    return left;
  }

  parseBitXor(): PyExpr {
    let left = this.parseBitAnd();
    while (this.match('OP', '^')) {
      left = { kind: 'bin', op: '^', left, right: this.parseBitAnd(), line: left.line };
    }
    return left;
  }

  parseBitAnd(): PyExpr {
    let left = this.parseShift();
    while (this.match('OP', '&')) {
      left = { kind: 'bin', op: '&', left, right: this.parseShift(), line: left.line };
    }
    return left;
  }

  parseShift(): PyExpr {
    let left = this.parseAdd();
    while (this.peek().type === 'OP' && (this.peek().val === '<<' || this.peek().val === '>>')) {
      const op = String(this.next().val);
      left = { kind: 'bin', op, left, right: this.parseAdd(), line: left.line };
    }
    return left;
  }

  parseAdd(): PyExpr {
    let left = this.parseMul();
    while (this.peek().type === 'OP' && (this.peek().val === '+' || this.peek().val === '-')) {
      const op = String(this.next().val);
      left = { kind: 'bin', op, left, right: this.parseMul(), line: left.line };
    }
    return left;
  }

  parseMul(): PyExpr {
    let left = this.parseUnary();
    while (this.peek().type === 'OP' && ['*', '/', '//', '%'].includes(String(this.peek().val))) {
      const op = String(this.next().val);
      left = { kind: 'bin', op, left, right: this.parseUnary(), line: left.line };
    }
    return left;
  }

  parseUnary(): PyExpr {
    if (this.peek().type === 'OP' && ['+', '-', '~'].includes(String(this.peek().val))) {
      const tok = this.next();
      return { kind: 'unary', op: String(tok.val), right: this.parseUnary(), line: tok.line };
    }
    return this.parsePower();
  }

  parsePower(): PyExpr {
    const left = this.parsePostfix();
    if (this.match('OP', '**')) {
      return { kind: 'bin', op: '**', left, right: this.parseUnary(), line: left.line };
    }
    return left;
  }

  parsePostfix(): PyExpr {
    let expr = this.parsePrimary();
    while (true) {
      if (this.match('PUNCT', '(')) {
        const args: Array<{ name?: string; value: PyExpr }> = [];
        while (!this.match('PUNCT', ')')) {
          if (this.peek().type === 'ID' && this.peek(1).type === 'OP' && this.peek(1).val === '=') {
            const name = String(this.next().val);
            this.next();
            args.push({ name, value: this.parseExpr() });
          } else {
            args.push({ value: this.parseExpr() });
          }
          if (!this.match('PUNCT', ',')) {
            this.expect('PUNCT', ')', "expected ')' after function arguments");
            break;
          }
        }
        expr = { kind: 'call', callee: expr, args, line: expr.line };
      } else if (this.match('PUNCT', '.')) {
        const attr = this.expect('ID', undefined, "expected attribute name after '.'");
        expr = { kind: 'attr', obj: expr, name: String(attr.val), line: attr.line };
      } else if (this.match('PUNCT', '[')) {
        const startExpr = this.peek().type === 'PUNCT' && this.peek().val === ':' ? undefined : this.parseExpr();
        if (this.match('PUNCT', ':')) {
          const stopExpr =
            (this.peek().type === 'PUNCT' && (this.peek().val === ':' || this.peek().val === ']'))
              ? undefined
              : this.parseExpr();
          let stepExpr: PyExpr | undefined;
          if (this.match('PUNCT', ':')) {
            stepExpr = this.peek().type === 'PUNCT' && this.peek().val === ']' ? undefined : this.parseExpr();
          }
          this.expect('PUNCT', ']', "expected ']' closing slice");
          expr = {
            kind: 'index',
            obj: expr,
            start: startExpr,
            stop: stopExpr,
            step: stepExpr,
            isSlice: true,
            line: expr.line,
          };
        } else {
          this.expect('PUNCT', ']', "expected ']'");
          expr = { kind: 'index', obj: expr, index: startExpr, isSlice: false, line: expr.line };
        }
      } else {
        break;
      }
    }
    return expr;
  }

  parsePrimary(): PyExpr {
    const t = this.next();
    if (t.type === 'NUMBER') return { kind: 'literal', value: t.val, line: t.line };
    if (t.type === 'STRING') return { kind: 'literal', value: String(t.val), line: t.line };
    if (t.type === 'FSTRING') return { kind: 'fstring', template: String(t.val), line: t.line };
    if (t.type === 'ID') {
      const id = String(t.val);
      if (id === 'True') return { kind: 'literal', value: true, line: t.line };
      if (id === 'False') return { kind: 'literal', value: false, line: t.line };
      if (id === 'None') return { kind: 'literal', value: null, line: t.line };
      return { kind: 'var', name: id, line: t.line };
    }
    if (t.type === 'PUNCT' && t.val === '(') {
      if (this.match('PUNCT', ')')) return { kind: 'tuple', items: [], line: t.line };
      const first = this.parseExpr();
      if (this.match('PUNCT', ',')) {
        const items: PyExpr[] = [first];
        while (!this.match('PUNCT', ')')) {
          items.push(this.parseExpr());
          if (!this.match('PUNCT', ',')) {
            this.expect('PUNCT', ')', "expected ')'");
            break;
          }
        }
        return { kind: 'tuple', items, line: t.line };
      }
      this.expect('PUNCT', ')', "expected ')'");
      return first;
    }
    if (t.type === 'PUNCT' && t.val === '[') {
      if (this.match('PUNCT', ']')) return { kind: 'list', items: [], line: t.line };
      const first = this.parseExpr();
      if (this.match('ID', 'for')) {
        const targets: string[] = [];
        do {
          targets.push(String(this.expect('ID', undefined, 'expected comprehension variable').val));
        } while (this.match('PUNCT', ','));
        this.expect('ID', 'in', "expected 'in' in list comprehension");
        const iter = this.parseOr();
        const cond = this.match('ID', 'if') ? this.parseExpr() : undefined;
        this.expect('PUNCT', ']', "expected ']' closing list comprehension");
        return { kind: 'comp', elem: first, target: targets, iter, cond, mode: 'list', line: t.line };
      }
      const items: PyExpr[] = [first];
      while (this.match('PUNCT', ',')) {
        if (this.peek().type === 'PUNCT' && this.peek().val === ']') break;
        items.push(this.parseExpr());
      }
      this.expect('PUNCT', ']', "expected ']'");
      return { kind: 'list', items, line: t.line };
    }
    if (t.type === 'PUNCT' && t.val === '{') {
      if (this.match('PUNCT', '}')) return { kind: 'dict', entries: [], line: t.line };
      const first = this.parseExpr();
      if (this.match('PUNCT', ':')) {
        const firstVal = this.parseExpr();
        if (this.match('ID', 'for')) {
          const targets: string[] = [];
          do {
            targets.push(String(this.expect('ID', undefined, 'expected dict comprehension variable').val));
          } while (this.match('PUNCT', ','));
          this.expect('ID', 'in', "expected 'in' in dict comprehension");
          const iter = this.parseOr();
          const cond = this.match('ID', 'if') ? this.parseExpr() : undefined;
          this.expect('PUNCT', '}', "expected '}' closing dict comprehension");
          return { kind: 'dictComp', keyExpr: first, valExpr: firstVal, target: targets, iter, cond, line: t.line };
        }
        const entries: Array<{ key: PyExpr; val: PyExpr }> = [{ key: first, val: firstVal }];
        while (this.match('PUNCT', ',')) {
          if (this.peek().type === 'PUNCT' && this.peek().val === '}') break;
          const k = this.parseExpr();
          this.expect('PUNCT', ':', "expected ':' in dict literal");
          const v = this.parseExpr();
          entries.push({ key: k, val: v });
        }
        this.expect('PUNCT', '}', "expected '}'");
        return { kind: 'dict', entries, line: t.line };
      }
      // Set literal or set comprehension
      if (this.match('ID', 'for')) {
        const targets: string[] = [];
        do {
          targets.push(String(this.expect('ID', undefined, 'expected comprehension variable').val));
        } while (this.match('PUNCT', ','));
        this.expect('ID', 'in', "expected 'in' in set comprehension");
        const iter = this.parseOr();
        const cond = this.match('ID', 'if') ? this.parseExpr() : undefined;
        this.expect('PUNCT', '}', "expected '}'");
        return { kind: 'comp', elem: first, target: targets, iter, cond, mode: 'set', line: t.line };
      }
      const items: PyExpr[] = [first];
      while (this.match('PUNCT', ',')) {
        if (this.peek().type === 'PUNCT' && this.peek().val === '}') break;
        items.push(this.parseExpr());
      }
      this.expect('PUNCT', '}', "expected '}'");
      return { kind: 'set', items, line: t.line };
    }
    throw new PyDiagnosticError(t.line, 'SyntaxError', `unexpected token '${t.val}'`);
  }
}

function formatWithPySpec(val: any, spec: string): string {
  if (!spec) return pyStr(val);
  const decMatch = spec.match(/^\.(\d+)([fFeEgG])$/);
  if (decMatch && typeof val === 'number') {
    const digits = Number(decMatch[1]);
    return val.toFixed(digits);
  }
  const zeroPad = spec.match(/^0(\d+)([d])$/);
  if (zeroPad && typeof val === 'number') {
    return String(Math.trunc(val)).padStart(Number(zeroPad[1]), '0');
  }
  const baseMatch = spec.match(/^([bxXo])$/);
  if (baseMatch && typeof val === 'number') {
    const n = Math.trunc(val);
    if (baseMatch[1] === 'b') return n.toString(2);
    if (baseMatch[1] === 'x') return n.toString(16);
    if (baseMatch[1] === 'X') return n.toString(16).toUpperCase();
    if (baseMatch[1] === 'o') return n.toString(8);
  }
  const alignMatch = spec.match(/^([<>^])(\d+)$/);
  if (alignMatch) {
    const s = pyStr(val);
    const width = Number(alignMatch[2]);
    if (alignMatch[1] === '>') return s.padStart(width, ' ');
    if (alignMatch[1] === '<') return s.padEnd(width, ' ');
    const left = Math.max(0, Math.floor((width - s.length) / 2));
    const right = Math.max(0, width - s.length - left);
    return ' '.repeat(left) + s + ' '.repeat(right);
  }
  return pyStr(val);
}

class PyInterpreter {
  stdout = '';
  warnings: string[] = [];
  stdinLines: string[];
  stdinIdx = 0;
  steps = 0;
  readonly maxSteps = 50000;
  callDepth = 0;
  readonly maxDepth = 120;
  globalEnv: PyEnv;

  constructor(stdinText: string) {
    this.stdinLines = stdinText.replace(/\r\n/g, '\n').split('\n');
    if (stdinText.trim() === '') this.stdinLines = [];
    this.globalEnv = this.createBuiltins();
  }

  private builtin(
    name: string,
    fn: (args: any[], kwargs: Record<string, any>, line: number, interp: PyInterpreter) => any
  ): PyFunction {
    return { kind: 'builtin', name, fn };
  }

  private createBuiltins(): PyEnv {
    const env = new PyEnv();
    env.setLocal(
      'print',
      this.builtin('print', (args, kwargs) => {
        const sep = kwargs.sep !== undefined ? pyStr(kwargs.sep) : ' ';
        const end = kwargs.end !== undefined ? pyStr(kwargs.end) : '\n';
        this.stdout += args.map(pyStr).join(sep) + end;
        return null;
      })
    );
    env.setLocal(
      'input',
      this.builtin('input', (_args, _kwargs, line) => {
        if (this.stdinIdx >= this.stdinLines.length) {
          throw new PyDiagnosticError(
            line,
            'EOFError',
            'input() reached end of stdin — enter sample input in the stdin field below'
          );
        }
        return this.stdinLines[this.stdinIdx++];
      })
    );
    env.setLocal(
      'len',
      this.builtin('len', (args, _kw, line) => {
        if (args.length !== 1) throw new PyDiagnosticError(line, 'TypeError', 'len() takes exactly one argument');
        const v = args[0];
        if (typeof v === 'string' || Array.isArray(v)) return v.length;
        if (v instanceof PyTuple) return v.items.length;
        if (v instanceof PySet) return v.set.size;
        if (v instanceof PyDict) return v.entries.length;
        throw new PyDiagnosticError(line, 'TypeError', `object of type '${pyTypeName(v)}' has no len()`);
      })
    );
    env.setLocal(
      'range',
      this.builtin('range', (args, _kw, line) => {
        if (args.length < 1 || args.length > 3) {
          throw new PyDiagnosticError(line, 'TypeError', 'range expects 1 to 3 integer arguments');
        }
        let start = 0;
        let stop = 0;
        let step = 1;
        if (args.length === 1) stop = Number(args[0]);
        else if (args.length === 2) {
          start = Number(args[0]);
          stop = Number(args[1]);
        } else {
          start = Number(args[0]);
          stop = Number(args[1]);
          step = Number(args[2]);
        }
        if (step === 0) throw new PyDiagnosticError(line, 'ValueError', 'range() arg 3 must not be zero');
        const out: number[] = [];
        for (let k = start; step > 0 ? k < stop : k > stop; k += step) {
          out.push(k);
          if (out.length > 20000) throw new PyDiagnosticError(line, 'MemoryError', 'range() exceeded sandbox limit');
        }
        return out;
      })
    );
    env.setLocal(
      'enumerate',
      this.builtin('enumerate', (args, kwargs, line) => {
        const items = toIterable(args[0], line);
        const start = typeof kwargs.start === 'number' ? kwargs.start : typeof args[1] === 'number' ? args[1] : 0;
        return items.map((item, idx) => new PyTuple([start + idx, item]));
      })
    );
    env.setLocal(
      'zip',
      this.builtin('zip', (args, _kw, line) => {
        if (args.length === 0) return [];
        const lists = args.map((a) => toIterable(a, line));
        const minLen = Math.min(...lists.map((l) => l.length));
        const out: PyTuple[] = [];
        for (let idx = 0; idx < minLen; idx++) {
          out.push(new PyTuple(lists.map((l) => l[idx])));
        }
        return out;
      })
    );
    env.setLocal(
      'sorted',
      this.builtin('sorted', (args, kwargs, line) => {
        const items = [...toIterable(args[0], line)];
        const keyFn = kwargs.key as PyFunction | undefined;
        items.sort((a, b) => {
          const ka = keyFn ? this.callFn(keyFn, [a], {}, line) : a;
          const kb = keyFn ? this.callFn(keyFn, [b], {}, line) : b;
          if (typeof ka === 'number' && typeof kb === 'number') return ka - kb;
          return String(ka).localeCompare(String(kb));
        });
        if (pyTruthy(kwargs.reverse)) items.reverse();
        return items;
      })
    );
    env.setLocal(
      'reversed',
      this.builtin('reversed', (args, _kw, line) => [...toIterable(args[0], line)].reverse())
    );
    env.setLocal(
      'sum',
      this.builtin('sum', (args, _kw, line) => {
        const items = toIterable(args[0], line);
        let acc = args[1] ?? 0;
        for (const item of items) acc += Number(item);
        return acc;
      })
    );
    env.setLocal(
      'min',
      this.builtin('min', (args, _kw, line) => {
        const items = args.length === 1 ? toIterable(args[0], line) : args;
        if (items.length === 0) throw new PyDiagnosticError(line, 'ValueError', 'min() iterable argument is empty');
        return items.reduce((a, b) => (a <= b ? a : b));
      })
    );
    env.setLocal(
      'max',
      this.builtin('max', (args, _kw, line) => {
        const items = args.length === 1 ? toIterable(args[0], line) : args;
        if (items.length === 0) throw new PyDiagnosticError(line, 'ValueError', 'max() iterable argument is empty');
        return items.reduce((a, b) => (a >= b ? a : b));
      })
    );
    env.setLocal('abs', this.builtin('abs', (args) => Math.abs(Number(args[0]))));
    env.setLocal(
      'round',
      this.builtin('round', (args) => {
        const n = Number(args[0]);
        const d = args[1] !== undefined ? Number(args[1]) : 0;
        const factor = 10 ** d;
        return d === 0 ? Math.round(n) : Math.round(n * factor) / factor;
      })
    );
    env.setLocal('pow', this.builtin('pow', (args) => Math.pow(Number(args[0]), Number(args[1]))));
    env.setLocal(
      'int',
      this.builtin('int', (args, _kw, line) => {
        if (args.length === 0) return 0;
        const v = args[0];
        if (typeof v === 'boolean') return v ? 1 : 0;
        if (typeof v === 'number') return Math.trunc(v);
        const base = args[1] !== undefined ? Number(args[1]) : 10;
        const n = parseInt(String(v).trim(), base);
        if (Number.isNaN(n)) throw new PyDiagnosticError(line, 'ValueError', `invalid literal for int(): '${v}'`);
        return n;
      })
    );
    env.setLocal(
      'float',
      this.builtin('float', (args, _kw, line) => {
        if (args.length === 0) return 0.0;
        const n = Number(args[0]);
        if (Number.isNaN(n)) throw new PyDiagnosticError(line, 'ValueError', `could not convert string to float: '${args[0]}'`);
        return n;
      })
    );
    env.setLocal('str', this.builtin('str', (args) => (args.length === 0 ? '' : pyStr(args[0]))));
    env.setLocal('bool', this.builtin('bool', (args) => (args.length === 0 ? false : pyTruthy(args[0]))));
    env.setLocal('list', this.builtin('list', (args, _kw, line) => (args.length === 0 ? [] : [...toIterable(args[0], line)])));
    env.setLocal('tuple', this.builtin('tuple', (args, _kw, line) => new PyTuple(args.length === 0 ? [] : [...toIterable(args[0], line)])));
    env.setLocal('set', this.builtin('set', (args, _kw, line) => new PySet(args.length === 0 ? [] : toIterable(args[0], line))));
    env.setLocal('dict', this.builtin('dict', (_args, kwargs) => new PyDict(Object.entries(kwargs))));
    env.setLocal('type', this.builtin('type', (args) => `<class '${pyTypeName(args[0])}'>`));
    env.setLocal(
      'isinstance',
      this.builtin('isinstance', (args) => pyTypeName(args[0]) === pyTypeName(args[1]))
    );
    env.setLocal(
      'map',
      this.builtin('map', (args, _kw, line) => {
        const fn = args[0] as PyFunction;
        return toIterable(args[1], line).map((item) => this.callFn(fn, [item], {}, line));
      })
    );
    env.setLocal(
      'filter',
      this.builtin('filter', (args, _kw, line) => {
        const fn = args[0] as PyFunction | null;
        return toIterable(args[1], line).filter((item) =>
          fn ? pyTruthy(this.callFn(fn, [item], {}, line)) : pyTruthy(item)
        );
      })
    );
    env.setLocal('any', this.builtin('any', (args, _kw, line) => toIterable(args[0], line).some(pyTruthy)));
    env.setLocal('all', this.builtin('all', (args, _kw, line) => toIterable(args[0], line).every(pyTruthy)));
    env.setLocal('chr', this.builtin('chr', (args) => String.fromCodePoint(Number(args[0]))));
    env.setLocal('ord', this.builtin('ord', (args) => String(args[0]).codePointAt(0) ?? 0));
    env.setLocal('bin', this.builtin('bin', (args) => (Number(args[0]) < 0 ? '-0b' : '0b') + Math.abs(Math.trunc(Number(args[0]))).toString(2)));
    env.setLocal('hex', this.builtin('hex', (args) => (Number(args[0]) < 0 ? '-0x' : '0x') + Math.abs(Math.trunc(Number(args[0]))).toString(16)));
    env.setLocal('oct', this.builtin('oct', (args) => (Number(args[0]) < 0 ? '-0o' : '0o') + Math.abs(Math.trunc(Number(args[0]))).toString(8)));
    env.setLocal(
      'divmod',
      this.builtin('divmod', (args, _kw, line) => {
        const a = Number(args[0]);
        const b = Number(args[1]);
        if (b === 0) throw new PyDiagnosticError(line, 'ZeroDivisionError', 'integer division or modulo by zero');
        return new PyTuple([Math.floor(a / b), ((a % b) + b) % b]);
      })
    );
    return env;
  }

  private getModule(name: string, line: number): Record<string, any> {
    if (name === 'math') {
      return {
        pi: Math.PI,
        e: Math.E,
        sqrt: this.builtin('sqrt', (a) => Math.sqrt(Number(a[0]))),
        sin: this.builtin('sin', (a) => Math.sin(Number(a[0]))),
        cos: this.builtin('cos', (a) => Math.cos(Number(a[0]))),
        tan: this.builtin('tan', (a) => Math.tan(Number(a[0]))),
        floor: this.builtin('floor', (a) => Math.floor(Number(a[0]))),
        ceil: this.builtin('ceil', (a) => Math.ceil(Number(a[0]))),
        pow: this.builtin('pow', (a) => Math.pow(Number(a[0]), Number(a[1]))),
        log: this.builtin('log', (a) => (a[1] ? Math.log(Number(a[0])) / Math.log(Number(a[1])) : Math.log(Number(a[0])))),
        log10: this.builtin('log10', (a) => Math.log10(Number(a[0]))),
        exp: this.builtin('exp', (a) => Math.exp(Number(a[0]))),
        fabs: this.builtin('fabs', (a) => Math.abs(Number(a[0]))),
        gcd: this.builtin('gcd', (a) => {
          let x = Math.abs(Math.trunc(Number(a[0])));
          let y = Math.abs(Math.trunc(Number(a[1])));
          while (y) [x, y] = [y, x % y];
          return x;
        }),
        factorial: this.builtin('factorial', (a) => {
          const n = Math.trunc(Number(a[0]));
          let r = 1;
          for (let k = 2; k <= n; k++) r *= k;
          return r;
        }),
      };
    }
    if (name === 'random') {
      return {
        random: this.builtin('random', () => Math.random()),
        randint: this.builtin('randint', (a) => {
          const lo = Math.trunc(Number(a[0]));
          const hi = Math.trunc(Number(a[1]));
          return lo + Math.floor(Math.random() * (hi - lo + 1));
        }),
        choice: this.builtin('choice', (a) => {
          const arr = Array.isArray(a[0]) ? a[0] : [];
          return arr[Math.floor(Math.random() * arr.length)];
        }),
      };
    }
    if (name === 'statistics') {
      return {
        mean: this.builtin('mean', (a, _kw, l) => {
          const arr = toIterable(a[0], l).map(Number);
          return arr.reduce((x, y) => x + y, 0) / arr.length;
        }),
        median: this.builtin('median', (a, _kw, l) => {
          const arr = [...toIterable(a[0], l).map(Number)].sort((x, y) => x - y);
          const m = Math.floor(arr.length / 2);
          return arr.length % 2 === 1 ? arr[m] : (arr[m - 1] + arr[m]) / 2;
        }),
      };
    }
    if (name === 'json') {
      return {
        dumps: this.builtin('dumps', (a) => JSON.stringify(this.toPlainJson(a[0]))),
        loads: this.builtin('loads', (a) => JSON.parse(String(a[0]))),
      };
    }
    if (name === 'numpy' || name === 'np') {
      return {
        array: this.builtin('array', (a, _kw, l) => [...toIterable(a[0], l)]),
        zeros: this.builtin('zeros', (a) => Array(Number(a[0])).fill(0)),
        ones: this.builtin('ones', (a) => Array(Number(a[0])).fill(1)),
        arange: this.builtin('arange', (a) => {
          const start = a.length >= 2 ? Number(a[0]) : 0;
          const stop = a.length >= 2 ? Number(a[1]) : Number(a[0]);
          const step = a.length >= 3 ? Number(a[2]) : 1;
          const out: number[] = [];
          for (let x = start; step > 0 ? x < stop : x > stop; x += step) out.push(x);
          return out;
        }),
        sum: this.builtin('sum', (a, _kw, l) => toIterable(a[0], l).reduce((x, y) => x + Number(y), 0)),
        mean: this.builtin('mean', (a, _kw, l) => {
          const arr = toIterable(a[0], l).map(Number);
          return arr.reduce((x, y) => x + y, 0) / arr.length;
        }),
        dot: this.builtin('dot', (a, _kw, l) => {
          const x = toIterable(a[0], l).map(Number);
          const y = toIterable(a[1], l).map(Number);
          return x.reduce((acc, v, idx) => acc + v * (y[idx] ?? 0), 0);
        }),
      };
    }
    throw new PyDiagnosticError(line, 'ModuleNotFoundError', `No module named '${name}' in browser sandbox (supported: math, random, statistics, json, numpy)`);
  }

  private toPlainJson(v: any): any {
    if (Array.isArray(v)) return v.map((x) => this.toPlainJson(x));
    if (v instanceof PyTuple) return v.items.map((x) => this.toPlainJson(x));
    if (v instanceof PyDict) {
      const obj: Record<string, any> = {};
      for (const [k, val] of v.entries) obj[String(k)] = this.toPlainJson(val);
      return obj;
    }
    return v;
  }

  private tick(line: number) {
    this.steps++;
    if (this.steps > this.maxSteps) {
      throw new PyDiagnosticError(line, 'RuntimeError', 'execution step limit reached (possible infinite loop)');
    }
  }

  execute(stmts: PyStmt[]) {
    this.execBlock(stmts, this.globalEnv);
  }

  private execBlock(stmts: PyStmt[], env: PyEnv): ControlSignal | void {
    for (const st of stmts) {
      const sig = this.execStmt(st, env);
      if (sig) return sig;
    }
  }

  private execStmt(st: PyStmt, env: PyEnv): ControlSignal | void {
    this.tick(st.line);
    switch (st.kind) {
      case 'pass':
        return;
      case 'break':
        return new ControlSignal('break');
      case 'continue':
        return new ControlSignal('continue');
      case 'return':
        return new ControlSignal('return', st.value ? this.evalExpr(st.value, env) : null);
      case 'raise': {
        const val = st.value ? this.evalExpr(st.value, env) : 'RuntimeError';
        return new ControlSignal('raise', val, 'Exception', pyStr(val));
      }
      case 'expr':
        this.evalExpr(st.expr, env);
        return;
      case 'import': {
        if (st.fromModule) {
          const mod = this.getModule(st.fromModule, st.line);
          for (const item of st.items) {
            if (!(item.module in mod)) {
              throw new PyDiagnosticError(st.line, 'ImportError', `cannot import name '${item.module}' from '${st.fromModule}'`);
            }
            env.setLocal(item.alias || item.module, mod[item.module]);
          }
        } else {
          for (const item of st.items) {
            const mod = this.getModule(item.module, st.line);
            env.setLocal(item.alias || item.module, mod);
          }
        }
        return;
      }
      case 'assign': {
        const val = this.evalExpr(st.value, env);
        for (const target of st.targets) {
          this.assignTarget(target, val, env, st.line);
        }
        return;
      }
      case 'augAssign': {
        const cur = this.evalExpr(st.target, env);
        const rhs = this.evalExpr(st.value, env);
        const baseOp = st.op.slice(0, -1);
        const nextVal = this.applyBinOp(baseOp, cur, rhs, st.line);
        this.assignTarget(st.target, nextVal, env, st.line);
        return;
      }
      case 'if': {
        for (const br of st.branches) {
          if (pyTruthy(this.evalExpr(br.test, env))) {
            return this.execBlock(br.body, env);
          }
        }
        if (st.elseBody) return this.execBlock(st.elseBody, env);
        return;
      }
      case 'for': {
        const iter = toIterable(this.evalExpr(st.iter, env), st.line);
        let broke = false;
        for (const item of iter) {
          this.tick(st.line);
          this.assignNameTargets(st.targets, item, env, st.line);
          const sig = this.execBlock(st.body, env);
          if (sig) {
            if (sig.type === 'break') {
              broke = true;
              break;
            }
            if (sig.type === 'continue') continue;
            return sig;
          }
        }
        if (!broke && st.elseBody) return this.execBlock(st.elseBody, env);
        return;
      }
      case 'while': {
        let broke = false;
        while (pyTruthy(this.evalExpr(st.test, env))) {
          this.tick(st.line);
          const sig = this.execBlock(st.body, env);
          if (sig) {
            if (sig.type === 'break') {
              broke = true;
              break;
            }
            if (sig.type === 'continue') continue;
            return sig;
          }
        }
        if (!broke && st.elseBody) return this.execBlock(st.elseBody, env);
        return;
      }
      case 'def': {
        env.setLocal(st.name, {
          kind: 'user',
          name: st.name,
          params: st.params,
          body: st.body,
          closure: env,
        });
        return;
      }
      case 'class': {
        const cls = new PyClass(st.name);
        const clsEnv = new PyEnv(env);
        this.execBlock(st.body, clsEnv);
        for (const [k, v] of clsEnv.vars.entries()) {
          if (v && typeof v === 'object' && v.kind) cls.methods.set(k, v as PyFunction);
          else cls.attrs[k] = v;
        }
        env.setLocal(st.name, cls);
        return;
      }
      case 'try': {
        let sig: ControlSignal | void;
        try {
          sig = this.execBlock(st.body, env);
        } catch (err: any) {
          if (err instanceof PyDiagnosticError) {
            const matched = st.handlers.find((h) => !h.excType || h.excType === err.kind || h.excType === 'Exception');
            if (!matched) {
              if (st.finallyBody) this.execBlock(st.finallyBody, env);
              throw err;
            }
            if (matched.varName) env.setLocal(matched.varName, err.message);
            sig = this.execBlock(matched.body, env);
          } else {
            throw err;
          }
        }
        if (st.finallyBody) this.execBlock(st.finallyBody, env);
        return sig;
      }
    }
  }

  private assignNameTargets(names: string[], val: any, env: PyEnv, line: number) {
    if (names.length === 1) {
      env.setLocal(names[0], val);
      return;
    }
    const items = toIterable(val, line);
    if (items.length !== names.length) {
      throw new PyDiagnosticError(line, 'ValueError', `expected ${names.length} values to unpack (got ${items.length})`);
    }
    names.forEach((n, idx) => env.setLocal(n, items[idx]));
  }

  private assignTarget(target: PyExpr, val: any, env: PyEnv, line: number) {
    if (target.kind === 'var') {
      env.setLocal(target.name, val);
      return;
    }
    if (target.kind === 'tuple' || target.kind === 'list') {
      const items = toIterable(val, line);
      if (items.length !== target.items.length) {
        throw new PyDiagnosticError(line, 'ValueError', `expected ${target.items.length} values to unpack (got ${items.length})`);
      }
      target.items.forEach((t, idx) => this.assignTarget(t, items[idx], env, line));
      return;
    }
    if (target.kind === 'attr') {
      const obj = this.evalExpr(target.obj, env);
      if (obj instanceof PyInstance) {
        obj.attrs[target.name] = val;
        return;
      }
      throw new PyDiagnosticError(line, 'AttributeError', `'${pyTypeName(obj)}' object has no writable attribute '${target.name}'`);
    }
    if (target.kind === 'index' && !target.isSlice && target.index) {
      const container = this.evalExpr(target.obj, env);
      const idx = this.evalExpr(target.index, env);
      if (Array.isArray(container)) {
        let n = Number(idx);
        if (n < 0) n += container.length;
        if (!Number.isInteger(n) || n < 0 || n >= container.length) {
          throw new PyDiagnosticError(line, 'IndexError', 'list assignment index out of range');
        }
        container[n] = val;
        return;
      }
      if (container instanceof PyDict) {
        container.set(idx, val);
        return;
      }
      throw new PyDiagnosticError(line, 'TypeError', `'${pyTypeName(container)}' object does not support item assignment`);
    }
    throw new PyDiagnosticError(line, 'SyntaxError', 'cannot assign to expression');
  }

  private evalFString(template: string, env: PyEnv, line: number): string {
    let out = '';
    let idx = 0;
    while (idx < template.length) {
      const ch = template[idx];
      if (ch === '{') {
        if (template[idx + 1] === '{') {
          out += '{';
          idx += 2;
          continue;
        }
        let depth = 1;
        let j = idx + 1;
        while (j < template.length && depth > 0) {
          if (template[j] === '{') depth++;
          else if (template[j] === '}') depth--;
          j++;
        }
        if (depth !== 0) {
          throw new PyDiagnosticError(line, 'SyntaxError', "f-string: single '{' not closed");
        }
        const inner = template.slice(idx + 1, j - 1);
        const colonIdx = inner.indexOf(':');
        const exprSrc = (colonIdx >= 0 ? inner.slice(0, colonIdx) : inner).trim();
        const spec = colonIdx >= 0 ? inner.slice(colonIdx + 1).trim() : '';
        const { tokens } = tokenizePython(exprSrc);
        const parser = new PyParser(tokens);
        const exprAst = parser.parseExpr();
        const val = this.evalExpr(exprAst, env);
        out += formatWithPySpec(val, spec);
        idx = j;
        continue;
      }
      if (ch === '}' && template[idx + 1] === '}') {
        out += '}';
        idx += 2;
        continue;
      }
      out += ch;
      idx++;
    }
    return out;
  }

  private evalExpr(expr: PyExpr, env: PyEnv): any {
    switch (expr.kind) {
      case 'literal':
        return expr.value;
      case 'fstring':
        return this.evalFString(expr.template, env, expr.line);
      case 'var': {
        const res = env.get(expr.name);
        if (!res.found) {
          throw new PyDiagnosticError(expr.line, 'NameError', `name '${expr.name}' is not defined`);
        }
        return res.val;
      }
      case 'list':
        return expr.items.map((item) => this.evalExpr(item, env));
      case 'tuple':
        return new PyTuple(expr.items.map((item) => this.evalExpr(item, env)));
      case 'set':
        return new PySet(expr.items.map((item) => this.evalExpr(item, env)));
      case 'dict':
        return new PyDict(expr.entries.map((e) => [this.evalExpr(e.key, env), this.evalExpr(e.val, env)]));
      case 'comp': {
        const items = toIterable(this.evalExpr(expr.iter, env), expr.line);
        const result: any[] = [];
        const local = new PyEnv(env);
        for (const item of items) {
          this.assignNameTargets(expr.target, item, local, expr.line);
          if (!expr.cond || pyTruthy(this.evalExpr(expr.cond, local))) {
            result.push(this.evalExpr(expr.elem, local));
          }
        }
        return expr.mode === 'set' ? new PySet(result) : result;
      }
      case 'dictComp': {
        const items = toIterable(this.evalExpr(expr.iter, env), expr.line);
        const dict = new PyDict();
        const local = new PyEnv(env);
        for (const item of items) {
          this.assignNameTargets(expr.target, item, local, expr.line);
          if (!expr.cond || pyTruthy(this.evalExpr(expr.cond, local))) {
            dict.set(this.evalExpr(expr.keyExpr, local), this.evalExpr(expr.valExpr, local));
          }
        }
        return dict;
      }
      case 'lambda':
        return { kind: 'lambda', params: expr.params, expr: expr.body, closure: env };
      case 'ternary':
        return pyTruthy(this.evalExpr(expr.test, env))
          ? this.evalExpr(expr.body, env)
          : this.evalExpr(expr.orelse, env);
      case 'bool': {
        const l = this.evalExpr(expr.left, env);
        if (expr.op === 'and') return pyTruthy(l) ? this.evalExpr(expr.right, env) : l;
        return pyTruthy(l) ? l : this.evalExpr(expr.right, env);
      }
      case 'unary': {
        const r = this.evalExpr(expr.right, env);
        if (expr.op === 'not') return !pyTruthy(r);
        if (expr.op === '-') return -Number(r);
        if (expr.op === '+') return +Number(r);
        if (expr.op === '~') return ~Math.trunc(Number(r));
        return r;
      }
      case 'bin': {
        const l = this.evalExpr(expr.left, env);
        const r = this.evalExpr(expr.right, env);
        return this.applyBinOp(expr.op, l, r, expr.line);
      }
      case 'compare': {
        let cur = this.evalExpr(expr.left, env);
        for (const step of expr.ops) {
          const rhs = this.evalExpr(step.right, env);
          if (!this.applyCompareOp(step.op, cur, rhs, expr.line)) return false;
          cur = rhs;
        }
        return true;
      }
      case 'attr':
        return this.getAttr(this.evalExpr(expr.obj, env), expr.name, expr.line);
      case 'index': {
        const container = this.evalExpr(expr.obj, env);
        if (expr.isSlice) {
          return this.applySlice(
            container,
            expr.start ? this.evalExpr(expr.start, env) : undefined,
            expr.stop ? this.evalExpr(expr.stop, env) : undefined,
            expr.step ? this.evalExpr(expr.step, env) : undefined,
            expr.line
          );
        }
        const key = expr.index ? this.evalExpr(expr.index, env) : null;
        return this.getItem(container, key, expr.line);
      }
      case 'call': {
        const callee = this.evalExpr(expr.callee, env);
        const posArgs: any[] = [];
        const kwargs: Record<string, any> = {};
        for (const a of expr.args) {
          const v = this.evalExpr(a.value, env);
          if (a.name) kwargs[a.name] = v;
          else posArgs.push(v);
        }
        return this.callFn(callee, posArgs, kwargs, expr.line);
      }
    }
  }

  private applyBinOp(op: string, l: any, r: any, line: number): any {
    if (op === '+') {
      if (typeof l === 'string' && typeof r === 'string') return l + r;
      if (Array.isArray(l) && Array.isArray(r)) return [...l, ...r];
      if (l instanceof PyTuple && r instanceof PyTuple) return new PyTuple([...l.items, ...r.items]);
      if (typeof l === 'number' && typeof r === 'number') return l + r;
      if (typeof l === 'boolean' || typeof r === 'boolean') return Number(l) + Number(r);
      throw new PyDiagnosticError(line, 'TypeError', `unsupported operand type(s) for +: '${pyTypeName(l)}' and '${pyTypeName(r)}'`);
    }
    if (op === '*') {
      if (typeof l === 'string' && typeof r === 'number') return l.repeat(Math.max(0, Math.trunc(r)));
      if (typeof l === 'number' && typeof r === 'string') return r.repeat(Math.max(0, Math.trunc(l)));
      if (Array.isArray(l) && typeof r === 'number') {
        const out: any[] = [];
        for (let k = 0; k < Math.trunc(r); k++) out.push(...l);
        return out;
      }
      if (typeof l === 'number' && typeof r === 'number') return l * r;
      throw new PyDiagnosticError(line, 'TypeError', `can't multiply '${pyTypeName(l)}' by '${pyTypeName(r)}'`);
    }
    if (typeof l !== 'number' && typeof l !== 'boolean' || typeof r !== 'number' && typeof r !== 'boolean') {
      throw new PyDiagnosticError(line, 'TypeError', `unsupported operand type(s) for ${op}: '${pyTypeName(l)}' and '${pyTypeName(r)}'`);
    }
    const a = Number(l);
    const b = Number(r);
    if (op === '-') return a - b;
    if (op === '/') {
      if (b === 0) throw new PyDiagnosticError(line, 'ZeroDivisionError', 'division by zero');
      return a / b;
    }
    if (op === '//') {
      if (b === 0) throw new PyDiagnosticError(line, 'ZeroDivisionError', 'integer division or modulo by zero');
      return Math.floor(a / b);
    }
    if (op === '%') {
      if (b === 0) throw new PyDiagnosticError(line, 'ZeroDivisionError', 'integer modulo by zero');
      return ((a % b) + b) % b;
    }
    if (op === '**') return Math.pow(a, b);
    if (op === '&') return Math.trunc(a) & Math.trunc(b);
    if (op === '|') return Math.trunc(a) | Math.trunc(b);
    if (op === '^') return Math.trunc(a) ^ Math.trunc(b);
    if (op === '<<') return Math.trunc(a) << Math.trunc(b);
    if (op === '>>') return Math.trunc(a) >> Math.trunc(b);
    throw new PyDiagnosticError(line, 'SyntaxError', `unsupported operator ${op}`);
  }

  private applyCompareOp(op: string, l: any, r: any, line: number): boolean {
    if (op === '==') return pyEquals(l, r);
    if (op === '!=') return !pyEquals(l, r);
    if (op === 'is') return l === r;
    if (op === 'is not') return l !== r;
    if (op === 'in' || op === 'not in') {
      let found = false;
      if (typeof r === 'string') found = r.includes(String(l));
      else if (Array.isArray(r)) found = r.some((x) => pyEquals(x, l));
      else if (r instanceof PyTuple) found = r.items.some((x) => pyEquals(x, l));
      else if (r instanceof PySet) found = Array.from(r.set).some((x) => pyEquals(x, l));
      else if (r instanceof PyDict) found = r.has(l);
      else throw new PyDiagnosticError(line, 'TypeError', `argument of type '${pyTypeName(r)}' is not iterable`);
      return op === 'in' ? found : !found;
    }
    if (typeof l === 'string' && typeof r === 'string') {
      if (op === '<') return l < r;
      if (op === '<=') return l <= r;
      if (op === '>') return l > r;
      if (op === '>=') return l >= r;
    }
    if ((typeof l === 'number' || typeof l === 'boolean') && (typeof r === 'number' || typeof r === 'boolean')) {
      const a = Number(l);
      const b = Number(r);
      if (op === '<') return a < b;
      if (op === '<=') return a <= b;
      if (op === '>') return a > b;
      if (op === '>=') return a >= b;
    }
    throw new PyDiagnosticError(line, 'TypeError', `'${op}' not supported between '${pyTypeName(l)}' and '${pyTypeName(r)}'`);
  }

  private getItem(container: any, key: any, line: number): any {
    if (typeof container === 'string' || Array.isArray(container) || container instanceof PyTuple) {
      const seq = container instanceof PyTuple ? container.items : container;
      let idx = Number(key);
      if (!Number.isInteger(idx)) throw new PyDiagnosticError(line, 'TypeError', 'sequence index must be integer');
      if (idx < 0) idx += seq.length;
      if (idx < 0 || idx >= seq.length) throw new PyDiagnosticError(line, 'IndexError', 'sequence index out of range');
      return seq[idx];
    }
    if (container instanceof PyDict) {
      if (!container.has(key)) throw new PyDiagnosticError(line, 'KeyError', pyRepr(key));
      return container.get(key);
    }
    throw new PyDiagnosticError(line, 'TypeError', `'${pyTypeName(container)}' object is not subscriptable`);
  }

  private applySlice(container: any, start: any, stop: any, step: any, line: number): any {
    const seq =
      typeof container === 'string'
        ? Array.from(container)
        : Array.isArray(container)
          ? container
          : container instanceof PyTuple
            ? container.items
            : null;
    if (!seq) throw new PyDiagnosticError(line, 'TypeError', `'${pyTypeName(container)}' object is not sliceable`);
    const len = seq.length;
    const st = step === undefined || step === null ? 1 : Math.trunc(Number(step));
    if (st === 0) throw new PyDiagnosticError(line, 'ValueError', 'slice step cannot be zero');
    let a = start === undefined || start === null ? (st > 0 ? 0 : len - 1) : Math.trunc(Number(start));
    let b = stop === undefined || stop === null ? (st > 0 ? len : -len - 1) : Math.trunc(Number(stop));
    if (a < 0) a = Math.max(st > 0 ? 0 : -1, len + a);
    else if (a >= len) a = st > 0 ? len : len - 1;
    if (b < 0 && stop !== undefined && stop !== null) b = Math.max(st > 0 ? 0 : -1, len + b);
    else if (b > len) b = len;
    const sliced: any[] = [];
    for (let k = a; st > 0 ? k < b : k > b; k += st) sliced.push(seq[k]);
    if (typeof container === 'string') return sliced.join('');
    if (container instanceof PyTuple) return new PyTuple(sliced);
    return sliced;
  }

  private getAttr(obj: any, name: string, line: number): any {
    if (obj && typeof obj === 'object' && !(obj instanceof PyInstance) && !(obj instanceof PyDict) && !(obj instanceof PySet) && !(obj instanceof PyTuple) && !Array.isArray(obj)) {
      if (name in obj) return obj[name];
    }
    if (obj instanceof PyInstance) {
      if (name in obj.attrs) return obj.attrs[name];
      const m = obj.cls.methods.get(name);
      if (m) return { kind: 'bound', self: obj, method: m } as PyFunction;
      if (name in obj.cls.attrs) return obj.cls.attrs[name];
      throw new PyDiagnosticError(line, 'AttributeError', `'${obj.cls.name}' object has no attribute '${name}'`);
    }
    if (typeof obj === 'string') {
      const m = this.getStrMethod(obj, name);
      if (m) return m;
    }
    if (Array.isArray(obj)) {
      const m = this.getListMethod(obj, name);
      if (m) return m;
    }
    if (obj instanceof PyDict) {
      const m = this.getDictMethod(obj, name);
      if (m) return m;
    }
    if (obj instanceof PySet) {
      const m = this.getSetMethod(obj, name);
      if (m) return m;
    }
    throw new PyDiagnosticError(line, 'AttributeError', `'${pyTypeName(obj)}' object has no attribute '${name}'`);
  }

  private getStrMethod(s: string, name: string): PyFunction | undefined {
    const map: Record<string, (args: any[]) => any> = {
      upper: () => s.toUpperCase(),
      lower: () => s.toLowerCase(),
      title: () => s.replace(/\b\w/g, (c) => c.toUpperCase()),
      strip: (a) => (a[0] ? s.replace(new RegExp(`^[${a[0]}]+|[${a[0]}]+$`, 'g'), '') : s.trim()),
      lstrip: () => s.trimStart(),
      rstrip: () => s.trimEnd(),
      split: (a) => (a[0] !== undefined ? s.split(String(a[0])) : s.trim() ? s.trim().split(/\s+/) : []),
      join: (a) => toIterable(a[0], 1).map(pyStr).join(s),
      replace: (a) => s.split(String(a[0])).join(String(a[1])),
      find: (a) => s.indexOf(String(a[0])),
      startswith: (a) => s.startsWith(String(a[0])),
      endswith: (a) => s.endsWith(String(a[0])),
      count: (a) => (String(a[0]) ? s.split(String(a[0])).length - 1 : s.length + 1),
      isdigit: () => /^\d+$/.test(s),
      isalpha: () => /^[A-Za-z]+$/.test(s),
      format: (a) => {
        let idx = 0;
        return s.replace(/\{\}/g, () => (idx < a.length ? pyStr(a[idx++]) : '{}'));
      },
    };
    return map[name] ? this.builtin(name, (a) => map[name](a)) : undefined;
  }

  private getListMethod(arr: any[], name: string): PyFunction | undefined {
    const map: Record<string, (args: any[], line: number) => any> = {
      append: (a) => { arr.push(a[0]); return null; },
      extend: (a, l) => { arr.push(...toIterable(a[0], l)); return null; },
      insert: (a) => { arr.splice(Number(a[0]), 0, a[1]); return null; },
      pop: (a, l) => {
        if (arr.length === 0) throw new PyDiagnosticError(l, 'IndexError', 'pop from empty list');
        const idx = a[0] !== undefined ? Number(a[0]) : arr.length - 1;
        return arr.splice(idx, 1)[0];
      },
      remove: (a, l) => {
        const idx = arr.findIndex((x) => pyEquals(x, a[0]));
        if (idx < 0) throw new PyDiagnosticError(l, 'ValueError', 'list.remove(x): x not in list');
        arr.splice(idx, 1);
        return null;
      },
      sort: () => { arr.sort((x, y) => (typeof x === 'number' && typeof y === 'number' ? x - y : pyStr(x).localeCompare(pyStr(y)))); return null; },
      reverse: () => { arr.reverse(); return null; },
      clear: () => { arr.length = 0; return null; },
      copy: () => [...arr],
      index: (a, l) => {
        const idx = arr.findIndex((x) => pyEquals(x, a[0]));
        if (idx < 0) throw new PyDiagnosticError(l, 'ValueError', 'x is not in list');
        return idx;
      },
      count: (a) => arr.filter((x) => pyEquals(x, a[0])).length,
    };
    return map[name] ? this.builtin(name, (a, _kw, l) => map[name](a, l)) : undefined;
  }

  private getDictMethod(dict: PyDict, name: string): PyFunction | undefined {
    const map: Record<string, (args: any[], line: number) => any> = {
      get: (a) => dict.get(a[0], a[1] ?? null),
      keys: () => dict.entries.map(([k]) => k),
      values: () => dict.entries.map(([, v]) => v),
      items: () => dict.entries.map(([k, v]) => new PyTuple([k, v])),
      pop: (a, l) => {
        if (dict.has(a[0])) return dict.delete(a[0]);
        if (a.length >= 2) return a[1];
        throw new PyDiagnosticError(l, 'KeyError', pyRepr(a[0]));
      },
      update: (a) => {
        if (a[0] instanceof PyDict) {
          for (const [k, v] of a[0].entries) dict.set(k, v);
        }
        return null;
      },
      clear: () => { dict.entries.length = 0; return null; },
    };
    return map[name] ? this.builtin(name, (a, _kw, l) => map[name](a, l)) : undefined;
  }

  private getSetMethod(s: PySet, name: string): PyFunction | undefined {
    const map: Record<string, (args: any[]) => any> = {
      add: (a) => { s.set.add(a[0]); return null; },
      remove: (a) => { s.set.delete(a[0]); return null; },
      discard: (a) => { s.set.delete(a[0]); return null; },
      clear: () => { s.set.clear(); return null; },
    };
    return map[name] ? this.builtin(name, (a) => map[name](a)) : undefined;
  }

  private callFn(callee: any, args: any[], kwargs: Record<string, any>, line: number): any {
    if (callee instanceof PyClass) {
      const inst = new PyInstance(callee);
      const init = callee.methods.get('__init__');
      if (init) this.callFn(init, [inst, ...args], kwargs, line);
      return inst;
    }
    if (!callee || typeof callee !== 'object' || !callee.kind) {
      throw new PyDiagnosticError(line, 'TypeError', `'${pyTypeName(callee)}' object is not callable`);
    }
    if (callee.kind === 'builtin') {
      return callee.fn(args, kwargs, line, this);
    }
    if (callee.kind === 'bound') {
      return this.callFn(callee.method, [callee.self, ...args], kwargs, line);
    }
    if (this.callDepth >= this.maxDepth) {
      throw new PyDiagnosticError(line, 'RecursionError', 'maximum recursion depth exceeded');
    }

    this.callDepth++;
    try {
      const fnEnv = new PyEnv(callee.closure);
      callee.params.forEach((p: PyParam, idx: number) => {
        if (idx < args.length) fnEnv.setLocal(p.name, args[idx]);
        else if (p.name in kwargs) fnEnv.setLocal(p.name, kwargs[p.name]);
        else if (p.defaultNode) fnEnv.setLocal(p.name, this.evalExpr(p.defaultNode, callee.closure));
        else {
          throw new PyDiagnosticError(
            line,
            'TypeError',
            `${callee.name || 'lambda'}() missing required positional argument: '${p.name}'`
          );
        }
      });

      if (callee.kind === 'lambda') {
        return this.evalExpr(callee.expr, fnEnv);
      }

      const sig = this.execBlock(callee.body, fnEnv);
      if (sig && sig.type === 'return') return sig.value ?? null;
      return null;
    } finally {
      this.callDepth--;
    }
  }
}

export function executeSimulatedPythonProgram(
  sourceCode: string,
  stdinText = ''
): PythonExecutionOutput {
  const compileSteps = [
    'Tokenizing Python indentation, strings, and f-strings',
    'Checking syntax, colon blocks, and AST structure',
    'Running statements in browser Python 3 interpreter',
  ];

  try {
    if (!sourceCode.trim()) {
      throw new PyDiagnosticError(1, 'SyntaxError', 'editor is empty — enter Python code to run');
    }
    const { tokens, warnings } = tokenizePython(sourceCode);
    const parser = new PyParser(tokens);
    const ast = parser.parseProgram();
    const interp = new PyInterpreter(stdinText);
    interp.execute(ast);

    return {
      ok: true,
      stdout: interp.stdout.replace(/\r\n/g, '\n').trimEnd(),
      warnings: [...warnings, ...interp.warnings],
      compileSteps,
    };
  } catch (err: any) {
    return {
      ok: false,
      stdout: '',
      error: err?.message || String(err),
      warnings: [],
      compileSteps,
    };
  }
}
