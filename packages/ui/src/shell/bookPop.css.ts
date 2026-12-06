/** 顶栏那枚书胶囊与它点开的书库菜单（`components` 层）——M5-4 共用件第二刀。
 *
 *  ## 迁的是什么
 *  这一族原来散在**三份过渡件**里，互相覆盖：
 *   - `legacy-book-switcher.css.ts`（旧改版层 `layer.css` 的「书切换器／书库行」段）：胶囊本体、
 *     书图标、箭头、浮层壳、书库行、状态圆点、标记徽标；
 *   - `base.css.ts`：行尾那枚删书钮与它的三态（悬停让位、二次确认摊开、读数与标记收起）——这枚是新平台
 *     加的，旧基线那一屏没有；
 *   - `legacy-skel-fine-print.css.ts`：把书图标字号从 11px 压回 12px。
 *  这里按**实际生效值**合成一份（`.bkic` 的 `font-size` 取 12px，不是文件里先写的那个 11px）。
 *
 *  ## 什么没换
 *  - `#bkpop`／`#bkbtn` 这些 id：JS 按 id 定位浮层与胶囊（不换）。
 *  - `on`／`fresh`／`armed`／`cur`／`new`／`bkrow-del`：状态与能力标记，全平台同一口径（v3 §3.11），
 *    留在字面量里——所以本件里的选择器写成「符号＋状态标记」的复合形式。
 *  - 行内的 `b`／`span`：菜单行由 `bookPop.ts` 产出，元素选择器跟着符号走（`${row} b`）。
 *
 *  限制：取值仍写 `var(--x)`（`--on`／`--line-todo`／`--focus-ring`／`--wash` 这些令牌由过渡件声明，
 *  换成 `tokens.*` 符号是 M5-5 的事，不跟换类名混在一批）。
 *
 *  ⚠ 这一件的跳元素规则一律**直接调 `globalStyle`**：实测把它包进本地 helper（`at(...)`）后，
 *  本件里 16 条间接调用**一条都没进产物**（同件的 `style()` 正常出码），浮层与菜单行当场失去样式
 *  （顶栏胶囊点开的菜单跑到左下角）。过渡件里 `atLegacy` 那种包装能出码，但屏件里不行——
 *  不追机理，只记口径：屏件里的 `globalStyle` 不转手。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 胶囊本体（`.bkbtn`）留在 `styles/legacy-book-btn.css.ts`：它的类名写在 HTML 骨架里（
 *  `骨架声明件 `packages/ui/src/shell/scaffold.ts`（出码生成 HTML·M6-1）` 的 `class="bkbtn"`），哈希名写不进去·属外壳那一刀。 */

/** 胶囊里的书图标（旧 `.bkic`·字号取覆盖后的 12px）。 */
export const icon = style({
    '@layer': {
        [componentsLayer]: {
            flex: 'none',
            width: '20px',
            height: '20px',
            borderRadius: '6px',
            display: 'grid',
            placeItems: 'center',
            background: 'linear-gradient(150deg,var(--accent),var(--info))',
            color: 'var(--on)',
            fontSize: '12px',
            fontWeight: '600',
            lineHeight: '1',
            textShadow: '0 1px 1px rgba(0,0,0,.12)',
        },
    },
});

/** 胶囊里的下拉箭头（旧 `.bkar`）。 */
export const arrow = style({
    '@layer': {
        [componentsLayer]: {
            flex: 'none',
            width: '13px',
            height: '13px',
            color: 'var(--ink3)',
            fill: 'none',
            stroke: 'currentColor',
            strokeWidth: '1.6',
            strokeLinecap: 'round',
            strokeLinejoin: 'round',
            transition: 'color .2s,transform .2s',
        },
    },
});

/** 菜单浮层（旧 `.bkpop-h`＝分组小标题）。浮层壳是 `#bkpop`（id 不换）。 */
export const popHead = style({
    '@layer': {
        [componentsLayer]: { fontSize: '10px', letterSpacing: '.14em', color: 'var(--ink3)', padding: '6px 8px 4px' },
    },
});

/** 书库里一行（旧 `.bkrow`）：按钮就是行，颜色随书的状态走。 */
export const row = style({
    '@layer': {
        [componentsLayer]: {
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            width: '100%',
            padding: '8px 10px',
            border: '0',
            borderRadius: '6px',
            background: 'none',
            font: 'inherit',
            fontSize: '13px',
            color: 'var(--ink2)',
            cursor: 'pointer',
            textAlign: 'left',
            transition: 'background .18s',
        },
    },
    selectors: {
        '&:hover': { background: 'var(--wash)' },
        '&:focus-visible': { outline: '1px solid var(--focus-ring)', outlineOffset: '1px' },
    },
});

/** 行首的状态圆点（旧 `.bkdot`）。 */
export const dot = style({
    '@layer': {
        [componentsLayer]: {
            flex: 'none',
            width: '7px',
            height: '7px',
            borderRadius: '50%',
            background: 'var(--line2)',
            transition: 'background .18s,box-shadow .18s',
        },
    },
});

/** 行尾的「在写／新」标记（旧 `.bkflag`）。 */
export const flag = style({
    '@layer': {
        [componentsLayer]: {
            flex: 'none',
            fontStyle: 'normal',
            fontSize: '9.5px',
            lineHeight: '1.6',
            padding: '1px 6px',
            borderRadius: '999px',
            letterSpacing: '.04em',
            whiteSpace: 'nowrap',
        },
    },
    selectors: {
        '&.cur': { background: 'var(--accent)', color: '#fff' },
        '&.new': { background: 'var(--warn)', color: '#fff' },
    },
});

/** 行尾那枚删书钮（旧 `.bkdel`·新平台加的，旧基线那一屏没有）：默认不显形、绝对定位不占行内排布——
 *  `.bkrow` 本身带 `position:relative`，所以这一枚挂在哪都不动原来的排布。 */
export const del = style({
    '@layer': {
        [componentsLayer]: {
            position: 'absolute',
            right: '8px',
            top: '50%',
            transform: 'translateY(-50%)',
            display: 'grid',
            placeItems: 'center',
            width: '22px',
            height: '22px',
            padding: '0',
            border: '1px solid var(--line2)',
            borderRadius: 'var(--r1)',
            background: 'var(--on)',
            color: 'var(--ink3)',
            font: 'inherit',
            fontSize: 'var(--fs1)',
            lineHeight: '1',
            cursor: 'pointer',
            opacity: '0',
            pointerEvents: 'none',
            transition: 'opacity 0.18s, color 0.18s, border-color 0.18s, background 0.18s',
        },
    },
    selectors: {
        '&:hover': { color: 'var(--error)', borderColor: 'var(--line-todo)', background: 'var(--tint-todo)' },
        // 已点过第一下：钮摊开成「确认删?」。
        '&.armed': {
            width: 'auto',
            padding: '0 8px',
            color: 'var(--error)',
            borderColor: 'var(--line-todo)',
            background: 'var(--tint-todo)',
        },
    },
});

/** 书库底部「新建作品」那一行（旧 `.bknewgo`）：渐变描边 + 圆形加号 + 右箭头，悬停抬一下
 *  （书库这一块唯一的「往里走」动作）。 */
export const newGo = style({
    '@layer': {
        [componentsLayer]: {
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            gap: '9px',
            width: '100%',
            marginTop: '6px',
            padding: '9px 10px',
            border: '0',
            borderRadius: '8px',
            background: 'linear-gradient(100deg,rgba(122,79,128,.10),rgba(63,98,133,.13))',
            color: 'var(--ink2)',
            font: 'inherit',
            fontFamily: 'var(--sans)',
            fontSize: '12px',
            cursor: 'pointer',
            textAlign: 'left',
            transition: 'transform .18s,box-shadow .18s,background .18s',
        },
    },
    selectors: {
        // 渐变描边靠一层 padding 的遮罩画出来（边框不能渐变·旧平台那一套照搬）。
        '&::before': {
            content: "''",
            position: 'absolute',
            inset: '0',
            borderRadius: 'inherit',
            padding: '1px',
            pointerEvents: 'none',
            background: 'linear-gradient(100deg,var(--accent),var(--info))',
            opacity: '.68',
            transition: 'opacity .18s',
            WebkitMask: 'linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0)',
            WebkitMaskComposite: 'xor',
            mask: 'linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0)',
            maskComposite: 'exclude',
        },
        '&:hover': {
            transform: 'translateY(-1px)',
            boxShadow: '0 7px 20px rgba(122,79,128,.18)',
            background: 'linear-gradient(100deg,rgba(122,79,128,.17),rgba(63,98,133,.20))',
        },
        '&:hover::before': { opacity: '1' },
        '&:active': { transform: 'translateY(0)' },
    },
});

/** 那一行的文字段（旧 `.bknewtx`：主标题一行＋副说明一行）。 */
export const newText = style({
    '@layer': {
        [componentsLayer]: {
            flex: '1',
            minWidth: '0',
            display: 'flex',
            flexDirection: 'column',
            gap: '2px',
            textAlign: 'left',
        },
    },
});

/** 那一行右端的箭头（旧 `.bknewar`）。 */
export const newArrow = style({
    '@layer': {
        [componentsLayer]: {
            flex: 'none',
            color: 'var(--ink3)',
            fontSize: '13px',
            lineHeight: '1',
            transition: 'transform .18s,color .18s',
        },
    },
});

// ── 跨元素与带状态的耦合（`style()` 的 `selectors` 不收 `& .x` 这类写法·走 globalStyle＋符号插值）──

globalStyle(`.bkbtn:hover .${arrow}`, {
    '@layer': { [componentsLayer]: { color: 'var(--ink2)', transform: 'translateY(1px)' } },
});

globalStyle('#bkpop', {
    '@layer': {
        [componentsLayer]: {
            position: 'fixed',
            zIndex: '90',
            width: '302px',
            background: 'var(--on)',
            border: '1px solid var(--line2)',
            borderRadius: '6px',
            boxShadow: '0 14px 40px rgba(42,37,31,.30)',
            padding: '6px',
            fontFamily: 'var(--sans)',
        },
    },
});

globalStyle(`${row}.on`, {
    '@layer': { [componentsLayer]: { background: 'var(--accent-soft)', color: 'var(--ink)' } },
});
globalStyle(`${row}.on .${dot}`, {
    '@layer': { [componentsLayer]: { background: 'var(--accent)', boxShadow: '0 0 0 3px var(--accent-soft)' } },
});
globalStyle(`${row}.fresh .${dot}`, { '@layer': { [componentsLayer]: { background: 'var(--warn)' } } });

globalStyle(`${row} b`, {
    '@layer': {
        [componentsLayer]: {
            flex: '1',
            minWidth: '0',
            fontWeight: '600',
            color: 'var(--ink)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            textAlign: 'left',
        },
    },
});
globalStyle(`${row} span`, {
    '@layer': {
        [componentsLayer]: { fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--ink3)', whiteSpace: 'nowrap' },
    },
});

// 只有带删钮的那几行（`.bkrow-del`）会动：悬停或键盘聚焦到那一行时行尾让出 38px、🗑 才现身。
globalStyle(`${row}.bkrow-del:hover,${row}.bkrow-del:focus-within`, {
    '@layer': { [componentsLayer]: { paddingRight: '38px' } },
});
globalStyle(`${row}.bkrow-del:hover .${del},${row}.bkrow-del:focus-within .${del}`, {
    '@layer': { [componentsLayer]: { opacity: '1', pointerEvents: 'auto' } },
});
// 悬停时行内的章数读数收起：名字不被挤成「切书…」，🗑 落在它腾出来的那一块上（标记留在原位）。
globalStyle(`${row}.bkrow-del:hover span,${row}.bkrow-del:focus-within span`, {
    '@layer': { [componentsLayer]: { display: 'none' } },
});

// 二次确认的当口：行尾让出更宽的一块、「在写／新」标记也收起，免得被摊开的钮压在底下
// （落盘与否看得清比读数在不在重要）。
globalStyle(`${row}.armed`, { '@layer': { [componentsLayer]: { paddingRight: '104px' } } });
globalStyle(`${row}.armed .${flag}`, { '@layer': { [componentsLayer]: { display: 'none' } } });

// 新建作品那一行的内件：圆形加号、主副两行、右箭头。
globalStyle(`${newGo} i`, {
    '@layer': {
        [componentsLayer]: {
            flex: 'none',
            width: '20px',
            height: '20px',
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            background: 'linear-gradient(140deg,var(--accent),var(--info))',
            color: '#fff',
            fontStyle: 'normal',
            fontSize: '13px',
            lineHeight: '1',
            boxShadow: '0 2px 7px rgba(122,79,128,.32)',
        },
    },
});
globalStyle(`${newText} b`, {
    '@layer': {
        [componentsLayer]: { fontWeight: '600', color: 'var(--ink)', fontSize: '12.5px', letterSpacing: '.02em' },
    },
});
globalStyle(`${newText} em`, {
    '@layer': {
        [componentsLayer]: {
            fontStyle: 'normal',
            fontSize: '9.5px',
            color: 'var(--ink3)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
        },
    },
});
globalStyle(`${newGo}:hover .${newArrow}`, {
    '@layer': { [componentsLayer]: { transform: 'translateX(3px)', color: 'var(--accent)' } },
});
