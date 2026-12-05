/** 建作品卡片的右半表单（`components` 层）——M5-4 换符号第二半：旧 `.nbk-f*`／`.nbk-seg`／`.nbk-sb`／
 *  `.nbk-chips`／`.nbk-chip`／`.nbk-count`／`.nbk-f2`／`.nbk-err`，以及封面选色那一排
 *  （`.nbk-swatches`／`.nbk-sw`／`.nbk-swc`）与「上传封面」（`.nbk-up`）。
 *
 *  壳与封面在 `newBookCard.css.ts`（第一半）；这一件按界面族切开，避免单件超行数软上限（§2.2）。
 *
 *  ## 这一件里有一处不只是换符号
 *  卡片里那三枚「选文件…／选择…」钮过去挂 `act stbtn`（跨屏共用类），而旧规则
 *  `body:not([data-win="desk"]):not([data-win="read"]) .stbtn{border:0;border-bottom:1px dashed …}`
 *  本意是给**窗内状态徽标**去框——但建作品卡片是全局弹层，从批注／世界观／图谱窗点开时，卡片里这几枚钮
 *  也被它扫到，于是「从工作台打开有框、从别的窗打开就没框」（负责人 2026-12-05 指出）。
 *  现在换成卡片专属符号 `pickBtn`，窗级规则再也命不到，两个窗下观感一致。
 *  `pickBtn` 的值取自旧版在 `desk` 窗下的实际 computed（两版实测一致：`1px solid` 线色 30%、
 *  `padding:2px 8px`、`11px/600`、`radius 2px`）。
 *
 *  ## 什么没换
 *  id 全部不换（`#nbk-bmpick`／`#nbk-auxpick`／`#nbk-dirpick`／`#nbk-ch`／`#nbk-tn`／`#nbk-intro` …）：
 *  代码里按 id 取值与绑事件。`.inl`（跨屏共用的输入框类）不换，只把前缀换成符号。
 *  状态短名 `on`／`[aria-pressed=true]` 不换。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 封面配色那一排（旧 `.nbk-swatches`）。 */
export const swatches = style({
    '@layer': {
        [componentsLayer]: { display: 'flex', gap: '5px', justifyContent: 'center', flexWrap: 'wrap' },
    },
});

/** 一枚配色色块（旧 `.nbk-sw`）。 */
export const swatch = style({
    '@layer': {
        [componentsLayer]: {
            width: '22px',
            height: '22px',
            padding: '0',
            border: '1px solid rgba(0,0,0,.14)',
            borderRadius: '6px',
            cursor: 'pointer',
            boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.28)',
            transition: 'transform .15s,outline-color .15s',
            outline: '2px solid transparent',
            outlineOffset: '2px',
            selectors: {
                '&:hover': { transform: 'translateY(-1px)' },
                '&.on': { outlineColor: 'var(--accent)' },
            },
        },
    },
});

/** 第六枚＝自定义（旧 `.nbk-swc`）：彩虹底＋加号，点开系统取色器。 */
export const swatchCustom = style({
    '@layer': {
        [componentsLayer]: {
            position: 'relative',
            display: 'grid',
            placeItems: 'center',
            overflow: 'hidden',
            background: 'conic-gradient(from 210deg,#ff6b6b,#ffc861,#7bd88f,#4cc9f0,#9b7bff,#ff6b6b)',
        },
    },
});
globalStyle(`${swatchCustom} i`, {
    '@layer': {
        [componentsLayer]: {
            fontStyle: 'normal',
            fontSize: '13px',
            lineHeight: '1',
            color: '#fff',
            textShadow: '0 1px 2px rgba(0,0,0,.45)',
            pointerEvents: 'none',
        },
    },
});
globalStyle(`${swatchCustom} input`, {
    '@layer': {
        [componentsLayer]: {
            position: 'absolute',
            inset: '0',
            width: '100%',
            height: '100%',
            margin: '0',
            padding: '0',
            border: '0',
            opacity: '0',
            cursor: 'pointer',
            appearance: 'none',
            WebkitAppearance: 'none',
        },
    },
});

/** 「上传封面」（旧 `.nbk-up`）。 */
export const upload = style({
    '@layer': {
        [componentsLayer]: {
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '5px',
            border: '1px dashed var(--line2)',
            borderRadius: '6px',
            background: 'transparent',
            color: 'var(--ink3)',
            font: 'inherit',
            fontFamily: 'var(--sans)',
            fontSize: '10.5px',
            padding: '5px 8px',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            transition: 'border-color .15s,color .15s',
            selectors: {
                '&:hover': { borderColor: 'var(--accent)', color: 'var(--ink2)' },
            },
        },
    },
});

/** 右半表单那一列（旧 `.nbk-right`）。 */
globalStyle(`${upload} em`, {
    '@layer': { [componentsLayer]: { fontStyle: 'normal', fontSize: '9px', opacity: '.72' } },
});

export const right = style({
    '@layer': {
        [componentsLayer]: { display: 'flex', flexDirection: 'column', gap: '11px', minWidth: '0' },
    },
});

/** 一行字段（旧 `.nbk-f`）。 */
export const field = style({
    '@layer': {
        [componentsLayer]: {
            display: 'grid',
            gridTemplateColumns: '78px minmax(0,1fr) auto',
            alignItems: 'center',
            gap: '10px',
            minWidth: '0',
            '@media': {
                '(max-width:660px)': { gridTemplateColumns: '70px minmax(0,1fr) auto' },
            },
        },
    },
});
globalStyle(`${field} > span`, {
    '@layer': {
        [componentsLayer]: {
            fontSize: '11.5px',
            color: 'var(--ink2)',
            letterSpacing: '.04em',
            whiteSpace: 'nowrap',
        },
    },
});
globalStyle(`${field} > em`, {
    '@layer': {
        [componentsLayer]: {
            fontStyle: 'normal',
            fontFamily: 'var(--mono)',
            fontSize: '9.5px',
            color: 'var(--ink3)',
            minWidth: '38px',
            textAlign: 'right',
        },
    },
});
// 字段里的输入框（旧 `.nbk-f .inl`）：`.inl` 是跨屏共用类不换，只把前缀换成符号。
globalStyle(`${field} .inl`, { '@layer': { [componentsLayer]: { width: '100%', minWidth: '0' } } });

/** 必填星号（旧 `.nbk-req`）。 */
export const required = style({
    '@layer': { [componentsLayer]: { color: 'var(--warn)', fontWeight: '600' } },
});

/** 多行字段（旧 `.nbk-areaf`）。 */
export const areaField = style({
    '@layer': { [componentsLayer]: { alignItems: 'start' } },
});
globalStyle(`${areaField} > span`, { '@layer': { [componentsLayer]: { paddingTop: '7px' } } });
globalStyle(`${areaField} > em`, {
    '@layer': { [componentsLayer]: { alignSelf: 'end', paddingBottom: '4px' } },
});
globalStyle(`${areaField} textarea`, {
    '@layer': { [componentsLayer]: { resize: 'vertical', minHeight: '64px', lineHeight: '1.65' } },
});

/** 分段选择（创作模式那一排·旧 `.nbk-seg`）。 */
export const seg = style({
    '@layer': {
        [componentsLayer]: {
            display: 'inline-flex',
            gap: '0',
            border: '1px solid var(--line2)',
            borderRadius: '999px',
            overflow: 'hidden',
            width: 'fit-content',
        },
    },
});

/** 分段里的一项（旧 `.nbk-sb`）。 */
export const segBtn = style({
    '@layer': {
        [componentsLayer]: {
            border: '0',
            background: 'transparent',
            color: 'var(--ink2)',
            font: 'inherit',
            fontSize: '11.5px',
            padding: '4px 14px',
            cursor: 'pointer',
            borderRight: '1px solid var(--line)',
            transition: 'background .15s,color .15s',
            selectors: {
                '&:last-child': { borderRight: '0' },
                '&:hover': { color: 'var(--ink)', background: 'var(--layer2)' },
                '&.on, &[aria-pressed=true]': { background: 'var(--accent)', color: '#fff' },
            },
        },
    },
});

/** chip 容器（旧 `.nbk-chips`）。 */
export const chips = style({
    '@layer': { [componentsLayer]: { display: 'flex', flexWrap: 'wrap', gap: '5px', minWidth: '0' } },
});

/** 一枚 chip（旧 `.nbk-chip`）。 */
export const chip = style({
    '@layer': {
        [componentsLayer]: {
            border: '1px solid var(--line2)',
            borderRadius: '999px',
            background: 'transparent',
            color: 'var(--ink2)',
            font: 'inherit',
            fontSize: '11px',
            padding: '3px 10px',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            transition: 'all .15s',
            selectors: {
                '&:hover': { borderColor: 'var(--accent)', color: 'var(--ink)' },
                '&.on': { background: 'var(--accent-soft)', borderColor: 'var(--accent)', color: 'var(--accent)' },
            },
        },
    },
});

/** 计数与提示小字（旧 `.nbk-count`）。 */
export const count = style({
    '@layer': {
        [componentsLayer]: {
            display: 'block',
            fontStyle: 'normal',
            fontSize: '9.5px',
            color: 'var(--ink3)',
            marginTop: '3px',
            fontFamily: 'var(--mono)',
        },
    },
});

/** 卡片底行（旧 `.nbk-f2`）。 */
export const foot = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '12px 20px',
            borderTop: '1px solid var(--line)',
            background: 'var(--layer2)',
        },
    },
});

/** 底行里的错提示（旧 `.nbk-err`）。 */
export const err = style({
    '@layer': { [componentsLayer]: { flex: '1', minWidth: '0', fontSize: '11px', color: 'var(--warn)' } },
});

/** 卡片里的「选文件…／选择…」钮——不再挂 `act stbtn`（见本件头注）。 */
export const pickBtn = style({
    '@layer': {
        [componentsLayer]: {
            border: '1px solid var(--line2)',
            borderRadius: '2px',
            background: 'transparent',
            color: 'var(--ink2)',
            font: 'inherit',
            fontFamily: 'var(--sans)',
            fontSize: 'var(--fs-ui-sm)',
            fontWeight: '600',
            letterSpacing: '.04em',
            padding: '2px 8px',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            transition: 'border-color .25s,color .25s,background .25s',
        },
    },
});

/* 「＋ 自定义」那一型 chip 与就地输入框（旧 `styles/newBookChips.css.ts`·负责人 2026-11-28 定：
   分类与标签支持自定义添加）。这一族本来散在**另一件**里·差点漏掉：前段 `.nbk-chip`／`.nbk-chips`
   换成屏件符号后·旧规则就命不到了·所以跟着同一族一起迁。本级短名 `nbk-add`／`nbk-addin` 不换
   （它们只在卡片里用·不跟旧前缀·登记会误伤整族）。 */
globalStyle(`${chip}.nbk-add`, {
    '@layer': { [componentsLayer]: { borderStyle: 'dashed', opacity: '0.72' } },
});
globalStyle(`${chip}.nbk-add:hover`, { '@layer': { [componentsLayer]: { opacity: '1' } } });

/** 就地输入自定义项那个小输入框（旧 `.nbk-chips .nbk-addin`）。 */
globalStyle(`${chips} .nbk-addin`, {
    '@layer': {
        [componentsLayer]: {
            width: '104px',
            padding: '3px 10px',
            border: '1px solid var(--line2)',
            borderRadius: '999px',
            background: 'transparent',
            color: 'var(--ink2)',
            font: 'inherit',
            fontSize: '12px',
        },
    },
});
globalStyle(`${chips} .nbk-addin:focus`, {
    '@layer': { [componentsLayer]: { outline: 'none', borderColor: 'var(--accent)' } },
});
