/** 会话绑定那一行的两个小件（`components` 层）——M6-2·B 段从旧层 `shell-sess-bind.css.ts` 搬出来。
 *
 *  单一归属判据（`tmp/m5/ownership.mts`）：条目只落在一份过渡件、挂点只在 `common/`（`selectionNotePop.ts`）·
 *  同层没有别的规则压它·所以按原值搬走零风险。
 *  这一对是划词批注浮窗里「绑定到哪个会话」那一行：左边说明（`.nbind`＋里面的 `.lab`），
 *  右边会话 chip（`.schip`·没绑定时加 `.none` 走虚线框）。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 「绑定到哪个会话」那一行（旧 `.nbind`）。 */
export const bindRow = style({
    '@layer': {
        [componentsLayer]: {
            display: 'inline-flex',
            gap: '7px',
            alignItems: 'center',
            fontSize: 'var(--fs1)',
            color: 'var(--ink3)',
            whiteSpace: 'nowrap',
        },
    },
});

// 旧 `.nbind .lab`：那一串竖排小标签。vanilla-extract 的 selectors 键不接受带空格的后代选择器·
// 走 globalStyle 拼。
globalStyle(`${bindRow} .lab`, {
    '@layer': {
        [componentsLayer]: {
            fontSize: '10px',
            letterSpacing: '.16em',
            color: 'var(--ink3)',
        },
    },
});

/** 一枚会话 chip（旧 `.schip`·`none` 态走虚线框）。 */
export const sessChip = style({
    '@layer': {
        [componentsLayer]: {
            fontSize: '10px',
            padding: '1px 8px',
            borderRadius: '999px',
            border: '1px solid var(--line2)',
            color: 'var(--ink3)',
            whiteSpace: 'nowrap',
            maxWidth: '200px',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
        },
    },
    selectors: {
        '&.none': { borderStyle: 'dashed' },
    },
});
