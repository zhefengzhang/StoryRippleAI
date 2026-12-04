/** M5 从 `styles/check.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·对账见搬迁判据）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-old` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 验收台账屏（第十二屏）＝段与拍的判定汇总·一份功能域一份样式（中心文件不随功能增长·§十七 1）。 */
atLegacy('.panel-check', {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
});

atLegacy('.ck-search', {
    flex: '0 1 240px',
    padding: '6px 10px',
    font: 'inherit',
    fontSize: '13px',
    color: 'var(--ink)',
    background: 'var(--surface)',
    border: '1px solid var(--line)',
    borderRadius: '6px',
});

atLegacy('.ck-search:focus-visible', {
    outline: '2px solid var(--accent)',
    outlineOffset: '1px',
});

atLegacy('.ck-body', {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
});

/* 汇总行的读数各自成块：窄屏下换行落在读数之间（不把「设计件归档 25」拆到两行） */
atLegacy('.panel-check .panel-summary', {
    display: 'inline-flex',
    flexWrap: 'wrap',
    gap: '2px 12px',
});

atLegacy('.ck-stat', {
    whiteSpace: 'nowrap',
});

atLegacy('.ck-section', {
    margin: '10px 0 2px',
    fontSize: '13px',
    fontWeight: '600',
    color: 'var(--ink-soft)',
});

atLegacy('.ck-none', {
    fontSize: '12px',
    color: 'var(--ink-soft)',
});

atLegacy('.ck-row', {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    padding: '10px 12px',
    background: 'var(--surface)',
    border: '1px solid var(--line)',
    borderRadius: 'var(--radius)',
});

atLegacy('.ck-row:focus-visible', {
    outline: '2px solid var(--accent)',
    outlineOffset: '1px',
});

atLegacy('.ck-row.ck-void', {
    borderColor: 'var(--warn)',
});

atLegacy('.ck-head', {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '10px',
    alignItems: 'center',
});

atLegacy('.ck-kind', {
    fontSize: '11px',
    padding: '1px 6px',
    borderRadius: '999px',
    border: '1px solid var(--line)',
    color: 'var(--ink-soft)',
});

atLegacy('.ck-kind-beat', {
    color: 'var(--accent)',
    borderColor: 'var(--accent)',
});

atLegacy('.ck-label', {
    fontFamily: 'var(--mono)',
    fontSize: '13px',
    fontWeight: '600',
});

atLegacy('.ck-at', {
    fontSize: '12px',
    color: 'var(--ink-soft)',
});

atLegacy('.ck-excerpt', {
    fontSize: '13px',
    lineHeight: '1.6',
    overflowWrap: 'anywhere',
});

atLegacy('.ck-meta', {
    fontFamily: 'var(--mono)',
    fontSize: '11px',
    color: 'var(--ink-soft)',
});

atLegacy('.ck-search', {
    '@media': {
        '(max-width: 980px)': {
            flex: '1 1 100%',
        },
    },
});

atLegacy('.ck-head', {
    '@media': {
        '(max-width: 980px)': {
            gap: '8px',
        },
    },
});
