/** 偏好屏的卡片墙（`components` 层）——M5-4 换符号的第三屏。
 *
 *  ## 这一件去掉了什么
 *  前身是 `styles/prefs.css.ts`（M5 从旧 `prefs.css` 逐字节搬进来的那份），它挂在 `legacy-unmigrated` 层里，
 *  每条选择器都带 `body[data-win='prefs']` 前缀——那是为了压过两样东西：
 *   1. `legacy-2` 里 `.pch{max-width:860px;margin:18px auto 0;…}`（「待形成面」的容器）与本屏卡头**撞名**；
 *   2. `legacy-2` 那一族 `body:not([data-win="desk"]):not([data-win="read"]) .panel{…}` 把 `.panel` 的
 *      框线、圆角、底色、内边距一并抹掉（那几屏要「无框纸面」），而这一屏要「一节一张卡」。
 *  换符号之后 1 自动消失（卡头类名哈希化，不再与 `.pch` 同名）；2 靠层序解决——本件在 `components` 层，
 *  按 CSS 规则压过任何具名层里的 `legacy-unmigrated`，所以前缀全部去掉，选择器回到「一个符号一件事」。
 *
 *  ## 什么没换
 *  - `.cols`／`.panel`：壳与多屏共用的布局类（`shell-base` 那族在管它们），留在字面量里。
 *  - `.chip`／`.act`：全平台共用的徽标与动作类。
 *  - 偏好**抽屉**那一族（`.prefs`／`.pfld`／`.pftext`／`.kv`）：规则在 `shell-prefs.css.ts`（旧外壳段），
 *    属 M5-4「外壳那一刀」，这一屏不动它——所以本件里没有 `.prefs`。
 *
 *  限制：取值仍写 `var(--x)`（跟过渡件同一套令牌），换令牌不在这一批。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 卡片墙容器（旧 `.cols.prefs`）：列宽有下限，不跟着窗口无限拉长。
 *  `min-width:0` 不能省：这一屏是「主区＋右侧 AI 对话」两栏，卡片墙作为主区里那一个盒子
 *  必须能收缩到比内容窄，否则它把右栏挤成一条竖字。 */
export const wall = style({
    '@layer': {
        [componentsLayer]: {
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: '14px',
            minWidth: '0',
            maxWidth: '1240px',
            padding: '12px 16px 28px',
            alignContent: 'start',
            alignItems: 'stretch',
            justifyItems: 'stretch',
            overflow: 'auto',
        },
    },
    '@media': {
        // 窄屏退成单列：左缘与「＋ 新节」那枚钮对齐（同一屏只一条竖线）。
        '(max-width: 720px)': {
            gridTemplateColumns: 'minmax(0, 1fr)',
            padding: '8px 12px 22px',
        },
    },
});

/** 一张卡（旧 `.panel.pcard`）：三段竖着排，卡身吃掉剩余高度（同一行里几张卡等高，不写死 196px）。 */
export const card = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexDirection: 'column',
            height: 'auto',
            minHeight: '132px',
            padding: '0',
            border: '1px solid var(--line)',
            borderRadius: 'var(--r3)',
            background: 'var(--layer)',
            overflow: 'hidden',
            transition: 'border-color 0.12s ease, background 0.12s ease',
        },
    },
    selectors: {
        '&:hover': { borderColor: 'var(--line2)', background: 'var(--layer2)' },
        '&:focus-visible': { outline: '2px solid var(--focus-ring)', outlineOffset: '2px' },
        // 只有一节时不必铺满整行：一张卡限宽左对齐（跟按钮同一条左缘），读起来才像「一节一件事」。
        '&:only-child': { gridColumn: '1 / -1', justifySelf: 'start', width: '100%', maxWidth: '780px' },
    },
});

/** 卡头／序号徽标／卡身／预览行／末尾读数／卡脚：这些段自己没有独立声明（样式都在下面按「墙 内 卡 内 段」写），
 *  导出符号只为面板挂类名用——换符号后 DOM 上是哈希名，再也不与「待形成面」的 `.pch` 撞名。 */
export const cardHead = style({});
export const cardNum = style({});
export const cardBody = style({});
export const cardRow = style({});
export const cardMore = style({});
export const cardFoot = style({});

/* ── 抽屉里那一块的两种正文（旧 `.prefs .pfld`／`.prefs .pftext` 及其中 `b`／`i`·共 4 条）──
 *  旧侧四条全在 `styles/shell-prefs.css.ts` 一份里、挂在 `.prefs` 下·没有别的层压它们·原样搬。
 *  产出者：`prefs/prefsSheet.ts`（表格单元与列表行）与 `prefs/prefsWrites.ts`（就地加一条那一行）。
 *  `.prefs` 本体按口径本轮不换（跳屏共用类·在字面量账的 sharedWidget 里）·所以屏件里用
 *  「字面量父类＋符号」的写法接着写。 */

/** 表格块里的一个字段（旧 `.prefs .pfld`：标签＋值）。 */
export const field = style({
    '@layer': { [componentsLayer]: { margin: '3px 0', lineHeight: '1.55' } },
});
globalStyle(`.prefs .${field} i`, {
    '@layer': {
        [componentsLayer]: { fontStyle: 'normal', color: 'var(--ink3)', fontSize: 'var(--fs1)', marginRight: '6px' },
    },
});

/** 列表块里的一条（旧 `.prefs .pftext`）。 */
export const itemLine = style({
    '@layer': {
        [componentsLayer]: {
            padding: '4px 0',
            borderBottom: '1px dashed var(--line)',
            fontSize: 'var(--fs2)',
            color: 'var(--ink2)',
            whiteSpace: 'pre-wrap',
        },
    },
});
globalStyle(`.prefs .${itemLine} b`, {
    '@layer': { [componentsLayer]: { display: 'inline', fontWeight: '600', color: 'var(--ink)' } },
});

// ── 卡内各段：带后代的耦合走 `globalStyle`＋符号插值（`style()` 的 `selectors` 不收 `& .x` 这类写法）。
// 卡头：序号徽标＋节名＋条数。
globalStyle(`${wall} .${card} .${cardHead}`, {
    '@layer': {
        [componentsLayer]: {
            maxWidth: 'none',
            margin: '0',
            padding: '13px 18px 11px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            borderBottom: '1px solid var(--line)',
        },
    },
});

/** 节名：这一屏的主字，走墨笔衬线，比正文重一档。 */
globalStyle(`${wall} .${card} .${cardHead} > b`, {
    '@layer': {
        [componentsLayer]: {
            flex: '1 1 auto',
            minWidth: '0',
            fontFamily: 'var(--serif)',
            fontSize: 'var(--fs3)',
            fontWeight: '600',
            lineHeight: '1.5',
            color: 'var(--ink)',
            letterSpacing: '0.03em',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
        },
    },
});

/** 条数：退成小字读数，贴着节名右端，不与节名抢。 */
globalStyle(`${wall} .${card} .${cardHead} .chip`, {
    '@layer': {
        [componentsLayer]: {
            flex: '0 0 auto',
            border: '0',
            background: 'none',
            padding: '0',
            fontSize: 'var(--fs1)',
            color: 'var(--ink3)',
            letterSpacing: '0.02em',
            whiteSpace: 'nowrap',
        },
    },
});

/** 序号徽标：一节一个，正好是卡头的落点。 */
globalStyle(`${wall} .${card} .${cardNum}`, {
    '@layer': {
        [componentsLayer]: {
            flex: '0 0 auto',
            minWidth: '24px',
            height: '24px',
            padding: '0 6px',
            border: '0',
            borderRadius: 'var(--r2)',
            background: 'var(--layer3)',
            color: 'var(--accent)',
            display: 'grid',
            placeItems: 'center',
            fontFamily: 'var(--sans)',
            fontSize: 'var(--fs1)',
            fontWeight: '600',
            letterSpacing: '0.04em',
        },
    },
});

/** 卡身：前几行预览。文字块也进预览（一段就是一两行字），表格取整行，列表取条目。 */
globalStyle(`${wall} .${card} .${cardBody}`, {
    '@layer': {
        [componentsLayer]: {
            flex: '1 1 auto',
            padding: '12px 18px 10px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            minHeight: '0',
            overflow: 'hidden',
        },
    },
});

/** 预览里一行。 */
globalStyle(`${wall} .${card} .${cardRow}`, {
    '@layer': {
        [componentsLayer]: {
            /* 卡身是竖排 flex 容器：每行得自己站住，不能被挤成 0 高（否则窄卡里正文整段消失、只剩「共 N 条」）。 */
            flex: '0 0 auto',
            fontFamily: 'var(--serif)',
            fontSize: 'var(--fs2)',
            lineHeight: '1.75',
            color: 'var(--ink2)',
            padding: '0',
            whiteSpace: 'normal',
            textOverflow: 'clip',
            overflow: 'hidden',
            /* 两行封顶：按行高算高度，不用 `-webkit-line-clamp`（`display:-webkit-box` 那一套在窄卡里会把行框压掉，卡身就空成一片）。 */
            maxHeight: 'calc(1.75em * 2)',
            overflowWrap: 'anywhere',
        },
    },
});

/** 预览末尾那一行「… 共 N 条」：不占正文的位置，压成一行小字。 */
globalStyle(`${wall} .${card} .${cardMore}`, {
    '@layer': {
        [componentsLayer]: { padding: '0', fontSize: 'var(--fs1)', color: 'var(--ink3)', letterSpacing: '0.02em' },
    },
});

/** 卡脚：「点开看全文 ›」，一条淡墨痕上面；悬停时整张卡亮起来它就够了。 */
globalStyle(`${wall} .${card} .${cardFoot}`, {
    '@layer': {
        [componentsLayer]: {
            padding: '9px 18px 10px',
            borderTop: '1px solid var(--line)',
            fontSize: 'var(--fs1)',
            color: 'var(--ink3)',
            letterSpacing: '0.02em',
        },
    },
});
globalStyle(`${wall} .${card}:hover .${cardFoot}`, { '@layer': { [componentsLayer]: { color: 'var(--ink2)' } } });
