/** 样式分层的唯一真源＝这一份的六行 `globalLayer()`，顺序即层序（先声明的弱、后声明的强）。
 *
 *  层序（弱 → 强）：`reset` < `legacy-unmigrated` < `tokens` < `surface` < `components` < `utilities`。
 *
 *  - `legacy-unmigrated`：迁移期承载还没进 TS 的全部老 CSS（`build.mts` 拼 `ui.css` 时把老件整体包进这一层）。
 *    排在 `tokens` 之前＝新系统一律压过老样式，等价于 M0 之前「自家件排在拼接末尾」的语义。
 *    为什么必须给它一个真层、而不是让老样式继续「未分层」：**CSS 规范里未分层的规则永远压过任何具名层**，
 *    与特异性无关（实测确认）——老件一天不套层，`components` 里写什么都没用。
 *  - `tokens`：设计令牌（色板、字号阶梯、间距、圆角）。
 *  - `surface`：三种表面契约（`shell` 恒定标尺 / `content` 跟字号 / `fixedIsland` 逃生舱）。
 *  - `components`：普通组件样式。**跨组件禁用后代选择器**，变体走 `recipes`。
 *  - `utilities`：受限原子工具（`sprinkles`）。
 *
 *  使用时机：`packages/ui/src/ui.ts` 顶端副作用引入本文件一次（`@ui/design-system/layers.css`），
 *  编译出的 `@layer a; @layer b; …` 会排在 `dist/app/ui.css` 最前。
 *  限制：**这是全仓唯一声明层序的地方**。别处再 `globalLayer` 同名层不会改顺序（只会重复声明），
 *  但要加新层必须加在这一份、且同步 `scripts/build.mts` 的层头常量（`ci:arch` 对账两者一致）。
 */
import { globalLayer } from '@vanilla-extract/css';

/** 最弱：重置。 */
export const reset = globalLayer('reset');

/** 迁移期老样式层（排在令牌之前＝永远被新系统压过）。 */
export const legacyUnmigrated = globalLayer('legacy-unmigrated');

/** 设计令牌。 */
export const tokens = globalLayer('tokens');

/** 表面契约（外壳 / 内容 / 固定岛）。 */
export const surface = globalLayer('surface');

/** 普通组件。 */
export const components = globalLayer('components');

/** 受限原子工具。 */
export const utilities = globalLayer('utilities');
