/** 档面正文容器与它的排版（`components` 层）——M5-4 换符号：旧 `.md` 一族（负责人 2026-12-06 裁定：
 *  markdown 渲染已彻底退出，这一族里还在用的部分必须改成现在的渲染方式，字面量 `.md` 不再保留）。
 *
 *  ## 这一族现在的含义
 *  `.md` 这个名字来自已删除的 `common/markdown.ts`（解析 `#`／`- `／`|` 表格／`☑◇☐`）。解析器退出后，
 *  档面改由 `common/docView.ts`（结构化）与 `common/plainTextDoc.ts`（纯文本分行）产出，但容器类名沿用至今。
 *  本件把它改名成 `docSheet`（档面正文容器），含义与界面一致。
 *
 *  ## 按生效值写、但**不合成**跨宿主的差异
 *  同一个容器在不同宿主下生效值不同（实测 1440 宽）：
 *  - 资产卡抽屉：容器 `fs=14px lh=25.2px padding=12px 16px`、`h3 fs=15px mt=16.5px mb=6px fw=700`、
 *    `p mt/mb=7px maxw=672px`、`table fs=12.5px`、`th fs=11px`、`td fs=12.5px`、`ul mt=5.6px mb=9.8px`、`li mt/mb=2.8px`。
 *  - 世界观铺开档：容器 `fs=12.5px padding=0`、`h3 fs=11px lh=15.4px padding=10px 18px fw=600`——
 *    这一档比抽屉小，是因为它被壳的 `body:not([data-win=desk]):not([data-win=read]) .panel h3` 压过
 *    （`libraryView.css.ts` 件头记着这件事，当年照搬声明会让每个标题多出 16px 上边距）。
 *  所以本件写的是**容器自己**的那一份（等价于旧 `shell-markdown` 的本体 + `fontScale` 的标尺覆盖），
 *  各宿主的差异仍由宿主自己的覆盖规则表达（那些规则本轮只把字面量 `.md` 换成 `${docSheet}` 插值·
 *  层与值都不动）。换层后「壳压住世界观 h3」这条跨层关系会消失（本件在 `components` 层·压得住旧层）——
 *  因此世界观那一处要按当前生效值把那几个属性写进它自己的覆盖里（见 `library/libraryView.css.ts`）。
 *
 *  ## 字号跟顶栏字号档
 *  旧侧这一族的字号由 `fontScale.css.ts` 的覆盖表压成标尺（`.md h1`→`--fs-doc-h1`、`h2`→`--fs-syn`、
 *  `h3`→`--fs-body`、`h4`→`--fs-fact`），本体里写死的 19/17/15/13.5px 从来没生效。本轮把那四条覆盖
 *  从表里删掉、标尺直接写在这里（同一个标尺、不是第二真源）——覆盖表因此少四条。
 *
 *  ## 删掉的成员（零产出者）
 *  `.md code`／`.md pre`／`.md pre code`／`.md blockquote` 四条：结构化渲染与纯文本分行都不产这些元素
 *  （`code`/`pre`/`blockquote` 页面实测为 0），随 markdown 排版一起退出。`.md .gl` 五条更早已当死规则删掉。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 档面正文容器（旧 `.md`）。 */
export const docSheet = style({
    '@layer': {
        [componentsLayer]: {
            padding: 'var(--s4)',
            overflow: 'auto',
            fontSize: 'var(--fs3)',
            color: 'var(--ink2)',
            lineHeight: '1.8',
            flex: '1',
            minHeight: '0',
            // 旧 `shell-vlist` 那条「所有可滚盒关掉滚动锚定」里的 `.md` 成员（容器换符号后跟过来）。
            overflowAnchor: 'none',
        },
    },
});

// 档面里的标题：公共那一份（颜色／行高／上下间距），字号按顶栏字号档。
globalStyle(`${docSheet} h1,${docSheet} h2,${docSheet} h3,${docSheet} h4`, {
    '@layer': {
        [componentsLayer]: { color: 'var(--ink)', lineHeight: '1.4', margin: '1.1em 0 .4em' },
    },
});
globalStyle(`${docSheet} h1`, { '@layer': { [componentsLayer]: { fontSize: 'var(--fs-doc-h1)' } } });
globalStyle(`${docSheet} h2`, { '@layer': { [componentsLayer]: { fontSize: 'var(--fs-syn)' } } });
globalStyle(`${docSheet} h3`, { '@layer': { [componentsLayer]: { fontSize: 'var(--fs-body)' } } });
globalStyle(`${docSheet} h4`, { '@layer': { [componentsLayer]: { fontSize: 'var(--fs-fact)' } } });

// 正文段（纯文本分行一行一个 `p`；自由文本三段也是 `p`）。
globalStyle(`${docSheet} p`, { '@layer': { [componentsLayer]: { margin: '.5em 0', maxWidth: '84ch' } } });

// 列表（结构化渲染里的「未定」等清单）。
globalStyle(`${docSheet} ul,${docSheet} ol`, {
    '@layer': { [componentsLayer]: { margin: '.4em 0 .7em 1.3em', padding: '0' } },
});
globalStyle(`${docSheet} li`, { '@layer': { [componentsLayer]: { margin: '.2em 0' } } });

// 三张结构化格（关系／账面／动线·`docViewGrids.ts` 产 `table`／`th`／`td`）。
globalStyle(`${docSheet} table`, {
    '@layer': {
        [componentsLayer]: {
            borderCollapse: 'collapse',
            margin: '.6em 0',
            fontSize: 'var(--fs2)',
            maxWidth: '100%',
        },
    },
});
globalStyle(`${docSheet} th,${docSheet} td`, {
    '@layer': {
        [componentsLayer]: {
            border: '1px solid var(--line)',
            padding: '4px 8px',
            textAlign: 'left',
            verticalAlign: 'top',
            minWidth: '3.5em',
        },
    },
});
globalStyle(`${docSheet} th`, {
    '@layer': { [componentsLayer]: { background: 'var(--layer3)', color: 'var(--ink3)', fontSize: 'var(--fs1)' } },
});

/** 章档面里那一枚段号（旧 `.md .ln`·`docView.ts` 产出）。 */
export const lineNo = style({
    '@layer': {
        [componentsLayer]: {
            fontFamily: 'var(--mono)',
            fontSize: '10px',
            color: 'var(--ink3)',
            marginRight: '8px',
        },
    },
});

/* 档面里的动作钮（旧 `styles/graph.css.ts` 那三条按字面量 `.md` 写的）：一条事实／未定右侧的
   「改／删」——常显但收敛（淡到不抢正文），悬停／聚焦到满。不能只做悬停才显：
   不给提示的话没人知道可以改。`.ops`／`.panel` 是跨屏短名·不换·只把容器换成符号。 */
globalStyle(`${docSheet} .panel .ops,${docSheet} p .ops`, {
    '@layer': {
        [componentsLayer]: {
            display: 'inline-flex',
            gap: '2px',
            marginLeft: 'var(--s2)',
            opacity: '0.45',
            transition: 'opacity 120ms ease-out',
        },
    },
});
globalStyle(
    `${docSheet} .panel:hover .ops,${docSheet} .panel:focus-within .ops,${docSheet} p:hover .ops,${docSheet} p:focus-within .ops`,
    { '@layer': { [componentsLayer]: { opacity: '1' } } }
);
globalStyle(`${docSheet} .panel .ops,${docSheet} p .ops`, {
    '@layer': { [componentsLayer]: {} },
    '@media': { '(hover: none)': { opacity: '1' } },
});
