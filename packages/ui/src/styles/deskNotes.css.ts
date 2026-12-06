/** 正文面「本章待处理批注」浮窗（`desk/deskNoteSheet.ts`）的样式。
 *  为什么单独一件：`desk.css` 已 234 行、`notesScreen.css` 是批注屏的屏级排版，这一窗是台面正文面的东西，
 *  按 §十七 1（按功能域分件）另立一件。
 *  限制：行卡（`.note-row`／`.note-head`／`.note-acts`／`.note-edit`／`.note-rf`）一律吃 `review.css` 现成规则，
 *  这里不重写一个字节——窗里那些行与批注屏上的行必须长得一样；
 *  颜色与字号只吃 `tokens.css` 里已声明过的令牌；壳的观感照同族浮层（`.ar-qpop`／`.nsel-pop`／`.ar-setpop`）。
 *
 *  M5 从 `styles/deskNotes.css` 机械搬进 TS（由 `tmp/m5/css2ts.mts` 生成·对账见 `tmp/m5/diff-ui.mts`）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-unmigrated` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyUnmigrated } from '@ui/design-system/layers.css';

/* 窗壳：挂在 `document.body` 上、摆在钮下方（`deskNoteSheet.place()` 算位置并夹视口）。 */
globalStyle('.pn-sheet', {
    '@layer': {
        [legacyUnmigrated]: {
            position: 'fixed',
            zIndex: '95',
            width: 'min(560px, calc(100vw - 24px))',
            maxHeight: 'min(70vh, 560px)',
            display: 'flex',
            flexDirection: 'column',
            padding: '10px 12px 12px',
            border: '1px solid var(--line2)',
            borderRadius: 'var(--r3)',
            background: 'var(--layer)',
            boxShadow: '0 14px 40px var(--shade)',
            fontSize: '13px',
            color: 'var(--ink2)',
        },
    },
});

globalStyle('.pn-sheet[hidden]', {
    '@layer': {
        [legacyUnmigrated]: {
            display: 'none',
        },
    },
});

globalStyle('.pn-sheet-h', {
    '@layer': {
        [legacyUnmigrated]: {
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            paddingBottom: '8px',
            borderBottom: '1px solid var(--line)',
        },
    },
});

globalStyle('.pn-sheet-h b', {
    '@layer': {
        [legacyUnmigrated]: {
            fontSize: 'var(--fs2)',
            fontWeight: '600',
            color: 'var(--ink)',
            letterSpacing: '0.02em',
        },
    },
});

globalStyle('.pn-sheet-c', {
    '@layer': {
        [legacyUnmigrated]: {
            marginLeft: 'auto',
            fontSize: 'var(--fs1)',
            color: 'var(--ink3)',
            whiteSpace: 'nowrap',
        },
    },
});

globalStyle('.pn-sheet-x', {
    '@layer': {
        [legacyUnmigrated]: {
            flex: 'none',
            border: '1px solid var(--line)',
            borderRadius: '999px',
            background: 'transparent',
            color: 'var(--ink3)',
            width: '22px',
            height: '22px',
            lineHeight: '1',
            fontSize: 'var(--fs1)',
            cursor: 'pointer',
        },
    },
});

globalStyle('.pn-sheet-x:hover', {
    '@layer': {
        [legacyUnmigrated]: {
            color: 'var(--seal)',
            borderColor: 'var(--seal-line)',
            background: 'var(--seal-soft)',
        },
    },
});

/* 里面那一串行卡自己滚（窗不跟着长高·不然正文面被顶出屏）。
   全局那条 `*{scrollbar-width:none}`（`legacy-1.css:22`）在 Chrome 158 会把 webkit 三条整族拤掉（§8 第 65 条）：
   这一窗要看得见的滞条，先摸回来再摆样式（写法与右栏会话那一串、引用芯片区同档）。 */
globalStyle('.pn-sheet-b', {
    '@layer': {
        [legacyUnmigrated]: {
            overflowY: 'auto',
            padding: '10px 6px 0 0',
            scrollbarWidth: 'auto',
            scrollbarGutter: 'stable',
        },
    },
});

globalStyle('.pn-sheet-e', {
    '@layer': {
        [legacyUnmigrated]: {
            padding: '14px 4px',
            color: 'var(--ink3)',
            fontSize: 'var(--fs2)',
        },
    },
});

globalStyle('.pn-sheet-b::-webkit-scrollbar', {
    '@layer': {
        [legacyUnmigrated]: {
            width: '6px',
            display: 'block',
        },
    },
});

globalStyle('.pn-sheet-b::-webkit-scrollbar-track', {
    '@layer': {
        [legacyUnmigrated]: {
            background: 'transparent',
        },
    },
});

globalStyle('.pn-sheet-b::-webkit-scrollbar-thumb', {
    '@layer': {
        [legacyUnmigrated]: {
            background: 'var(--line2)',
            borderRadius: '99px',
        },
    },
});

globalStyle('.pn-sheet-b::-webkit-scrollbar-thumb:hover', {
    '@layer': {
        [legacyUnmigrated]: {
            background: 'var(--ink3)',
        },
    },
});

/* 窗窄（560px），行卡里那排钮比批注屏多一档留白：只调换行与字号，不重定义钮本身。 */
/* 窗窄那一版的三条覆盖（旧 `.pn-sheet .note-acts`／`.pn-sheet .note-acts .act-btn`／
   `.pn-sheet .note-row`）已随 M5-4 换符号迁进 `common/noteRows.css.ts` 末尾：`.pn-sheet` 本轮不换·
   只把批注段换成符号。本件只留窗体外壳自己的那一族。 */
