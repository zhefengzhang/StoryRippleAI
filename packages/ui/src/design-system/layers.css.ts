/** 样式分层的唯一真源＝这一份的六行 `globalLayer()`，顺序即层序（先声明的弱、后声明的强）。
 *
 *  层序（弱 → 强）：`reset` < `globals` < `tokens` < `surface` < `components` < `utilities`。
 *
 *  - `globals`：**全局命名空间的家**——装那些刻意保持全局名的样式：壳骶架的区域名（`#body`／`.top`／`.nav`）、
 *    跳屏共用的微件类（`.act`／`.kv`／`.tab`）、壳与跳屏容器的宿主类、状态短名（`on`／`pri`／`ok`）、
 *    以及按 id 写的读数位。它们的名字本身就是契约（面板挂载、深链定位、滚动记忆按它找落点），
 *    换成编译期哈希会制造第二真源。
 *    〔改名留档〕原名 `legacy-unmigrated`（「还没迁过来的老 CSS」）·M6-5 改为本名：
 *    这一层从 517 条降到 220 条后·留下的已不是「待清的老样式」而是上述四类刻意保留项·
 *    旧名不再名副其实。历史文档（`docs/ui-rebuild-m5-plan.md` 等）里出现的 `legacy-unmigrated` 指同一层。
 *    排在 `tokens` 之前＝其余五层一律压过它·等价于 M0 之前「自家件排在拼接末尾」的语义。
 *    为什么必须给它一个真层、而不是让这些规则继续「未分层」：**CSS 规范里未分层的规则永远压过任何具名层**·
 *    与特异性无关（实测确认）——它们一天不套层·`components` 里写什么都没用。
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

/** 全局命名空间层（原名 `legacy-unmigrated`·M6-5 改名）：排在令牌之前＝其余各层一律压过它。 */
export const globals = globalLayer('globals');

/** 设计令牌。 */
export const tokens = globalLayer('tokens');

/** 表面契约（外壳 / 内容 / 固定岛）。 */
export const surface = globalLayer('surface');

/** 普通组件。 */
export const components = globalLayer('components');

/** 受限原子工具。 */
export const utilities = globalLayer('utilities');
