/** M5 从 `styles/review.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·对账见搬迁判据）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-old` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 旧版「十三歩／任务列表」那一族已删（`flow-step`／`flow-step-no`／`-name`／`-open`／`-done`／`flow-tasks`／`flow-task*` 共 16 条）：
   全仓零产出者（两种口径都核过：按挂法搜、把全仓任意字符串里的词计入）·新平台的流程面在 `desk/deskFlow.ts`·用另一套类名。 */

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

/* 旧版流程面的胶囊与旧状态面那一整段已删（`flow-chip`／`flow-flip`含 `:hover`／`chip-done`／`-partial`／`-todo`／`-unknown`／`-na`／
   `state-grid`／`state-lines`含 `li`／`state-item`／`-text`／`-where`／`state-note`／`-name`）：全仓零产出者（按挂法搜与
   全仓字符串两种口径都核过）。新平台的状态读数在创作事实屏与自检面里、用另一套类名。 */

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

/* `.desk-nav` 的两条响应式规则已随工作台壳一族删除（零产出者·见 `styles/base.css.ts`）。 */

/* `.flow-body` 的响应式已删（零产出者·旧版流程面那一层）。 */

/* 批注面＝审查留痕与状态账（旧「批注管理窗」在新壳上的对应面·第四条写回链）。 */
/* `.filter-group` 已删（零产出者）。批注面的筛选在 `notes/filterMenu.ts`·用的是 `.filter-chip` 那一套（保留）。 */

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
