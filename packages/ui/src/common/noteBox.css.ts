/** 划选批注框（`components` 层）——M5-4 换符号：旧 `.notebox` 与 `nb-*` 子族闭环（11 条·散在 3 份过渡件）。
 *
 *  ## 按生效值合成一份
 *  本体 9 条在 `shell-notebox.css.ts`；`ink-rail.css.ts` 在后把浮层改成「纸上浮纸」（`--layer` 底、
 *  `--line2` 框、圆角 3px、`--shade` 阴影）——同特异性、在后的赢；`ink-paper.css.ts` 再给 `.nb-quote`
 *  衬线字体。本件写的是叠完的结果（圆角 3px 不是 10px、底色 `--layer` 不是 `--layer2`），
 *  不是把三份原样搬进来（口径见 `docs/ui-rebuild-m5-plan.md` §2 与 `AGENTS.md` 的层序那条）。
 *
 *  ## 跨件那两条怎么拆
 *  `ink-rail` 那条是 `.det,.sheet,.notebox` 三个共用：`.det` 写在 `index.html` 的静态骨架里换不成符号·
 *  `.sheet` 本轮不换，所以那一条留在旧层继续给这两个成员用，只对 `.notebox` 在屏件里重写同一组声明。
 *  `ink-paper` 那条是 `h1,h2,h3,.bi-ti,.bi-syn,.bi-say,.nb-quote`：同理只把 `.nb-quote` 拆出来写在这里。
 *
 *  ## 产出者
 *  只有 `common/selectionNotePop.ts`（`build()` 里建这一张框）。它用命名空间导入·避免与局部变量同名。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 框本体（旧 `.notebox`：`shell-notebox` 的排版 ＋ `ink-rail` 压过的纸墨浮层）。 */
export const box = style({
    '@layer': {
        [componentsLayer]: {
            position: 'fixed',
            zIndex: '53',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            width: 'min(420px,86vw)',
            padding: '14px 14px 12px',
            // 来自 `ink-rail`（在层内排在后·赢）：纸上浮纸那一档。
            background: 'var(--layer)',
            border: '1px solid var(--line2)',
            borderRadius: '3px',
            boxShadow: '0 18px 50px var(--shade)',
        },
    },
});

/** 「引文」那一行标签（旧 `.notebox .nb-tag`）。 */
export const tag = style({
    '@layer': {
        [componentsLayer]: { fontSize: '10px', letterSpacing: '.16em', color: 'var(--ink3)' },
    },
});

/** 引文原文（旧 `.notebox .nb-quote`：字体来自 `ink-paper` 的衬线那一组）。 */
export const quote = style({
    '@layer': {
        [componentsLayer]: {
            fontFamily: 'var(--serif)',
            margin: '0',
            padding: '7px 10px',
            borderLeft: '2px solid var(--accent)',
            background: 'var(--layer3)',
            borderRadius: '0 6px 6px 6px',
            color: 'var(--ink)',
            fontSize: 'var(--fs2)',
            lineHeight: '1.65',
            maxHeight: '6.2em',
            overflow: 'auto',
        },
    },
});

/** 绑定会话那一行（旧 `.notebox .nb-bind`）。 */
export const bind = style({
    '@layer': { [componentsLayer]: { display: 'flex', alignItems: 'center', gap: '8px' } },
});

/** 批注正文输入（旧 `.notebox textarea.inl` 及 `:focus`）：输入框自己用跨屏共用类 `.inl`·本轮不换·
 *  这里只靠 `box` 前缀限定。 */
globalStyle(`${box} textarea.inl`, {
    '@layer': {
        [componentsLayer]: {
            margin: '0',
            padding: '9px 10px',
            minHeight: '74px',
            borderColor: 'var(--line2)',
            borderRadius: '6px',
            background: 'var(--layer3)',
        },
    },
});
globalStyle(`${box} textarea.inl:focus`, {
    '@layer': { [componentsLayer]: { borderColor: 'var(--accent)', outline: 'none' } },
});

/** 底部动作排与键位提示（旧 `.notebox .nb-foot`／`.nb-keys`）。 */
export const foot = style({
    '@layer': { [componentsLayer]: { display: 'flex', alignItems: 'center', gap: '8px' } },
});
export const keys = style({
    '@layer': {
        [componentsLayer]: { marginRight: 'auto', fontSize: '10px', color: 'var(--ink3)', letterSpacing: '.02em' },
    },
});
