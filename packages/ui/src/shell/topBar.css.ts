/** 顶栏那枚「交给 AI」钮的待处理态（`components` 层）——M5-4 换符号：旧 `#ai-btn.st-todo` 一组（3 条·都在 `styles/legacy-airail-rail.css.ts`）。
 *
 *  ## 为什么单独一件
 *  挂法是 `shell/topBar.ts` 的 `ai.classList.toggle(stTodo, open > 0)`（全库未收口批注数 > 0 时点亮）。
 *  `#ai-btn` 是 id、按口径不换；钮上的类名 `ai-b` 与其状态短名 `todo` 这一轮也不换
 *  （跨屏共用类·在字面量账的 `shellHost` 里）。所以这一刀只换 `st-todo` 这一个类名段。
 *
 *  ## 按生效值合成
 *  旧侧三条分散在同件两处（`display:block` 一条、svg 动画一条、`@media (prefers-reduced-motion)` 一条），
 *  这里按「同一条规则＋媒体查询」写全；关键帧 `aitodo` 原本也在旧件里，本刀一起迁进来（名字不换）。 */
import { globalKeyframes, globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 待处理态（旧 `st-todo`·挂在 `#ai-btn` 上·自己不带声明·只作选择器的一段与状态标记）。 */
export const stTodo = style({ '@layer': { [componentsLayer]: {} } });

/** 钮右上角那枚计数徒章（旧 `#ai-btn .ai-b`·挂法 `class="ai-b todo"`·`todo` 是状态短名不换）。 */
export const aiBadge = style({
    '@layer': {
        [componentsLayer]: {
            position: 'absolute',
            top: '-3px',
            right: '-4px',
            minWidth: '14px',
            height: '14px',
            lineHeight: '14px',
            padding: '0 3px',
            borderRadius: '99px',
            font: '700 9.5px/14px var(--mono)',
            textAlign: 'center',
            color: '#fdf7ee',
            background: 'var(--warn)',
            display: 'none',
        },
    },
});

/** 钮里那三个未点亮的小圆点（旧 `#ai-btn .ai-dot`）。 */
export const aiDot = style({
    '@layer': {
        [componentsLayer]: {
            fill: 'currentColor',
            stroke: 'none',
            opacity: '0',
        },
    },
});

/** 这一态下显形的「待处理」小徽标（旧 `#ai-btn.st-todo .ai-b.todo`）。 */
globalStyle(`#ai-btn.${stTodo} .${aiBadge}.todo`, {
    '@layer': { [componentsLayer]: { display: 'block' } },
});

/** 这一态下钮里那条呼吸动画（旧 `#ai-btn.st-todo svg`·含 reduced-motion 关掉那一档）。 */
globalStyle(`#ai-btn.${stTodo} svg`, {
    '@layer': { [componentsLayer]: { animation: 'aitodo 2.2s ease-in-out infinite' } },
    '@media': {
        '(prefers-reduced-motion: reduce)': { animation: 'none' },
    },
});

/** 呼吸动画的关键帧（旧 `aitodo`·名字按口径不换·与 `jumpmark` 同一做法）。 */
globalKeyframes('aitodo', {
    '0%,100%': { color: 'var(--ink2)' },
    '45%': { color: 'var(--warn)' },
});
