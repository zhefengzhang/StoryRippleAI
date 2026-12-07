/** M5 从 `packages/ui/src/styles/tokens.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·搬迁判据见对账）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `globals` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { globals } from '@ui/design-system/layers.css';
import { hostClass } from '@ui/shell/scaffold';

/** 本件的规则一律挂在 `globals` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [globals]: rule } });
}

/* 纸墨主题令牌与纸面（样式第一件·拼在最前·改主题只改这一件）。
   概念照旧平台（tools/web/ink.css）：一张在黄昏光线下摊开的宣纸——层级靠墨的浓淡而不是靠框线与颜色；
   朱印只落在「你现在看的那一处」；底＝宣纸·字＝浓墨·地平线余晖从页面底部打上来。主题只一档，没有切换。
   其余样式件只用这一件里声明过的变量（没声明过的 var 会被 ci:arch-css 拦下）。 */
/* 旧 `:root` 那一大块令牌声明已收进 `design-system/tokens.css.ts`（契约 + 一份全局主题·`tokens` 层）：
   本件这一段与契约那份同名同值（sRGB → OKLCH 逐通道误差 0）·而 `tokens` 层在装配序上排在 `globals`
   之后·所以旧层这一整块早就被压住、只是重复定义（实测产物里 `--bg`／`--ink`／`--s1`… 被声明 3-4 次）。
   现只留一份真源。本件余下的规则（纸墨质感那几层）照旧。 */
/* 地平线余晖：底下一层暖光往上渐隐（在纸与内容之间·不拦截点击） */
atLegacy('body::before', {
    content: "''",
    position: 'fixed',
    inset: '0',
    zIndex: '0',
    pointerEvents: 'none',
    background: 'radial-gradient(120% 62% at 50% 116%, var(--glow) 0%, var(--glow2) 38%, transparent 70%)',
});
/* 宣纸纤维：一层极淡的颗粒压在一切之上（旧平台同一张纹理·9px 一格） */
atLegacy('body::after', {
    content: "''",
    position: 'fixed',
    inset: '0',
    zIndex: '999',
    pointerEvents: 'none',
    opacity: 'var(--grain-op)',
    mixBlendMode: 'var(--grain-blend)',
    backgroundSize: '9px 9px',
    backgroundImage:
        "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='9' height='9'%3E%3Crect width='1' height='1' x='2' y='1' fill='%23000' opacity='.5'/%3E%3Crect width='1' height='1' x='6' y='3' fill='%23000' opacity='.35'/%3E%3Crect width='1' height='1' x='1' y='7' fill='%23000' opacity='.45'/%3E%3Crect width='1' height='1' x='4' y='5' fill='%23000' opacity='.3'/%3E%3C/svg%3E\")",
});
atLegacy('::selection', {
    background: 'rgba(184, 64, 44, 0.22)',
    color: 'var(--ink)',
});
/* 壳的两块都在余晖之上（否则暖光会盖住内容）——原本列在这里的 `.desk-main`／`.desk-status` 已删（零产出者）。 */
atLegacy(`.${hostClass.top}`, {
    position: 'relative',
    zIndex: '1',
});
/* 字该落在哪：拍梗概、批注引文、Markdown 文档走墨笔衬线；
   元信息、按钮、表格读数走无衬线（等宽只在指纹与时刻这类机器读数上）。
   正文面的段正文（原本列在这里的 `.prose-text`）随 M4 迁到 `body/prose.css.ts`——
   类名换成编译期哈希后，这条字面量选择器再也匹配不上。 */
/* 字该落在那条已删（`.prefs-text`／`.md-body` 零产出者、页面实测 0）。 */
