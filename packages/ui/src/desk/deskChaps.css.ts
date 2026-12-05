/** 选章条上的章胶囊（`components` 层）——M5-4 换符号：旧 `.cchip` 一族。
 *
 *  ## 这一族为什么能单独一刀
 *  产出者只有 `desk/deskChaps.ts` 一个文件（一处 `innerHTML` 拼胶囊、两处按 `.cchip` 查询），
 *  规则也只散在 desk 的三份过渡件里——不像 `.pv-*`/`.bi-*` 那样与 `.bitem` 混在组合选择器里。
 *
 *  ## 按生效值写，不照抄旧声明
 *  三份过渡件叠出的最终值（`tmp/m5/effective.mts` 按装配产物核出）：
 *  - `legacy-desk-strip` 给一套胶囊形（`padding:5px 11px`、`border-radius:99px`、`background:var(--layer2)`、
 *    `color:var(--ink2)`、`font-size:var(--fs2)`）；
 *  - `ink-desk` 在后头改成方角细边（`padding:2px 9px`、`border-radius:2px`、`background:transparent`、
 *    `color:var(--ink3)`、`font-size:var(--fs1)`）；
 *  - `ink-paper` 最后把边框改成透明、并补 `font-family:var(--sans)`／`letter-spacing:.04em`／`transition`。
 *  → 本件取叠完之后的那一套（**不是** `legacy-desk-strip` 的 99px 胶囊形）。
 *  `ink-paper` 那组里 `.cchip` 是从共用组（`.act,.sbtn,.tab,.cchip,.stbtn`）中摘出来的：
 *  `.cchip` 只有 desk 一个产出者、不属跨屏共用类，所以摘出来合进本件；其余成员留在原处。
 *
 *  ## 什么没换
 *  状态短名按口径保持字面量：`on`／`newchap`／`none`／`arch`／`design`／`written`（章态四类·
 *  类名 `design` 是负责人定过不改的）。`#d-newchap` 这类 id 不换。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 一枚章胶囊（旧 `.cchip`）。 */
export const chip = style({
    '@layer': {
        [componentsLayer]: {
            position: 'relative',
            flex: '0 0 auto',
            padding: '2px 9px',
            borderRadius: '2px',
            border: '1px solid var(--line2)',
            background: 'transparent',
            color: 'var(--ink3)',
            font: 'inherit',
            fontSize: 'var(--fs1)',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            fontFamily: 'var(--sans)',
            letterSpacing: '.04em',
            transition: 'border-color .25s, color .25s, background .25s',
            borderColor: 'transparent',
            selectors: {
                '&:hover': { color: 'var(--ink)', borderColor: 'var(--line2)', background: 'var(--wash)' },
                // 在看的那一章（状态短名 `on` 不换）。
                '&.on': { background: 'transparent', color: 'var(--ink)', borderColor: 'var(--seal)' },
                // 「＋ 新章」那一枚：虚线边、悬停不填底（`newchap` 是形态短名·不换）。
                '&.newchap': { color: 'var(--ink3)', border: '1px dashed var(--line2)' },
                '&.newchap:hover': { color: 'var(--ink)', borderColor: 'var(--ink3)', background: 'transparent' },
            },
        },
    },
});

/** 胶囊左边那一枚状态点（旧 `.cchip .cdot`）。 */
export const chipDot = style({
    '@layer': {
        [componentsLayer]: {
            display: 'inline-block',
            width: '5px',
            height: '5px',
            borderRadius: '50%',
            marginRight: '6px',
            verticalAlign: '1px',
        },
    },
});

// 章态四类的小点（旧 `.cchip.<态> .cdot`）：`vanilla-extract` 不接受 `'&.arch .cdot'` 这种
// 「复合后再接后代」的 selectors 键（build 当场报 Invalid selector）·改用 globalStyle 插值两个符号类名；
// 态名 `arch`／`design`／`written`／`none` 按口径保持字面量。
for (const [state, dot] of [
    ['arch', { background: 'var(--ok)' }],
    ['design', { background: 'var(--warn)' }],
    ['written', { background: 'var(--info)' }],
    ['none', { background: 'transparent', border: '1px solid var(--ink3)' }],
] as const) {
    globalStyle(`${chip}.${state} ${chipDot}`, { '@layer': { [componentsLayer]: dot } });
}
