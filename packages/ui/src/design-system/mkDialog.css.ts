/** 通用小对话框（`components` 层）——M5-4 换符号：旧 `.mkmask`／`.mkdlg` 一族（7 条·只在
 *  `styles/legacy-mini-dialogs.css.ts` 一处）。
 *
 *  ## 为什么进 `design-system/`
 *  它是跨屏共用的微件（新拍／新段／命名章节这类「先给一句话」的入口都用 `common/mkDialog.ts` 起），
 *  按负责人 2026-12-06 已裁定的归属：共用微件照 `.pill`／`.kbd` 的做法进 `design-system/`。
 *
 *  ## 字号两条从 `fontScale.css.ts` 搬进来
 *  旧侧 `fs('.mkdlg h3','--fs4')` 与 `fs('.mkdlg .mk-in','--fs-lead')` 在装配序上排在
 *  `legacy-mini-dialogs.css.ts` 之后（`legacy.ts`:48 → :80），所以生效字号是那两条标尺引用、
 *  不是本体里的 `16px`／`14px`。`fs()` 按字面选择器写、换符号后会命不到——照 `.note-*` 那一刀的
 *  做法把标尺引用搬进屏件（引的是同一个标尺、不是第二真源），并从 `fontScale.css.ts` 的正向清单摘掉。
 *
 *  ## 未搬的两条（零挂点·不搬死样式）
 *  `.mkdlg.wide`（宽版）与 `.mkdlg textarea.mk-in`：全仓搜过没有产出者（`mkDialog.ts` 只建 `input`·
 *  不带 `wide`，也没有草稿多行版）。留在旧层等接上产出者时一起换；`fontScale.css.ts` 里那条
 *  `fs('.mkdlg textarea.mk-in','--fs-syn-sm')` 同理不动。
 *
 *  ## 什么没换
 *  共用微件类 `.act`／`.act.pri` 不换；`mk-no`／`mk-ok` 是挂在 `.act` 上的定位短名、本轮不换
 *  （旧层里没有规则按它们设样式，只有 `mkDialog.ts` 用它们定位钮）；`h3`／`textarea` 是元素尾段。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 遮罩（旧 `.mkmask`：整屏蒙一层、点它关闭）。 */
export const mask = style({
    '@layer': {
        [componentsLayer]: {
            position: 'fixed',
            inset: '0',
            background: 'rgba(42,37,31,.30)',
            zIndex: '80',
            display: 'grid',
            placeItems: 'center',
        },
    },
});

/** 那张纸墨小卡（旧 `.mkdlg`）。 */
export const box = style({
    '@layer': {
        [componentsLayer]: {
            width: 'min(430px,88vw)',
            background: 'var(--on)',
            border: '1px solid var(--line2)',
            borderRadius: '6px',
            padding: '18px 18px 14px',
            boxShadow: '0 18px 50px rgba(42,37,31,.35)',
            fontFamily: 'var(--sans)',
        },
    },
});

/** 标题（旧 `.mkdlg h3`·字号取标尺 `--fs4`·见文件头）。 */
globalStyle(`${box} h3`, {
    '@layer': {
        [componentsLayer]: {
            margin: '0 0 4px',
            fontSize: 'var(--fs4)',
            fontWeight: '600',
            color: 'var(--ink)',
            letterSpacing: '.02em',
        },
    },
});

/** 标题下那行说明（旧 `.mk-sub`）。 */
export const sub = style({
    '@layer': {
        [componentsLayer]: { fontSize: '11px', color: 'var(--ink3)', marginBottom: '12px', lineHeight: '1.6' },
    },
});

/** 那一格输入（旧 `.mk-in`·字号取标尺 `--fs-lead`·见文件头）。 */
export const field = style({
    '@layer': {
        [componentsLayer]: {
            width: '100%',
            boxSizing: 'border-box',
            font: 'inherit',
            fontSize: 'var(--fs-lead)',
            padding: '8px 10px',
            border: '1px solid var(--line2)',
            borderRadius: '4px',
            background: 'var(--layer)',
            color: 'var(--ink)',
        },
    },
});
globalStyle(`${field}:focus`, {
    '@layer': { [componentsLayer]: { borderColor: 'var(--accent)', outline: 'none' } },
});

/** 那排按钮（旧 `.mk-acts`·按钮走共用微件 `.act`）。 */
export const acts = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            gap: '8px',
            justifyContent: 'flex-end',
            marginTop: '14px',
        },
    },
});
