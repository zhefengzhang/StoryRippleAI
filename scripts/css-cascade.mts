/** 装配后的级联真源（`ci:arch` 两道样式闸门共用）：读 `dist/app/ui.css`、扫规则、把行号映射回源文件。
 *
 *  为什么读产物：M5 起样式同时来自 `.css`（还没迁的）与 `*.css.ts`（已迁的），「谁压谁」只有
 *  `buildCss.mts` 拼出来的那一份说话算数。按源文件清单自己推顺序会推错——拆子层那次实测就是教训
 *  （`docs/ui-rebuild-m5-plan.md` §2）；而且 `styleOrder.mts` 在 M5-3 要删，源码侧不再有顺序真源。
 *
 *  两条护栏：
 *   - 产物缺失、或比任一样式源旧 → 回一条问题描述（不抛异常），绝不拿过期产物解算出一个会说谎的绿；
 *   - 产物里的行号不是源行号 → 靠 `buildCss.mts` 插在每份老件前的源标记（以 `/*# src=` 开头的一行注释）
 *     映射回去；映射不到＝这条规则出自已迁进 TS 的件，就按产物坐标报。
 *
 *  使用时机：`./ci-arch-css.mts`（`var()` 声明／使用对账）与 `./ci-arch-font.mts`（字号级联）都调这里。
 *  限制：只做文本级扫描（零依赖·不做 AST·与 `ci:arch` 其余各节同一口径）；`npm run ci` 里
 *        `ci:build` 排在 `ci:arch` 之前，就是为了保证这份产物是新的。 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { styleOrder } from './styleOrder.mts';

const ROOT = path.resolve(import.meta.dirname, '..');

/** 级联真源＝拼装产物（相对仓根）。 */
export const uiCssRel = 'dist/app/ui.css';

/** 一条 CSS 规则：选择器规范形、声明体、来源（映射后＝源文件）与行号。 */
export interface CssRule {
    sel: string;
    decl: string;
    file: string;
    line: number;
}

/** 产物里的一次读取：要么拿到文本，要么拿到「为什么不能用」的说法。 */
export interface CascadeSource {
    text: string | null;
    problem: string;
    marks: readonly SrcMark[];
}

/** 源标记（`buildCss.mts` 插在每份老件前的一行注释）。 */
export interface SrcMark {
    rel: string;
    markLine: number;
    endLine: number;
}

/** 样式源清单：还没迁的 `.css`（按交付顺序）＋已迁的 `*.css.ts`＋拼装件本身。 */
function styleSources(): string[] {
    const out: string[] = [...styleOrder, 'scripts/buildCss.mts', 'scripts/styleOrder.mts'];
    const stack: string[] = ['packages/ui/src'];
    while (stack.length > 0) {
        const dir = stack.pop() ?? '';
        for (const entry of readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
            const rel = `${dir}/${entry.name}`;
            if (entry.isDirectory()) {
                stack.push(rel);
            } else if (entry.name.endsWith('.css.ts')) {
                out.push(rel);
            }
        }
    }
    return out;
}

function readMarks(text: string): SrcMark[] {
    const out: SrcMark[] = [];
    for (const m of text.matchAll(/\/\*# src=(\S+) line=(\d+) end=(\d+)/g)) {
        const rel = m[1];
        const markLine = Number(m[2]);
        const endLine = Number(m[3]);
        if (rel !== undefined && Number.isFinite(markLine) && Number.isFinite(endLine)) {
            out.push({ rel, markLine, endLine });
        }
    }
    return out;
}

/** 读级联真源。产物不比所有样式源新＝不可信，回问题描述让调用方报成 finding。 */
export function readCascade(): CascadeSource {
    const abs = path.join(ROOT, uiCssRel);
    if (!existsSync(abs)) {
        return { text: null, problem: `没有 ${uiCssRel}：样式闸门按装配产物解算级联，先跑 npm run build`, marks: [] };
    }
    const made = statSync(abs).mtimeMs;
    let newest = 0;
    let newestSrc = '';
    for (const rel of styleSources()) {
        const one = path.join(ROOT, rel);
        if (!existsSync(one)) {
            continue;
        }
        const at = statSync(one).mtimeMs;
        if (at > newest) {
            newest = at;
            newestSrc = rel;
        }
    }
    if (newest > made) {
        return { text: null, problem: `${uiCssRel} 比 ${newestSrc} 旧：先跑 npm run build 再跑 ci:arch`, marks: [] };
    }
    const text = readFileSync(abs, 'utf8');
    return { text, problem: '', marks: readMarks(text) };
}

/** 产物里的某一行落在哪一份源件的哪一行（映射不到＝已迁进 TS 的规则·按产物坐标报）。 */
export function locate(marks: readonly SrcMark[], prodLine: number): { file: string; line: number } {
    let hit: SrcMark | null = null;
    for (const one of marks) {
        // 只认落在该件区间里的行：拼接区之后的规则出自已迁进 TS 的件，不能归给最后一个标记件。
        if (one.markLine <= prodLine && prodLine <= one.endLine && (hit === null || one.markLine > hit.markLine)) {
            hit = one;
        }
    }
    return hit === null ? { file: uiCssRel, line: prodLine } : { file: hit.rel, line: prodLine - hit.markLine };
}

/** 选择器规范形：压掉换行与多余空白、`>`／`+`／`~` 两侧不留空格（`.sbk2-h > b` 与 `.sbk2-h>b` 算同一条）。 */
export function normSel(sel: string): string {
    return sel
        .replace(/\s+/g, ' ')
        .replace(/\s*([>+~])\s*/g, '$1')
        .trim();
}

/** 规则扫描（给级联解算用）：注释先按等量换行抹掉（保住行号），at-rule（`@media`／`@layer`／`@container`…）
 *  只**透传**——跳过它自己的花括号，里面的规则按全文坐标系接着收（与外层同级）。
 *
 *  为什么不再递归：递归只能往下传偏移，而原来传的是**字符偏移**、又当成行数加（`base + 换行数`）。
 *  只有 `@media` 那几处时偏差小、没人注意到；M5 之后整批老样式都在 `@layer legacy-old { … }` 里，
 *  一次递归就把后面所有规则的行号推到别的文件去了（报出来的源行号全是错的）。
 *  顺带：孤立的花括号闭合会把选择器起点重置，否则闭合括号会泄进下一条规则的选择器里。 */
export function parseRules(rel: string, text: string): CssRule[] {
    const out: CssRule[] = [];
    let i = 0;
    let selStart = 0;
    while (i < text.length) {
        const c = text[i];
        if (c === '}') {
            i += 1;
            selStart = i;
            continue;
        }
        if (c !== '{') {
            i += 1;
            continue;
        }
        const header = text.slice(selStart, i).trim();
        if (header.startsWith('@')) {
            i += 1;
            selStart = i;
            continue;
        }
        let depth = 1;
        let j = i + 1;
        while (j < text.length) {
            const one = text[j];
            if (one === '{') {
                depth += 1;
            } else if (one === '}') {
                depth -= 1;
                if (depth === 0) {
                    break;
                }
            }
            j += 1;
        }
        const body = text.slice(i + 1, j);
        if (body.includes('font-size') || body.includes('line-height')) {
            const line = (text.slice(0, selStart).match(/\n/g) ?? []).length + 1;
            for (const part of header.split(',')) {
                const sel = normSel(part);
                if (sel !== '') {
                    out.push({ sel, decl: body, file: rel, line });
                }
            }
        }
        i = j + 1;
        selStart = i;
    }
    return out;
}

/** 按装配后的真实顺序解算成规则表（行号经源标记映射回源文件）。 */
export function cascadeRules(): { rules: CssRule[]; problem: string } {
    const src = readCascade();
    if (src.text === null) {
        return { rules: [], problem: src.problem };
    }
    const text = src.text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
    const rules: CssRule[] = [];
    for (const one of parseRules(uiCssRel, text)) {
        const at = locate(src.marks, one.line);
        rules.push({ sel: one.sel, decl: one.decl, file: at.file, line: at.line });
    }
    return { rules, problem: '' };
}
