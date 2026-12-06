/** AI 会话栏的外壳（`components` 层）——M5-4 换符号：旧 `.ar-rz`／`.ar-h`／`.ar-fold`／`.ar-ai`／
 *  `.ar-ai-h`／`.ar-sf`／`.ar-acts`／`.ar-hint`／`.ar-inwrap`。
 *
 *  ## 这一刀只覆盖 `shell/aiRail.ts` 自己挂的那几块
 *  右栏里还有 `.ar-chat`（`aiRailChat.ts`）、`.ar-skchip`（`skillChip.ts`）、`.ar-note`（已上位到顶栏「批注」屏）
 *  由别的文件挂·本轮不动。能不能只换一半，用 `tmp/m5/combos.mts "ar-" "ar-"` 验过：
 *  **同时引用两个不同 `ar-` 类的规则 0 条**——所以换这一批不会把另一批带断。
 *
 *  ## 按生效值写
 *  散在 `ink-rail`／`legacy-airail-rail`／`legacy-airail-ask`／`legacy-airail-notes`／`ink-paper` 里，
 *  最终值由 `tmp/m5/effective.mts` 按装配产物核出。典型覆盖：`.ar-h` 与 `.ar-fold` 的边框都被纸墨那一层
 *  改成透明＋渐隐墨痕；`.ar-ai-h` 的字号是 `--fs-ui-sm` 而不是 `--fs1`。
 *
 *  ## 什么没换
 *  id 不换：`#airail`／`#ar-rz`／`#ar-sf`／`#ar-quotes`（代码里按 id 定位）。
 *  状态短名 `on` 不换。keyframes `ar-spin` 仍定义在过渡件里（本件只引用它的名字）。
 *  `.act`／`.ic` 等共用类不在本件里。 */
import { globalKeyframes, globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 栏宽可拖的那条边（旧 `.ar-rz`，DOM 上是 `#ar-rz`）。 */
export const grip = style({
    '@layer': {
        [componentsLayer]: {
            position: 'absolute',
            left: '-3px',
            top: '0',
            bottom: '0',
            width: '7px',
            cursor: 'ew-resize',
            zIndex: '3',
        },
    },
});
globalStyle(`${grip}::after`, {
    '@layer': {
        [componentsLayer]: {
            content: "''",
            position: 'absolute',
            left: '3px',
            top: '0',
            bottom: '0',
            width: '1px',
            background: 'transparent',
            transition: 'background .2s',
        },
    },
});

globalStyle(`${grip}:hover::after, body.ar-resizing ${grip}::after`, {
    '@layer': { [componentsLayer]: { background: 'var(--accent)' } },
});

/** 栏头（旧 `.ar-h`）。 */
export const head = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 14px',
            borderBottom: '1px solid var(--line)',
            background: 'transparent',
            flexWrap: 'nowrap',
            minWidth: '0',
            '@media': {
                // 栏窄到 620px：这一行摆不下「AI 会话」四个字·gap 跟着收（旧规则在 legacy-layout 里）。
                '(max-width:620px)': { gap: '6px' },
            },
            // 注：纸墨那一层的「去框线＋渐隐墨痕」对栏头**不生效**——`legacy-airail-rail` 的
            // `border-bottom:1px solid var(--line)` 简写在层内排在它后面、把透明边框重置回来了。
            // 我一开始照 effective 的输出顺序误读成「渐隐在最后」·多加了 borderColor/backgroundImage
            // 那一组·导致 desk／notes／prose 各屏差 0.057%～0.079%（差异全在 y=92-93 那条底线上）。
            // 两版 computed 实测：旧版 `bb=1px solid oklch(… /0.16)`、`bgImg=none`。
        },
    },
});
globalStyle(`${head} b`, {
    '@layer': {
        [componentsLayer]: {
            fontSize: 'var(--fs3)',
            letterSpacing: '.16em',
            fontFamily: 'var(--serif)',
            fontWeight: '400',
            color: 'var(--ink)',
        },
    },
});
// 收起整栏时藏掉栏头（旧 `body[data-rail="off"] #airail > *{display:none}`）。
// 这一条必须写在屏件里：旧那条在 `legacy-unmigrated` 层·而本件给栏头写的 `display:flex` 在 `components` 层·
// 层序上 components 压过 legacy-unmigrated → 旧规则失效·收起后栏头还剩 34px 宽·「AI 会话」被挤成竖排
//（负责人 2026-12-05 指出·旧架构收起时没有这一竖条）。同层补一条更具体的才能赢。
globalStyle('body[data-rail="off"] #airail > ' + head, {
    '@layer': { [componentsLayer]: { display: 'none' } },
});

// 旧 `legacy-layout` 里还有一条：窄到 620px 时直接收掉标题（入口在顶栏图标与页签上都还在）。
// 换符号时差点漏搬·靠「扫 @media 内规则 × 已换符号」交叉排查才拓出来。
globalStyle(`${head} b`, {
    '@layer': {
        [componentsLayer]: { '@media': { '(max-width:620px)': { display: 'none' } } },
    },
});

/** 收起整栏那一枚（旧 `.ar-fold`）。
 *  旧侧这一族有六条·分两层两处（`legacy-airail-rail` 本体＋hover·`ink-paper` 纸墨层压 border-color／color·
  `ink-paper` 还压一条 hover），按生效值合成：
 *  · 本体：flex 0 0 auto／margin-left auto／26×24／grid／place-items center／padding 0／cursor pointer
 *    ／border 1px solid var(--line)／border-radius var(--r2)／border-color transparent／**color var(--ink3)**
 *  · hover（两层都有·纸墨那条排在后·所以生效的是它）：color var(--ink)／border-color var(--line2)／background var(--wash)
 *  · `svg`：14×14／display block
 *  · **`.ar-clr.sh + .ar-fold { margin-left: 0 }`**：「对话」面里清空钮显形时·收起钮不再被推到最右
 *    （负责人 2026-12-06 真机指出这一族与旧版有差异·根因就是这一条与上面那条 svg 当时没搬、
 *    color 误写成了 `--ink2`）。 */
export const fold = style({
    '@layer': {
        [componentsLayer]: {
            flex: '0 0 auto',
            marginLeft: 'auto',
            width: '26px',
            height: '24px',
            display: 'grid',
            placeItems: 'center',
            padding: '0',
            cursor: 'pointer',
            color: 'var(--ink3)',
            background: 'transparent',
            border: '1px solid var(--line)',
            borderRadius: 'var(--r2)',
            borderColor: 'transparent',
            selectors: {
                '&:hover': { color: 'var(--ink)', borderColor: 'var(--line2)', background: 'var(--wash)' },
            },
        },
    },
});
globalStyle(`${fold} svg`, { '@layer': { [componentsLayer]: { width: '14px', height: '14px', display: 'block' } } });

/** 清空对话记录那一枚（旧 `.ar-clr`·只在「对话」面出现·点两下确认）——同一刀从
 *  `styles/legacy-airail-rail.css.ts` 迁过来（五条：本体、`.sh` 态、`svg`、`:hover`、`.armed` 态）。
 *  旧侧本体是 `display:none`·由 `.sh` 改成 `grid`（产出者 `aiRail.ts` 建完就 `classList.add('sh')`）。
 *  `id="ar-clr"` 不换（`railIcon(className, id, …)` 的第二个实参）。实测生效值与声明一致：
 *  颜包 = `var(--ink2)`·边框 = `1px solid var(--line)`·无别的层压这一族。 */
export const clr = style({
    '@layer': {
        [componentsLayer]: {
            display: 'none',
            flex: '0 0 auto',
            marginLeft: 'auto',
            width: '26px',
            height: '24px',
            padding: '0',
            placeItems: 'center',
            cursor: 'pointer',
            color: 'var(--ink2)',
            background: 'transparent',
            border: '1px solid var(--line)',
            borderRadius: 'var(--r2)',
            selectors: {
                // `sh` 是跨屏状态短名（不换）：它控制这一枚出不出。
                '&.sh': { display: 'grid' },
                '&:hover': { color: 'var(--warn)', borderColor: 'var(--warn)', background: 'var(--layer3)' },
                // 上膁待确认：朱色呼吸（旧 `clrarm` 关键帧·名字保真）。
                '&.armed': {
                    color: 'var(--warn)',
                    borderColor: 'var(--warn)',
                    background: 'rgba(178,58,58,.09)',
                    animation: 'clrarm 1s ease-in-out infinite alternate',
                },
            },
        },
    },
});
globalStyle(`${clr} svg`, { '@layer': { [componentsLayer]: { width: '14px', height: '14px', display: 'block' } } });
// 清空钮显形（状态短名 `sh` 不换）时·收起钮紧跟其后·不再右推（旧 `.ar-clr.sh+.ar-fold`）。
globalStyle(`${clr}.sh + ${fold}`, { '@layer': { [componentsLayer]: { marginLeft: '0' } } });
globalKeyframes('clrarm', { from: { opacity: '.7' }, to: { opacity: '1' } });

// 清空钮处于「确认删」形态时，收起钮不再往右浮（两枚贴着）。
// 旧侧这一条的前半段一直是字面量 `.ar-clr`·本刀两侧都换成屏件符号（半符号化就是上一刀踩过的坑）。
// 注：要写在 `fold`／`clr` 声明之后（块级作域变量不能先用后返·tsc 报 TS2448）。
globalStyle(`${clr}.sh + ${fold}`, {
    '@layer': { [componentsLayer]: { marginLeft: '0' } },
});

/** 「交给 AI」那一块的外框（旧 `.ar-ai`）：一圈 conic 渐变描边。 */
export const aiBlock = style({
    '@layer': {
        [componentsLayer]: {
            position: 'relative',
            margin: '8px 10px 10px',
            border: '0',
            borderRadius: '12px',
            background: 'transparent',
            padding: '10px',
            borderTop: '1px solid var(--line)',
        },
    },
});
globalStyle(`${aiBlock}::before`, {
    '@layer': {
        [componentsLayer]: {
            content: "''",
            position: 'absolute',
            inset: '0',
            borderRadius: 'inherit',
            padding: '1.5px',
            pointerEvents: 'none',
            background: 'conic-gradient(from var(--aiang), #ff6b6b, #ffc861, #7bd88f, #4cc9f0, #9b7bff, #ff6b6b)',
            WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
            WebkitMaskComposite: 'xor',
            mask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
            maskComposite: 'exclude',
        },
    },
});

/** 那一块的标题行（旧 `.ar-ai-h`）。 */
export const aiHead = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: 'var(--fs-ui-sm)',
            color: 'var(--ink3)',
            marginBottom: '6px',
            flexWrap: 'nowrap',
        },
    },
});
globalStyle(`${aiHead} b`, {
    '@layer': {
        [componentsLayer]: {
            color: 'var(--ink2)',
            minWidth: '0',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
        },
    },
});
globalStyle(`${aiHead} span`, { '@layer': { [componentsLayer]: { fontSize: 'var(--fs-ui-sm)' } } });

/** 刷新会话清单那一枚（旧 `.ar-sf`，DOM 上是 `#ar-sf`）。 */
export const sessRefresh = style({
    '@layer': {
        [componentsLayer]: {
            flex: 'none',
            marginLeft: 'auto',
            width: '24px',
            height: '24px',
            display: 'grid',
            placeItems: 'center',
            padding: '0',
            border: '0',
            borderRadius: '5px',
            background: 'transparent',
            color: 'var(--ink3)',
            cursor: 'pointer',
            transition: 'color .18s, background .18s',
            selectors: {
                '&:hover': { color: 'var(--accent)', background: 'var(--accent-soft)' },
                // 正在拉清单（状态短名 `on` 不换）。
                '&.on': { color: 'var(--accent)' },
            },
        },
    },
});
globalStyle(`${sessRefresh} svg`, {
    '@layer': { [componentsLayer]: { width: '13px', height: '13px', display: 'block' } },
});
// 正在拉清单时那圈旋转（旧 `.ar-sf.on svg`）：keyframes `ar-spin` 仍定义在过渡件里·这里按名字引用。
globalStyle(`${sessRefresh}.on svg`, {
    '@layer': { [componentsLayer]: { animation: 'ar-spin .8s linear infinite' } },
});

/** 输入框下面那一排动作（旧 `.ar-acts`）。 */
export const acts = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            gap: '6px',
            marginTop: '7px',
            flexWrap: 'wrap',
            justifyContent: 'flex-end',
        },
    },
});

/** 输入框下面那行提示（旧 `.ar-hint`：默认**可见**·只有矮窗口里才隐）。
 *  注意：生效值工具会把 `@media` 里的声明也当普通属性列出来——本条的 `display:none` 就只属于
 *  `@media (max-height:640px)`·直接写成无条件会害得这行提示永远不显示（实测过）。 */
export const hint = style({
    '@layer': {
        [componentsLayer]: {
            marginTop: '6px',
            fontSize: 'var(--fs-ui-sm)',
            color: 'var(--ink3)',
            lineHeight: '1.6',
            '@media': {
                '(max-height:640px)': { display: 'none' },
            },
        },
    },
});

/** 输入框的外包一层（旧 `.ar-inwrap`）。 */
export const inputWrap = style({
    '@layer': { [componentsLayer]: { position: 'relative' } },
});
