/** 右栏宽度契约（`tokens` 层）——M6-4 从旧层 `styles/legacy-layout.css.ts` 搬出来的一族。
 *
 *  ## 搬的是什么
 *  旧平台改版层里那四条 `:root` 规则：`--railw` 的默认值加三档 `@media`（≤1180／≤860／≤620）与
 *  `--railtab`。它们不是版面规则而是**变量定义**，本来就该与令牌同住，不是「还没迁的老样式」。
 *
 *  ## 为什么不合进 `tokens.css.ts`
 *  令牌契约走 `createGlobalThemeContract`＋`createGlobalTheme`，表达不了 `@media` 响应式覆盖；
 *  而 `--railw` 的语义就是「随视口档位变」（负责人 2026-11-20 定的版面口径：不钉一档、栏永远占自己那一列）。
 *  所以另立一件、用 `globalStyle(':root', { vars, '@media' })`，与令牌同层。
 *
 *  ## 换层为什么安全
 *  从 `legacy-unmigrated`（弱）搬到 `tokens`（强）会改变同元素上的胜负——但 `--railw`／`--railtab`
 *  这两个名字全仓只有这一处定义（`tokens.css.ts` 的契约里没有、别处也没有），所以没有可被压或压人的对象。
 *  运行期唯一的另一处写入是 `shell/railResize.ts` 往 `documentElement` 写**内联值**（内联永远压过任何层·
 *  与换层无关），上限那三档由 `railwCap()` 按同一组断点现算——两边共用下面那两个变量名常量，不再各写一份。
 *
 *  限制：断点值（1180／860／620）与 `railResize.railwCap()` 的档位表必须同步；改一处要改两处，
 *  这一条已知〔待裁定〕是否收成一份。 */
import { globalStyle } from '@vanilla-extract/css';
import { tokens as tokensLayer } from '@ui/design-system/layers.css';

/** 右栏宽度变量名（`shell/railResize.ts` 写内联值、样式侧读它·两边同一个名字）。 */
export const railWidthVar = '--railw';
/** 右栏收起时那条竖标签的高度（旧改版层定的）。 */
export const railTabVar = '--railtab';

globalStyle(':root', {
    '@layer': {
        [tokensLayer]: {
            vars: {
                [railWidthVar]: 'clamp(320px,24vw,420px)',
                [railTabVar]: '34px',
            },
            '@media': {
                // 版面口径（负责人 2026-11-20 定）：随窗口收窄，不钉一档，也不悬浮覆盖——
                // 会话栏永远占自己那一列，台面跟着变窄、文字重新换行、高度自己调。整页不横向滚。
                '(max-width:1180px)': { vars: { [railWidthVar]: 'clamp(280px,26vw,380px)' } },
                '(max-width:860px)': { vars: { [railWidthVar]: 'clamp(250px,42vw,300px)' } },
                '(max-width:620px)': { vars: { [railWidthVar]: 'clamp(220px,46vw,260px)' } },
            },
        },
    },
});
