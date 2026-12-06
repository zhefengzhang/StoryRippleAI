/** 抽屉外壳（`components` 层）——M5-4 换符号：旧 `.sheet` 一族闭环（11 条·散在 3 份过渡件）。
 *
 *  ## 这一族归 `design-system/`（负责人已裁定的口径）
 *  `.sheet` 是跨功能域共用的抽屉外壳：`desk/deskEditSheet.ts`（`#pedit`·带 `wide`）、
 *  `assets/assetsCard.ts`（`#acard`）、`prefs/prefsSheet.ts`（`#prefsheet`）三家都用，
 *  拖把手还在 `common/sheetResize.ts`。跟 `.pill`／`.kbd` 同一情形：不是旧屏遗留，
 *  是设计系统对共用外壳的定义，留在 `legacy-unmigrated` 只会让「归零」变假的。
 *
 *  ## 按生效值合成一份（不是原样搬三份）
 *  产物先后：`base.css.ts` 给本体 → `shell-sheet.css.ts` 给子结构 → `ink-rail.css.ts` 在后把浮层改成
 *  「纸上浮纸」（`--layer` 底、`--line2` 框、**圆角 3px**、`--shade` 阴影·同特异性在后的赢）→
 *  `base.css.ts` 末尾还有一条 `.sheet{top:var(--topbar-h)}`。下面这些值是按三张抽屉实测 computed 对过的
 *  （`tmp/m5/sh-before.json`：圆角 3px、阴影 `--shade`、`wide` 860px、非 wide 720px）。
 *
 *  ## 跨件那条怎么拆
 *  `ink-rail` 的 `.det,.sheet` 那一条留在旧层继续给 `.det` 用（`.det` 写在 `index.html` 静态骨架里换不成符号），
 *  只对 `.sheet` 在本件里重写同一组声明——否则换层后旧层那条比不过新层（层序高于特异性·见 AGENTS.md）。
 *
 *  ## 什么没换
 *  状态短名 `on`／`wide` 不换；`#pedit`／`#acard`／`#prefsheet` 这些 id 不换；`--topbar-h` 由
 *  `shell/topBarHeight.ts` 现设·保持。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 抽屉本体（旧 `.sheet`：`base`＋`shell-sheet` 的排版被 `ink-rail` 的纸墨浮层压过）。 */
export const box = style({
    '@layer': {
        [componentsLayer]: {
            position: 'fixed',
            top: 'var(--topbar-h)',
            bottom: 0,
            right: 0,
            width: 'min(720px,56vw)',
            display: 'none',
            flexDirection: 'column',
            minHeight: 0,
            zIndex: '45',
            // 来自 `ink-rail`（在层内排在后·赢）：纸上浮纸那一档。注意它给的是**四边** `border`·
            // 不是只左边——我一开始只写 `borderLeft`·上下边框就被清成 none（实测 9 探针里 12 处报差）。
            background: 'var(--layer)',
            border: '1px solid var(--line2)',
            borderRadius: '3px',
            boxShadow: '0 18px 50px var(--shade)',
        },
    },
});

/** 打开态（旧 `.sheet.on`·状态短名不换）。 */
globalStyle(`${box}.on`, { '@layer': { [componentsLayer]: { display: 'flex' } } });

/** 宽版（旧 `.sheet.wide`·`#pedit` 用·状态短名不换）。 */
globalStyle(`${box}.wide`, { '@layer': { [componentsLayer]: { width: 'min(860px,62vw)' } } });

/** 左侧拖把手（旧 `.sheet .rz`·`common/sheetResize.ts` 挂）。 */
export const rz = style({
    '@layer': {
        [componentsLayer]: {
            position: 'absolute',
            left: '-4px',
            top: 0,
            bottom: 0,
            width: '8px',
            cursor: 'col-resize',
        },
    },
});

/** 头排（旧 `.sheet .sh`）。 */
export const sh = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--s2)',
            padding: 'var(--s3) var(--s4)',
            borderBottom: '1px solid var(--line)',
            background: 'var(--layer2)',
            flexWrap: 'wrap',
        },
    },
});

/** 头排标题（旧 `.sheet .sh .dt`）。 */
export const dt = style({
    '@layer': { [componentsLayer]: { fontSize: 'var(--fs4)', color: 'var(--ink)', fontWeight: '600' } },
});

/** 头排路径（旧 `.sheet .sh .dp`）。 */
export const dp = style({
    '@layer': { [componentsLayer]: { fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--ink3)' } },
});

/** 可滚中段（旧 `.sheet .sb`）。 */
export const sb = style({
    '@layer': {
        [componentsLayer]: { flex: '1', minHeight: 0, overflow: 'auto', display: 'flex', flexDirection: 'column' },
    },
});

/** 底排（旧 `.sheet .sf`：`shell-sheet` 那一份还带小字与墨色·别漏）。 */
export const sf = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            gap: 'var(--s2)',
            alignItems: 'center',
            padding: 'var(--s3) var(--s4)',
            borderTop: '1px solid var(--line)',
            background: 'var(--layer2)',
            flexWrap: 'wrap',
            fontSize: 'var(--fs1)',
            color: 'var(--ink3)',
        },
    },
});
