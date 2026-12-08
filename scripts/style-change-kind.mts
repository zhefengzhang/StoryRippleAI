/** 快路的「样式改动分级判据」：这份改动属于哪一类，该用哪种判据验。
 *
 *  ## 为什么需要它
 *  现在改一行样式就要跑 48 屏像素自比（约 2 分钟），而「删重复副本」「把规则从一处写法改成另一处」
 *  这类改动**根本不产生像素变化**——它们是「等价重写」。用像素比验等价重写，等于用最贵的秤称最轻的东西。
 *
 *  ## 三类改动，三种判据（本轮实测摸清的边界）
 *  - **等价重写**（选择器集合没变，只改写法／删重复／改归属／层改名）→ 用 `css-cascade-eq` 判
 *    「整张规则表没有任何一条属性的最终生效值变化」。便宜、且比像素对照更强（判全部规则，不是抽样几屏）。
 *  - **换符号**（选择器本身变了）→ 级联表的键含选择器、必然错位（实测 M6-2：67 键消失／85 新增／
 *    同键不同值 0），这时只能用 `computed-diff` 按渲染出来的元素比，或退回像素比。
 *  - **改结构／改数据流**（新增区域、改取数时机）→ 只能像素比。
 *
 *  ## 怎么判定「选择器集合没变」
 *  对改动前的产物与改动后的产物各取一次「归一化选择器集合」：把选择器按逗号拆开、去空白、
 *  排掉层声明行与注释。两边完全相等＝选择器没变。**这一步只需要旧产物**，不需要旧源码。
 *
 *  使用时机：`scripts/verify-staged.mts` 在跑自比之前问一句 `classifyStyleChange()`。
 *  限制：只判「选择器集合」，不判声明体有没有被改坏——后者正是 `css-cascade-eq` 的活。 */
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
/** 现役产物（快路里 build 之后就是这个）。 */
const uiCssAbs = path.join(ROOT, 'dist/app/ui.css');
/** 改动前的产物快照：快路在 build **之前**把它存到这里，build 之后再拿来比。 */
const snapshotAbs = path.join(ROOT, 'tmp/verify/ui-before.css');

/** 改动是否只碰了样式件（`*.css.ts`）与少量允许的伴生文件。
 *  判据故意收窄：只要有一处不是样式件，就当「可能影响结构」，走像素比（宁可慢、不可漏）。 */
export function isStyleOnlyChange(files: readonly string[]): boolean {
    if (files.length === 0) {
        return false;
    }
    return files.every((one) => one.endsWith('.css.ts'));
}

/** 把一份 `ui.css` 归一化成「选择器集合」：拆逗号、去空白、去重、排掉 `@layer` 声明行与 `@` 规则头。 */
function selectorSet(cssText: string): Set<string> {
    const out = new Set<string>();
    // 去掉注释与 sourcemap 尾注（它们带版本戳，每次出码都不同）。
    const clean = cssText.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/#\s*sourceMappingURL=\S+/g, ' ');
    // 按块头切：每个 `{` 之前那段就是规则头（选择器或 at-rule）。拆成两步，避免嵌套过深。
    const headers: string[] = [];
    let start = 0;
    for (let i = 0; i < clean.length; i += 1) {
        const ch = clean[i];
        if (ch === '{') {
            headers.push(clean.slice(start, i));
            start = i + 1;
        } else if (ch === '}') {
            start = i + 1;
        }
    }
    for (const rawHeader of headers) {
        const header = rawHeader.trim();
        // 只要「选择器」：跳过 at-rule（`@layer … {`、`@media … {`、`@keyframes … {`）。
        if (header === '' || header.startsWith('@')) {
            continue;
        }
        for (const piece of header.split(',')) {
            const one = piece.replace(/\s+/g, ' ').trim();
            if (one !== '') {
                out.add(one);
            }
        }
    }
    return out;
}

/** 快路在 build 之前调它：把现役 `ui.css` 存进临时快照（只在「只改样式件」时才有意义）。
 *  返回是否存下了快照（没有现役产物＝首次出码，无可比对象）。 */
export function saveBaselineSnapshot(): boolean {
    if (!existsSync(uiCssAbs)) {
        return false;
    }
    // 用 fs API 而不是 `mkdir -p` / `cp`：Windows 上目录已存在时 `mkdir -p` 会报错退出（实测踩到）。
    mkdirSync(path.dirname(snapshotAbs), { recursive: true });
    copyFileSync(uiCssAbs, snapshotAbs);
    return true;
}

export interface StyleVerdict {
    /** `equivalent`＝选择器集合没变（可走级联等价）；`structural`＝选择器变了（要像素比／元素级比）。 */
    readonly kind: 'equivalent' | 'structural';
    /** 理由（打给人看）。 */
    readonly reason: string;
}

/** 判这次样式改动属于哪一类。没有快照＝退化成 `structural`（保守：走像素比）。 */
export function classifyStyleChange(): StyleVerdict {
    if (!existsSync(snapshotAbs) || !existsSync(uiCssAbs)) {
        return { kind: 'structural', reason: '没有改动前产物快照，按结构改动处理' };
    }
    const before = selectorSet(readFileSync(snapshotAbs, 'utf8'));
    const after = selectorSet(readFileSync(uiCssAbs, 'utf8'));
    const added = [...after].filter((one) => !before.has(one));
    const removed = [...before].filter((one) => !after.has(one));
    if (added.length === 0 && removed.length === 0) {
        return {
            kind: 'equivalent',
            reason: `选择器集合没变（${after.size} 条）·可用级联等价判`,
        };
    }
    const sample = [...added.slice(0, 2), ...removed.slice(0, 2)].join(' / ');
    return {
        kind: 'structural',
        reason: `选择器集合变了（+${added.length} / -${removed.length}）·例：${sample}`,
    };
}

export const snapshotPath = snapshotAbs;
