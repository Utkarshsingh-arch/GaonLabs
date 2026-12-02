import type { CodingTestCase } from '../types/engineering';
import { executeSimulatedPythonProgram } from './pythonPracticeEngine';

export type PracticeLanguage = 'c' | 'python';
export { executeSimulatedPythonProgram };

export interface CompilerTestCaseOutcome {
  id: string;
  label: string;
  stdin: string;
  expectedOutput: string;
  actualOutput: string;
  passed: boolean;
  error?: string;
}

export interface CompilerRunResult {
  ok: boolean;
  stdout: string;
  errors: string[];
  warnings: string[];
  compileSteps: string[];
  modeLabel: string;
  workingPercent: number;
  passedChecks: number;
  totalChecks: number;
  executionMs: number;
  testOutcomes: CompilerTestCaseOutcome[];
}

interface Token {
  type: 'ID' | 'NUMBER' | 'STRING' | 'CHAR' | 'OP' | 'PUNCT';
  val: string | number;
  line: number;
}

interface CTypeInfo {
  bits: number;
  signed: boolean;
  mask: number;
  isFloat?: boolean;
}

const TYPE_INFO: Record<string, CTypeInfo> = {
  uint8_t: { bits: 8, signed: false, mask: 0xff },
  uint16_t: { bits: 16, signed: false, mask: 0xffff },
  uint32_t: { bits: 32, signed: false, mask: 0xffffffff },
  int8_t: { bits: 8, signed: true, mask: 0xff },
  int16_t: { bits: 16, signed: true, mask: 0xffff },
  int32_t: { bits: 32, signed: true, mask: 0xffffffff },
  int: { bits: 32, signed: true, mask: 0xffffffff },
  unsigned: { bits: 32, signed: false, mask: 0xffffffff },
  char: { bits: 8, signed: true, mask: 0xff },
  short: { bits: 16, signed: true, mask: 0xffff },
  long: { bits: 32, signed: true, mask: 0xffffffff },
  float: { bits: 32, signed: true, mask: 0xffffffff, isFloat: true },
  double: { bits: 64, signed: true, mask: 0xffffffff, isFloat: true },
  size_t: { bits: 32, signed: false, mask: 0xffffffff },
  bool: { bits: 8, signed: false, mask: 0x1 },
};

const BUILTIN_FUNCTIONS = new Set([
  'printf',
  'scanf',
  'puts',
  'putchar',
  'strlen',
  'abs',
  'fabs',
  'sqrt',
  'pow',
  'floor',
  'ceil',
  'round',
  'sin',
  'cos',
]);

function applyOverflow(val: number, typeInfo?: CTypeInfo): number {
  if (!typeInfo || typeInfo.isFloat) return val;
  const masked = (val >>> 0) & typeInfo.mask;
  if (typeInfo.signed && typeInfo.bits < 32 && (masked & (1 << (typeInfo.bits - 1)))) {
    return masked - (1 << typeInfo.bits);
  }
  if (typeInfo.signed && typeInfo.bits === 32) {
    return masked | 0;
  }
  return masked;
}

function preprocessC(src: string): string {
  const defines: Record<string, string> = {};
  const lines = src.split('\n');
  const out: string[] = [];
  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    const defMatch = line.match(/^\s*#define\s+(\w+)\s+(.+)$/);
    if (defMatch) {
      defines[defMatch[1].trim()] = defMatch[2].trim();
      out.push('');
      continue;
    }
    if (/^\s*#include/.test(line) || /^\s*#/.test(line)) {
      out.push('');
      continue;
    }
    let processed = line;
    for (const [k, v] of Object.entries(defines)) {
      processed = processed.replace(new RegExp(`\\b${k}\\b`, 'g'), v);
    }
    out.push(processed);
  }
  return out.join('\n');
}

function tokenizeC(src: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  let line = 1;

  while (i < src.length) {
    if (src[i] === '\n') {
      line++;
      i++;
      continue;
    }
    if (/\s/.test(src[i])) {
      i++;
      continue;
    }
    if (src[i] === '/' && src[i + 1] === '/') {
      while (i < src.length && src[i] !== '\n') i++;
      continue;
    }
    if (src[i] === '/' && src[i + 1] === '*') {
      const startLine = line;
      i += 2;
      let closed = false;
      while (i < src.length) {
        if (src[i] === '\n') line++;
        if (src[i] === '*' && src[i + 1] === '/') {
          i += 2;
          closed = true;
          break;
        }
        i++;
      }
      if (!closed) {
        throw new Error(`Line ${startLine}: Unterminated block comment /* ... */`);
      }
      continue;
    }
    if (src[i] === '"') {
      const startLine = line;
      let j = i + 1;
      let s = '';
      let closed = false;
      while (j < src.length) {
        if (src[j] === '\n') {
          throw new Error(`Line ${startLine}: Unterminated string literal`);
        }
        if (src[j] === '"') {
          closed = true;
          j++;
          break;
        }
        if (src[j] === '\\') {
          s += src[j] + (src[j + 1] || '');
          j += 2;
        } else {
          s += src[j++];
        }
      }
      if (!closed) {
        throw new Error(`Line ${startLine}: Unterminated string literal`);
      }
      tokens.push({ type: 'STRING', val: s, line: startLine });
      i = j;
      continue;
    }
    if (src[i] === "'") {
      const startLine = line;
      let j = i + 1;
      let s = '';
      if (src[j] === '\\') {
        s = src[j + 1] || '';
        j += 2;
      } else {
        s = src[j] || '';
        j++;
      }
      if (src[j] !== "'") {
        throw new Error(`Line ${startLine}: Unterminated character literal`);
      }
      tokens.push({ type: 'CHAR', val: s ? s.charCodeAt(0) : 0, line: startLine });
      i = j + 1;
      continue;
    }
    if (/\d/.test(src[i]) || (src[i] === '0' && (src[i + 1] === 'x' || src[i + 1] === 'X'))) {
      let j = i;
      let n = '';
      if (src[i] === '0' && (src[i + 1] === 'x' || src[i + 1] === 'X')) {
        j += 2;
        n = '0x';
        while (j < src.length && /[0-9a-fA-F]/.test(src[j])) n += src[j++];
        if (n === '0x') {
          throw new Error(`Line ${line}: Invalid hexadecimal literal`);
        }
      } else {
        while (j < src.length && /[\d.]/.test(src[j])) n += src[j++];
      }
      while (j < src.length && 'uUlLfF'.includes(src[j])) j++;
      tokens.push({
        type: 'NUMBER',
        val: n.startsWith('0x') ? parseInt(n, 16) : parseFloat(n),
        line,
      });
      i = j;
      continue;
    }
    if (/[a-zA-Z_]/.test(src[i])) {
      let j = i;
      while (j < src.length && /[a-zA-Z0-9_]/.test(src[j])) j++;
      tokens.push({ type: 'ID', val: src.slice(i, j), line });
      i = j;
      continue;
    }
    const two = src.slice(i, i + 2);
    const three = src.slice(i, i + 3);
    if (['<<=', '>>='].includes(three)) {
      tokens.push({ type: 'OP', val: three, line });
      i += 3;
      continue;
    }
    if (['<<', '>>', '<=', '>=', '==', '!=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '|=', '&=', '^=', '%=', '->'].includes(two)) {
      tokens.push({ type: 'OP', val: two, line });
      i += 2;
      continue;
    }
    if ('+-*/%&|^~!<>='.includes(src[i])) {
      tokens.push({ type: 'OP', val: src[i++], line });
      continue;
    }
    if ('(){}[];,.:?'.includes(src[i])) {
      tokens.push({ type: 'PUNCT', val: src[i++], line });
      continue;
    }
    throw new Error(`Line ${line}: Unexpected character '${src[i]}'`);
  }
  return tokens;
}

type ASTNode = any;

class CParser {
  private pos = 0;
  public warnings: string[] = [];
  constructor(private tokens: Token[]) {}

  private peek(offset = 0): Token | undefined {
    return this.tokens[this.pos + offset];
  }
  private prevLine(): number {
    return this.tokens[Math.max(0, this.pos - 1)]?.line || 1;
  }
  private eat(): Token {
    return this.tokens[this.pos++];
  }
  private check(val: string): boolean {
    return this.peek()?.val === val;
  }
  private checkId(): boolean {
    return this.peek()?.type === 'ID';
  }
  private expect(val: string) {
    const t = this.peek();
    if (!t || t.val !== val) {
      throw new Error(
        `Line ${t?.line ?? this.prevLine()}: Expected '${val}', found '${t?.val ?? 'end of file'}'`
      );
    }
    return this.eat();
  }
  private expectSemicolon() {
    const next = this.peek();
    if (!next || next.val !== ';') {
      throw new Error(`Line ${this.prevLine()}: Missing ';' after statement`);
    }
    this.eat();
  }
  private isType(tok?: Token): boolean {
    if (!tok || typeof tok.val !== 'string') return false;
    return [
      'int',
      'char',
      'short',
      'long',
      'float',
      'double',
      'void',
      'unsigned',
      'signed',
      'uint8_t',
      'uint16_t',
      'uint32_t',
      'int8_t',
      'int16_t',
      'int32_t',
      'size_t',
      'bool',
      '_Bool',
    ].includes(tok.val);
  }
  private isTypeQ(tok?: Token): boolean {
    if (!tok || typeof tok.val !== 'string') return false;
    return ['const', 'volatile', 'static', 'extern', 'register', 'inline', 'restrict'].includes(
      tok.val
    );
  }

  parseProgram(): ASTNode[] {
    const stmts: ASTNode[] = [];
    let guard = 0;
    while (this.pos < this.tokens.length && guard++ < 5000) {
      const s = this.parseToplevel();
      if (s) stmts.push(s);
    }
    return stmts;
  }

  private parseToplevel(): ASTNode {
    while (this.isTypeQ(this.peek())) this.eat();
    if (this.check('struct') || this.check('typedef') || this.check('enum')) {
      return this.parseStructOrTypedef();
    }
    if (this.isType(this.peek())) {
      return this.parseDeclOrFn();
    }
    return this.parseStmt();
  }

  private parseStructOrTypedef(): ASTNode {
    this.eat();
    if (this.check('struct') || this.check('enum') || this.check('union')) this.eat();
    let depth = 0;
    while (this.pos < this.tokens.length) {
      const t = this.eat();
      if (t.val === '{') depth++;
      if (t.val === '}') {
        depth--;
        if (depth <= 0) break;
      }
      if (depth === 0 && t.val === ';') break;
    }
    while (this.pos < this.tokens.length && !this.check(';') && !this.check('{')) this.eat();
    if (this.check(';')) this.eat();
    return null;
  }

  private parseDeclOrFn(): ASTNode {
    while (this.isTypeQ(this.peek())) this.eat();
    let dtype = '';
    while (this.isType(this.peek())) {
      dtype += (dtype ? ' ' : '') + String(this.eat().val);
    }
    while (this.check('*')) {
      this.eat();
      dtype += '*';
    }
    if (!this.checkId()) {
      throw new Error(`Line ${this.prevLine()}: Expected identifier after type '${dtype}'`);
    }
    const nameTok = this.eat();
    const name = String(nameTok.val);

    if (this.check('(')) return this.parseFnDef(dtype, name);
    if (this.check('[')) return this.parseArrDecl(dtype, name, nameTok.line);

    // Support comma-separated declarations: int a = 1, b = 2;
    const decls: ASTNode[] = [];
    let curName = name;
    let curDtype = dtype;
    let curLine = nameTok.line;

    // eslint-disable-next-line no-constant-condition
    while (true) {
      let init: ASTNode = null;
      if (this.check('=')) {
        this.eat();
        init = this.parseExpr();
      }
      decls.push({ t: 'decl', dtype: curDtype, name: curName, init, line: curLine });
      if (!this.check(',')) break;
      this.eat();
      curDtype = dtype.replace(/\*+$/, '');
      while (this.check('*')) {
        this.eat();
        curDtype += '*';
      }
      if (!this.checkId()) {
        throw new Error(`Line ${this.prevLine()}: Expected identifier after ','`);
      }
      const nextTok = this.eat();
      curName = String(nextTok.val);
      curLine = nextTok.line;
    }

    this.expectSemicolon();
    return decls.length === 1 ? decls[0] : { t: 'block', stmts: decls, transparent: true };
  }

  private parseFnDef(retType: string, name: string): ASTNode {
    this.expect('(');
    const params: Array<{ type: string; name: string }> = [];
    while (!this.check(')') && this.pos < this.tokens.length) {
      while (this.isTypeQ(this.peek())) this.eat();
      if (this.check(')') || this.check('void')) {
        if (this.check('void')) this.eat();
        break;
      }
      let ptype = '';
      while (this.isType(this.peek())) {
        ptype += (ptype ? ' ' : '') + String(this.eat().val);
      }
      if (!ptype) {
        throw new Error(`Line ${this.peek()?.line ?? this.prevLine()}: Expected parameter type in '${name}()'`);
      }
      while (this.check('*')) {
        this.eat();
        ptype += '*';
      }
      const pname = this.checkId() ? String(this.eat().val) : `_p${params.length}`;
      if (this.check('[')) {
        while (!this.check(']') && this.pos < this.tokens.length) this.eat();
        this.expect(']');
      }
      params.push({ type: ptype, name: pname });
      if (this.check(',')) this.eat();
      else break;
    }
    this.expect(')');
    if (this.check(';')) {
      this.eat();
      return null;
    }
    return { t: 'fndef', retType, name, params, body: this.parseBlock() };
  }

  private parseArrDecl(dtype: string, name: string, line: number): ASTNode {
    this.eat();
    let arrSize: ASTNode = null;
    if (!this.check(']')) arrSize = this.parseExpr();
    this.expect(']');
    let initList: ASTNode[] | null = null;
    let initStr: string | null = null;
    if (this.check('=')) {
      this.eat();
      if (this.check('{')) {
        this.eat();
        initList = [];
        while (!this.check('}') && this.pos < this.tokens.length) {
          initList.push(this.parseExpr());
          if (this.check(',')) this.eat();
        }
        this.expect('}');
      } else if (this.peek()?.type === 'STRING') {
        initStr = String(this.eat().val);
      }
    }
    this.expectSemicolon();
    return {
      t: 'decl',
      isArr: true,
      dtype,
      name,
      line,
      arrSize: arrSize ?? { t: 'num', v: initList?.length ?? (initStr ? initStr.length + 1 : 0) },
      initList,
      initStr,
    };
  }

  private parseBlock(): ASTNode[] {
    this.expect('{');
    const stmts: ASTNode[] = [];
    let guard = 0;
    while (!this.check('}') && this.pos < this.tokens.length && guard++ < 5000) {
      const s = this.parseStmt();
      if (s) stmts.push(s);
    }
    this.expect('}');
    return stmts;
  }

  private parseStmt(): ASTNode {
    while (this.isTypeQ(this.peek())) this.eat();
    if (this.check('{')) return { t: 'block', stmts: this.parseBlock() };
    if (this.check(';')) {
      this.eat();
      return null;
    }
    if (this.check('return')) {
      const line = this.peek()!.line;
      this.eat();
      const expr = this.check(';') ? null : this.parseExpr();
      this.expectSemicolon();
      return { t: 'return', expr, line };
    }
    if (this.check('break')) {
      this.eat();
      this.expectSemicolon();
      return { t: 'break' };
    }
    if (this.check('continue')) {
      this.eat();
      this.expectSemicolon();
      return { t: 'continue' };
    }
    if (this.check('if')) {
      const ifLine = this.peek()!.line;
      this.eat();
      this.expect('(');
      const cond = this.parseExpr();
      if (cond?.t === 'assign' && cond.op === '=') {
        this.warnings.push(`Line ${ifLine}: Assignment '=' inside 'if' condition — did you mean '=='?`);
      }
      this.expect(')');
      const thenBranch = this.check('{') ? this.parseBlock() : [this.parseStmt()];
      let elseBranch: ASTNode[] | null = null;
      if (this.check('else')) {
        this.eat();
        elseBranch = this.check('{') ? this.parseBlock() : [this.parseStmt()];
      }
      return { t: 'if', cond, thenBranch, elseBranch };
    }
    if (this.check('for')) {
      this.eat();
      this.expect('(');
      let init: ASTNode = null;
      if (!this.check(';')) {
        if (this.isType(this.peek())) init = this.parseDeclOrFn();
        else {
          init = this.parseExpr();
          this.expect(';');
        }
      } else {
        this.eat();
      }
      const cond = this.check(';') ? null : this.parseExpr();
      this.expect(';');
      const step = this.check(')') ? null : this.parseExpr();
      this.expect(')');
      const body = this.check('{') ? this.parseBlock() : [this.parseStmt()];
      return { t: 'for', init, cond, step, body };
    }
    if (this.check('while')) {
      this.eat();
      this.expect('(');
      const cond = this.parseExpr();
      this.expect(')');
      const body = this.check('{') ? this.parseBlock() : [this.parseStmt()];
      return { t: 'while', cond, body };
    }
    if (this.check('do')) {
      this.eat();
      const body = this.check('{') ? this.parseBlock() : [this.parseStmt()];
      this.expect('while');
      this.expect('(');
      const cond = this.parseExpr();
      this.expect(')');
      this.expectSemicolon();
      return { t: 'do_while', cond, body };
    }
    if (this.check('switch')) {
      this.eat();
      this.expect('(');
      const expr = this.parseExpr();
      this.expect(')');
      this.expect('{');
      const cases: Array<{ val: ASTNode; body: ASTNode[] }> = [];
      while (!this.check('}') && this.pos < this.tokens.length) {
        if (this.check('case')) {
          this.eat();
          const val = this.parseExpr();
          this.expect(':');
          const body: ASTNode[] = [];
          while (!this.check('case') && !this.check('default') && !this.check('}') && this.pos < this.tokens.length) {
            body.push(this.parseStmt());
          }
          cases.push({ val, body });
        } else if (this.check('default')) {
          this.eat();
          this.expect(':');
          const body: ASTNode[] = [];
          while (!this.check('case') && !this.check('}') && this.pos < this.tokens.length) {
            body.push(this.parseStmt());
          }
          cases.push({ val: null, body });
        } else {
          throw new Error(`Line ${this.peek()?.line ?? this.prevLine()}: Unexpected token inside switch statement`);
        }
      }
      this.expect('}');
      return { t: 'switch', expr, cases };
    }
    if (this.isType(this.peek())) {
      return this.parseDeclOrFn();
    }
    const line = this.peek()?.line ?? this.prevLine();
    const expr = this.parseExpr();
    this.expectSemicolon();
    return { t: 'expr', expr, line };
  }

  private parseExpr(): ASTNode {
    return this.parseAssign();
  }

  private parseAssign(): ASTNode {
    const left = this.parseTernary();
    const op = this.peek()?.val;
    if (typeof op === 'string' && ['=', '+=', '-=', '*=', '/=', '%=', '|=', '&=', '^=', '<<=', '>>='].includes(op)) {
      const line = this.peek()!.line;
      this.eat();
      const right = this.parseAssign();
      if (left.t === 'arr_access') {
        return { t: 'arr_assign', name: left.name, index: left.index, op, right, line };
      }
      if (left.t === 'unary' && left.op === '*' && left.expr?.t === 'id') {
        return { t: 'ptr_assign', ptrName: left.expr.v, op, right, line };
      }
      if (left.t !== 'id') {
        throw new Error(`Line ${line}: Invalid left-hand side of assignment '${op}'`);
      }
      return { t: 'assign', op, name: left.v, right, line };
    }
    return left;
  }

  private parseTernary(): ASTNode {
    const cond = this.parseOr();
    if (this.check('?')) {
      this.eat();
      const thenExpr = this.parseExpr();
      this.expect(':');
      const elseExpr = this.parseTernary();
      return { t: 'ternary', cond, then: thenExpr, else: elseExpr };
    }
    return cond;
  }

  private parseOr(): ASTNode {
    let left = this.parseAnd();
    while (this.check('||')) {
      this.eat();
      left = { t: 'binary', op: '||', left, right: this.parseAnd() };
    }
    return left;
  }
  private parseAnd(): ASTNode {
    let left = this.parseBitOr();
    while (this.check('&&')) {
      this.eat();
      left = { t: 'binary', op: '&&', left, right: this.parseBitOr() };
    }
    return left;
  }
  private parseBitOr(): ASTNode {
    let left = this.parseBitXor();
    while (this.check('|')) {
      this.eat();
      left = { t: 'binary', op: '|', left, right: this.parseBitXor() };
    }
    return left;
  }
  private parseBitXor(): ASTNode {
    let left = this.parseBitAnd();
    while (this.check('^')) {
      this.eat();
      left = { t: 'binary', op: '^', left, right: this.parseBitAnd() };
    }
    return left;
  }
  private parseBitAnd(): ASTNode {
    let left = this.parseEq();
    while (this.check('&')) {
      this.eat();
      left = { t: 'binary', op: '&', left, right: this.parseEq() };
    }
    return left;
  }
  private parseEq(): ASTNode {
    let left = this.parseRel();
    while (this.check('==') || this.check('!=')) {
      const op = String(this.eat().val);
      left = { t: 'binary', op, left, right: this.parseRel() };
    }
    return left;
  }
  private parseRel(): ASTNode {
    let left = this.parseShift();
    while (this.check('<') || this.check('>') || this.check('<=') || this.check('>=')) {
      const op = String(this.eat().val);
      left = { t: 'binary', op, left, right: this.parseShift() };
    }
    return left;
  }
  private parseShift(): ASTNode {
    let left = this.parseAdd();
    while (this.check('<<') || this.check('>>')) {
      const op = String(this.eat().val);
      left = { t: 'binary', op, left, right: this.parseAdd() };
    }
    return left;
  }
  private parseAdd(): ASTNode {
    let left = this.parseMul();
    while (this.check('+') || this.check('-')) {
      const op = String(this.eat().val);
      left = { t: 'binary', op, left, right: this.parseMul() };
    }
    return left;
  }
  private parseMul(): ASTNode {
    let left = this.parseUnary();
    while (this.check('*') || this.check('/') || this.check('%')) {
      const op = String(this.eat().val);
      const line = this.prevLine();
      left = { t: 'binary', op, left, right: this.parseUnary(), line };
    }
    return left;
  }
  private parseUnary(): ASTNode {
    if (this.check('(') && this.isType(this.peek(1))) {
      this.eat();
      let castType = '';
      while (!this.check(')') && this.pos < this.tokens.length) {
        castType += String(this.eat().val) + ' ';
      }
      this.expect(')');
      return { t: 'cast', dtype: castType.trim(), expr: this.parseUnary() };
    }
    if (this.check('sizeof')) {
      this.eat();
      if (this.check('(')) {
        this.eat();
        let tn = '';
        while (!this.check(')') && this.pos < this.tokens.length) tn += String(this.eat().val);
        this.expect(')');
        return { t: 'sizeof', ofType: tn };
      }
      return { t: 'num', v: 4 };
    }
    const opTok = this.peek();
    const op = opTok?.val;
    if (typeof op === 'string' && ['-', '!', '~', '++', '--', '&', '*'].includes(op)) {
      this.eat();
      return { t: 'unary', op, expr: this.parseUnary(), line: opTok?.line };
    }
    return this.parsePostfix();
  }
  private parsePostfix(): ASTNode {
    let node = this.parsePrimary();
    while (this.pos < this.tokens.length) {
      if (this.check('[')) {
        this.eat();
        const index = this.parseExpr();
        this.expect(']');
        node = { t: 'arr_access', name: node.v, index, line: node.line };
      } else if (this.check('++') || this.check('--')) {
        const op = String(this.eat().val);
        node = { t: 'unary', op: op === '++' ? 'post++' : 'post--', expr: node, line: node.line };
      } else {
        break;
      }
    }
    return node;
  }
  private parsePrimary(): ASTNode {
    const t = this.peek();
    if (!t) {
      throw new Error(`Line ${this.prevLine()}: Unexpected end of expression`);
    }
    if (t.type === 'NUMBER' || t.type === 'CHAR') {
      this.eat();
      return { t: 'num', v: Number(t.val), line: t.line };
    }
    if (t.type === 'STRING') {
      this.eat();
      return { t: 'str', v: String(t.val), line: t.line };
    }
    if (t.type === 'ID') {
      const name = String(this.eat().val);
      if (name === 'NULL') return { t: 'num', v: 0, line: t.line };
      if (name === 'true' || name === 'TRUE') return { t: 'num', v: 1, line: t.line };
      if (name === 'false' || name === 'FALSE') return { t: 'num', v: 0, line: t.line };
      if (this.check('(')) {
        this.eat();
        const args: ASTNode[] = [];
        while (!this.check(')') && this.pos < this.tokens.length) {
          args.push(this.parseAssign());
          if (this.check(',')) this.eat();
          else if (!this.check(')')) {
            throw new Error(`Line ${this.peek()?.line ?? t.line}: Expected ',' or ')' in call to '${name}'`);
          }
        }
        this.expect(')');
        return { t: 'call', name, args, line: t.line };
      }
      return { t: 'id', v: name, line: t.line };
    }
    if (t.val === '(') {
      this.eat();
      const expr = this.parseExpr();
      this.expect(')');
      return expr;
    }
    throw new Error(`Line ${t.line}: Unexpected token '${t.val}'`);
  }
}

class CInterpreter {
  private scopes: Array<Record<string, { val: any; type?: string }>> = [{}];
  private fns: Record<string, ASTNode> = {};
  public stdout = '';
  public warnings: string[] = [];
  private stdinTokens: string[];
  private stdinPos = 0;
  private loopCount = 0;
  private callDepth = 0;

  constructor(stdinText: string) {
    this.stdinTokens = stdinText
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  }

  private getVar(name: string, line?: number): any {
    for (let i = this.scopes.length - 1; i >= 0; i--) {
      if (name in this.scopes[i]) return this.scopes[i][name].val;
    }
    throw new Error(`Line ${line ?? '?'}: Undeclared variable '${name}'`);
  }

  private getVarType(name: string): string | undefined {
    for (let i = this.scopes.length - 1; i >= 0; i--) {
      if (name in this.scopes[i]) return this.scopes[i][name].type;
    }
    return undefined;
  }

  private declVar(name: string, val: any, type?: string) {
    this.scopes[this.scopes.length - 1][name] = { val, type };
  }

  private setVar(name: string, val: any, line?: number) {
    for (let i = this.scopes.length - 1; i >= 0; i--) {
      if (name in this.scopes[i]) {
        const dtype = this.scopes[i][name].type;
        const ti = dtype ? TYPE_INFO[dtype.replace(/\*/g, '').trim()] : undefined;
        this.scopes[i][name].val =
          typeof val === 'number' && ti && !ti.isFloat ? applyOverflow(val, ti) : val;
        return;
      }
    }
    throw new Error(`Line ${line ?? '?'}: Assignment to undeclared variable '${name}'`);
  }

  execute(ast: ASTNode[]) {
    for (const node of ast) {
      if (node?.t === 'fndef') this.fns[node.name] = node;
    }
    const mainFn = this.fns.main;
    if (mainFn) {
      try {
        this.execFn(mainFn, []);
      } catch (e: any) {
        if (e?.__return === undefined) throw e;
      }
      return;
    }
    if (ast.length === 0) {
      throw new Error('Program has no statements or main() entry function.');
    }
    this.warnings.push('No main() function found — executing top-level statements in script mode.');
    for (const node of ast) {
      if (node && node.t !== 'fndef') this.execStmt(node);
    }
  }

  private execFn(fn: ASTNode, argVals: any[]): any {
    this.scopes.push({});
    fn.params.forEach((p: { name: string; type: string }, idx: number) => {
      this.declVar(p.name, argVals[idx] ?? 0, p.type);
    });
    try {
      this.execBlock(fn.body);
    } catch (e: any) {
      if (e?.__return !== undefined) return e.__return;
      throw e;
    } finally {
      this.scopes.pop();
    }
    return 0;
  }

  private execBlock(stmts: ASTNode[], reuseScope = false) {
    if (!reuseScope) this.scopes.push({});
    try {
      for (const s of stmts) {
        if (s) this.execStmt(s);
      }
    } finally {
      if (!reuseScope) this.scopes.pop();
    }
  }

  private execStmt(stmt: ASTNode) {
    if (!stmt) return;
    switch (stmt.t) {
      case 'decl': {
        if (stmt.isArr) {
          const len = Math.max(0, Number(this.evalExpr(stmt.arrSize)) || 0);
          const arr = new Array(len).fill(0);
          if (stmt.initList) {
            stmt.initList.forEach((expr: ASTNode, idx: number) => {
              arr[idx] = this.evalExpr(expr);
            });
          } else if (typeof stmt.initStr === 'string') {
            this.declVar(stmt.name, stmt.initStr, stmt.dtype);
            break;
          }
          this.declVar(stmt.name, arr, stmt.dtype);
        } else {
          let val = stmt.init ? this.evalExpr(stmt.init) : 0;
          const isPtr = String(stmt.dtype || '').includes('*');
          const ti = isPtr ? undefined : TYPE_INFO[String(stmt.dtype || '').trim()];
          if (typeof val === 'number' && ti && !ti.isFloat) {
            val = Math.trunc(val);
            val = applyOverflow(val, ti);
          }
          this.declVar(stmt.name, val, stmt.dtype);
        }
        break;
      }
      case 'expr':
        this.evalExpr(stmt.expr);
        break;
      case 'return':
        throw { __return: stmt.expr ? this.evalExpr(stmt.expr) : 0 };
      case 'break':
        throw { __break: true };
      case 'continue':
        throw { __continue: true };
      case 'if':
        if (this.evalExpr(stmt.cond)) this.execBlock(stmt.thenBranch);
        else if (stmt.elseBranch) this.execBlock(stmt.elseBranch);
        break;
      case 'for':
        this.scopes.push({});
        try {
          if (stmt.init) {
            if (stmt.init.t === 'decl') this.execStmt(stmt.init);
            else if (stmt.init.t === 'block' && stmt.init.transparent) this.execBlock(stmt.init.stmts, true);
            else this.evalExpr(stmt.init);
          }
          while (!stmt.cond || this.evalExpr(stmt.cond)) {
            if (++this.loopCount > 20000) throw new Error('Loop iteration limit exceeded (possible infinite loop)');
            try {
              this.execBlock(stmt.body);
            } catch (e: any) {
              if (e?.__break) break;
              if (!e?.__continue) throw e;
            }
            if (stmt.step) this.evalExpr(stmt.step);
          }
        } finally {
          this.scopes.pop();
        }
        break;
      case 'while':
        while (this.evalExpr(stmt.cond)) {
          if (++this.loopCount > 20000) throw new Error('Loop iteration limit exceeded (possible infinite loop)');
          try {
            this.execBlock(stmt.body);
          } catch (e: any) {
            if (e?.__break) break;
            if (!e?.__continue) throw e;
          }
        }
        break;
      case 'do_while':
        do {
          if (++this.loopCount > 20000) throw new Error('Loop iteration limit exceeded (possible infinite loop)');
          try {
            this.execBlock(stmt.body);
          } catch (e: any) {
            if (e?.__break) break;
            if (!e?.__continue) throw e;
          }
        } while (this.evalExpr(stmt.cond));
        break;
      case 'switch': {
        const val = this.evalExpr(stmt.expr);
        let matched = false;
        for (const c of stmt.cases) {
          if (!matched && c.val !== null && this.evalExpr(c.val) !== val) continue;
          matched = true;
          try {
            for (const s of c.body) this.execStmt(s);
          } catch (e: any) {
            if (e?.__break) return;
            throw e;
          }
        }
        break;
      }
      case 'block':
        this.execBlock(stmt.stmts, Boolean(stmt.transparent));
        break;
    }
  }

  private evalExpr(node: ASTNode): any {
    if (!node) return 0;
    if (node.t === 'num' || node.t === 'str') return node.v;
    if (node.t === 'id') return this.getVar(node.v, node.line);
    if (node.t === 'cast') {
      const val = Number(this.evalExpr(node.expr));
      if (node.dtype.includes('double') || node.dtype.includes('float')) return val;
      return Math.trunc(val);
    }
    if (node.t === 'sizeof') {
      const ti = TYPE_INFO[node.ofType];
      return ti ? ti.bits / 8 : 4;
    }
    if (node.t === 'unary') {
      if (node.op === '&') {
        if (node.expr?.t !== 'id') throw new Error(`Line ${node.line ?? '?'}: Cannot take address of non-variable`);
        return { __ptrTarget: node.expr.v };
      }
      if (node.op === '*') {
        const p = this.evalExpr(node.expr);
        if (p && typeof p === 'object' && p.__ptrTarget) return this.getVar(p.__ptrTarget, node.line);
        if (p === 0) throw new Error(`Line ${node.line ?? '?'}: Dereferenced NULL pointer`);
        return p;
      }
      const v = Number(this.evalExpr(node.expr));
      if (node.op === '-') return -v;
      if (node.op === '!') return v ? 0 : 1;
      if (node.op === '~') return ~v;
      if (node.op === '++') {
        this.setVar(node.expr.v, v + 1, node.line);
        return v + 1;
      }
      if (node.op === '--') {
        this.setVar(node.expr.v, v - 1, node.line);
        return v - 1;
      }
      if (node.op === 'post++') {
        this.setVar(node.expr.v, v + 1, node.line);
        return v;
      }
      if (node.op === 'post--') {
        this.setVar(node.expr.v, v - 1, node.line);
        return v;
      }
      return v;
    }
    if (node.t === 'binary') {
      const l = this.evalExpr(node.left);
      const r = this.evalExpr(node.right);
      const isLeftInt =
        Number.isInteger(l) &&
        !(node.left.t === 'id' && ['float', 'double'].includes(this.getVarType(node.left.v) || '')) &&
        node.left.t !== 'cast';
      const isRightInt =
        Number.isInteger(r) &&
        !(node.right.t === 'id' && ['float', 'double'].includes(this.getVarType(node.right.v) || '')) &&
        node.right.t !== 'cast';

      switch (node.op) {
        case '+':
          return l + r;
        case '-':
          return l - r;
        case '*':
          return l * r;
        case '/':
          if (r === 0) throw new Error(`Line ${node.line ?? '?'}: Runtime error — division by zero`);
          return isLeftInt && isRightInt ? Math.trunc(l / r) : l / r;
        case '%':
          if (r === 0) throw new Error(`Line ${node.line ?? '?'}: Runtime error — modulo by zero`);
          return l % r;
        case '&':
          return (l & r) >>> 0;
        case '|':
          return (l | r) >>> 0;
        case '^':
          return (l ^ r) >>> 0;
        case '<<':
          return (l << r) >>> 0;
        case '>>':
          return l >>> r;
        case '==':
          return l === r ? 1 : 0;
        case '!=':
          return l !== r ? 1 : 0;
        case '<':
          return l < r ? 1 : 0;
        case '>':
          return l > r ? 1 : 0;
        case '<=':
          return l <= r ? 1 : 0;
        case '>=':
          return l >= r ? 1 : 0;
        case '&&':
          return l && r ? 1 : 0;
        case '||':
          return l || r ? 1 : 0;
      }
    }
    if (node.t === 'ptr_assign') {
      const ptr = this.getVar(node.ptrName, node.line);
      if (!ptr || typeof ptr !== 'object' || !ptr.__ptrTarget) {
        throw new Error(`Line ${node.line ?? '?'}: Pointer '${node.ptrName}' does not point to a valid variable`);
      }
      const val = this.evalExpr(node.right);
      this.setVar(ptr.__ptrTarget, val, node.line);
      return val;
    }
    if (node.t === 'assign') {
      let val = this.evalExpr(node.right);
      if (node.op !== '=') {
        const cur = Number(this.getVar(node.name, node.line));
        if (node.op === '+=') val = cur + val;
        if (node.op === '-=') val = cur - val;
        if (node.op === '*=') val = cur * val;
        if (node.op === '/=') {
          if (val === 0) throw new Error(`Line ${node.line ?? '?'}: Division by zero`);
          val = Math.trunc(cur / val);
        }
        if (node.op === '%=') val = cur % val;
        if (node.op === '|=') val = (cur | val) >>> 0;
        if (node.op === '&=') val = (cur & val) >>> 0;
        if (node.op === '^=') val = (cur ^ val) >>> 0;
      }
      this.setVar(node.name, val, node.line);
      return val;
    }
    if (node.t === 'arr_assign') {
      const arr = this.getVar(node.name, node.line);
      const idx = this.evalExpr(node.index);
      const val = this.evalExpr(node.right);
      if (!Array.isArray(arr)) throw new Error(`Line ${node.line ?? '?'}: '${node.name}' is not an array`);
      if (idx < 0 || idx >= arr.length) {
        this.warnings.push(`Line ${node.line ?? '?'}: Array index ${idx} out of bounds for '${node.name}[${arr.length}]'`);
      }
      arr[idx] = val;
      return val;
    }
    if (node.t === 'arr_access') {
      const arr = this.getVar(node.name, node.line);
      const idx = this.evalExpr(node.index);
      if (typeof arr === 'string') return arr.charCodeAt(idx) || 0;
      if (Array.isArray(arr)) {
        if (idx < 0 || idx >= arr.length) {
          this.warnings.push(`Line ${node.line ?? '?'}: Array index ${idx} out of bounds for '${node.name}[${arr.length}]'`);
        }
        return arr[idx] ?? 0;
      }
      return 0;
    }
    if (node.t === 'call') {
      return this.callFn(node.name, node.args, node.line);
    }
    if (node.t === 'ternary') {
      return this.evalExpr(node.cond) ? this.evalExpr(node.then) : this.evalExpr(node.else);
    }
    return 0;
  }

  private callFn(name: string, argNodes: ASTNode[], line?: number): any {
    if (++this.callDepth > 500) throw new Error(`Line ${line ?? '?'}: Stack overflow (recursion depth > 500)`);
    try {
      if (name === 'scanf') {
        const vals = argNodes.map((n) => this.evalExpr(n));
        let matched = 0;
        for (let i = 1; i < vals.length; i++) {
          const target = vals[i];
          const tok = this.stdinTokens[this.stdinPos++];
          if (tok === undefined) break;
          if (target?.__ptrTarget) {
            const parsed = Number(tok);
            this.setVar(target.__ptrTarget, Number.isNaN(parsed) ? tok : parsed, line);
            matched += 1;
          }
        }
        return matched;
      }

      const args = argNodes.map((n) => this.evalExpr(n));
      if (name === 'printf') {
        this.stdout += this.formatPrintf(String(args[0] ?? ''), args.slice(1));
        return 0;
      }
      if (name === 'puts') {
        this.stdout += `${String(args[0] ?? '')}\n`;
        return 0;
      }
      if (name === 'putchar') {
        this.stdout += typeof args[0] === 'number' ? String.fromCharCode(args[0]) : String(args[0] ?? '');
        return 0;
      }
      if (name === 'strlen') return String(args[0] ?? '').length;
      if (name === 'abs' || name === 'fabs') return Math.abs(Number(args[0]));
      if (name === 'sqrt') return Math.sqrt(Number(args[0]));
      if (name === 'pow') return Math.pow(Number(args[0]), Number(args[1]));
      if (name === 'floor') return Math.floor(Number(args[0]));
      if (name === 'ceil') return Math.ceil(Number(args[0]));
      if (name === 'round') return Math.round(Number(args[0]));
      if (name === 'sin') return Math.sin(Number(args[0]));
      if (name === 'cos') return Math.cos(Number(args[0]));
      if (this.fns[name]) return this.execFn(this.fns[name], args);
      if (!BUILTIN_FUNCTIONS.has(name)) {
        throw new Error(`Line ${line ?? '?'}: Undefined function '${name}()'`);
      }
      return 0;
    } finally {
      this.callDepth--;
    }
  }

  private formatPrintf(fmtRaw: string, args: any[]): string {
    const fmt = fmtRaw
      .replace(/\\n/g, '\n')
      .replace(/\\t/g, '\t')
      .replace(/\\\\/g, '\\');
    let argIdx = 0;
    return fmt.replace(/%(?:0?(\d*))?(?:\.(\d+))?(?:l{0,2})([diuoxXfFeEgGcs%])/g, (_m, w, p, spec) => {
      if (spec === '%') return '%';
      const val = args[argIdx++];
      if (spec === 's') return String(val ?? '');
      if (spec === 'c') return typeof val === 'number' ? String.fromCharCode(val) : String(val ?? '');
      if (spec === 'x') return (Number(val) >>> 0).toString(16).padStart(Number(w) || 0, '0');
      if (spec === 'X') return (Number(val) >>> 0).toString(16).toUpperCase().padStart(Number(w) || 0, '0');
      if (spec === 'f' || spec === 'F') {
        const prec = p !== undefined ? Number(p) : 6;
        return Number(val ?? 0).toFixed(prec);
      }
      return String(Math.trunc(Number(val ?? 0)));
    });
  }
}

export function executeSimulatedCProgram(
  sourceCode: string,
  stdinText = ''
): { ok: boolean; stdout: string; error?: string; warnings: string[]; compileSteps: string[] } {
  const compileSteps = [
    '1. Preprocessor (#define / #include)',
    '2. Lexer & Syntax / Type Checks',
    '3. Simulated C Runtime Execution',
  ];

  if (!sourceCode.trim()) {
    return {
      ok: false,
      stdout: '',
      error: 'Editor is empty — write a C program (with int main(void) { ... }) to compile and run.',
      warnings: [],
      compileSteps,
    };
  }

  const openBraces = (sourceCode.match(/\{/g) || []).length;
  const closeBraces = (sourceCode.match(/\}/g) || []).length;
  if (openBraces !== closeBraces) {
    return {
      ok: false,
      stdout: '',
      error: `Syntax error: unbalanced braces (${openBraces} '{' vs ${closeBraces} '}')`,
      warnings: [],
      compileSteps,
    };
  }

  try {
    const preprocessed = preprocessC(sourceCode);
    const tokens = tokenizeC(preprocessed);
    const parser = new CParser(tokens);
    const ast = parser.parseProgram();
    const interp = new CInterpreter(stdinText);
    interp.execute(ast);
    return {
      ok: true,
      stdout: interp.stdout.replace(/\r\n/g, '\n').trimEnd(),
      warnings: [...parser.warnings, ...interp.warnings],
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

export function evaluatePracticeProgram(
  sourceCode: string,
  stdinText: string,
  testCases: CodingTestCase[] = [],
  language: PracticeLanguage = 'c'
): CompilerRunResult {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const runEngine =
    language === 'python' ? executeSimulatedPythonProgram : executeSimulatedCProgram;
  const runRes = runEngine(sourceCode, stdinText);
  const elapsed = Math.max(
    1,
    Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0)
  );
  const errors = runRes.error ? [runRes.error] : [];

  if (testCases.length === 0) {
    const hasMain = /\bmain\s*\(/.test(sourceCode);
    const syntaxPassed = runRes.ok;
    const runtimePassed =
      language === 'python' ? runRes.ok : runRes.ok && (hasMain || runRes.stdout.length > 0);
    const totalChecks = 2;
    const passedChecks = (syntaxPassed ? 1 : 0) + (runtimePassed ? 1 : 0);

    return {
      ok: runRes.ok,
      stdout: runRes.stdout,
      errors,
      warnings: runRes.warnings,
      compileSteps: runRes.compileSteps,
      modeLabel:
        language === 'python'
          ? 'Dynamic Free-Form Python 3 Interpreter'
          : 'Dynamic Free-Form C Compiler',
      workingPercent: Math.round((passedChecks / totalChecks) * 100),
      passedChecks,
      totalChecks,
      executionMs: elapsed,
      testOutcomes: [
        {
          id: 'syntax-compile',
          label:
            language === 'python'
              ? 'Python Syntax & Indentation Check'
              : 'Syntax & Compilation Check',
          stdin: '',
          expectedOutput:
            language === 'python'
              ? 'Zero syntax, indentation, or name errors'
              : 'Zero syntax, undeclared symbol, or parse errors',
          actualOutput: syntaxPassed
            ? language === 'python'
              ? 'Parsed cleanly'
              : 'Compiled cleanly'
            : runRes.error || 'Compilation failed',
          passed: syntaxPassed,
          error: runRes.error,
        },
        {
          id: 'execution-check',
          label: 'Program Execution Check',
          stdin: stdinText,
          expectedOutput: 'Executes cleanly with exit status 0',
          actualOutput: runtimePassed
            ? runRes.stdout || 'Executed cleanly (exit 0)'
            : runRes.error || 'Did not complete execution',
          passed: runtimePassed,
          error: runRes.error,
        },
      ],
    };
  }

  const testOutcomes: CompilerTestCaseOutcome[] = testCases.map((tc) => {
    const tcRun = runEngine(sourceCode, tc.stdin);
    const expectedNorm = tc.expectedOutput.replace(/\r\n/g, '\n').trim();
    const actualNorm = tcRun.stdout.replace(/\r\n/g, '\n').trim();
    const passed = tcRun.ok && actualNorm === expectedNorm;
    return {
      id: tc.id,
      label: tc.label,
      stdin: tc.stdin,
      expectedOutput: expectedNorm,
      actualOutput: tcRun.ok ? actualNorm : `Error: ${tcRun.error}`,
      passed,
      error: tcRun.error,
    };
  });

  const passedChecks = testOutcomes.filter((t) => t.passed).length;
  const totalChecks = testOutcomes.length;
  const workingPercent = totalChecks > 0 ? Math.round((passedChecks / totalChecks) * 100) : 0;

  return {
    ok: runRes.ok,
    stdout: runRes.stdout,
    errors,
    warnings: runRes.warnings,
    compileSteps: runRes.compileSteps,
    modeLabel:
      language === 'python' ? 'Python Challenge Verification Mode' : 'Challenge Verification Mode',
    workingPercent,
    passedChecks,
    totalChecks,
    executionMs: elapsed,
    testOutcomes,
  };
}
