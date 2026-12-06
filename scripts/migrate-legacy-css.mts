/** M5 一次性迁移件：把 `packages/ui/src/styles/<名>.css` 生成挂在 `legacy-unmigrated` 层里的 `*.css.ts`。
 *
 *  用法：`node scripts/migrate-legacy-css.mts deskNotes [--from <源路径>] [--split-at <行上限>]`
 *
 *  口径：**逐字节保真优先**——选择器原样、声明值原样，只做「属性名驼峰化」与「值内空白归一」两层机械映射；
 *  注释原样带过去（那些注释是口径真源，丢了等于把「为什么这么定」扔掉）。
 *  at-rule：`@media`／`@container` 用 vanilla-extract 的查询写法（`'@media': { '(条件)': {…} }`，
 *  不是把整条 at-rule 当键）；`@keyframes` 走 `globalKeyframes()`（保名·`animation:` 里的引用不用改）；
 *  `@property` 走 `createGlobalVar()`（出同一条）。碰到没覆盖的 at-rule 一律**停手报错**，
 *  不让它偷偷产出错的代码。
 *  同一规则里把同一属性写两遍：JS 对象天然后者胜（与浏览器一致）·前一条上挂的注释保留。
 *  展开成 TS 会比原文件长很多（旧件习惯一行塞好几条声明），超过行上限就按**原文件内的规则顺序**切成
 *  `<名>.css.ts` + `<名>-part2.css.ts`…；段与段按同一顺序副作用导入 → 层内先后不变。
 *
 *  迁完一份要做的四件事（顺序不能换·`docs/ui-rebuild-m5-plan.md` §2）：
 *   ① `packages/ui/src/styles/legacy.ts` 里按交付顺序插一行副作用 import；
 *   ② `scripts/ci-arch-rebuild.mts` 的 `legacyCssDebt` 清单里删掉那一份；
 *   ③ 删掉 `.css` 源文件；
 *   ④ `npm run build` 后 `node tmp/m5/diff-ui.mts tmp/m5/ui-before.css dist/app/ui.css` 对账三元组，
 *      再跑 33 屏基线与 `npm run ci`。
 *  迁移顺序＝交付顺序的**倒序**：每次只迁「剩余拼接区里最靠后」的那一件，层内相对顺序才不变。
 *
 *  这份脚本 M5 收口后就没对象了（全部 `.css` 归零），届时可以删；留着的唯一价值是留档搬迁口径。 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const argv = process.argv.slice(2);
const name = argv[0] ?? '';
if (name === '') {
    throw new Error('用法：node scripts/migrate-legacy-css.mts <件名·不含扩展，如 deskNotes>');
}
const flagValue = (flag: string, fallback: string): string => {
    const at = argv.indexOf(flag);
    return at >= 0 ? (argv[at + 1] ?? fallback) : fallback;
};
const srcRel = flagValue('--from', `packages/ui/src/styles/${name}.css`);
const splitAt = Number(flagValue('--split-at', '480'));
if (!existsSync(path.join(root, srcRel))) {
    throw new Error(`没有 ${srcRel}`);
}
const text = readFileSync(path.join(root, srcRel), 'utf8');

/** 一个块：header（选择器或 at-rule）＋花括号里的原文＋它前面的注释。 */
interface Block {
    header: string;
    body: string;
    lead: string[];
}

/** 规范形：压空白、组合符两侧不留空格（跨行写法在 JS 字符串里会变成带换行的串）。 */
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
            const stop = skipQuoted(body, i);
            buf += body.slice(i, stop);
            i = stop;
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
 *  `@media`／`@container` 在这里嵌成查询键；同名属性写两遍按后者胜（与浏览器一致）。 */
function emitStyle(body: string, indent: string): string {
    const propMap = new Map<string, string>();
    const vars: string[] = [];
    const nested: string[] = [];
    let lastKey = '';
    let pending: string[] = [];
    const putProp = (keyName: string, line: string): void => {
        const prev = propMap.get(keyName);
        if (prev !== undefined && prev.includes('\n') && !line.includes('\n')) {
            line = `${prev.split('\n').slice(0, -1).join('\n')}\n${line}`;
        }
        propMap.set(keyName, line);
        lastKey = keyName;
    };
    for (const piece of splitDecls(body)) {
        if (piece.includes('{')) {
            throw new Error(`这一份里有没处理的结构：${piece.slice(0, 60)}…`);
        }
        const { notes, decl } = takeNotes(piece);
        pending.push(...notes.map((one) => indent + one));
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
            vars.push(`${indent}${JSON.stringify(key)}: ${JSON.stringify(value)}`);
            continue;
        }
        const keyName = propKey(key);
        const line = `${indent}${keyName}: ${JSON.stringify(value)}`;
        putProp(keyName, pending.length > 0 ? `${pending.join('\n')}\n${line}` : line);
        pending = [];
    }
    if (pending.length > 0) {
        if (lastKey !== '') {
            propMap.set(lastKey, `${propMap.get(lastKey) ?? ''}\n${pending.join('\n')}`);
        } else {
            propMap.set('@tail-comment', pending.join('\n'));
        }
    }
    for (const one of splitBlocks(body).blocks) {
        const query = one.header.startsWith('@media')
            ? '@media'
            : one.header.startsWith('@container')
              ? '@container'
              : '';
        if (query === '') {
            throw new Error(`body 里出现没处理的块：${one.header}`);
        }
        const cond = norm(one.header).slice(query.length).trim();
        const lead = one.lead.length > 0 ? `${one.lead.join('\n')}\n${indent}    ` : '';
        nested.push(
            `${indent}${JSON.stringify(query)}: {\n${indent}    ${lead}${JSON.stringify(cond)}: {\n${emitStyle(one.body, `${indent}        `)}\n${indent}    },\n${indent}}`
        );
    }
    const lines = [...propMap.values(), ...nested];
    if (vars.length > 0) {
        lines.unshift(`${indent}vars: {\n${vars.join(',\n')}\n${indent}}`);
    }
    return lines.join(',\n');
}

/** keyframes 的 body（`0%{…}`／`from{…}`）→ 对象文本。 */
function emitKeyframesBody(body: string, indent: string): string {
    const parts: string[] = [];
    for (const one of splitBlocks(body).blocks) {
        parts.push(
            `${indent}    ${JSON.stringify(norm(one.header))}: {\n${emitStyle(one.body, `${indent}        `)}\n${indent}    }`
        );
    }
    return parts.join(',\n');
}

/** `@property --x{syntax:'<angle>';initial-value:0deg;inherits:false}` → `createGlobalVar` 出同一条。 */
function emitProperty(header: string, body: string): string {
    const varName = header.slice('@property '.length).trim();
    const attrs = new Map<string, string>();
    for (const decl of splitDecls(body)) {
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
    return `createGlobalVar(${JSON.stringify(varName)}, ${opts});`;
}

// ── 顶层：逐块产出 ──
const parsed = splitBlocks(text);
const rules: string[] = [];

for (const block of parsed.blocks) {
    const header = block.header;
    const comments = block.lead.join('\n');
    const prefix = comments === '' ? '' : `${comments}\n`;
    if (header.startsWith('@keyframes ')) {
        rules.push(
            `${prefix}globalKeyframes(${JSON.stringify(header.slice('@keyframes '.length).trim())}, {\n${emitKeyframesBody(block.body, '    ')}\n});`
        );
        continue;
    }
    if (header.startsWith('@property ')) {
        rules.push(`${prefix}${emitProperty(header, block.body)}`);
        continue;
    }
    const query = header.startsWith('@media') ? '@media' : header.startsWith('@container') ? '@container' : '';
    if (query !== '') {
        // 顶层的 `@media {…}`／`@container {…}`：拆成带查询嵌套键的若干条。
        for (const inner of splitBlocks(block.body).blocks) {
            if (inner.header.startsWith('@')) {
                throw new Error(`${query} 里还有 at-rule：${inner.header}`);
            }
            const innerComments = inner.lead.join('\n');
            const innerPrefix = innerComments === '' ? '' : `${innerComments}\n`;
            const cond = norm(header).slice(query.length).trim();
            rules.push(
                `${innerPrefix}atLegacy(${JSON.stringify(inner.header)}, {\n` +
                    `    ${JSON.stringify(query)}: {\n        ${JSON.stringify(cond)}: {\n${emitStyle(inner.body, '            ')}\n        },\n    },\n});`
            );
        }
        continue;
    }
    if (header.startsWith('@')) {
        throw new Error(`没处理的 at-rule：${header}`);
    }
    rules.push(`${prefix}atLegacy(${JSON.stringify(header)}, {\n${emitStyle(block.body, '    ')}\n});`);
}

/** 一段的表头：原文件头注释（只有第一段带）＋**这一段真正用到的** import ＋挂层 helper。 */
function makeHead(part: readonly string[], lead: readonly string[]): string[] {
    const out: string[] = [...lead];
    out.push(`/** M5 从 \`${srcRel}\` 机械搬进 TS（\`scripts/migrate-legacy-css.mts\` 出码·搬迁判据见对账）：`);
    out.push(
        ' *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-unmigrated` 层是为了保住与还没迁的件的相对胜负关系'
    );
    out.push(' *  （`docs/ui-rebuild-m5-plan.md` §2）。 */');
    out.push("import { globalStyle } from '@vanilla-extract/css';");
    if (part.some((one) => one.includes('globalKeyframes('))) {
        out.push("import { globalKeyframes } from '@vanilla-extract/css';");
    }
    if (part.some((one) => one.includes('createGlobalVar('))) {
        out.push("import { createGlobalVar } from '@vanilla-extract/css';");
    }
    out.push("import { legacyUnmigrated } from '@ui/design-system/layers.css';");
    out.push('');
    out.push(
        '/** 本件的规则一律挂在 `legacy-unmigrated` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */'
    );
    out.push('function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {');
    out.push("    globalStyle(selector, { '@layer': { [legacyUnmigrated]: rule } });");
    out.push('}');
    out.push('');
    return out;
}

const parts: string[][] = [];
let current: string[] = [];
let used = 0;
for (const rule of rules) {
    const size = rule.split('\n').length + 1;
    if (used + size > splitAt && current.length > 0) {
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
    if (existsSync(path.join(root, rel))) {
        throw new Error(`${rel} 已存在·先删再生成`);
    }
    const lead =
        index === 0
            ? parsed.lead
            : [`/** ${name}.css 拆分的第 ${String(index + 1)} 段：按原文件内的规则顺序接着排（同一层内先后不变）。 */`];
    writeFileSync(path.join(root, rel), `${[...makeHead(part, lead), ...part].join('\n')}\n`, 'utf8');
    written.push(rel);
});
console.log(`生成 ${written.join(' + ')}：${rules.length} 条顶层规则（原文件 ${text.split('\n').length} 行）`);
