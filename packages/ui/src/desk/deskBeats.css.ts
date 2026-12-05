/** 剧情面的拍卡（`components` 层）——M5-4 换符号：旧 `.bitem` 与它的变体 `.bitem.fill`。
 *
 *  ## 这一刀只收「混组」那六条
 *  `desk.css.ts` 里有六条把 `.bitem` 与 `.pv-row` 写在同一组组合选择器里（可点、悬停、选中、键盘焦点、
 *  跳转落点，加 reduced-motion 那条）。`.pv-*` 那一族上一刀已迁进 `deskProse.css.ts`，这两侧不同符号就
 *  拆不开混组·所以这一刀把 `.bitem` 侧一起换成符号·六条按界面归属分写两处：
 *  卡侧在本件·行侧在 `deskProse.css.ts`（`paraRow`）。
 *
 *  ## `.bitem.fill` 必须同一转换
 *  它是骨架面「逐拍剧情」那一栅的行（产出者 `desk/deskSkelView.ts`），跟 `.bitem` 共用旧前缀：
 *  只换 `.bitem` 会让 `.bitem.fill` 这类复合命不到。两个符号都从本件导出·由各自的产出者挂。
 *
 *  ## 按产物实际顺序写（不只看 effective）
 *  这一族在产物里有五组、散在四份过渡件（`legacy-fine-print`／`ink-paper`／`legacy-mini-dialogs`／`desk`）·
 *  本件只取那六条对应的声明·其余各组（卡的排版、`::after` 墨痕、`.gstart` 分批线、`.fill` 的左印等）
 *  仍留在过渡件里·等这一族的下一刀一起收。
 *
 *  ## 什么没换
 *  状态短名 `cur`／`fill`／`done`／`jump`／`gstart` 按口径保持字面量（它们是状态、不是界面族前缀）。
 *  keyframes `jumpmark` 仍定义在 `desk.css.ts` 里·本件按名字引用。
 *  `.act`／`.bi-acts` 等共用类与卡内结构类不在本件里。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 剧情面的一张拍卡（旧 `.bitem`）。 */
export const beatCard = style({
    '@layer': {
        [componentsLayer]: {
            cursor: 'pointer',
            selectors: {
                // 悬停＝还没点中的那一层极淡的墨；已点中的走朱印·不再叠这层。
                '&:hover:not(.cur)': { backgroundColor: 'var(--wash)' },
                // 选中：左边一道朱印＋一层从左往右渐隐的暖底。
                '&.cur': {
                    backgroundColor: 'transparent',
                    backgroundImage:
                        'linear-gradient(90deg,var(--seal-mark) 0%,rgba(184,64,44,.05) 38%,transparent 62%)',
                    boxShadow: 'inset 4px 0 0 var(--seal)',
                },
                // 键盘焦点只给 :focus-visible（鼠标点不画框）。
                '&:focus-visible': { outline: '2px solid var(--focus-ring)', outlineOffset: '-2px' },
                // 跳转落点：朱印框收一下、暖底退掉（keyframes `jumpmark` 仍定义在过渡件里）。
                '&.jump': { animation: 'jumpmark 1.5s ease-out 1' },
            },
            '@media': {
                '(prefers-reduced-motion: reduce)': { animationDuration: '0.01s' },
            },
        },
    },
});

// 卡内那枚验收钮：生效态为「已验收」时给一点墨绿（旧 `.bitem .bi-acts .act.on`）。
// `.bi-acts`／`.act` 是共用类不换·前缀换成符号。
globalStyle(`${beatCard} .bi-acts .act.on`, {
    '@layer': { [componentsLayer]: { color: 'var(--ok)', borderColor: 'var(--line-ok)' } },
});

/** 骨架面「逐拍剧情」那一栅的行（旧 `.bitem.fill`）。 */
export const fillCard = style({
    '@layer': {
        [componentsLayer]: {
            cursor: 'pointer',
            selectors: {
                '&:hover:not(.cur)': { backgroundColor: 'var(--wash)' },
                '&.cur': {
                    backgroundColor: 'transparent',
                    backgroundImage:
                        'linear-gradient(90deg,var(--seal-mark) 0%,rgba(184,64,44,.05) 38%,transparent 62%)',
                    boxShadow: 'inset 4px 0 0 var(--seal)',
                },
                '&:focus-visible': { outline: '2px solid var(--focus-ring)', outlineOffset: '-2px' },
                '&.jump': { animation: 'jumpmark 1.5s ease-out 1' },
            },
            '@media': {
                '(prefers-reduced-motion: reduce)': { animationDuration: '0.01s' },
            },
        },
    },
});
