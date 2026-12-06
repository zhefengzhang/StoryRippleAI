/** 偏好抽屉正文那块的宿主（`components` 层）——M6-2·B 段从旧层 `shell-prefs.css.ts` 搬出来。
 *
 *  单一归属判据（`tmp/m5/ownership.mts`）：两条 `.prefs .kv …` 只在一份过渡件、挂点只在 `prefs/`
 *  （`prefsSheet.ts` 里那个正文容器）·同层没有别的规则压它。
 *
 *  限制：`.kv` 是跨域共用类（账上 `sharedWidget`·本轮按 B 不动）·所以这里用
 *  「本件符号＋共用类字面量」写子孙规则·不是把 `.kv` 也换掉。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 偏好抽屉正文的容器（旧 `.prefs`）。 */
export const docBody = style({
    '@layer': {
        [componentsLayer]: {},
    },
});

// 旧 `.prefs .kv b`：偏好里的键名不要一个固定最小宽（整份 JSON 那一侧才需要对齐）。
globalStyle(`${docBody} .kv b`, {
    '@layer': {
        [componentsLayer]: {
            minWidth: '0',
        },
    },
});

// 旧 `.prefs .kv span b`：单元格里再出现的键名走行内、加重、用次级墨色。
globalStyle(`${docBody} .kv span b`, {
    '@layer': {
        [componentsLayer]: {
            display: 'inline',
            fontWeight: '600',
            color: 'var(--ink2)',
        },
    },
});
