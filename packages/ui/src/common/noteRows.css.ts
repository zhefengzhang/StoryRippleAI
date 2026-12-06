/** 批注行、批注录入表单与回方案往来框（`components` 层）——M5-4 换符号：旧 `.note-*` 一族闭环。
 *
 *  ## 为什么放在 `common/`（不是 `notes/`）
 *  这一族的产出者跨两圈：`common/noteRows.ts`（行卡与往来）与 `common/noteCreateForm.ts`（录入表单）在共享地基里·
 *  `notes/notesPanel.ts`（批注屏）与 `desk/deskNoteSheet.ts`（正文批注窗）是两面屏。若把屏件放 `notes/`·
 *  `common` 就要引功能域·违反依赖方向闸门（`ci-arch.mts` 的 `uiSharedDirs`：只有
 *  `common`／`styles`／`design-system`／`runtime`／`spatial` 是共享地基·谁都能引·面板不得引兄弟面板）。
 *  所以这一族收在 `common/`。
 *
 *  ## 为什么这一族必须整体搬
 *  它散在三份过渡件里·互相覆盖：
 *  - `styles/review.css.ts`＝本体 22 条（批注行、头部、引文、批注正文、往来、录入表单、动作排、就地改框、回方案框）；
 *  - `styles/deskNotes.css.ts`＝3 条覆盖（`.pn-sheet .note-acts`／其中 `.act-btn`／`.pn-sheet .note-row`·
 *    正文批注窗里那一版行卡只调换行与字号·不重定义钮本身）；
 *  - `styles/fontScale.css.ts`＝4 条 `fs(…)`（`.note-head`/`.note-reply`、`.note-rf-text`/`.note-rf-by`、
 *    `.note-edit textarea`、`.note-form-hint`/`.note-form-keys` 的字号标尺）。
 *  只搬其中一份·另外两份就按旧字面量命不到（同类问题实测过：`.bi-acts` 只搬一层导致 AI 钮被压、
 *  五族共用一条 `off` 导致芯片常占位）。所以这一刀把三份里的相关条目一次收齐。
 *
 *  ## 字号为什么收进屏件而不是留在覆盖层
 *  `fs()` 那一层按字面选择器写·换符号后会断·而这一族的字号本来就该由屏件引标尺（同一处真源·不是第二份）。
 *  正向字号闸门清单里那几条 `.note-*` 要同步摘掉（见 `scripts/ci-arch-font.mts` 的注）。
 *
 *  ## 查询点
 *  `notes/notesPanel.ts` 与 `common/noteWrites.ts` 按 `.note-row[data-nid]`／`.note-edit` 定位·
 *  换成符号后必须补前导点（`style()` 回的是不带点的类名）。
 *
 *  ## 什么没换
 *  共用微件类 `.act-btn`／`.act-clear`／`.act-pri`／`.act` 按口径不换（跨屏共用）；`.pn-sheet` 是窗体外壳类·
 *  本轮不换·只把 `.note-*` 那段换成符号。状态短名与属性选择器（`[data-nid]`、`:focus-visible`）保持字面量。
 *  `.conflict-bar`／`.conflict-msg` 是写回 409 那道共用条·不属于批注族·留在原处。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 一条批注（旧 `.note-row`）：批注屏与正文批注窗都用它·窗里那一版底色不同（见文件末尾三条）。 */
export const noteRow = style({
    '@layer': {
        [componentsLayer]: {
            border: '1px solid var(--line)',
            borderRadius: 'var(--radius)',
            padding: '10px 12px',
            marginBottom: '8px',
            background: 'var(--surface)',
            selectors: {
                '&:focus-visible': { outline: '2px solid var(--accent)', outlineOffset: '1px' },
            },
        },
    },
});

/** 行头那一排（旧 `.note-head`·字号按标尺）。 */
export const noteHead = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexWrap: 'wrap',
            gap: '10px',
            alignItems: 'center',
            fontSize: 'var(--fs-meta)',
            color: 'var(--ink-soft)',
        },
    },
});

/** 批注编号（旧 `.note-id`）。 */
export const noteId = style({
    '@layer': {
        [componentsLayer]: { fontWeight: '600', color: 'var(--ink)', fontFamily: 'var(--mono)' },
    },
});

/** 引文那一行（旧 `.note-quote`）。 */
export const noteQuote = style({
    '@layer': { [componentsLayer]: { marginTop: '6px', color: 'var(--ink-soft)' } },
});

/** 批注正文（旧 `.note-comment`）。 */
export const noteComment = style({
    '@layer': { [componentsLayer]: { marginTop: '6px', whiteSpace: 'pre-wrap' } },
});

/** 往来那一块（旧 `.note-replies`）与其中一条（旧 `.note-reply` 及 `by`／`at`）。 */
export const noteReplies = style({
    '@layer': {
        [componentsLayer]: { marginTop: '8px', paddingLeft: '10px', borderLeft: '2px solid var(--line)' },
    },
});
export const noteReply = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px',
            fontSize: 'var(--fs-meta)',
            marginBottom: '4px',
        },
    },
});
export const noteReplyBy = style({
    '@layer': { [componentsLayer]: { color: 'var(--accent)', fontWeight: '600' } },
});
/** 往来正文那一格（旧 `.note-reply-text`）：过渡件里没给它单独规则·只跟 `.note-reply` 的字号·
 *  所以这里也不新增声明·只把类名符号化给挂点与对照用。 */
export const noteReplyText = style({ '@layer': { [componentsLayer]: {} } });
export const noteReplyAt = style({ '@layer': { [componentsLayer]: { color: 'var(--ink-soft)' } } });

/* ---------- 批注录入表单 ---------- */

export const noteForm = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            border: '1px solid var(--line)',
            borderRadius: 'var(--radius)',
            background: 'var(--surface)',
            padding: '10px 12px',
            marginBottom: '10px',
        },
    },
});
export const noteFormRow = style({
    '@layer': { [componentsLayer]: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' } },
});
/** 「落在哪一类」与「落在哪一段」两个控件（旧 `.note-form-target`／`.note-form-where`）。 */
export const noteFormTarget = style({
    '@layer': {
        [componentsLayer]: {
            border: '1px solid var(--line)',
            borderRadius: '6px',
            padding: '5px 8px',
            font: 'inherit',
            background: 'var(--field)',
            color: 'var(--ink)',
        },
    },
});
export const noteFormWhere = style({
    '@layer': {
        [componentsLayer]: {
            border: '1px solid var(--line)',
            borderRadius: '6px',
            padding: '5px 8px',
            font: 'inherit',
            background: 'var(--field)',
            color: 'var(--ink)',
            flex: '1 1 260px',
        },
    },
});
/** 目标那一行的说明与键位提示（旧 `.note-form-hint`／`.note-form-keys`·字号按标尺）。 */
export const noteFormHint = style({
    '@layer': { [componentsLayer]: { fontSize: 'var(--fs-meta)', color: 'var(--ink-soft)' } },
});
export const noteFormKeys = style({
    '@layer': { [componentsLayer]: { fontSize: 'var(--fs-meta)', color: 'var(--ink-soft)' } },
});
/** 引文与正文两个框（旧 `.note-form-quote`／`.note-form-comment`）。 */
export const noteFormQuote = style({
    '@layer': {
        [componentsLayer]: {
            width: '100%',
            font: 'inherit',
            border: '1px solid var(--line)',
            borderRadius: '6px',
            padding: '6px 8px',
        },
    },
});
export const noteFormComment = style({
    '@layer': {
        [componentsLayer]: {
            width: '100%',
            font: 'inherit',
            border: '1px solid var(--line)',
            borderRadius: '6px',
            padding: '6px 8px',
        },
    },
});

/* ---------- 动作排与就地改框 ---------- */

export const noteActs = style({
    '@layer': { [componentsLayer]: { display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' } },
});
// 窗窄时这一排钮要能换行（旧 `.note-acts .act-btn` 在 `max-width: 760px` 那一档）。
globalStyle(`${noteActs} .act-btn`, {
    '@layer': {
        [componentsLayer]: {
            '@media': { '(max-width: 760px)': { flex: '0 0 auto' } },
        },
    },
});

/** 就地改批注正文那一块（旧 `.note-edit` 及其中 textarea·字号按标尺）。 */
export const noteEdit = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            gap: '6px',
            alignItems: 'flex-start',
            marginTop: '8px',
        },
    },
});
globalStyle(`${noteEdit} textarea`, {
    '@layer': {
        [componentsLayer]: {
            flex: '1 1 auto',
            minHeight: '64px',
            fontFamily: 'inherit',
            fontSize: 'var(--fs-syn-sm)',
        },
    },
});

/* ---------- 回方案往来框 ---------- */

export const noteRf = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px',
            alignItems: 'flex-start',
            margin: '8px 0 2px',
        },
    },
});
export const noteRfBy = style({
    '@layer': {
        [componentsLayer]: {
            font: 'inherit',
            fontSize: 'var(--fs-syn-sm)',
            padding: '6px 8px',
            border: '1px solid var(--line)',
            borderRadius: '8px',
            width: '128px',
            background: 'var(--surface)',
            selectors: { '&:focus-visible': { outline: '2px solid var(--accent)', outlineOffset: '1px' } },
        },
    },
});
export const noteRfText = style({
    '@layer': {
        [componentsLayer]: {
            font: 'inherit',
            fontSize: 'var(--fs-syn-sm)',
            lineHeight: '1.6',
            padding: '6px 8px',
            border: '1px solid var(--line)',
            borderRadius: '8px',
            flex: '1 1 320px',
            minHeight: '56px',
            resize: 'vertical',
            background: 'var(--surface)',
            selectors: { '&:focus-visible': { outline: '2px solid var(--accent)', outlineOffset: '1px' } },
        },
    },
});

/* ---------- 正文批注窗里那一版的覆盖（旧 `.pn-sheet .note-*`）----------
   `.pn-sheet` 本轮不换（窗体外壳类）·只把批注段换成符号·保持它在批注行之后声明·胜负不变。 */
globalStyle(`.pn-sheet ${noteActs}`, { '@layer': { [componentsLayer]: { gap: '5px' } } });
globalStyle(`.pn-sheet ${noteActs} .act-btn`, {
    '@layer': { [componentsLayer]: { fontSize: 'var(--fs1)', padding: '3px 8px' } },
});
globalStyle(`.pn-sheet ${noteRow}`, { '@layer': { [componentsLayer]: { background: 'var(--field)' } } });
