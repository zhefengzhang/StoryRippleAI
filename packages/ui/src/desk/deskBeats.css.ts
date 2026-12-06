/** 剧情面的拍卡与卡内结构（`components` 层）——M5-4 换符号：旧 `.bitem`／`.bitem.fill` 与 `.bi-*` 一族。
 *
 *  ## 为什么卡与行要分两处写
 *  `desk.css.ts` 里六条把 `.bitem` 与 `.pv-row` 写在同一组组合选择器里（可点、悬停、选中、键盘焦点、
 *  跳转落点，加 reduced-motion 那条）。`.pv-*` 已迁进 `deskProse.css.ts`，两侧不同符号就拆不开混组·
 *  所以卡侧在本件（`beatCard`／`fillCard`）、行侧在 `deskProse.css.ts`（`paraRow`）。
 *
 *  ## 相互覆盖的那几组必须整体搬（本件最重要的一条）
 *  卡内动作排是一闭环：`.bi-acts .act`（2 个类·宽 28px／padding 3px 0／字号 13px）与
 *  `.bitem .bi-acts .bi-ai`（3 个类·宽 auto／min-width max-content／padding 4px …）互相压·
 *  旧版里 AI 钮靠**特异性**（3 个类）赢过通用那条·所以它是「图标＋AI」的宽钮。
 *  只把 `.bi-acts .act` 搬进 `components` 层·它在层上就高于旧层那条 AI 规则·无论怎么写 `:not()`
 *  都改变不了胜负·实测：AI 钮被压成 28px·卡头错位·desk 三屏差 5.4%～7.7%。
 *  **正解**：AI 那组（含 `.bi-ai svg`）与本族的其余规则一起进 `components` 层·保持各自的特异性与先后。
 *
 *  ## 按级联最末的生效值写
 *  `.bi-*` 散在四份过渡件（`legacy-fine-print`→`ink-desk`→`ink-paper` 顺序压过）·本件写的是叠完的值：
 *  例如 `.bi-tens i` 是 6px／透明底（`ink-paper` 在后）·不是先那组的 7px／`var(--layer3)`；
 *  `.bi-dl` 的 `margin` 简写会把先那组的 `margin-bottom` 重置掉（简写重置长写·effective 读不出这层）。
 *
 *  ## 什么没换
 *  状态短名 `cur`／`fill`／`done`／`jump`／`gstart`／`on` 与共用类 `.act`／`.synv`／`.dv`／`.did`／`.man`／
 *  `.arr`／`.bi-ai`／`.bi-jp`／`.dpen` 按口径保持字面量（它们是状态或跨屏共用微件）。
 *  keyframes `jumpmark` 仍定义在 `desk.css.ts`·本件按名字引用。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 可点、悬停、选中、键盘焦点、跳转落点那一组（卡与行同走的一套·本件只给卡侧）。 */
const cardInteraction = {
    cursor: 'pointer',
    selectors: {
        '&:hover:not(.cur)': { backgroundColor: 'var(--wash)' },
        '&.cur': {
            backgroundColor: 'transparent',
            backgroundImage: 'linear-gradient(90deg,var(--seal-mark) 0%,rgba(184,64,44,.05) 38%,transparent 62%)',
            boxShadow: 'inset 4px 0 0 var(--seal)',
        },
        '&:focus-visible': { outline: '2px solid var(--focus-ring)', outlineOffset: '-2px' },
        '&.jump': { animation: 'jumpmark 1.5s ease-out 1' },
    },
    '@media': {
        '(prefers-reduced-motion: reduce)': { animationDuration: '0.01s' },
    },
} as const;

/** 剧情面的一张拍卡（旧 `.bitem`）。排版取旧层两组叠完的最末值。 */
export const beatCard = style({
    '@layer': {
        [componentsLayer]: {
            borderBottom: 'none',
            padding: '22px 26px 24px',
            position: 'relative',
            ...cardInteraction,
        },
    },
});

/** 骨架面「逐拍剧情」那一栅的行（旧 `.bitem.fill`）。 */
export const fillCard = style({
    '@layer': {
        [componentsLayer]: {
            ...cardInteraction,
        },
    },
});

// 旧 `.bitem.fill` 的排版与状态（去边、透底、左内印；已落成淡一档）。
// 注：旧层对 fill 的悬停是**无条件**的（已选中时悬停也叠一层淡墨）·与卡侧的 `:hover:not(.cur)` 不同。
globalStyle(`${beatCard}.${fillCard}`, {
    '@layer': {
        [componentsLayer]: { border: '0', background: 'transparent', boxShadow: 'inset 2px 0 0 var(--line2)' },
    },
});
globalStyle(`${beatCard}.${fillCard}:hover`, {
    '@layer': { [componentsLayer]: { background: 'var(--wash)' } },
});
globalStyle(`${beatCard}.${fillCard}.done`, { '@layer': { [componentsLayer]: { opacity: '.7' } } });
globalStyle(`${beatCard}.${fillCard}.done:hover`, { '@layer': { [componentsLayer]: { opacity: '.95' } } });

// 卡底那条渐隐墨痕（旧 `.bitem::after`）。
globalStyle(`${beatCard}::after`, {
    '@layer': {
        [componentsLayer]: {
            content: "''",
            position: 'absolute',
            left: '6%',
            right: '26%',
            bottom: '0',
            height: '1px',
            opacity: '.55',
            background: 'linear-gradient(90deg,transparent,var(--line) 18%,var(--line2) 55%,transparent)',
        },
    },
});

// 新一批开场的那张卡（旧 `.bitem.gstart` 及 `::before`）：`gstart` 是条件拼接挂上的·不在按挂法搜的模式里。
globalStyle(`${beatCard}.gstart`, { '@layer': { [componentsLayer]: { borderTop: 'none' } } });
globalStyle(`${beatCard}.gstart::before`, {
    '@layer': {
        [componentsLayer]: {
            content: "''",
            position: 'absolute',
            left: '0',
            right: '0',
            top: '0',
            height: '1px',
            opacity: '.9',
            background: 'linear-gradient(90deg,transparent,var(--line2) 20%,var(--line2) 70%,transparent)',
        },
    },
});

/* ---------- 卡内结构（旧 `.bi-*` 一族）----------
   下面按「叠完的最末值」写；同一元素被多份过渡件压过的·取在后的那份。 */

/** 卡头那一行（旧 `.bi-h`）。 */
export const cardHead = style({
    '@layer': {
        [componentsLayer]: { display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' },
    },
});

/** 拍号（旧 `.bi-id`）。 */
export const cardId = style({
    '@layer': {
        [componentsLayer]: {
            fontFamily: 'var(--mono)',
            color: 'var(--amber)',
            fontSize: 'var(--fs2)',
            letterSpacing: '.06em',
        },
    },
});

/** 标题（旧 `.bi-ti`）。 */
export const cardTitle = style({
    '@layer': {
        [componentsLayer]: {
            margin: '0',
            fontSize: 'var(--fs4)',
            fontWeight: '400',
            color: 'var(--ink)',
            fontFamily: 'var(--serif)',
            letterSpacing: '.03em',
        },
    },
});

/** 时间标（旧 `.bi-time`）。 */
export const cardTime = style({
    '@layer': {
        [componentsLayer]: {
            fontFamily: 'var(--mono)',
            color: 'var(--ink3)',
            fontSize: 'var(--fs2)',
            letterSpacing: '.04em',
        },
    },
});

/** 梗概（旧 `.bi-syn`）与其中可直接改的那段（旧 `.bi-syn .synv`）。 */
export const cardSyn = style({
    '@layer': {
        [componentsLayer]: {
            fontFamily: 'var(--serif)',
            fontSize: 'var(--fs-syn)',
            lineHeight: '2.05',
            color: 'var(--ink)',
            marginTop: '10px',
            letterSpacing: '.012em',
        },
    },
});
globalStyle(`${cardSyn} .synv`, { '@layer': { [componentsLayer]: { cursor: 'text' } } });

/** 分批那行场景名（旧 `.bi-batch`）。 */
export const cardBatch = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            gap: '12px',
            alignItems: 'baseline',
            fontSize: 'var(--fs-meta)',
            letterSpacing: '.16em',
            color: 'var(--ink2)',
            margin: '0 0 10px',
            padding: '0 0 6px',
            borderBottom: '1px solid var(--line2)',
            fontWeight: '600',
        },
    },
});

/** 台词区（旧 `.bi-dl`）。 */
export const cardDialogue = style({
    '@layer': {
        [componentsLayer]: {
            background:
                'linear-gradient(100deg,color-mix(in srgb,var(--accent) 24%,transparent) 0%,color-mix(in srgb,var(--accent) 9%,transparent) 64%,color-mix(in srgb,var(--accent) 3%,transparent) 100%)',
            borderLeft: '3px solid var(--accent)',
            borderRadius: '0 8px 8px 0',
            padding: '8px 13px 9px 13px',
            margin: '0 0 12px 2px',
            fontStyle: 'italic',
        },
    },
});

/** 台词行「谁对谁」（旧 `.bi-who` 及 `.did`／`.dv`／`.man`）。 */
export const cardWho = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            gap: '5px',
            alignItems: 'baseline',
            fontSize: 'var(--fs2)',
            color: 'var(--ink3)',
            flexWrap: 'wrap',
            letterSpacing: '.03em',
        },
    },
});
globalStyle(`${cardWho} .did`, {
    '@layer': {
        [componentsLayer]: { fontFamily: 'var(--mono)', fontStyle: 'normal', fontSize: 'var(--fs1)', opacity: '.8' },
    },
});
globalStyle(`${cardWho} .dv`, { '@layer': { [componentsLayer]: { color: 'var(--ink2)' } } });
globalStyle(`${cardWho} .dv.spk, ${cardWho} .dv.to`, {
    '@layer': { [componentsLayer]: { color: 'var(--ink)', fontWeight: '600' } },
});
globalStyle(`${cardWho} .man`, {
    '@layer': { [componentsLayer]: { fontStyle: 'italic', color: 'var(--ink2)' } },
});

/** 台词正文（旧 `.bi-say` 及 `.dv`）。 */
export const cardSay = style({
    '@layer': {
        [componentsLayer]: {
            fontSize: 'var(--fs-syn)',
            color: 'var(--ink)',
            marginTop: '5px',
            lineHeight: '1.95',
            display: 'flex',
            gap: '6px',
            alignItems: 'baseline',
            fontFamily: 'var(--serif)',
        },
    },
});
globalStyle(`${cardSay} .dv`, { '@layer': { [componentsLayer]: { cursor: 'text' } } });

/** 卡底那排展开开关（旧 `.bi-fold` 及 `b`／`span`／`:hover`／`span[data-fold="dlg"]`）。 */
export const cardFold = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            gap: '14px',
            marginTop: '14px',
            alignItems: 'baseline',
            fontFamily: 'var(--sans)',
            fontSize: 'var(--fs1)',
            color: 'var(--ink3)',
            letterSpacing: '.08em',
        },
    },
});
globalStyle(`${cardFold} b`, {
    '@layer': {
        [componentsLayer]: {
            fontFamily: 'var(--mono)',
            color: 'var(--ink2)',
            fontWeight: '500',
            fontSize: 'var(--fs-meta)',
        },
    },
});
globalStyle(`${cardFold} span`, {
    '@layer': {
        [componentsLayer]: {
            cursor: 'pointer',
            borderBottom: '1px solid transparent',
            paddingBottom: '2px',
            fontSize: 'var(--fs-meta)',
        },
    },
});
globalStyle(`${cardFold} span:hover`, {
    '@layer': { [componentsLayer]: { color: 'var(--ink)', borderBottomColor: 'var(--line2)' } },
});
globalStyle(`${cardFold} span[data-fold='dlg'], ${cardFold} span[data-fold='dlg'] b`, {
    '@layer': { [componentsLayer]: { color: 'var(--accent)' } },
});

/** 卡右侧那排动作（旧 `.bi-acts`）。 */
export const cardActs = style({
    '@layer': {
        [componentsLayer]: { marginLeft: 'auto', display: 'inline-flex', gap: '6px', alignItems: 'center' },
    },
});

// 卡内那枚验收钮：生效态为「已验收」时给一点墨绿（旧 `.bitem .bi-acts .act.on`）。
globalStyle(`${beatCard} ${cardActs} .act.on`, {
    '@layer': { [componentsLayer]: { color: 'var(--ok)', borderColor: 'var(--line-ok)' } },
});

// 通用动作钮（旧 `.bi-acts .act`·宽 28px）。
globalStyle(`${cardActs} .act`, {
    '@layer': { [componentsLayer]: { width: '28px', padding: '3px 0', textAlign: 'center', fontSize: '13px' } },
});

// 引用钮（旧 `.bitem .bi-acts .bi-ai` 及 `svg`）：必须写在上面那条之后·并保持三个类的特异性，
// 否则「图标＋AI」会被压成 28px（见本件头注）。
globalStyle(`${beatCard} ${cardActs} .bi-ai`, {
    '@layer': {
        [componentsLayer]: {
            flex: 'none',
            width: 'auto',
            minWidth: 'max-content',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            padding: '4px 9px',
        },
    },
});
globalStyle(`${beatCard} ${cardActs} .bi-ai svg`, {
    '@layer': { [componentsLayer]: { width: '13px', height: '13px', flex: 'none' } },
});
// 骨架面那一侧的引用钮（旧 `.bitem.fill .bi-acts .bi-ai` 及 `svg`）：宽度口径同上·间距不同。
globalStyle(`${beatCard}.${fillCard} ${cardActs} .bi-ai`, {
    '@layer': { [componentsLayer]: { display: 'inline-flex', alignItems: 'center', gap: '4px' } },
});
globalStyle(`${beatCard}.${fillCard} ${cardActs} .bi-ai svg`, {
    '@layer': { [componentsLayer]: { width: '13px', height: '13px', flex: 'none' } },
});

/** 张力点阵（旧 `.bi-tens` 及 `i`／`i.on`）。 */
export const cardTens = style({
    '@layer': { [componentsLayer]: { display: 'inline-flex', gap: '3px', alignItems: 'center' } },
});
globalStyle(`${cardTens} i`, {
    '@layer': {
        [componentsLayer]: {
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            background: 'transparent',
            border: '1px solid var(--line2)',
        },
    },
});
globalStyle(`${cardTens} i.on`, {
    '@layer': { [componentsLayer]: { background: 'var(--amber)', borderColor: 'var(--amber)' } },
});

/** 骨架面里「已落成」那个标记（旧 `.bi-land`）。 */
export const landedTag = style({
    '@layer': {
        [componentsLayer]: {
            marginLeft: '8px',
            fontSize: 'var(--fs1)',
            color: 'var(--ink3)',
            letterSpacing: '.03em',
        },
    },
});

// fill 那一侧的覆盖（旧 `.bitem.fill .bi-ti`／`.bi-syn`／`.bi-syn .synv`／`.done .bi-ti`／
// `.bi-h .bi-acts` 及其中 `.act`／`.bi-acts .bi-ai`）：同样整体搬·保持先后与特异性。
globalStyle(`${beatCard}.${fillCard} ${cardTitle}`, {
    '@layer': { [componentsLayer]: { color: 'var(--ink2)' } },
});
globalStyle(`${beatCard}.${fillCard}.done ${cardTitle}`, {
    '@layer': { [componentsLayer]: { color: 'var(--ink3)' } },
});
globalStyle(`${beatCard}.${fillCard} ${cardSyn}`, { '@layer': { [componentsLayer]: { marginTop: '7px' } } });
globalStyle(`${beatCard}.${fillCard} ${cardSyn} .synv`, {
    '@layer': { [componentsLayer]: { fontSize: '13px', lineHeight: '1.78', color: 'var(--ink2)' } },
});
globalStyle(`${beatCard}.${fillCard} ${cardHead} ${cardActs}`, {
    '@layer': {
        [componentsLayer]: {
            marginLeft: 'auto',
            marginRight: '18px',
            display: 'inline-flex',
            gap: '6px',
            alignItems: 'center',
            flex: '0 0 auto',
        },
    },
});
globalStyle(`${beatCard}.${fillCard} ${cardHead} ${cardActs} .act`, {
    '@layer': {
        [componentsLayer]: {
            flex: 'none',
            width: 'auto',
            minWidth: 'max-content',
            padding: '4px 11px',
            textAlign: 'center',
        },
    },
});

/* ---------- 卡头上那两枚小标记（M5-4 换符号·旧 `.dotst` 一族 5 条＋`.dotnote` 一族 2 条）----------
   产出者只有 `desk/deskBeats.ts` 的 `dotChip()`／`dotNote()`（全仓扫过：没有别处挂这两个类名）。
   状态短名 `todo`／`proc`／`done`／`rej`／`open` 不换（口径：id、状态短名、跨屏共用类不换）——
   它们跟屏件符号拼在一起就是 `${dotState}.${state}` 这一形。 */
/** 验收态那一枚小圆点（旧 `.dotst`）。 */
export const dotState = style({
    '@layer': {
        [componentsLayer]: {
            width: '9px',
            height: '9px',
            borderRadius: '50%',
            display: 'inline-block',
            border: '1px solid var(--line2)',
            flex: '0 0 auto',
        },
    },
});
// 四档验收态：待验收（空心朱边）／处理中（半墨黄）／已验收（实心绿）／已驳回（实心朱）。
for (const [state, decl] of [
    ['todo', { borderColor: 'var(--todo)', background: 'transparent' }],
    ['proc', { background: 'var(--warn)', borderColor: 'var(--warn)', opacity: '.6' }],
    ['done', { background: 'var(--ok)', borderColor: 'var(--ok)' }],
    ['rej', { background: 'var(--todo)', borderColor: 'var(--todo)' }],
] as const) {
    globalStyle(`${dotState}.${state}`, { '@layer': { [componentsLayer]: decl } });
}

/** 批注计数那一枚小圈（旧 `.dotnote`）。 */
export const dotNote = style({
    '@layer': {
        [componentsLayer]: {
            fontFamily: 'var(--mono)',
            fontSize: '10px',
            lineHeight: '15px',
            color: 'var(--ink3)',
            border: '1px solid var(--line2)',
            borderRadius: '99px',
            padding: '0 6px',
            fontStyle: 'normal',
        },
    },
});
// 有未收口批注时换琥珀色（旧 `.dotnote.open`）。
globalStyle(`${dotNote}.open`, {
    '@layer': { [componentsLayer]: { color: 'var(--warn)', borderColor: 'var(--warn)' } },
});

/* 旧层里还留着五条按字面量 `.bitem`／`.bitem.fill` 写的规则（卡底验收钮墨绿、引用钮与其图标、
   填满行的卡头那排与标题色）。`.bitem` 换符号后它们命不中（实测旧 `.bitem`=0）·而这一组声明
   早已在上面的屏件里（`cardActs`／`.act.on`／`.bi-ai`／`cardTitle`）——现场 computed 对过：补回与不补
   每一项完全相同。所以它们是死规则、不搬不补（否则就是同一事实写两遍），只在过渡件里删掉。 */
