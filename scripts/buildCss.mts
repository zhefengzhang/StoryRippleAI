/** `dist/app/ui.css` 的定稿：把六行层声明补在最前，并去掉重复的层声明行。
 *
 *  ## M5 之后这里不再拼任何 `.css`
 *  老样式全部搬进 `*.css.ts`，由 `packages/ui/src/styles/legacy.ts` 那份 barrel 按**交付顺序**副作用导入。
 *  于是 `ui.css` 就是 esbuild（含 `vanilla-extract` 插件）的产物本身：**层内先后由 barrel 的导入顺序决定**，
 *  不再由拼接顺序决定——`scripts/styleOrder.mts` 这个顺序真源随之删除。
 *  搬迁期间的口径与实测（为什么不能拆子层、为什么要按倒序逐件迁）见 `docs/ui-rebuild-m5-plan.md` §2。
 *
 *  ## 为什么老样式必须待在 `legacy-unmigrated` 层里（留档）
 *  CSS 规范里**未分层的规则永远压过任何具名层**（与特异性无关·实测确认）。老样式一天不套层，
 *  `components`／`surface` 里写什么都没用。层序声明为 `reset < legacy-unmigrated < tokens < surface <
 *  components < utilities`——`legacy-unmigrated` 排在最前，新系统一律压过它，等价于换代前「自家件排在末尾」。
 *  已迁进 TS 的老样式件仍然挂 `layer: 'legacy-unmigrated'`：它们与别的规则之间靠「同层内先后＋特异性」定胜负，
 *  换层（哪怕换成同一父层下的子层）都会把比较规则从「特异性优先」变成「层序压制」，实测 33 屏全红。
 *
 *  ## 为什么要去重层声明行
 *  `vanilla-extract` 给**每一份** `.css.ts` 的产物都带一遍层声明行（实测三份→三遍）。层序由最前面那一组
 *  定死，后面重复的只删不留（留着也不会错，只是产物难读、diff 噪声大）。
 *  这一步**幂等**：处理过的文本再处理一次结果相同，所以 `watch` 反复触发与 `oneShot` 的二次调用都安全。
 *
 *  使用时机：`scripts/build.mts` 的 `runStaticCopy()` 对 `dist/app/ui.css` 原地定稿。
 *  限制：六层的名字与顺序必须与 `packages/ui/src/design-system/layers.css.ts` 的六行 `globalLayer()` 一致。
 */

/** 六层（弱 → 强）。改这里必须同时改 `design-system/layers.css.ts`。 */
export const layerNames: readonly string[] = [
    'reset',
    'legacy-unmigrated',
    'tokens',
    'surface',
    'components',
    'utilities',
];

/** 层序声明行（定稿后放在 `ui.css` 最前）。 */
export const layerOrderLine: string = `${layerNames.map((one) => `@layer ${one};`).join('\n')}\n`;

/** 去掉产物里重复的单层名声明行（`@layer components;`）与 `vanilla-extract` 的命名空间注释行，
 *  并把六行层声明补在最前。幂等。 */
export function finalizeUiCss(css: string): string {
    const kept = css
        .split('\n')
        .filter((line) => !/^@layer [a-z-]+;$/.test(line.trim()))
        // 每份 `*.css.ts` 的产物都带一行命名空间注释（里面是 base64 的层声明）：对定稿没意义，删掉免得阅差噪声。
        .filter((line) => !line.trim().startsWith('/* vanilla-extract-css-ns:'))
        .join('\n')
        .trim();
    return `${layerOrderLine}${kept}\n`;
}
