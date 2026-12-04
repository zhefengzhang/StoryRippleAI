/** M5 一次性迁移件：把 `packages/ui/src/styles/<名>.css` 生成同名 `<名>.css.ts`（挂 `legacy-old` 层）。
 *
 *  用法：`node scripts/migrate-legacy-css.mts deskNotes`（不带扩展名·一份一次）
 *
 *  口径：**逐字节保真优先**——选择器原样、声明值原样，只做「属性名驼峰化」与「值内空白归一」两层机械映射；
 *  注释原样带过去（那些注释是口径真源，丢了等于把「为什么这么定」扔掉）。
 *  at-rule 里：`@media` 走 vanilla-extract 的嵌套键；`@keyframes` 走 `globalKeyframes()`（保名·所以
 *  `animation:` 里的引用不用改）；`@property` 走 `createGlobalVar()`（会出同一条 `@property`）；
 *  `@container` **停手报错**——vanilla-extract 没有对应 API，那两块要走原样兜底通道（单独处理）。
 *
 *  迁完一份要做的四件事（顺序不能换·`docs/ui-rebuild-m5-plan.md` §2）：
 *   ① `packages/ui/src/ui.ts` 顶部的 legacy 段按 `styleOrder` **正序**加一行副作用 import；
 *   ② `scripts/styleOrder.mts` 与 `scripts/ci-arch-rebuild.mts` 的清单里删掉那一份；
 *   ③ 删掉 `.css` 源文件；
 *   ④ `npm run build` 后跑 `node tmp/m5/diff-ui.mts tmp/m5/ui-before.css dist/app/ui.css`
 *      对账规则三元组（期望「一致」），再跑 33 屏基线与 `npm run ci`。
 *  迁移顺序＝`styleOrder` 的**倒序**：每次只迁「剩余拼接区里最靠后」的那一件，层内相对顺序才不变。
 *
 *  这份脚本 M5 收口后就没对象了（全部 `.css` 归零），届时可以删；留着的唯一价值是留档这次搬迁的口径。 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const name = process.argv[2] ?? '';
if (name === '') {
    throw new Error('用法：node scripts/migrate-legacy-css.mts <件名·不含扩展，如 deskNotes>');
}
const fromAt = process.argv.indexOf('--from');
const srcRel = fromAt >= 0 ? (process.argv[fromAt + 1] ?? '') : `packages/ui/src/styles/${name}.css`;
const outRel = `packages/ui/src/styles/${name}.css.ts`;
if (!existsSync(path.join(root, srcRel))) {
    throw new Error(`没有 ${srcRel}`);
}
if (existsSync(path.join(root, outRel))) {
    throw new Error(`${outRel} 已存在·不覆盖`);
}
const text = readFileSync(path.join(root, srcRel), 'utf8');

/** 一个块：header（选择器或 at-rule）＋花括号里的原文＋它前面的注释。 */
interface Block {
    header: string;
    body: string;
    lead: string[];
}

/** 选择器与值的规范形：压掉换行与多余空白（跨行写法在 JS 字符串键里会变成带换行的串）。 */
function norm(text: string): string {
    return text
        .replace(/\s+/g, ' ')
        .replace(/\s*([>+~])\s*/g, '$1')
        .trim();
}

/** 从引号开头跳到引号结束之后（返回下一个下标）。 */
function skipQuoted(src: string, from: number): number {
    const quote = src[from] ?? '';
    let i = from + 1;
    while (i < src.length && (src[i] ?? '') !== quote) {
        i += 1;
    }
    return i + 1;
}

/** 从开括号处找到配对的闭括号（返回闭括号下标·引号内的括号不算）。 */
function blockEnd(src: string, open: number): number {
    let depth = 1;
    let j = open + 1;
    while (j < src.length && depth > 0) {
        const d = src[j] ?? '';
        if (d === '"' || d === "'") {
            j = skipQuoted(src, j);
            continue;
        }
        if (d === '{') {
            depth += 1;
        } else if (d === '}') {
            depth -= 1;
            if (depth === 0) {
                break;
            }
        }
        j += 1;
    }
    return j;
}

/** 跳过引号与注释，按花括号切块。 */
function splitBlocks(src: string): { blocks: Block[]; lead: string[] } {
    const out: Block[] = [];
    let lead: string[] = [];
    let i = 0;
    let start = 0;
    while (i < src.length) {
        const c = src[i] ?? '';
        if (c === '/' && src[i + 1] === '*') {
            const end = src.indexOf('*/', i + 2);
            const stop = end < 0 ? src.length : end + 2;
            lead.push(src.slice(i, stop).trim());
            start = stop;
            i = stop;
            continue;
        }
        if (c === '"' || c === "'") {
            i = skipQuoted(src, i);
            continue;
        }
        if (c === '{') {
            const header = src.slice(start, i).trim();
            const j = blockEnd(src, i);
            out.push({ header, body: src.slice(i + 1, j), lead });
            lead = [];
            start = j + 1;
            i = j + 1;
            continue;
        }
        i += 1;
    }
    return { blocks: out, lead };
}

/** 跳过引号与嵌套块，按分号切声明。 */
function splitDecls(body: string): string[] {
    const out: string[] = [];
    let buf = '';
    let depth = 0;
    let i = 0;
    while (i < body.length) {
        const c = body[i] ?? '';
        if (c === '"' || c === "'") {
            const quote = c;
            buf += c;
            i += 1;
            while (i < body.length && (body[i] ?? '') !== quote) {
                buf += body[i] ?? '';
                i += 1;
            }
            buf += body[i] ?? '';
            i += 1;
            continue;
        }
        if (c === '{') {
            depth += 1;
        } else if (c === '}') {
            depth -= 1;
        }
        if (c === ';' && depth === 0) {
            out.push(buf.trim());
            buf = '';
            i += 1;
            continue;
        }
        buf += c;
        i += 1;
    }
    if (buf.trim() !== '') {
        out.push(buf.trim());
    }
    return out.filter((one) => one !== '');
}

/** 属性名 → vanilla-extract 的键（csstype 用驼峰·vendor 前缀按 `WebkitXxx` 那一族）。 */
function propKey(raw: string): string {
    const nameOf = raw.trim();
    const tail = (rest: string): string =>
        rest
            .split('-')
            .filter((one) => one !== '')
            .map((one, index) => (index === 0 ? one : one.slice(0, 1).toUpperCase() + one.slice(1)))
            .join('');
    const cap = (rest: string): string => {
        const head = tail(rest);
        return `${head.slice(0, 1).toUpperCase()}${head.slice(1)}`;
    };
    if (nameOf.startsWith('-webkit-')) {
        return `Webkit${cap(nameOf.slice(8))}`;
    }
    if (nameOf.startsWith('-moz-')) {
        return `Moz${cap(nameOf.slice(5))}`;
    }
    if (nameOf.startsWith('-ms-')) {
        return `ms${cap(nameOf.slice(4))}`;
    }
    if (nameOf.startsWith('-')) {
        return nameOf;
    }
    return tail(nameOf);
}

/** 把一段声明里的前导注释剥出来（注释不能当对象属性·后面不能跟逗号）。 */
function takeNotes(piece: string): { notes: string[]; decl: string } {
    const notes: string[] = [];
    let rest = piece.trim();
    while (rest.startsWith('/*')) {
        const end = rest.indexOf('*/');
        const stop = end < 0 ? rest.length : end + 2;
        notes.push(rest.slice(0, stop).replace(/\s+/g, ' '));
        rest = rest.slice(stop).trim();
    }
    return { notes, decl: rest };
}

/** 一个块的 body → 样式对象内部的文本（不含外层花括号）。
 *  at-rule 用 vanilla-extract 的查询写法：`'@media': { '(条件)': { … } }`、`'@container': { … }`——
 *  不是把整条 `@media (条件)` 当键（那种写法过不了类型）。所以 `@container` 也能直接进 TS。 */
function emitStyle(body: string, indent: string): string {
    const propMap = new Map<string, string>();
    let lastKey = '';
    const vars: string[] = [];
    const pad = indent;
    let pending: string[] = [];
    // 同一规则里重复写的属性：后者胜（与浏览器一致）·但前一条上挂的注释要留到新的那一行。
    const putProp = (name: string, line: string): void => {
        const prev = propMap.get(name);
        if (prev !== undefined && prev.includes('\n') && !line.includes('\n')) {
            line = `${prev.split('\n').slice(0, -1).join('\n')}\n${line}`;
        }
        propMap.set(name, line);
        lastKey = name;
    };
    for (const piece of splitDecls(body)) {
        if (piece.includes('{')) {
            throw new Error(`这一份里有没处理的结构：${piece.slice(0, 60)}…`);
        }
        const { notes, decl } = takeNotes(piece);
        pending.push(...notes.map((one) => pad + one));
        if (decl === '') {
            continue;
        }
        const at = decl.indexOf(':');
        if (at < 0) {
            throw new Error(`读不懂的一条声明：${decl}`);
        }
        const key = decl.slice(0, at).trim();
        const value = decl
            .slice(at + 1)
            .trim()
            .replace(/;$/, '')
            .replace(/\s+/g, ' ');
        if (key.startsWith('--')) {
            vars.push(`${pad}${JSON.stringify(key)}: ${JSON.stringify(value)}`);
            continue;
        }
        const name = propKey(key);
        const line = `${pad}${name}: ${JSON.stringify(value)}`;
        putProp(name, pending.length > 0 ? `${pending.join('\n')}\n${line}` : line);
        pending = [];
    }
    if (pending.length > 0) {
        if (lastKey !== '') {
            propMap.set(lastKey, `${propMap.get(lastKey) ?? ''}\n${pending.join('\n')}`);
        } else {
            propMap.set('@tail-comment', pending.join('\n'));
        }
    }
    const nested: string[] = [];
    for (const one of splitBlocks(body).blocks) {
        const at = one.header.startsWith('@media') ? '@media' : one.header.startsWith('@container') ? '@container' : '';
        if (at === '') {
            throw new Error(`body 里出现没处理的块：${one.header}`);
        }
        const cond = norm(one.header).slice(at.length + 1);
        const lead =
            one.lead.length > 0
                ? `${one.lead.join('\n')}
${pad}    `
                : '';
        nested.push(
            `${pad}${at}: {\n${pad}    ${lead}${JSON.stringify(cond)}: {\n${emitStyle(one.body, `${pad}        `)}\n${pad}    },\n${pad}}`
        );
    }
    const lines = [...propMap.values(), ...nested];
    if (vars.length > 0) {
        lines.unshift(`${pad}vars: {\n${vars.join(',\n')}\n${pad}}`);
    }
    return lines.join(',\n');
}

/** keyframes 的 body（`0%{…}`／`from{…}`）→ 对象文本。 */
function emitKeyframesBody(body: string, indent: string): string {
    const parts: string[] = [];
    for (const one of splitBlocks(body).blocks) {
        parts.push(
            `${indent}    ${JSON.stringify(norm(one.header))}: {\n${emitStyle(one.body, `${indent}    `)}\n${indent}    }`
        );
    }
    return parts.join(',\n');
}

// ── 顶层：逐块产出 ──
const parsed = splitBlocks(text);
const rules: string[] = [];
let usesKeyframes = false;
let usesGlobalVar = false;

for (const block of parsed.blocks) {
    const header = block.header;
    const comments = block.lead.join('\n');
    const prefix = comments === '' ? '' : `${comments}\n`;
    if (header.startsWith('@keyframes ')) {
        usesKeyframes = true;
        const kfName = header.slice('@keyframes '.length).trim();
        rules.push(
            `${prefix}globalKeyframes(${JSON.stringify(kfName)}, {\n${emitKeyframesBody(block.body, '    ')}\n});`
        );
        continue;
    }
    if (header.startsWith('@property ')) {
        usesGlobalVar = true;
        // `@property --x{syntax:'<angle>';initial-value:0deg;inherits:false}` → createGlobalVar 出同一条。
        const varName = header.slice('@property '.length).trim();
        const attrs = new Map<string, string>();
        for (const decl of splitDecls(block.body)) {
            const at = decl.indexOf(':');
            if (at < 0) {
                continue;
            }
            attrs.set(
                decl.slice(0, at).trim(),
                decl
                    .slice(at + 1)
                    .trim()
                    .replace(/^'|'$/g, '')
            );
        }
        const syntax = attrs.get('syntax') ?? '*';
        const inherits = attrs.get('inherits') === 'true';
        const initialValue = attrs.get('initial-value');
        const opts =
            initialValue === undefined
                ? `{ syntax: ${JSON.stringify(syntax)}, inherits: ${String(inherits)} }`
                : `{ syntax: ${JSON.stringify(syntax)}, inherits: ${String(inherits)}, initialValue: ${JSON.stringify(initialValue)} }`;
        rules.push(`${prefix}createGlobalVar(${JSON.stringify(varName)}, ${opts});`);
        continue;
    }
    if (header.startsWith('@media')) {
        // 顶层的 `@media { 一堆规则 }`：拆成带 media 嵌套键的若干条。
        for (const inner of splitBlocks(block.body).blocks) {
            if (inner.header.startsWith('@')) {
                throw new Error(`@media 里还有 at-rule：${inner.header}`);
            }
            const innerComments = inner.lead.join('\n');
            const innerPrefix = innerComments === '' ? '' : `${innerComments}\n`;
            const cond = norm(header).slice('@media'.length + 1);
            rules.push(
                `${innerPrefix}atLegacy(${JSON.stringify(inner.header)}, {\n` +
                    `    '@media': {\n        ${JSON.stringify(cond)}: {\n${emitStyle(inner.body, '            ')}\n        },\n    },\n});`
            );
        }
        continue;
    }
    if (header.startsWith('@')) {
        throw new Error(`没处理的 at-rule：${header}`);
    }
    rules.push(`${prefix}atLegacy(${JSON.stringify(header)}, {\n${emitStyle(block.body, '    ')}\n});`);
}

const head: string[] = [...parsed.lead];
head.push(`/** M5 从 \`styles/${name}.css\` 机械搬进 TS（\`scripts/migrate-legacy-css.mts\` 出码·对账见搬迁判据）：`);
head.push(' *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-old` 层是为了保住与还没迁的件的相对胜负关系');
head.push(' *  （`docs/ui-rebuild-m5-plan.md` §2）。 */');
head.push("import { globalStyle } from '@vanilla-extract/css';");
if (usesKeyframes) {
    head.push("import { globalKeyframes } from '@vanilla-extract/css';");
}
if (usesGlobalVar) {
    head.push("import { createGlobalVar } from '@vanilla-extract/css';");
}
head.push("import { legacyOld } from '@ui/design-system/layers.css';");
head.push('/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */');
head.push('function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {');
head.push("    globalStyle(selector, { '@layer': { [legacyOld]: rule } });");
head.push('}');
head.push('');

// 一份 `.css` 展开成 TS 会比原文件长很多（旧件习惯一行塞好几条声明·摊开了就涨）：
// 超过硬上限就按**原文件内的规则顺序**切成几段，段与段按同一顺序副作用导入 → 层内先后不变。
const limit = Number(process.argv[process.argv.indexOf('--split-at') + 1] ?? '560');
const parts: string[][] = [];
let current: string[] = [];
let used = 0;
for (const rule of rules) {
    const size = rule.split('\n').length + 1;
    if (used + size > limit && current.length > 0) {
        parts.push(current);
        current = [];
        used = 0;
    }
    current.push(rule);
    used += size;
}
if (current.length > 0) {
    parts.push(current);
}
const written: string[] = [];
parts.forEach((part, index) => {
    const suffix = index === 0 ? '' : `-part${String(index + 1)}`;
    const rel = `packages/ui/src/styles/${name}${suffix}.css.ts`;
    const lead =
        index === 0
            ? parsed.lead
            : [`/** ${name}.css 拆分的第 ${String(index + 1)} 段：按原文件内的规则顺序接着排。 */`];
    writeFileSync(path.join(root, rel), `${[...lead, ...head].join('\n')}\n${part.join('\n\n')}\n`, 'utf8');
    written.push(rel);
});
console.log(`生成 ${written.join(' + ')}：${rules.length} 条顶层规则（原文件 ${text.split('\n').length} 行）`);
