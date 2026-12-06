/** 剧情面的拍卡（`components` 层）——M5-4 换符号：旧 `.bitem` 与它的变体 `.bitem.fill`。
 *
 *  ## 为什么卡与行要分两处写
 *  `desk.css.ts` 里有六条把 `.bitem` 与 `.pv-row` 写在同一组组合选择器里（可点、悬停、选中、键盘焦点、
 *  跳转落点，加 reduced-motion 那条）。`.pv-*` 那一族已迁进 `deskProse.css.ts`，两侧不同符号就拆不开混组·
 *  所以卡侧在本件（`beatCard`／`fillCard`）、行侧在 `deskProse.css.ts`（`paraRow`）。
 *
 *  ## `.bitem.fill` 必须同一转换
 *  它是骨架面「逐拍剧情」那一栅的行（产出者 `desk/deskSkelView.ts`），跟 `.bitem` 共用旧前缀：
 *  只换 `.bitem` 会让 `.bitem.fill` 这类复合命不到。两个符号都从本件导出·由各自的产出者挂。
 *  挂点上两个类名都留着（`bitem fill` 字面量 + 两个符号）：这一族还有没迁完的规则按 `.bitem` 写·
 *  只摘符号会让卡的排版全丢（实测 desk 三屏差 10.6%～11.6%）。整族迁完再摘字面量。
 *
 *  ## 按级联最末的生效值写
 *  `.bitem` 在旧层写了两组：`legacy-fine-print` 给 `12px 18px 14px`＋`1px solid var(--line)` 下边线·
 *  `ink-paper` 在后头压成「无下边线＋`22px 26px 24px`」。本件取后者。
 *
 *  ## 什么没换
 *  状态短名 `cur`／`fill`／`done`／`jump`／`gstart` 按口径保持字面量（它们是状态、不是界面族前缀）。
 *  keyframes `jumpmark` 仍定义在 `desk.css.ts`·本件按名字引用。
 *  卡内结构类（`.bi-h`／`.bi-ti`／`.bi-syn`／`.bi-acts` …）与共用类 `.act` 不在本件·归下一刀。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 可点、悬停、选中、键盘焦点、跳转落点那一组（卡与行同走的一套·本件只给卡侧）。 */
const cardInteraction = {
    cursor: 'pointer',
    selectors: {
        // 悬停＝还没点中的那一层极淡的墨；已点中的走朱印·不再叠这层。
        '&:hover:not(.cur)': { backgroundColor: 'var(--wash)' },
        // 选中：左边一道朱印＋一层从左往右渐隐的暖底。
        '&.cur': {
            backgroundColor: 'transparent',
            backgroundImage: 'linear-gradient(90deg,var(--seal-mark) 0%,rgba(184,64,44,.05) 38%,transparent 62%)',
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
} as const;

/** 剧情面的一张拍卡（旧 `.bitem`）。 */
export const beatCard = style({
    '@layer': {
        [componentsLayer]: {
            // 排版：取旧层两组叠完的最末值（见本件头注）。
            borderBottom: 'none',
            padding: '22px 26px 24px',
            position: 'relative',
            ...cardInteraction,
        },
    },
});

/** 骨架面「逐拍剧情」那一栅的行（旧 `.bitem.fill`）。 */
export const fillCard = style({
    '@layer': {
        [componentsLayer]: {
            ...cardInteraction,
        },
    },
});

// 旧 `.bitem.fill` 那一组排版与状态（去边、透底、左内印；悬停一层淡墨；已落成淡一档）。
// 注：旧层对 fill 的悬停是**无条件**的（已选中时悬停也叠一层淡墨）·与卡侧的 `:hover:not(.cur)` 不同·
// 所以这一条不能合并进 `cardInteraction`。
globalStyle(`${beatCard}.${fillCard}`, {
    '@layer': {
        [componentsLayer]: { border: '0', background: 'transparent', boxShadow: 'inset 2px 0 0 var(--line2)' },
    },
});
globalStyle(`${beatCard}.${fillCard}:hover`, {
    '@layer': { [componentsLayer]: { background: 'var(--wash)' } },
});
globalStyle(`${beatCard}.${fillCard}.done`, { '@layer': { [componentsLayer]: { opacity: '.7' } } });
globalStyle(`${beatCard}.${fillCard}.done:hover`, { '@layer': { [componentsLayer]: { opacity: '.95' } } });

// 卡底那条渐隐墨痕（旧 `.bitem::after`）。
globalStyle(`${beatCard}::after`, {
    '@layer': {
        [componentsLayer]: {
            content: "''",
            position: 'absolute',
            left: '6%',
            right: '26%',
            bottom: '0',
            height: '1px',
            opacity: '.55',
            background: 'linear-gradient(90deg,transparent,var(--line) 18%,var(--line2) 55%,transparent)',
        },
    },
});

// 新一批开场的那张卡（旧 `.bitem.gstart` 及 `::before`）：`gstart` 是状态短名不换·
// 它是条件拼接挂上去的（不在按挂法搜的五种模式里），差点被当死类名删掉。
globalStyle(`${beatCard}.gstart`, { '@layer': { [componentsLayer]: { borderTop: 'none' } } });
globalStyle(`${beatCard}.gstart::before`, {
    '@layer': {
        [componentsLayer]: {
            content: "''",
            position: 'absolute',
            left: '0',
            right: '0',
            top: '0',
            height: '1px',
            opacity: '.9',
            background: 'linear-gradient(90deg,transparent,var(--line2) 20%,var(--line2) 70%,transparent)',
        },
    },
});

// 卡内那枚验收钮：生效态为「已验收」时给一点墨绿（旧 `.bitem .bi-acts .act.on`）。
// `.bi-acts`／`.act` 是共用类不换·前缀换成符号。
globalStyle(`${beatCard} .bi-acts .act.on`, {
    '@layer': { [componentsLayer]: { color: 'var(--ok)', borderColor: 'var(--line-ok)' } },
});
