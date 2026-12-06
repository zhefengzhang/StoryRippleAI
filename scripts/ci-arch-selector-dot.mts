/** `npm run ci:arch` 的一节：JS 查询选择器里的符号插值必须带前导点。
 *  为什么要有这一道：vanilla-extract 的 `style()` 回的是**不带前导点**的类名（`deskProse_paraRow__x`），
 *  样式侧它自己加点、所以看不出问题；但用在 `querySelector`／`querySelectorAll`／`closest`／`matches` 里
 *  必须自己写 `.`。漏了就永远命中 0 个元素——现象只是「点了没反应」，lint／出码／类型全都不报。
 *  实测踩过两处（负责人 2026-12-05 真机指出）：剧情面点正文段跳过来的高亮动画不播、点正文段没高亮，
 *  两条的真因都是这个，我前两次误判成 CSS 时长与重绘时序，加临时日志打出 `hit=false` 才定死。
 *
 *  判据：只看「插值落在类名位置」的那些。怎么区分＝看插值前后紧邻的字符：
 *  前一个是 `.` 即已带点（放行）；前一个是 `[`／引号、或后一个是 `=`／`]` 即它在属性选择器里当数据值
 *  （不算选择器位置·放行）。实测 `.dv[data-dv="${field}"]` 这种会被早期版本误报一条。
 *  使用时机：`ci-arch.mts` 调 `checkSelectorDots(files, findings)`。
 *  限制：正则级（零依赖·不做 AST），与 `ci:arch` 其余各节同一口径；只管 `packages/ui/src`（跳过 `styles/`
 *  过渡件·那里的类名是字面量、不带插值）。 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import type { StyleFinding } from './ci-arch-css.mts';

const ROOT = path.resolve(import.meta.dirname, '..');

/** 抓查询类调用里的字符串字面量（模板串或普通引号）。 */
const callRe = /(querySelectorAll|querySelector|closest|matches)\s*(?:<[^>]*>)?\s*\(\s*(`[^`]*`|'[^']*'|"[^"]*")/g;
/** 模板串里的插值。 */
const interpRe = /\$\{([A-Za-z_][\w.]*)\}/g;

/** 收集各样式件导出的符号名（只有这些名字才可能是「类名插值」）。 */
function collectStyleSymbolNames(dirAbs: string, into: Set<string> = new Set()): Set<string> {
    for (const name of readdirSync(dirAbs)) {
        const abs = path.join(dirAbs, name);
        if (statSync(abs).isDirectory()) {
            collectStyleSymbolNames(abs, into);
        } else if (name.endsWith('.css.ts')) {
            for (const match of readFileSync(abs, 'utf8').matchAll(/export const (\w+)/g)) {
                into.add(match[1] ?? '');
            }
        }
    }
    return into;
}

/** 插值是不是在「属性选择器里当数据值」：往前找最近的 `[`，若它之前没有空格／`>`／`,` 且往后有 `]`，
 *  且插值紧邻的是 `=`／`"`／`'`／`]`，就算数据值。 */
function looksLikeAttrValue(literal: string, interpStart: number, interpEnd: number): boolean {
    const before = literal[interpStart - 1] ?? '';
    const after = literal[interpEnd] ?? '';
    if (before === '[' || before === '"' || before === "'" || after === '=' || after === ']') {
        return true;
    }
    const openBracket = literal.lastIndexOf('[', interpStart);
    const closeBracket = literal.indexOf(']', interpEnd);
    return openBracket >= 0 && closeBracket > interpEnd;
}

export function checkSelectorDots(files: readonly string[], findings: StyleFinding[]): void {
    const cssNames = collectStyleSymbolNames(path.join(ROOT, 'packages/ui/src'));
    for (const file of files) {
        const rel = path.relative(ROOT, file).split(path.sep).join('/');
        if (!rel.startsWith('packages/ui/src/') || rel.startsWith('packages/ui/src/styles/')) {
            continue;
        }
        const text = readFileSync(file, 'utf8');
        for (const match of text.matchAll(callRe)) {
            const literal = match[2] ?? '';
            if (!literal.includes('${')) {
                continue;
            }
            for (const interp of literal.matchAll(interpRe)) {
                const bare = (interp[1] ?? '').split('.').pop() ?? '';
                if (!cssNames.has(bare)) {
                    continue;
                }
                const start = interp.index ?? 0;
                const end = start + interp[0].length;
                if (literal[start - 1] === '.') {
                    continue;
                }
                if (looksLikeAttrValue(literal, start, end)) {
                    continue;
                }
                findings.push({
                    file,
                    line: text.slice(0, match.index ?? 0).split('\n').length,
                    level: 'error',
                    message:
                        `选择器里的「\${${interp[1]}}」缺前导点（${literal.slice(0, 64)}）——` +
                        'vanilla-extract 的 `style()` 不带点，用在 querySelector／closest／matches 里要写 ' +
                        '`.${…}`，漏了永远命中 0 个元素（样式侧不受影响·只有交互断·现象是「点了没反应」）',
                });
            }
        }
    }
}
