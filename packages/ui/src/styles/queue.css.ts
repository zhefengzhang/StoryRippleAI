/** M5 从 `styles/queue.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·对账见搬迁判据）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-old` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 会话请求屏＝台账行一块一块（页面交给创作会话去落的件·回件到没到是现算的派生态） */
atLegacy('.panel-sessreq', {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
});

/* 汇总行的读数各自成块：窄屏下换行落在读数之间（不把「队列指纹 3f2a…」拆到两行） */
atLegacy('.panel-sessreq .panel-summary', {
    display: 'inline-flex',
    flexWrap: 'wrap',
    gap: '2px 12px',
});

atLegacy('.sq-stat', {
    whiteSpace: 'nowrap',
});

atLegacy('.sq-search', {
    flex: '0 0 auto',
    width: '220px',
    padding: '4px 8px',
    border: '1px solid var(--line)',
    borderRadius: 'var(--radius)',
    background: 'var(--surface)',
    color: 'var(--ink)',
    font: 'inherit',
});

/* 加一条的表单：一行控件排开，窄屏换行 */
/* `hidden` 属性会被下面的 `display: flex` 盖掉（CSS 优先级高于 UA 的 `[hidden]`）——显式让位 */
atLegacy('.sq-form[hidden]', {
    display: 'none',
});

atLegacy('.sq-form', {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 10px',
    border: '1px dashed var(--line)',
    borderRadius: 'var(--radius)',
    background: 'var(--surface)',
});

atLegacy('.sq-form-kind,\n.sq-form-name,\n.sq-form-title,\n.sq-form-expect,\n.sq-form-expectid', {
    padding: '4px 8px',
    border: '1px solid var(--line)',
    borderRadius: 'var(--radius)',
    background: 'var(--bg)',
    color: 'var(--ink)',
    font: 'inherit',
});

atLegacy('.sq-form-name', {
    width: '150px',
});

atLegacy('.sq-form-title', {
    width: '150px',
});

atLegacy('.sq-form-expect', {
    flex: '1 1 200px',
    minWidth: '160px',
});

atLegacy('.sq-form-expectid', {
    width: '150px',
});

atLegacy('.sq-body', {
    display: 'flex',
    flex: '1 1 auto',
    overflowY: 'auto',
    flexDirection: 'column',
    gap: '6px',
});

atLegacy('.sq-row', {
    display: 'grid',
    flex: '0 0 auto',
    gridTemplateColumns: 'minmax(0, 1fr) auto',
    alignItems: 'center',
    gap: '4px 10px',
    padding: '8px 10px',
    border: '1px solid var(--line)',
    borderRadius: 'var(--radius)',
    background: 'var(--surface)',
});

/* 行头与详情各占左格·动作钮在右格垂直居中（不要拖到第三行、把行顶高） */
atLegacy('.sq-head,\n.sq-detail', {
    gridColumn: '1',
    minWidth: '0',
});

atLegacy('.sq-row:focus,\n.sq-row:focus-visible', {
    borderColor: 'var(--accent)',
    outline: '2px solid var(--accent)',
    outlineOffset: '1px',
});

atLegacy('.sq-head', {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '8px',
});

atLegacy('.sq-kind', {
    flex: '0 0 auto',
    padding: '1px 6px',
    border: '1px solid var(--line)',
    borderRadius: 'var(--radius)',
    color: 'var(--ink-soft)',
    fontSize: '12px',
});

atLegacy('.sq-title', {
    minWidth: '0',
    overflowWrap: 'anywhere',
    fontWeight: '600',
});

atLegacy('.sq-chip', {
    flex: '0 0 auto',
    padding: '1px 6px',
    border: '1px solid var(--line)',
    borderRadius: 'var(--radius)',
    color: 'var(--ink-soft)',
    fontSize: '12px',
});

atLegacy('.chip-sent', {
    borderColor: 'var(--accent)',
    color: 'var(--accent)',
});

atLegacy('.chip-manual', {
    borderColor: 'var(--warn)',
    color: 'var(--warn)',
});

atLegacy('.chip-bad', {
    borderColor: 'var(--error)',
    color: 'var(--error)',
});

atLegacy('.chip-met', {
    borderColor: 'var(--ok)',
    color: 'var(--ok)',
});

atLegacy('.sq-at', {
    flex: '0 0 auto',
    color: 'var(--ink-soft)',
    fontFamily: 'var(--mono)',
    fontSize: '12px',
    fontVariantNumeric: 'tabular-nums',
    whiteSpace: 'nowrap',
});

atLegacy('.sq-detail', {
    color: 'var(--ink-soft)',
    overflowWrap: 'anywhere',
});

atLegacy('.sq-acts', {
    display: 'flex',
    gridColumn: '2',
    gridRow: '1 / span 2',
    flexWrap: 'wrap',
    gap: '6px',
    justifyContent: 'flex-end',
});
