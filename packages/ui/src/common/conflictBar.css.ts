/** 冲突提示条（`components` 层）——M6-2·B 段从旧层 `review.css.ts` 搬出来。
 *
 *  单一归属判据（`tmp/m5/ownership.mts`）：条目只在一份过渡件、挂点只在 `common/conflictBar.ts`·
 *  同层没有别的规则压它。这一条是写回撞 409 时那条「先重取再改」的提示（禁静默·§11.5）。 */
import { style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 那条提示本身（旧 `.conflict-bar`）。 */
export const bar = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px',
            alignItems: 'center',
            marginTop: '8px',
            padding: '8px 10px',
            border: '1px solid var(--warn)',
            borderRadius: '8px',
            fontSize: '12px',
            color: 'var(--warn)',
        },
    },
});

/** 提示里那句原因（旧 `.conflict-msg`）。 */
export const msg = style({
    '@layer': {
        [componentsLayer]: {
            flex: '1 1 auto',
            color: 'var(--ink)',
        },
    },
});
