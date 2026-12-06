/** 属性态取值闸门（M6-3 的另一半·`ci:arch` 的一节）：样式里按 `body[data-*="值"]` 写的选择器，
 *  那个属性与取值必须在骨架声明的态契约里存在。
 *
 *  ## 为什么要这一道
 *  M6-1 把 `body` 上三个态（`data-win`／`data-rail`／`data-mode`）的属性名与取值名单收进
 *  `shell/scaffold.ts` 的 `bodyState`，并由 `ci-arch-html.mts` 校验**产物壳页 `<body>` 上**的取值合法。
 *  但契约的另一半在 CSS 里：旧层有 33 条选择器按 `body[data-win="desk"]`／`body[data-rail="on"]` 这类
 *  属性态排版面（实测清点）。那些取值是写死的字符串——名单改了、或有人按不存在的态写规则，
 *  没有任何护栏会发现，那条规则就永远命不中（这一类已经错过一次：旧层按 `body[data-win="flow"]` 写，
 *  而四面实际走 `data-mode`，那条从未生效）。
 *
 *  ## 判据
 *  ① 选择器里出现 `[data-X="V"]` 或 `:not([data-X="V"])`：若 `data-X` 是 `bodyState` 声明过的属性，
 *     则 `V` 必须在该属性的取值名单内 → 否则 **error**。
 *  ② `data-X` 不在 `bodyState` 里（如 `data-dv`／`data-bid` 这类元素级 data 属性）→ 不判。
 *  ③ 读不到声明件 → **error**（真源没了）。
 *
 *  真源不 import：按源码文本扫 `bodyState` 的 `attr: '…'` 与紧随的 `values: [...]`（同 `ci-arch-html.mts` 的做法）。
 *  使用时机：`ci-arch.mts` 调 `checkAttrStateValues(files, findings)`。 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { StyleFinding } from './ci-arch-css.mts';

const ROOT = path.resolve(import.meta.dirname, '..');
const scaffoldPath = path.join(ROOT, 'packages/ui/src/shell/scaffold.ts');

/** 属性态契约：`data-*` 属性名 → 合法取值集合。 */
function readStateContract(): Map<string, Set<string>> | null {
    if (!existsSync(scaffoldPath)) {
        return null;
    }
    const text = readFileSync(scaffoldPath, 'utf8');
    const at = text.indexOf('export const bodyState');
    if (at < 0) {
        return null;
    }
    const block = text.slice(at, at + 4000);
    const out = new Map<string, Set<string>>();
    // 两种写法都接：`attr: 'x', values: ['a','b'] as const`（单行）与 `values: [` 换行展开。
    for (const m of block.matchAll(/attr:\s*'([\w-]+)',\s*values:\s*\[([\s\S]*?)\]/g)) {
        const attr = m[1] ?? '';
        const values = new Set(
            (m[2] ?? '')
                .split(',')
                .map((s) => s.trim().replace(/^'|'$/g, ''))
                .filter((s) => s !== '' && s !== 'as' && !s.startsWith('const'))
        );
        if (attr !== '' && values.size > 0) {
            out.set(attr, values);
        }
    }
    return out.size > 0 ? out : null;
}

/** 一份样式里出现的所有 `[data-X="V"]`／`:not([data-X="V"])`（含单引号与不带引号三种写法）。 */
const attrValueRe = /\[\s*(data-[\w-]+)\s*([=~^*|$]?=)\s*(?:"([^"]*)"|'([^']*)'|([A-Za-z][\w-]*))\s*\]/g;

export function checkAttrStateValues(files: readonly string[], findings: StyleFinding[]): void {
    const contract = readStateContract();
    if (contract === null) {
        findings.push({
            file: scaffoldPath,
            line: 1,
            message: '读不到 `bodyState` 的态契约（属性态取值的真源·M6-1 立的）',
            level: 'error',
        });
        return;
    }
    for (const file of files) {
        const rel = path.relative(ROOT, file).split(path.sep).join('/');
        if (!rel.endsWith('.css.ts')) {
            continue;
        }
        const raw = readFileSync(file, 'utf8');
        // 先剥注释：那里而引用旧选择器做说明（带已删的死规则），不是真写着的规则·
        // 不剥就会把历史说明报成现行规则（实测两处假阳性）。
        // 做法是只把非换行字符换成空格·行号与列位照旧·下面的行号计算不用改。
        const text = raw.replace(/\/\*[\s\S]*?\*\//g, (block) => block.replace(/[^\n]/g, ' '));
        for (const m of text.matchAll(attrValueRe)) {
            const attr = m[1] ?? '';
            const value = m[3] ?? m[4] ?? m[5] ?? '';
            const allowed = contract.get(attr);
            if (allowed === undefined || value === '' || allowed.has(value)) {
                continue;
            }
            findings.push({
                file,
                line: text.slice(0, m.index).split('\n').length,
                message:
                    `按「[${attr}="${value}"]」写的选择器里，取值「${value}」不在骨架声明的态名单里` +
                    `（${attr} 的合法取值：${[...allowed].join('／')}）·这条永远命不中·` +
                    '要么改取值、要么在 scaffold.ts 的 bodyState 里把这一态补上',
                level: 'error',
            });
        }
    }
}
