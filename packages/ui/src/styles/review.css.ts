/** M5 从 `styles/review.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·对账见搬迁判据）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-old` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

atLegacy('.flow-step', {
    appearance: 'none',
    border: '1px solid transparent',
    background: 'transparent',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    width: '100%',
    padding: '7px 10px',
    borderRadius: 'var(--radius)',
    font: 'inherit',
    fontSize: '13px',
    color: 'var(--ink)',
    textAlign: 'left',
    cursor: 'pointer',
});

atLegacy('.flow-step:hover', {
    background: 'var(--layer2)',
});

atLegacy('.flow-step.active', {
    background: 'var(--surface)',
    borderColor: 'var(--line)',
    color: 'var(--accent)',
    fontWeight: '600',
});

atLegacy('.flow-step-no', {
    flex: '0 0 18px',
    color: 'var(--ink-soft)',
});

atLegacy('.flow-step-name', {
    flex: '1',
});

atLegacy('.flow-step-open', {
    flex: '0 0 auto',
    fontSize: '12px',
    color: 'var(--warn)',
});

atLegacy('.flow-step-done', {
    flex: '0 0 auto',
    fontSize: '12px',
    color: 'var(--ok)',
});

atLegacy('.flow-tasks', {
    background: 'var(--surface)',
    border: '1px solid var(--line)',
    borderRadius: 'var(--radius)',
    padding: '14px 16px',
    minWidth: '0',
});

atLegacy('.flow-tasks-title', {
    margin: '0 0 10px',
    fontSize: '13px',
    fontWeight: '600',
    color: 'var(--ink-soft)',
});

atLegacy('.flow-task', {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '12px',
    padding: '10px 0',
    borderBottom: '1px dashed var(--line)',
});

atLegacy('.flow-task:last-child', {
    borderBottom: 'none',
});

atLegacy('.flow-task:focus-visible', {
    outline: '2px solid var(--accent)',
    outlineOffset: '2px',
});

atLegacy('.flow-task-main', {
    flex: '1',
    minWidth: '0',
});

atLegacy('.flow-task-title', {
    fontSize: '14px',
});

atLegacy('.flow-task-evidence', {
    fontSize: '12px',
    color: 'var(--ink-soft)',
    maxWidth: '640px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
});

atLegacy('.flow-task-evidence.empty', {
    color: 'var(--warn)',
});

atLegacy('.flow-task-meta', {
    display: 'flex',
    gap: '12px',
    marginTop: '4px',
    fontFamily: 'var(--mono)',
    fontSize: '11px',
    color: 'var(--ink-soft)',
});

atLegacy('.flow-task-acts', {
    display: 'flex',
    gap: '6px',
    marginTop: '8px',
});

atLegacy('.flow-edit', {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    marginTop: '8px',
    alignItems: 'flex-start',
});

atLegacy('.flow-edit-area', {
    flex: '1 1 360px',
    minHeight: '56px',
    padding: '8px 10px',
    font: 'inherit',
    fontSize: '13px',
    color: 'var(--ink)',
    background: 'var(--bg)',
    border: '1px solid var(--line)',
    borderRadius: 'var(--radius)',
});

atLegacy('.flow-edit-area:focus-visible', {
    outline: '2px solid var(--accent)',
    outlineOffset: '1px',
});

atLegacy('.flow-chip', {
    flex: '0 0 auto',
    border: '1px solid var(--line)',
    borderRadius: '999px',
    padding: '3px 10px',
    font: 'inherit',
    fontSize: '12px',
    background: 'var(--surface-2)',
    color: 'var(--ink-soft)',
});

atLegacy('.flow-flip', {
    cursor: 'pointer',
    borderColor: 'var(--line2)',
});

atLegacy('.flow-flip:hover', {
    borderColor: 'var(--accent)',
    boxShadow: '0 0 0 2px var(--focus-ring)',
});

atLegacy('.chip-done', {
    background: 'var(--tint-ok)',
    color: 'var(--ok)',
    borderColor: 'var(--line-ok)',
});

atLegacy('.chip-partial', {
    background: 'var(--tint-warn)',
    color: 'var(--warn)',
    borderColor: 'var(--line-warn)',
});

atLegacy('.chip-todo', {
    background: 'var(--wash2)',
    color: 'var(--ink-soft)',
});

atLegacy('.chip-unknown', {
    background: 'var(--tint-accent)',
    color: 'var(--accent)',
    borderColor: 'var(--line-accent)',
});

atLegacy('.chip-na', {
    background: 'transparent',
    color: 'var(--ink-soft)',
    fontStyle: 'italic',
});

/* 状态面：按块呈状态件读数（断点令牌·未闭合·审查与验收·机械核对·经验·告警） */
atLegacy('.state-grid', {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
    gap: 'var(--gap)',
    alignItems: 'start',
});

atLegacy('.state-lines', {
    margin: '0',
    paddingLeft: '18px',
});

atLegacy('.state-lines li', {
    padding: '3px 0',
    borderBottom: '1px dashed var(--line)',
    overflowWrap: 'anywhere',
});

atLegacy('.state-lines li:last-child', {
    borderBottom: 'none',
});

atLegacy('.state-item', {
    display: 'grid',
    gridTemplateColumns: 'auto minmax(0, 1fr)',
    gap: '2px 10px',
    padding: '6px 0',
    borderBottom: '1px dashed var(--line)',
});

atLegacy('.state-item:last-child', {
    borderBottom: 'none',
});

/* 状态标记占一列，事项正文与落点各占一行：落点长句不能与正文抢宽（抢了会被挤成一字一行）。 */
atLegacy('.state-item-text', {
    gridColumn: '2',
    minWidth: '0',
    overflowWrap: 'anywhere',
});

atLegacy('.state-item-where', {
    gridColumn: '2',
    fontFamily: 'var(--mono)',
    fontSize: '11px',
    color: 'var(--ink-soft)',
    overflowWrap: 'anywhere',
});

/* 机械核对值里的长文本（整段检测记录）不进表·另起一块呈 */
atLegacy('.state-note', {
    marginTop: '8px',
    padding: '8px 10px',
    border: '1px solid var(--line)',
    borderRadius: 'var(--radius)',
    background: 'var(--surface-2)',
    fontSize: '12px',
    lineHeight: '1.55',
    color: 'var(--ink-soft)',
    overflowWrap: 'anywhere',
});

atLegacy('.state-note-name', {
    display: 'block',
    marginBottom: '4px',
    color: 'var(--ink)',
});

atLegacy('table.grid.table-mech', {
    width: '100%',
    tableLayout: 'auto',
});

/* 偏好屏的抽屉（`.sheet#prefsheet` 里的 `.prefs`）：`shell-legacy-1.css` 里的 `.pcard` 一族负画卡墙，
   块内字段的这两族在旧基线 `platform_page.py:125-128`·逐字节件里还没带过来，照原值补在这里。 */
atLegacy('.prefs .pfld', {
    margin: '3px 0',
    lineHeight: '1.55',
});

atLegacy('.prefs .pfld i', {
    fontStyle: 'normal',
    color: 'var(--ink3)',
    fontSize: 'var(--fs1)',
    marginRight: '6px',
});

atLegacy('.prefs .pftext', {
    padding: '4px 0',
    borderBottom: '1px dashed var(--line)',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
    whiteSpace: 'pre-wrap',
});

atLegacy('.prefs .pftext b', {
    display: 'inline',
    fontWeight: '600',
    color: 'var(--ink)',
});

atLegacy('.desk', {
    '@media': {
        '(max-width: 900px)': {
            gridTemplateColumns: '1fr',
            gridTemplateRows: 'auto auto 1fr auto',
            gridTemplateAreas: "'header' 'nav' 'main' 'status'",
        },
    },
});

atLegacy('.desk-nav', {
    '@media': {
        '(max-width: 900px)': {
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            borderRight: 'none',
            borderBottom: '1px solid var(--line)',
        },
    },
});

atLegacy('.desk-nav button', {
    '@media': {
        '(max-width: 900px)': {
            flex: '0 0 auto',
        },
    },
});

atLegacy('.flow-body', {
    '@media': {
        '(max-width: 900px)': {
            gridTemplateColumns: '1fr',
        },
    },
});

/* 批注面＝审查留痕与状态账（旧「批注管理窗」在新壳上的对应面·第四条写回链）。 */
atLegacy('.filter-group', {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
    margin: '8px 0 0',
});

atLegacy('.filter-chip', {
    border: '1px solid var(--line)',
    background: 'var(--surface)',
    color: 'var(--ink-soft)',
    borderRadius: '999px',
    padding: '3px 10px',
    fontSize: '12px',
    cursor: 'pointer',
});

atLegacy('.filter-chip.active', {
    borderColor: 'var(--accent)',
    color: 'var(--accent)',
    background: 'var(--wash)',
});

atLegacy('.note-row', {
    border: '1px solid var(--line)',
    borderRadius: 'var(--radius)',
    padding: '10px 12px',
    marginBottom: '8px',
    background: 'var(--surface)',
});

atLegacy('.note-row:focus-visible', {
    outline: '2px solid var(--accent)',
    outlineOffset: '1px',
});

atLegacy('.note-head', {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '10px',
    alignItems: 'center',
    fontSize: '12px',
    color: 'var(--ink-soft)',
});

atLegacy('.note-id', {
    fontWeight: '600',
    color: 'var(--ink)',
    fontFamily: 'var(--mono)',
});

atLegacy('.note-quote', {
    marginTop: '6px',
    color: 'var(--ink-soft)',
});

atLegacy('.note-comment', {
    marginTop: '6px',
    whiteSpace: 'pre-wrap',
});

atLegacy('.note-replies', {
    marginTop: '8px',
    paddingLeft: '10px',
    borderLeft: '2px solid var(--line)',
});

atLegacy('.note-reply', {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    fontSize: '12px',
    marginBottom: '4px',
});

atLegacy('.note-reply-by', {
    color: 'var(--accent)',
    fontWeight: '600',
});

atLegacy('.note-reply-at', {
    color: 'var(--ink-soft)',
});

/* 批注录入表单（页面上手写一条批注·划选带引文是下一步）。 */
atLegacy('.note-form', {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    border: '1px solid var(--line)',
    borderRadius: 'var(--radius)',
    background: 'var(--surface)',
    padding: '10px 12px',
    marginBottom: '10px',
});

atLegacy('.note-form-row', {
    display: 'flex',
    gap: '8px',
    alignItems: 'center',
    flexWrap: 'wrap',
});

atLegacy('.note-form-target,\n.note-form-where', {
    border: '1px solid var(--line)',
    borderRadius: '6px',
    padding: '5px 8px',
    font: 'inherit',
    background: 'var(--field)',
    color: 'var(--ink)',
});

atLegacy('.note-form-where', {
    flex: '1 1 260px',
});

atLegacy('.note-form-hint,\n.note-form-keys', {
    fontSize: '12px',
    color: 'var(--ink-soft)',
});

atLegacy('.note-form-quote,\n.note-form-comment', {
    width: '100%',
    font: 'inherit',
    border: '1px solid var(--line)',
    borderRadius: '6px',
    padding: '6px 8px',
});

atLegacy('.note-acts', {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
    marginTop: '8px',
});

atLegacy('.note-edit', {
    display: 'flex',
    gap: '6px',
    alignItems: 'flex-start',
    marginTop: '8px',
});

atLegacy('.note-edit textarea', {
    flex: '1 1 auto',
    minHeight: '64px',
    fontFamily: 'inherit',
    fontSize: '13px',
});

/* 主行动作（这一屏最主要的动作）：朱印描边·不堆重色（旧平台 `.act.pri` 同一档）。 */
atLegacy('.act-btn.act-pri', {
    background: 'transparent',
    borderColor: 'var(--seal)',
    color: 'var(--seal)',
});

atLegacy('.act-btn.act-pri:hover', {
    background: 'var(--seal-soft)',
});

/* 写回 409 后那道「已提醒过·仍要写入」（旧平台同一道）。 */
atLegacy('.conflict-bar', {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    alignItems: 'center',
    marginTop: '8px',
    padding: '8px 10px',
    border: '1px solid var(--warn)',
    borderRadius: '8px',
    fontSize: '12px',
    color: 'var(--warn)',
});

atLegacy('.conflict-msg', {
    flex: '1 1 auto',
    color: 'var(--ink)',
});

atLegacy('.note-acts .act-btn', {
    '@media': {
        '(max-width: 760px)': {
            flex: '0 0 auto',
        },
    },
});

/* 回方案往来框（在条目下方展开·署名可改） */
atLegacy('.note-rf', {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    alignItems: 'flex-start',
    margin: '8px 0 2px',
});

atLegacy('.note-rf-by', {
    font: 'inherit',
    fontSize: '13px',
    padding: '6px 8px',
    border: '1px solid var(--line)',
    borderRadius: '8px',
    width: '128px',
    background: 'var(--surface)',
});

atLegacy('.note-rf-text', {
    font: 'inherit',
    fontSize: '13px',
    lineHeight: '1.6',
    padding: '6px 8px',
    border: '1px solid var(--line)',
    borderRadius: '8px',
    flex: '1 1 320px',
    minHeight: '56px',
    resize: 'vertical',
    background: 'var(--surface)',
});

atLegacy('.note-rf-by:focus-visible,\n.note-rf-text:focus-visible', {
    outline: '2px solid var(--accent)',
    outlineOffset: '1px',
});
