/** 文件纪律三查（从 `ci-arch.mts` 拆出来的一节·§7.2／§2.2）：行数红线、源码里的豁免注释、
 *  屏件里 `globalStyle` 必须在顶层直接调用。三条都是「一份源码文本 → 结论」的纯文本判据，
 *  放在一起比散在主件里好读；拆出来也让 `ci-arch.mts` 自己守住同一道行数红线。
 *
 *  使用时机：`ci-arch.mts` 对每个源文件调 `checkFileDiscipline(file, rel, text, findings)`。 */
import type { StyleFinding as Finding } from './ci-arch-css.mts';

const softLineLimit = 400;
const hardLineLimit = 600;
/** 样式件＝声明式清单（没有函数、没有依赖图·一条选择器一行）·同一道行数闸门按件类给两档：
 *  `.css` 软 600／硬 900，其余（`.ts`／`.mts`）软 400／硬 600。超软上限只提醒、超硬上限拦下。 */
const cssSoftLineLimit = 600;
const cssHardLineLimit = 900;

/** 行数红线不开豁免：过渡期的老样式件同样要守——超标的按界面族切开（`scripts/split-legacy-css.mts`），
 *  而不是按行数机械分段、把「文件太大」换成「文件很多」（`docs/ui-rebuild-m5-plan.md` §2.2）。 */
function checkLineCounts(file: string, rel: string, text: string, findings: Finding[]): void {
    const lines = text.split('\n').length;
    const isCss = rel.endsWith('.css');
    const soft = isCss ? cssSoftLineLimit : softLineLimit;
    const hard = isCss ? cssHardLineLimit : hardLineLimit;
    if (lines > hard) {
        findings.push({ file, line: lines, level: 'error', message: `${rel} ${lines} 行 > 硬上限 ${hard}` });
    } else if (lines > soft) {
        findings.push({ file, line: lines, level: 'warn', message: `${rel} ${lines} 行 > 软上限 ${soft}` });
    }
}

/* 扫描器自己也在被扫的目录里：标记拆成两段写，免得本文件自撞（豁免注释只准出现在配置与生成物·§7.2）。 */
const forbiddenMarks = ['eslint' + '-disable', '@ts-' + 'ignore', '@ts-' + 'expect-' + 'error', '@ts-' + 'nocheck'];
const forbiddenCommentRe = new RegExp(
    '(' + forbiddenMarks.map((mark) => mark.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')',
    'g'
);

function checkForbiddenComments(file: string, rel: string, text: string, findings: Finding[]): void {
    for (const match of text.matchAll(forbiddenCommentRe)) {
        findings.push({
            file,
            line: text.slice(0, match.index).split('\n').length,
            level: 'error',
            message: `${rel} 源码里出现豁免注释「${match[1]}」——只有配置文件与生成物允许（§7.2）`,
        });
    }
}

const wrappedGlobalStyleRe = /\bfunction\s+[A-Za-z0-9_$]+\s*\([^)]*\)[^{;]{0,120}\{[\s\S]{0,400}?\bglobalStyle\s*\(/g;
const wrappedArrowRe =
    /\bconst\s+[A-Za-z0-9_$]+\s*=\s*(?:async\s*)?\([^)]*\)\s*(?::[^={]{0,80})?=>\s*\{?[\s\S]{0,240}?\bglobalStyle\s*\(/g;

/** 屏件里的 `globalStyle` 必须**在顶层直接调用**：把它包进本地函数再调，可能不进产物
 *  （实测 `shell/bookPop.css.ts` 里 16 条规则静默丢失，顶栏胶囊点开的书库菜单跑到左下角）。
 *  注意：`for` 循环里的直接调用不算（`read.css.ts` 的配色行、`plot.css.ts` 的列宽表都是这种写法）。
 *  过渡件（`packages/ui/src/styles/`）不受这一条：那里的 `atLegacy` 包装实测出码，
 *  而且那一层还要整体收，不在这里加约束。 */
function checkGlobalStyleAtTopLevel(file: string, rel: string, text: string, findings: Finding[]): void {
    if (!rel.endsWith('.css.ts') || rel.startsWith('packages/ui/src/styles/')) {
        return;
    }
    for (const match of text.matchAll(wrappedGlobalStyleRe)) {
        findings.push({
            file,
            line: text.slice(0, match.index).split('\n').length,
            level: 'error',
            message:
                '把 `globalStyle` 包在本地函数里调用——它可能不进产物（实测 16 条规则静默丢失）。' +
                '改成顶层直接调用（口径见 AGENTS.md）。',
        });
    }
    for (const match of text.matchAll(wrappedArrowRe)) {
        findings.push({
            file,
            line: text.slice(0, match.index).split('\n').length,
            level: 'error',
            message:
                '把 `globalStyle` 包在本地箭头函数里调用——它可能不进产物（实测 16 条规则静默丢失）。' +
                '改成顶层直接调用（口径见 AGENTS.md）。',
        });
    }
}

export function checkFileDiscipline(file: string, rel: string, text: string, findings: Finding[]): void {
    checkLineCounts(file, rel, text, findings);
    checkForbiddenComments(file, rel, text, findings);
    checkGlobalStyleAtTopLevel(file, rel, text, findings);
}
