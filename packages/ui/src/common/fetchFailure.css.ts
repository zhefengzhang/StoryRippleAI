/** 屏内「取数失败」提示条（`components` 层）——共用件，产出者是 `common/fetchFailure.ts`（多屏都挂）。
 *
 *  M5-4 从 `styles/library.css.ts` 搬出来：那一件里其余 27 条（`.panel-skeleton`／`.sk-card` 一族／
 *  `.books-*` 一族）在全仓没有任何产出者、还引用着不存在的令牌（`--radius`／`--surface`／`--ink-soft`），
 *  属于旧平台遗留的死规则，已删（`docs/ui-rebuild-m5-plan.md` §5）。
 *  这一条留着并且是活的：`--error`／`--tint-todo` 都有声明（`design-system/tokens.css.ts`）。 */
import { style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 提示条本体。`fetchFailure.ts` 里另有一个 `.fetch-fail-text` 与一枚重取钮：
 *  重取钮走共用的 `.act`，文字段没有独立声明（靠条子的字号与颜色）——所以这里只有这一个符号。 */
export const failBar = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '6px 10px',
            border: '1px solid var(--error)',
            borderRadius: '8px',
            background: 'var(--tint-todo)',
            color: 'var(--error)',
            fontSize: '13px',
        },
    },
    selectors: {
        // 隐藏靠 `hidden` 属性（`fetchFailure.ts` 取数成功时把它收起来）。
        '&[hidden]': { display: 'none' },
    },
});

/** 条上的文字段：没有独立声明（字号与颜色跟条子），导出符号只为不再挂裸类名。 */
export const failText = style({});
