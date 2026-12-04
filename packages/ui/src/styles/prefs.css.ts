/** M5 从 `styles/prefs.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·对账见搬迁判据）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-old` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/* 偏好屏的卡片墙（`#w-prefs` 里的 `.cols.prefs`）。
   这一件只给「偏好卡」这一族：卡头／卡身／卡脚三段，卡身按内容长，不再写死高度。

   两处必须压过既有件：
   1) 卡片头用的类名 `.pch` 与「待形成面」那一屏的容器
      （`legacy-2.css:394` 的 `.pch{max-width:860px;margin:18px auto 0;padding:0 18px 28px}`）撞名。
      类选择器的特异性只在**同一属性**上比，而 `max-width`／`margin` 在卡片这一侧没有对手，
      于是它们原样落到了卡片头上——卡头被压成居中一条窄带、卡身仍是整行宽，右边空出一大片。
   2) `legacy-2.css` 那一族 `body:not([data-win="desk"]):not([data-win="read"]) .panel{...}`
      把 `.panel` 的框线、圆角、底色、内边距一并抹掉（那一屏的取向是「无框纸面」）。
      这一屏要的是「一节一张卡」，所以下面所有选择器都带 `body[data-win="prefs"]` 前缀把特异性拿到同一档、
      并靠拼接顺序（这一件在 `ui.css` 最后）压过去。 */
/* 一、卡片墙：左缘与「＋ 新节」那枚钮对齐（同一屏只一条竖线），列宽有下限，不跟着窗口无限拉长。
   `min-width:0` 不能省：这一屏是「主区＋右侧 AI 对话」两栏，卡片墙作为主区里那一个盒子
   必须能收缩到比内容窄，否则它把右栏挤成一条竖字。 */
globalStyle("body[data-win='prefs'] .cols.prefs", {
    '@layer': {
        [legacyOld]: {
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
});

/* 只有一节时不必铺满整行：一张卡限宽左对齐（跟按钮同一条左缘），读起来才像「一节一件事」。 */
globalStyle("body[data-win='prefs'] .cols.prefs > .panel.pcard:only-child", {
    '@layer': {
        [legacyOld]: {
            gridColumn: '1 / -1',
            justifySelf: 'start',
            width: '100%',
            maxWidth: '780px',
        },
    },
});

/* 二、一张卡：三段竖着排，卡身吃掉剩余高度（同一行里几张卡等高，不用写死 196px）。 */
globalStyle("body[data-win='prefs'] .cols.prefs > .panel.pcard", {
    '@layer': {
        [legacyOld]: {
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
});

globalStyle("body[data-win='prefs'] .cols.prefs > .panel.pcard:hover", {
    '@layer': {
        [legacyOld]: {
            borderColor: 'var(--line2)',
            background: 'var(--layer2)',
        },
    },
});

globalStyle("body[data-win='prefs'] .cols.prefs > .panel.pcard:focus-visible", {
    '@layer': {
        [legacyOld]: {
            outline: '2px solid var(--focus-ring)',
            outlineOffset: '2px',
        },
    },
});

/* 三、卡头：序号徽标＋节名＋条数。把撞名的三条截掉（见件首第 1 条）。 */
globalStyle("body[data-win='prefs'] .cols.prefs .pcard .pch", {
    '@layer': {
        [legacyOld]: {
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

/* 序号徽标：一节一个，正好是卡头的落点。 */
globalStyle("body[data-win='prefs'] .cols.prefs .pcard .pfnum", {
    '@layer': {
        [legacyOld]: {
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

/* 节名：这一屏的主字，走墨笔衬线，比正文重一档。 */
globalStyle("body[data-win='prefs'] .cols.prefs .pcard .pch > b", {
    '@layer': {
        [legacyOld]: {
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

/* 条数：退成小字读数，贴着节名右端，不与节名抢。 */
globalStyle("body[data-win='prefs'] .cols.prefs .pcard .pch .chip", {
    '@layer': {
        [legacyOld]: {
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

/* 四、卡身：前几行预览。文字块也进预览（一段就是一两行字），表格取整行，列表取条目。 */
globalStyle("body[data-win='prefs'] .cols.prefs .pcard .pcb", {
    '@layer': {
        [legacyOld]: {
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

globalStyle("body[data-win='prefs'] .cols.prefs .pcard .pfrow", {
    '@layer': {
        [legacyOld]: {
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
            /* 两行封顶：按行高算高度，不用 `-webkit-line-clamp`（`display:-webkit-box` 那一套 在窄卡里会把行框压掉，卡身就空成一片）。 */
            maxHeight: 'calc(1.75em * 2)',
            overflowWrap: 'anywhere',
        },
    },
});

/* 预览末尾那一行「… 共 N 条」：不占正文的位置，压成一行小字。 */
globalStyle("body[data-win='prefs'] .cols.prefs .pcard .pfmore", {
    '@layer': {
        [legacyOld]: {
            padding: '0',
            fontSize: 'var(--fs1)',
            color: 'var(--ink3)',
            letterSpacing: '0.02em',
        },
    },
});

/* 五、卡脚：「点开看全文 ›」，一条淡墨痕上面；悬停时整张卡亮起来它就够了。 */
globalStyle("body[data-win='prefs'] .cols.prefs .pcard .pcf", {
    '@layer': {
        [legacyOld]: {
            padding: '9px 18px 10px',
            borderTop: '1px solid var(--line)',
            fontSize: 'var(--fs1)',
            color: 'var(--ink3)',
            letterSpacing: '0.02em',
        },
    },
});

globalStyle("body[data-win='prefs'] .cols.prefs .pcard:hover .pcf", {
    '@layer': {
        [legacyOld]: {
            color: 'var(--ink2)',
        },
    },
});

globalStyle("body[data-win='prefs'] .cols.prefs", {
    '@layer': {
        [legacyOld]: {
            '@media': {
                '(max-width: 720px)': {
                    gridTemplateColumns: 'minmax(0, 1fr)',
                    padding: '8px 12px 22px',
                },
            },
        },
    },
});
