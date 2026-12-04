/** `ci:arch` 的「换代期三道闸」（M0 上）：只增不减，从加上那天起数字只能降。
 *
 *  三道分别拦什么、为什么现在加：
 *   ① **禁新增 `.css`**：样式要逐步全部进 TS（`*.css.ts`）。现在仓里有 28 份，一份也不许再加——
 *      新增样式只能写 `design-system/` 或组件旁的 `*.css.ts`。M5 结束时这份清单清零。
 *   ② **禁动态 `import()`**：`vanilla-extract` 的 esbuild 插件在**多入口**下会把层声明复制进每份 CSS，
 *      而层序只有一份是对的（实测：双入口出了 `a.css` + `b.css`，两份都含完整的 `@layer …` 六行）。
 *      现在仓里 0 处动态 import，所以这个隐患没有触发条件；加上这道闸门把「将来有人加动态 import 顺手引入
 *      第二份 CSS」这条路先封死（要加得先回到这里说明并调整装配）。
 *   ③ **禁新增手写裸类名**：类名要逐步来自 `*.css.ts` 导出的符号或 `Surface.*`。现在两处形态共 509 处
 *      （`.className = '…'` 155 与 `el('tag', '…')` 354），一份不动地记成欠账，拦的只是**新增**。
 *      为什么不一刀切：M0 的判据是「像素差 0%」，改类名会让这一笔的 diff 淹没在五百处替换里。
 *
 *  使用时机：`ci-arch.mts` 的 `main()` 末尾调 `checkRebuildGates(findings)`。
 *  限制：只用正则与文件清单（零依赖·不做 AST，与本闸门其余各节同一口径）；欠账表只减不增，
 *        改它必须是在真删了对应代码的同一笔提交里。
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

/** 与 `ci-arch.mts` 的 `Finding` 结构化兼容（两边各自声明·不互相依赖）。 */
export interface RebuildFinding {
    file: string;
    line: number;
    level: 'error' | 'warn';
    message: string;
}

const repoRoot = path.resolve(import.meta.dirname, '..');

/** ① 现有 `.css` 清单＝欠账基线（只减不增）。加一份就报错。 */
const legacyCssDebt: readonly string[] = [
    'packages/ui/src/styles/assetsCard.css',
    'packages/ui/src/styles/base.css',
    'packages/ui/src/styles/bridge.css',
    'packages/ui/src/styles/chatLive.css',
    'packages/ui/src/styles/check.css',
    'packages/ui/src/styles/desk.css',
    'packages/ui/src/styles/deskNotes.css',
    'packages/ui/src/styles/fontScale.css',
    'packages/ui/src/styles/graph.css',
    'packages/ui/src/styles/ink.css',
    'packages/ui/src/styles/legacy-1.css',
    'packages/ui/src/styles/legacy-2.css',
    'packages/ui/src/styles/legacy-3.css',
    'packages/ui/src/styles/library.css',
    'packages/ui/src/styles/newBookChips.css',
    'packages/ui/src/styles/notesScreen.css',
    'packages/ui/src/styles/overview.css',
    'packages/ui/src/styles/plot.css',
    'packages/ui/src/styles/prefs.css',
    'packages/ui/src/styles/queue.css',
    'packages/ui/src/styles/quoteChip.css',
    'packages/ui/src/styles/railSettings.css',
    'packages/ui/src/styles/review.css',
    'packages/ui/src/styles/shell-legacy-1.css',
    'packages/ui/src/styles/shell-legacy-2.css',
    'packages/ui/src/styles/shellChrome.css',
    'packages/ui/src/styles/tokens.css',
];

/** ③ 手写裸类名的欠账上限（只减不增）。四种形态合计。
 *  M1 迁走伏笔屏后 509 → 499；M4 迁走会话屏后 499 → 490。
 *  闸门现在数四种形态（赋值式／旧签名／新签名字面量／新签名拼接）——M2 改 `el` 签名时只数前两种，
 *  会看不见 `{ class: '…' }` 那 329 处。数字与 `tmp/m4/count-bare.mts` 的口径一致。
 */
const bareClassNameBudget = 490;

function walk(dirAbs: string, into: string[] = []): string[] {
    let names: string[];
    try {
        names = readdirSync(dirAbs);
    } catch {
        return into;
    }
    for (const name of names) {
        const abs = path.join(dirAbs, name);
        if (statSync(abs).isDirectory()) {
            walk(abs, into);
        } else if (name.endsWith('.ts')) {
            into.push(abs);
        }
    }
    return into;
}

/** ① 禁新增 `.css`：`packages/ui/src/` 下出现清单以外的 `.css` 就报错。 */
function checkNoNewCss(findings: RebuildFinding[]): void {
    const stylesDir = path.join(repoRoot, 'packages/ui/src/styles');
    const debt = new Set(legacyCssDebt);
    let names: string[];
    try {
        names = readdirSync(stylesDir).filter((one) => one.endsWith('.css'));
    } catch {
        return;
    }
    for (const name of names) {
        const rel = `packages/ui/src/styles/${name}`;
        if (!debt.has(rel)) {
            findings.push({
                file: path.join(stylesDir, name),
                line: 1,
                level: 'error',
                message: `新增了 .css 文件「${rel}」——换代期不许再写 CSS：样式写进同目录的 \`*.css.ts\`（\`vanilla-extract\`），或放进 \`design-system/\`（§5 M0 闸门①）`,
            });
        }
    }
}

/** ② 禁动态 `import()`：`packages/ui/src/` 下一个也不许有。 */
function checkNoDynamicImport(files: readonly string[], findings: RebuildFinding[]): void {
    const uiPrefix = path.join(repoRoot, 'packages/ui/src') + path.sep;
    for (const file of files) {
        if (!file.startsWith(uiPrefix)) {
            continue;
        }
        const text = readFileSync(file, 'utf8');
        const lines = text.split('\n');
        for (let i = 0; i < lines.length; i += 1) {
            const line = lines[i] ?? '';
            // 只认真正的动态 import 表达式：`import(` 后面不跟引号里带类型的静态写法；注释与字符串里的不算。
            if (/\bimport\s*\(/.test(line) && !/^\s*(\*|\/\/)/.test(line)) {
                findings.push({
                    file,
                    line: i + 1,
                    level: 'error',
                    message:
                        '`packages/ui` 里出现动态 `import()`——`vanilla-extract` 的 esbuild 插件在多入口下会把层声明复制进每份 CSS，层序就错了。要分片先改装配（§5 M0 闸门②）',
                });
            }
        }
    }
}

/** ③ 禁新增手写裸类名：`className = '…'` 与 `el(tag, …)` 的类名位置，合计不许超过欠账上限。
 *
 *  四种形态都要数（M2 把 `el` 改成 `el(tag, attrs, children)` 之后，只数前两种会漏掉大半）：
 *  ① `.className = 'cls'`（赋值式）
 *  ② `el('tag', 'cls', …)`（M2 之前的旧签名）
 *  ③ `el('tag', { class: 'cls' }, …)`（M2 之后的新签名）
 *  ④ `el('tag', { class: `a ${css.x}` }, …)`（拼接）——只数**含字面量段**的（全符号拼接不算裸类名）。
 *
 *  为什么要数 ③④：M2 迁完 503 处后，仓里裸类名是 152（`.className=`）＋ 329（`{class: '…'}`），
 *  只数前两种的话闸门会以为只剩 152、实际还有 481 处没走符号——欠账数失真就拦不住新增。
 */
function checkBareClassNames(files: readonly string[], findings: RebuildFinding[]): void {
    const uiPrefix = path.join(repoRoot, 'packages/ui/src') + path.sep;
    let total = 0;
    for (const file of files) {
        if (!file.startsWith(uiPrefix)) {
            continue;
        }
        const text = readFileSync(file, 'utf8');
        // ① 赋值式。
        total += (text.match(/\.className\s*=\s*'[a-zA-Z][^']*'/g) ?? []).length;
        // ② 旧签名：第二个参是字符串。
        total += (text.match(/\bel\(\s*'[a-z][a-z0-9]*'\s*,\s*'[a-zA-Z][^']*'/g) ?? []).length;
        // ③ 新签名：第二个参是对象、`class` 值以字母开头的字符串。
        total += (text.match(/\bel\(\s*'[a-z][a-z0-9]*'\s*,\s*\{\s*class:\s*'[a-zA-Z][^']*'/g) ?? []).length;
        // ④ 新签名拼接：`class: `a ${css.x}``——只数开头带字面量段的。
        total += (text.match(/\bel\(\s*'[a-z][a-z0-9]*'\s*,\s*\{\s*class:\s*`[a-zA-Z][^`]*`/g) ?? []).length;
    }
    if (total > bareClassNameBudget) {
        findings.push({
            file: path.join(repoRoot, 'packages/ui/src'),
            line: 1,
            level: 'error',
            message: `手写裸类名从 ${bareClassNameBudget} 涨到 ${total}——类名要走 \`*.css.ts\` 导出的符号或 \`Surface.*\`，不许新写字符串（§5 M0 闸门③；真删了代码就把\`bareClassNameBudget\` 调小）`,
        });
    }
}

/** 三道一起跑。 */
export function checkRebuildGates(findings: RebuildFinding[]): void {
    checkNoNewCss(findings);
    const files = walk(path.join(repoRoot, 'packages/ui/src'));
    checkNoDynamicImport(files, findings);
    checkBareClassNames(files, findings);
}
