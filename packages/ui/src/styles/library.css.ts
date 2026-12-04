/** M5 从 `styles/library.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·对账见搬迁判据）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-old` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 骨架面＝选型评审台（候选卡片与张力曲线·只呈读数不作结论）。 */
atLegacy('.panel-skeleton', {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
});

atLegacy('.panel-skeleton .panel-bar', {
    flexWrap: 'wrap',
});

atLegacy('.panel-skeleton .panel-body', {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
    gap: '12px',
    alignItems: 'stretch',
});

atLegacy('.sk-card', {
    display: 'flex',
    flexDirection: 'column',
    border: '1px solid var(--line)',
    borderRadius: 'var(--radius)',
    padding: '12px 14px',
    background: 'var(--surface)',
});

atLegacy('.sk-card.chosen', {
    borderColor: 'var(--ok)',
    boxShadow: '0 0 0 1px var(--ok) inset',
});

atLegacy('.sk-card-head', {
    display: 'flex',
    gap: '8px',
    alignItems: 'baseline',
    flexWrap: 'wrap',
});

atLegacy('.sk-card-id', {
    fontFamily: 'var(--mono)',
    fontWeight: '600',
});

atLegacy('.sk-card-title', {
    fontWeight: '600',
});

atLegacy('.sk-spark', {
    display: 'flex',
    gap: '2px',
    alignItems: 'flex-end',
    height: '36px',
    margin: '10px 0',
    borderBottom: '1px solid var(--line)',
});

atLegacy('.sk-spark-bar', {
    flex: '1 1 auto',
    maxWidth: '10px',
    minWidth: '3px',
    background: 'var(--accent)',
    opacity: '0.72',
    borderRadius: '2px 2px 0 0',
});

atLegacy('.sk-field', {
    marginTop: '8px',
});

atLegacy('.sk-field.clamped', {
    cursor: 'pointer',
});

atLegacy('.sk-field.clamped > .sk-field-label::after', {
    content: "' · 点开展开'",
    color: 'var(--accent)',
    fontSize: '11px',
});

atLegacy('.sk-field.clamped.open > .sk-field-label::after', {
    content: "' · 点击收起'",
});

atLegacy('.sk-field.clamped:not(.open) > .sk-field-text', {
    display: '-webkit-box',
    WebkitLineClamp: '3',
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
});

atLegacy('.sk-field-label', {
    fontSize: '12px',
    color: 'var(--ink-soft)',
});

atLegacy('.sk-field-text', {
    whiteSpace: 'pre-wrap',
});

atLegacy('.sk-card-meta', {
    display: 'flex',
    gap: '10px',
    fontSize: '12px',
    color: 'var(--ink-soft)',
    marginTop: '8px',
    flexWrap: 'wrap',
});

atLegacy('.sk-card-acts', {
    marginTop: 'auto',
    paddingTop: '12px',
});

atLegacy('.sk-batches', {
    borderTop: '1px solid var(--line)',
    paddingTop: '10px',
});

atLegacy('.sk-batches-title', {
    fontSize: '12px',
    color: 'var(--ink-soft)',
    marginBottom: '6px',
});

atLegacy('.sk-batch', {
    display: 'flex',
    gap: '10px',
    fontSize: '13px',
    flexWrap: 'wrap',
    marginBottom: '4px',
});

atLegacy('.sk-batch-id', {
    fontWeight: '600',
});

atLegacy('.sk-batch-time', {
    color: 'var(--ink-soft)',
    fontFamily: 'var(--mono)',
    fontSize: '12px',
});

atLegacy('.sk-batch-loc', {
    color: 'var(--ink-soft)',
});

/* 取数失败的屏内提示条（错误不只进底部状态条·§11.5） */
atLegacy('.fetch-fail', {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '6px 10px',
    border: '1px solid var(--error)',
    borderRadius: '8px',
    background: 'var(--tint-todo)',
    color: 'var(--error)',
    fontSize: '13px',
});

atLegacy('.fetch-fail[hidden]', {
    display: 'none',
});

/* 虚拟列表的上下占位：不参与伸缩（否则会被压缩到 0·窗口位置就错了） */
atLegacy('.vlist-pad', {
    flex: '0 0 auto',
});

/* 书目屏：登记里的每一本（当前书标记＋章数）＋建书表单 */
atLegacy('.books-form', {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '10px',
    alignItems: 'center',
    marginBottom: '14px',
});

atLegacy('.books-title', {
    flex: '1 1 320px',
    maxWidth: '460px',
    padding: '8px 10px',
    font: 'inherit',
    fontSize: '14px',
    color: 'var(--ink)',
    background: 'var(--surface)',
    border: '1px solid var(--line)',
    borderRadius: 'var(--radius)',
});

atLegacy('.books-title:focus-visible', {
    outline: '2px solid var(--accent)',
    outlineOffset: '1px',
});

atLegacy('.books-hint', {
    fontSize: '12px',
    color: 'var(--ink-soft)',
});

atLegacy('.books-list', {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
    gap: '12px',
});

atLegacy('.books-card', {
    maxWidth: '560px',
    padding: '12px 14px',
    background: 'var(--surface)',
    border: '1px solid var(--line)',
    borderRadius: 'var(--radius)',
});

atLegacy('.books-card.cur', {
    borderColor: 'var(--accent)',
    boxShadow: '0 0 0 2px var(--bg)',
});

atLegacy('.books-head', {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    alignItems: 'baseline',
});

atLegacy('.books-name', {
    fontSize: '15px',
    fontWeight: '600',
});

atLegacy('.books-chip', {
    fontSize: '11px',
    padding: '2px 6px',
    borderRadius: '999px',
});

atLegacy('.books-chip.chip-cur', {
    color: 'var(--accent)',
    background: 'var(--surface-2)',
});

atLegacy('.books-count', {
    fontSize: '12px',
    color: 'var(--ink-soft)',
});

atLegacy('.books-sub', {
    marginTop: '6px',
    fontSize: '12px',
    color: 'var(--ink-soft)',
    overflowWrap: 'anywhere',
});

atLegacy('.books-prose', {
    marginTop: '6px',
    fontSize: '13px',
    lineHeight: '1.6',
    color: 'var(--ink)',
    overflowWrap: 'anywhere',
});

/* 轻量 Markdown 只读渲染（只换形状不改字） */
atLegacy('.md-body', {
    fontSize: '14px',
    lineHeight: '1.75',
});

atLegacy('.md-body p', {
    margin: '0 0 10px',
});

atLegacy('.md-body code', {
    fontFamily: 'var(--mono)',
    fontSize: '12.5px',
    background: 'var(--layer2)',
    padding: '1px 4px',
    borderRadius: '4px',
});

atLegacy('.md-h', {
    margin: '14px 0 8px',
    lineHeight: '1.4',
});

atLegacy('.md-h1', {
    fontSize: '20px',
});

atLegacy('.md-h2', {
    fontSize: '17px',
});

atLegacy('.md-h3', {
    fontSize: '15px',
});

atLegacy('.md-h4,\n.md-h5,\n.md-h6', {
    fontSize: '14px',
});

atLegacy('.md-list', {
    margin: '0 0 10px',
    paddingLeft: '22px',
});

atLegacy('.md-list li', {
    margin: '2px 0',
});

atLegacy('.md-quote', {
    margin: '0 0 10px',
    padding: '6px 12px',
    borderLeft: '3px solid var(--line)',
    color: 'var(--ink-soft)',
});

atLegacy('.md-hr', {
    border: 'none',
    borderTop: '1px solid var(--line)',
    margin: '14px 0',
});

atLegacy('.md-code', {
    fontFamily: 'var(--mono)',
    fontSize: '12.5px',
    background: 'var(--layer2)',
    padding: '10px 12px',
    borderRadius: '8px',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    margin: '0 0 10px',
});

atLegacy('.md-table', {
    borderCollapse: 'collapse',
    margin: '0 0 10px',
    width: '100%',
    fontSize: '13px',
});

atLegacy('.md-table th,\n.md-table td', {
    border: '1px solid var(--line)',
    padding: '5px 8px',
    textAlign: 'left',
    verticalAlign: 'top',
});

atLegacy('.md-table th', {
    background: 'var(--layer2)',
});

atLegacy('.md-link', {
    color: 'var(--accent)',
    textDecoration: 'underline',
});
