/** 就地编辑栅格（`components` 层）——M5-4 换符号：旧 `.editgrid` 一族（6 条·只在
 *  `styles/shell-editgrid.css.ts` 一处）。
 *
 *  ## 为什么进 `design-system/`
 *  它跨两个功能域：改稿抽屉（`desk/deskEditSheet.ts`）与偏好件整份编辑（`prefs/prefsSheet.ts`）
 *  都用同一张「左源右渲染」的栅格·按已裁定归属·跨屏共用微件进 `design-system/`（照 `.pill`／`.kbd`）。
 *
 *  ## 只换 `.editgrid`·`.pv` 保持字面量
 *  后三条选的是 `.editgrid .pv`（及其中 `table`／`del`／`ins`）·而 `.pv` 由调用侧挂成字面量
 *  （`prefsSheet` 里是 `'pv md'`·改稿抽屉里是 `#pepv`）·本轮不换它·两半都是字面量就不会出现
 *  「半符号化」那条陷阱（见 `AGENTS.md`：搜旧类名要连已符号化的屏件一起搜）。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 左源右渲染那张栅格（旧 `.editgrid`）。 */
export const grid = style({
    '@layer': {
        [componentsLayer]: {
            display: 'grid',
            gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)',
            gap: 'var(--s3)',
            padding: 'var(--s3) var(--s4)',
            flex: '1',
            minHeight: '0',
        },
    },
});

/** 左边那一格原文（旧 `.editgrid textarea`）。 */
globalStyle(`${grid} textarea`, {
    '@layer': {
        [componentsLayer]: {
            width: '100%',
            height: '100%',
            minHeight: '0',
            background: 'var(--layer3)',
            color: 'var(--ink)',
            border: '1px solid var(--line2)',
            borderRadius: 'var(--r2)',
            padding: '10px',
            font: 'inherit',
            fontSize: 'var(--fs3)',
            lineHeight: '1.8',
            resize: 'none',
        },
    },
});

/** 右边那一格渲染（旧 `.editgrid .pv`·`.pv` 不换·见文件头）。 */
globalStyle(`${grid} .pv`, {
    '@layer': {
        [componentsLayer]: {
            border: '1px solid var(--line)',
            borderRadius: 'var(--r2)',
            padding: '10px',
            overflow: 'auto',
            fontSize: 'var(--fs3)',
            lineHeight: '1.8',
            color: 'var(--ink2)',
            whiteSpace: 'normal',
        },
    },
});
globalStyle(`${grid} .pv table`, {
    '@layer': { [componentsLayer]: { width: '100%', tableLayout: 'auto' } },
});
globalStyle(`${grid} .pv del`, { '@layer': { [componentsLayer]: { color: '#e05a4e' } } });
globalStyle(`${grid} .pv ins`, {
    '@layer': { [componentsLayer]: { color: '#8fe3b4', textDecoration: 'none', background: '#274434' } },
});
