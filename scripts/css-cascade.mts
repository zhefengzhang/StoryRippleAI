/** 装配后的级联真源（`ci:arch` 两道样式闸门共用）：读 `dist/app/ui.css` 并扫出规则。
 *
 *  为什么读产物：样式规则现在同时来自二十多份 `*.css.ts`（M5 搬进来的老样式＋新系统自己的件），
 *  「谁压谁」只有装配出来的那一份说话算数。按源码清单自己推顺序会推错——拆子层那次实测就是教训
 *  （`docs/ui-rebuild-m5-plan.md` §2）；源码侧也已经没有顺序真源：`scripts/styleOrder.mts` 删掉了，
 *  老样式之间的先后由 `packages/ui/src/styles/legacy.ts` 那份 barrel 的导入顺序决定。
 *
 *  护栏：产物缺失、或比任一样式源旧 → 回一条问题描述（不抛异常），绝不拿过期产物解算出一个会说谎的绿。
 *
 *  报出来的行号＝**产物坐标**：出码器会并块、会重排，把行号映射回源文件不可靠（源标记那套试过，
 *  一旦出码器重排规则，标记区间就把规则归到错的文件上）。finding 里都带选择器，按选择器 grep 源件即可定位。
 *
 *  使用时机：`./ci-arch-css.mts`（`var()` 声明／使用对账）与 `./ci-arch-font.mts`（字号级联）都调这里。
 *  限制：只做文本级扫描（零依赖·不做 AST·与 `ci:arch` 其余各节同一口径）；`npm run ci` 里
 *        `ci:build` 排在 `ci:arch` 之前，就是为了保证这份产物是新的。 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

/** 级联真源＝装配产物（相对仓根）。 */
export const uiCssRel = 'dist/app/ui.css';

/** 一条 CSS 规则：选择器规范形、声明体、来源（＝产物）与产物行号。 */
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
}

/** 样式源清单（新鲜度守卫用）：所有 `*.css.ts`＋决定先后顺序的 barrel＋定稿的拼装件。 */
function styleSources(): string[] {
    const out: string[] = ['scripts/buildCss.mts', 'packages/ui/src/styles/legacy.ts', 'packages/ui/src/ui.ts'];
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

/** 读级联真源。产物不比所有样式源新＝不可信，回问题描述让调用方报成 finding。 */
export function readCascade(): CascadeSource {
    const abs = path.join(ROOT, uiCssRel);
    if (!existsSync(abs)) {
        return { text: null, problem: `没有 ${uiCssRel}：样式闸门按装配产物解算级联，先跑 npm run build` };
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
        return { text: null, problem: `${uiCssRel} 比 ${newestSrc} 旧：先跑 npm run build 再跑 ci:arch` };
    }
    return { text: readFileSync(abs, 'utf8'), problem: '' };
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
 *  只有 `@media` 那几处时偏差小、没人注意到；老样式整批进 `@layer legacy-unmigrated { … }` 之后，
 *  一次递归就把后面所有规则的行号推到别的文件去了（报出来的行号全是错的）。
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

/** 按装配后的真实级联解算成规则表（行号＝产物坐标）。 */
export function cascadeRules(): { rules: CssRule[]; problem: string } {
    const src = readCascade();
    if (src.text === null) {
        return { rules: [], problem: src.problem };
    }
    const text = src.text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
    return { rules: parseRules(uiCssRel, text), problem: '' };
}
