/** 右栏对话流（`components` 层）——M5-4 换符号：旧 `.ch-*` 一族（24 条·散在 4 份过渡件）。
 *
 *  ## 这一族的产出者只有一处
 *  `shell/aiRailChat.ts`（挂 `.ch-it`／`.ch-me`／`.ch-ai`／`.ch-who`／`.ch-tx`／`.ch-rf`／`.ch-empty`），
 *  所以并入本件一份就够。`.ch-sk`／`.ch-sys` 当前零产出者（旧平台在用、新平台还没接）——按口径
 *  不搬死样式：见下面「未搬的条目」。
 *
 *  ## `.ch-empty` 是两版叠加·必须按生效值合成一条
 *  `legacy-ask-tab.css.ts` 给基础版（padding 14px 12px、textAlign center、字号 12px、`--ink3`、lineHeight 1.75），
 *  `railSettings.css.ts` 在后用 `#ar-chat .ch-empty`（id·特异性更高）覆盖成左对齐那一版
 *  （padding 16px 14px 18px、textAlign left、borderLeft 2px、margin 6px 2px 0）。
 *  两条都在旧层时靠特异性决定胜负；换成符号后如果照原样搬两条进同一层，胜负仍成立但等于把
 *  「谁压谁」继续留在代码里。所以本件按实测生效值（`tmp/m5/empty-effective.json`）写一条：
 *  基础版只贡献 `fontSize`／`color`／`lineHeight`，其余取 `#ar-chat` 那一版。
 *
 *  ## 未搬的条目（零产出者·不搬死样式）
 *  `.ch-sk` 及 `i`／`em`（3 条·`legacy-ask-refs.css.ts`）与 `.ch-sys` 及 `span`（2 条·
 *  `legacy-skel-fine-print.css.ts`）：全仓搜过没有产出者（旧平台 JS 在用）。这些条留在旧层，
 *  等接上产出者时一起换——换成一串没人挂的哈希类名只会制造死规则。
 *
 *  ## 什么没换
 *  `#ar-chat` 是 id、`.ar-chat` 与短名 `dim` 按口径不换（它们是状态宿主·由 `aiRail.ts` 挂）。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 一条消息的外层（旧 `.ch-it`）。 */
export const item = style({ '@layer': { [componentsLayer]: { marginBottom: '12px' } } });

/** 气泡两档（旧 `.ch-me`／`.ch-ai`·共用那一半）。 */
const bubbleBase = {
    maxWidth: '96%',
    padding: '8px 10px',
    fontSize: '13px',
    lineHeight: '1.7',
};
/** 我发的（旧 `.ch-me`：靠右、朱色淡底、圆角朝右收）。 */
export const mine = style({
    '@layer': {
        [componentsLayer]: {
            ...bubbleBase,
            borderRadius: '8px 2px 2px 8px',
            marginLeft: 'auto',
            background: 'var(--accent-soft)',
        },
    },
});
/** AI 发的（旧 `.ch-ai`：靠左、墨痕底、圆角朝左收）。 */
export const ai = style({
    '@layer': {
        [componentsLayer]: {
            ...bubbleBase,
            borderRadius: '2px 8px 8px 2px',
            background: 'var(--wash)',
        },
    },
});

/** 气泡上面那行「谁 · 几点」（旧 `.ch-who`）。 */
export const who = style({
    '@layer': {
        [componentsLayer]: {
            fontSize: '10px',
            letterSpacing: '.06em',
            color: 'var(--ink3)',
            marginBottom: '3px',
            fontFamily: 'var(--sans)',
        },
    },
});

/** 正文（旧 `.ch-tx`）。 */
export const text = style({
    '@layer': { [componentsLayer]: { color: 'var(--ink)', whiteSpace: 'pre-wrap' } },
});

/** 那一笔的四个状态行（投递中／已送到／没发出去／它已回话）。
 *  旧名 `.ch-card-s`·声明从移植原件里取回（`legacy-2.css`·`git show 6bfa978`）：
 *  上一刀把旧「动作卡」一族当死样式删掉时，连这一条一起删了·但产出者还活着
 *  （`aiRailChat.ts` 给交出去的那一笔写状态话术）·于是那一行只剩裸文字·
   字号与间距全丢。现补回屏件·挂点换成符号。 */
export const state = style({
    '@layer': {
        [componentsLayer]: { fontSize: '11px', color: 'var(--ink3)', marginTop: '3px', lineHeight: '1.6' },
    },
});

/** 消息里挂的引用徽章（旧 `.ch-rf` 及其中 `i`／`em`）。 */
export const refBadge = style({
    '@layer': {
        [componentsLayer]: {
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            margin: '0 4px 5px 0',
            padding: '2px 7px',
            borderRadius: '999px',
            border: '1px dashed var(--line2)',
            background: 'var(--layer2)',
            fontSize: '10px',
            color: 'var(--ink2)',
            lineHeight: '1.6',
            maxWidth: '100%',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            verticalAlign: 'top',
        },
    },
});
globalStyle(`${refBadge} i`, {
    '@layer': {
        [componentsLayer]: {
            flex: 'none',
            fontStyle: 'normal',
            color: 'var(--info)',
            fontSize: '10px',
            fontFamily: 'var(--mono)',
        },
    },
});
globalStyle(`${refBadge} em`, {
    '@layer': {
        [componentsLayer]: {
            flex: 'none',
            fontStyle: 'normal',
            color: 'var(--ink3)',
            fontFamily: 'var(--mono)',
            fontSize: '9px',
            marginLeft: '1px',
        },
    },
});

/** 对话流空态那一块（旧 `.ch-empty`＋`#ar-chat .ch-empty` 叠完的生效值·见文件头）。 */
export const empty = style({
    '@layer': {
        [componentsLayer]: {
            // 来自基础版（`legacy-ask-tab`）。
            fontSize: '12px',
            color: 'var(--ink3)',
            lineHeight: '1.75',
            // 来自 `#ar-chat` 那一版（id·特异性更高·赢）。
            padding: '16px 14px 18px',
            textAlign: 'left',
            borderLeft: '2px solid var(--line)',
            margin: '6px 2px 0',
        },
    },
});
// 面板让位时这块整块隐掉（旧 `.ar-chat.dim .ch-empty`）：`dim` 是状态短名不换·
// 得把 `.ar-chat` 写全·不能用 `.dim &`（那会误配任何带 `dim` 的祖先）。
globalStyle(`.ar-chat.dim ${empty}`, {
    '@layer': { [componentsLayer]: { opacity: '0', visibility: 'hidden' } },
});
/** 空态第一行（旧 `#ar-chat .ch-empty b`·衬线那一版赢）。 */
globalStyle(`${empty} b`, {
    '@layer': {
        [componentsLayer]: {
            display: 'block',
            fontFamily: 'var(--serif)',
            fontWeight: '400',
            fontSize: 'var(--fs2)',
            color: 'var(--ink2)',
            letterSpacing: '0.04em',
            marginBottom: '8px',
        },
    },
});
/** 空态的条目行（旧 `#ar-chat .ch-empty span`·悬挂缩进那一版赢）。 */
globalStyle(`${empty} span`, {
    '@layer': {
        [componentsLayer]: {
            display: 'block',
            fontSize: 'var(--fs1)',
            lineHeight: '1.85',
            color: 'var(--ink3)',
            paddingLeft: '10px',
            textIndent: '-10px',
            marginBottom: '12px',
        },
    },
});
/** 空态里那枚键名（旧 `.ch-empty code`）。 */
globalStyle(`${empty} code`, {
    '@layer': {
        [componentsLayer]: {
            fontFamily: 'var(--mono)',
            fontSize: '12px',
            color: 'var(--accent)',
            background: 'var(--layer3)',
            border: '1px solid var(--line2)',
            borderRadius: '3px',
            padding: '0 4px',
            margin: '0 1px',
        },
    },
});

/** 对话流那一栏本体（旧 `.ar-chat`·与 id `#ar-chat` 同名·id 不换）。
 *  旧侧两条在 `legacy-ask-tab.css.ts`；收起态的 `off` 是状态短名·不换。 */
export const chatBox = style({
    '@layer': { [componentsLayer]: { flex: '1', minHeight: '0', overflow: 'auto', padding: '10px 12px' } },
});
globalStyle(`${chatBox}.off`, { '@layer': { [componentsLayer]: { display: 'none' } } });

/** 系统记录那一行（旧 `.ch-sys`：对不上号、引用被裁这类要说出口的事）。
 *  旧侧两条在 `legacy-skel-fine-print.css.ts`（小字债收尾那一组）。 */
export const sysLine = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            gap: '8px',
            alignItems: 'baseline',
            margin: '-2px 0 12px',
            paddingLeft: '2px',
            fontFamily: 'var(--sans)',
            fontSize: 'var(--fs4)',
            color: 'var(--ink3)',
        },
    },
});

/** 系统记录行尾的时间（旧 `.ch-sys span`）。 */
globalStyle(`${sysLine} span`, { '@layer': { [componentsLayer]: { flex: 'none', opacity: '.72' } } });
