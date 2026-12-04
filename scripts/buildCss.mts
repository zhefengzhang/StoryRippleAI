/** `dist/app/ui.css` 的拼装：层序声明 + 老件整体套 `legacy-old` + esbuild 出的新系统规则。
 *
 *  ## 为什么老件要套层
 *  CSS 规范里**未分层的规则永远压过任何具名层**（与特异性无关，实测确认）。老件一天不套层，
 *  `components`／`surface` 里写什么都没用。层序声明为 `reset < legacy-old < tokens < surface <
 *  components < utilities`——`legacy-old` 排在最前，新系统一律压过它，等价于换代前「自家件排在末尾」。
 *
 *  ## M5：这一层**不拆子层**，老件按交付顺序**从末尾往前**逐件迁进 `*.css.ts`
 *  试过把 25 份老件按交付顺序各套一个 `legacy-old.<文件名>` 子层（想让「谁压谁」由层序声明定死）：
 *  本机 33 屏基线**全红**（`world` 差 9.9%、连 `sess`／`prefs` 这种看着不相干的屏也红）。原因不是拼装
 *  写错，而是语义本就不等价——**跨子层比较时层序压过特异性**，而 25 份同处 `legacy-old` 一层内时是
 *  「特异性优先、同特异性才看先后」。拆子层等于把跨文件层叠改成「按文件顺序无条件压制」，同名压层
 *  （`prefs.css` 压 `legacy-2.css`、`fontScale.css` 压逐字节件写死的字号）当场翻盘。
 *  所以 M5 期间 `legacy-old` 保持一整层，顺序靠这条不变量保住：esbuild 出的 `*.css.ts` 规则拼在
 *  拼接区**之后**（同层内＝后写胜），于是按 `styleOrder` **从末尾往前**逐件迁——每次迁走的都是
 *  「剩余拼接区里最靠后」的那一件，已迁的落到尾部、未迁的留在前部，两批各自相对顺序不变，
 *  且已迁的原本就排在未迁的之后 → 层内先后与特异性关系都不变（严格等价）。
 *  迁移顺序、每批的像素判据见 `docs/ui-rebuild-m5-plan.md` §2—§3。
 *
 *  ## 为什么新系统规则从内存传进来
 *  esbuild（含 `vanilla-extract` 插件）把 `*.css.ts` 编出来的规则写到**同一个路径** `dist/app/ui.css`。
 *  拼装时要把它读进来再整体写出——若第二次拼装再从盘上读，读到的就是自己刚写出的成品，
 *  会双重包裹（M1 实测踩到：`legacy-old` 块出现两遍、文件 12,809 行）。
 *  所以调用方在 `onEnd` 里把这一代产物接住传进来，拼装本身**只读老件源文件、不读产物**。
 *
 *  ## 为什么去掉重复的层声明
 *  `vanilla-extract` 给**每一份** `.css.ts` 的产物都带一遍层声明行（实测三份→三遍）。
 *  层序已由最前面那六行定死，后面重复的只删不留（保留也不会错，但会让产物难读、diff 噪声大）。
 *  只删「单层名」声明行（`@layer components;`）；同名层的**块**（`@layer legacy-old { … }`）不删——
 *  已迁进 TS 的老件就是靠它落回 `legacy-old` 层，一个层出现多个块是合法的，层内按出现先后定胜负。
 *
 *  使用时机：`scripts/build.mts` 的 `copyStatic()` 拼 `dist/app/ui.css` 时调 `assembleUiCss()`。
 *  限制：层的名字与顺序必须与 `packages/ui/src/design-system/layers.css.ts` 的六行 `globalLayer()` 一致。
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';

/** 六层（弱 → 强）。改这里必须同时改 `design-system/layers.css.ts`。 */
export const layerNames: readonly string[] = ['reset', 'legacy-old', 'tokens', 'surface', 'components', 'utilities'];

/** 层序声明行（拼在 `ui.css` 最前）。 */
export const layerOrderLine: string = `${layerNames.map((one) => `@layer ${one};`).join('\n')}\n`;

/** 老样式件的包裹层（M5 期间保持一整层，见文件头「不拆子层」一段）。 */
const legacyLayerOpen = '@layer legacy-old {\n';
const legacyLayerClose = '}';

/** 每份老件前插的一行**源标记**（以 `/*# src=` 开头·带该件在产物里的起始行号）。
 *
 *  为什么插这一行：字号闸门（`ci-arch-font.mts`）现在按产物 `dist/app/ui.css` 解算级联（装配后的
 *  唯一真源），但报违规时要指回**源文件与源行号**，不能指到产物里的第几千行。映射关系很简单：
 *  标记自己占一行、老件第一行就在它下一行 → `源行号 = 产物行号 - 标记行号`。
 *  老件是原样读进来拼接的（不经 esbuild）·所以这行注释不会被剥掉。 */
export function sourceMark(rel: string, markLine: number, endLine: number): string {
    return `/*# src=${rel} line=${markLine} end=${endLine} */`;
}

/** 一段文本占几行（末尾那个换行不算多一行）。 */
function lineCount(text: string): number {
    return text.split('\n').length - 1;
}

/**
 * 拼出一份完整的 `ui.css`。
 *
 * @param root 仓根（老件路径相对它解析）。
 * @param legacyFiles 还没进 TS 的老样式件（相对仓根·按交付顺序·整体套进 `legacy-old` 一层）。
 * @param esbuildCss 这一代 esbuild 产出的 `ui.css`（只含 `*.css.ts` 编出的规则与层声明）。
 * @returns 完整文件文本。
 */
export async function assembleUiCss(root: string, legacyFiles: readonly string[], esbuildCss: string): Promise<string> {
    const head = `${layerOrderLine}${legacyLayerOpen}`;
    let body = '';
    for (const rel of legacyFiles) {
        const css = await readFile(path.join(root, rel), 'utf8');
        const markLine = lineCount(head) + lineCount(body) + 1;
        const endLine = markLine + lineCount(css);
        body += `${sourceMark(rel, markLine, endLine)}\n${css}\n`;
    }
    const fenced = `${head}${body}${legacyLayerClose}`;
    const stripped = esbuildCss.split(layerOrderLine).join('').trim();
    const deduped = stripped
        .split('\n')
        .filter((line) => !/^@layer [a-z-]+;$/.test(line.trim()))
        .join('\n');
    return deduped.trim() === '' ? fenced : `${fenced}${deduped}\n`;
}
