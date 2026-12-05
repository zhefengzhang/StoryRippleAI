/** 建作品卡片：壳与封面（`components` 层）——M5-4 换符号第一半：旧 `.nbk`／`.nbk-card`／`.nbk-h`／
 *  `.nbk-x`／`.nbk-body`／`.nbk-left`／`.nbk-cov*`／`.nbk-covtools`。
 *
 *  ## 为什么拆两半
 *  这一族 50 条、产出者集中在 `common/newBookCard.ts`（引用 156 处·含注释），一轮做完风险太大。
 *  第一半＝壳＋封面（本件），第二半＝右半表单（`.nbk-f*`／`.nbk-seg`／`.nbk-sb`／`.nbk-chips`／`.nbk-count`／
 *  `.nbk-f2`／`.nbk-err`）·单独一刀。两半各跑一次对照。
 *
 *  ## 对照为什么不用 33 屏基线
 *  建作品卡片是**弹窗**·`scripts/ui-baseline.mts` 只按 URL 截屏、没有「点开卡片」那一步·33 屏盖不到它。
 *  所以这一刀用 `tmp/m5/eval.mts` 按 **id**（不换）采一份 computed style 当改前基线（`tmp/m5/nbk-before.json`·
 *  16 个探针）·改完再采一遍逐属性比。〔待裁定〕要不要给基线加「带交互动作」的弹层屏·属工具变更·未擅动。
 *
 *  ## 按生效值写
 *  本件的值取自过渡件里该族的最终声明（同一选择器被后件压过的已合并·见各处注）。
 *
 *  ## 什么没换
 *  id 全部不换：`#nbk`／`#nbk-cov`／`#nbk-ct`／`#nbk-ca`／`#nbk-cg`／`#nbk-sw`／`#nbk-up`／`#nbk-go` 等
 *  （代码里按 id 取值与换图·换符号不会让它们失效·但也不该改）。
 *  `b`／`em` 是元素尾段·跟在符号后走 `globalStyle`。`.nbk-cov .nbk-ca` 这种「两个类名」的组合·两侧都换成符号。
 *  自定义属性 `--cov-ink`（封面配色·运行时写）按名字引用·不换。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 全屏遮罩（旧 `.nbk`·DOM 上是 `#nbk`）。 */
export const overlay = style({
    '@layer': {
        [componentsLayer]: {
            position: 'fixed',
            inset: '0',
            zIndex: '120',
            display: 'grid',
            placeItems: 'center',
            padding: '22px',
            background: 'rgba(26,21,16,.40)',
            backdropFilter: 'blur(1.5px)',
        },
    },
});

/** 卡片本体（旧 `.nbk-card`）。 */
export const card = style({
    '@layer': {
        [componentsLayer]: {
            width: 'min(780px,100%)',
            maxHeight: 'calc(100vh - 44px)',
            overflow: 'auto',
            background: 'var(--on)',
            border: '1px solid var(--line2)',
            borderRadius: '14px',
            boxShadow: '0 26px 70px rgba(24,20,16,.35)',
            fontFamily: 'var(--sans)',
        },
    },
});

/** 卡片标题行（旧 `.nbk-h`）。 */
export const head = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'baseline',
            gap: '10px',
            padding: '14px 20px 12px',
            borderBottom: '1px solid var(--line)',
        },
    },
});
globalStyle(`${head} b`, {
    '@layer': { [componentsLayer]: { fontSize: '15px', letterSpacing: '.04em', color: 'var(--ink)' } },
});
globalStyle(`${head} em`, {
    '@layer': { [componentsLayer]: { fontStyle: 'normal', fontSize: '11px', color: 'var(--ink3)' } },
});

/** 右上角关闭（旧 `.nbk-x` 及 `:hover`）。 */
export const closeBtn = style({
    '@layer': {
        [componentsLayer]: {
            marginLeft: 'auto',
            alignSelf: 'center',
            width: '26px',
            height: '26px',
            border: '1px solid transparent',
            borderRadius: '6px',
            background: 'transparent',
            color: 'var(--ink3)',
            fontSize: '12px',
            lineHeight: '1',
            cursor: 'pointer',
            selectors: {
                '&:hover': { color: 'var(--ink)', borderColor: 'var(--line2)', background: 'var(--layer2)' },
            },
        },
    },
});

/** 两栏主体（旧 `.nbk-body`）。 */
export const body = style({
    '@layer': {
        [componentsLayer]: {
            display: 'grid',
            gridTemplateColumns: '196px minmax(0,1fr)',
            gap: '22px',
            padding: '18px 20px 16px',
            '@media': {
                // 窄到 660px：卡片改单列·封面横着摆（旧过渡件里那组响应式规则·不补会在窄窗口塌）。
                '(max-width:660px)': { gridTemplateColumns: '1fr', gap: '14px' },
            },
        },
    },
});

/** 左列（旧 `.nbk-left`）。 */
export const left = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            '@media': {
                '(max-width:660px)': { flexDirection: 'row', alignItems: 'center', gap: '12px' },
            },
        },
    },
});

/** 占位封面（旧 `.nbk-cov`·DOM 上是 `#nbk-cov`）：配色由运行时写进 `--cov-ink` 等变量。 */
export const cover = style({
    '@layer': {
        [componentsLayer]: {
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '7px',
            width: '100%',
            aspectRatio: '3/4',
            padding: '18px 14px',
            borderRadius: '10px',
            textAlign: 'center',
            color: 'var(--cov-ink,#fff)',
            overflow: 'hidden',
            boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.16),0 12px 26px rgba(24,20,16,.20)',
            '@media': {
                '(max-width:660px)': { width: '104px', flex: 'none' },
            },
        },
    },
});
globalStyle(`${cover}::after`, {
    '@layer': {
        [componentsLayer]: {
            content: "''",
            position: 'absolute',
            inset: '0',
            background: 'linear-gradient(200deg,rgba(255,255,255,.18),transparent 48%)',
            pointerEvents: 'none',
        },
    },
});
globalStyle(`${cover} b`, {
    '@layer': {
        [componentsLayer]: {
            position: 'relative',
            fontSize: '17px',
            lineHeight: '1.4',
            fontWeight: '600',
            letterSpacing: '.03em',
            maxHeight: '4.2em',
            overflow: 'hidden',
            wordBreak: 'break-word',
        },
    },
});
globalStyle(`${cover} em`, {
    '@layer': {
        [componentsLayer]: {
            position: 'relative',
            fontStyle: 'normal',
            fontSize: '9.5px',
            letterSpacing: '.1em',
            opacity: '.58',
        },
    },
});

/** 封面上的作者名（旧 `.nbk-cov .nbk-ca`·两侧都换成符号）。 */
export const coverAuthor = style({
    '@layer': { [componentsLayer]: { position: 'relative' } },
});
globalStyle(`${cover} ${coverAuthor}`, {
    '@layer': {
        [componentsLayer]: { position: 'relative', fontSize: '11.5px', letterSpacing: '.08em', opacity: '.82' },
    },
});

/** 封面下方那排工具（旧 `.nbk-covtools`）。 */
export const coverTools = style({
    '@layer': {
        [componentsLayer]: { display: 'flex', flexDirection: 'column', gap: '7px', marginTop: '2px' },
    },
});
