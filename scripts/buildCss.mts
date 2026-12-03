/** `dist/app/ui.css` 的拼装：层序声明 + 老件整体套 `legacy-old` + esbuild 出的新系统规则。
 *
 *  ## 为什么老件要套层
 *  CSS 规范里**未分层的规则永远压过任何具名层**（与特异性无关，实测确认）。老件一天不套层，
 *  `components`／`surface` 里写什么都没用。层序声明为 `reset < legacy-old < tokens < surface <
 *  components < utilities`——`legacy-old` 排在最前，新系统一律压过它，等价于换代前「自家件排在末尾」。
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

/** 老样式件的包裹层。 */
const legacyLayerOpen = '@layer legacy-old {\n';
const legacyLayerClose = '}\n';

/**
 * 拼出一份完整的 `ui.css`。
 *
 * @param root 仓根（老件路径相对它解析）。
 * @param legacyFiles 老样式件（相对仓根·按交付顺序）。
 * @param esbuildCss 这一代 esbuild 产出的 `ui.css`（只含 `*.css.ts` 编出的规则与层声明）。
 * @returns 完整文件文本。
 */
export async function assembleUiCss(root: string, legacyFiles: readonly string[], esbuildCss: string): Promise<string> {
    const parts: string[] = [];
    for (const rel of legacyFiles) {
        parts.push(await readFile(path.join(root, rel), 'utf8'));
    }
    const body = parts.join('\n');
    const fenced = `${layerOrderLine}${legacyLayerOpen}${body}\n${legacyLayerClose}`;
    const stripped = esbuildCss.split(layerOrderLine).join('').trim();
    const deduped = stripped
        .split('\n')
        .filter((line) => !/^@layer [a-z-]+;$/.test(line.trim()))
        .join('\n');
    return deduped.trim() === '' ? fenced : `${fenced}${deduped}\n`;
}
