/** M5 从 `styles/overview.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·对账见搬迁判据）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-old` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 章况总览屏（第十三屏）＝全书每章一行读数·一份功能域一份样式（§十七 1）。 */
atLegacy('.panel-chapterstatus', {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
});

atLegacy('.cs-search', {
    flex: '0 1 200px',
    padding: '6px 10px',
    font: 'inherit',
    fontSize: '13px',
    color: 'var(--ink)',
    background: 'var(--surface)',
    border: '1px solid var(--line)',
    borderRadius: '6px',
});

atLegacy('.cs-search:focus-visible', {
    outline: '2px solid var(--accent)',
    outlineOffset: '1px',
});

/* 汇总行的读数各自成块：窄屏下换行落在读数之间 */
atLegacy('.panel-chapterstatus .panel-summary', {
    display: 'inline-flex',
    flexWrap: 'wrap',
    gap: '2px 12px',
});

atLegacy('.cs-stat', {
    whiteSpace: 'nowrap',
});

atLegacy('.cs-body', {
    overflowX: 'auto',
});

atLegacy('table.grid.table-chapterstatus', {
    minWidth: '1240px',
});

atLegacy('table.grid.table-chapterstatus th.cs-chapter', {
    textAlign: 'left',
    fontFamily: 'var(--mono)',
    fontSize: '13px',
    whiteSpace: 'nowrap',
});

atLegacy('table.grid.table-chapterstatus tbody tr', {
    cursor: 'pointer',
});

atLegacy('table.grid.table-chapterstatus tbody tr:hover', {
    background: 'var(--surface-2)',
});

atLegacy('table.grid.table-chapterstatus tbody tr:focus-visible', {
    outline: '2px solid var(--accent)',
    outlineOffset: '-2px',
});

atLegacy('.cs-num', {
    textAlign: 'right',
    fontVariantNumeric: 'tabular-nums',
    whiteSpace: 'nowrap',
});

atLegacy('.cs-zero', {
    textAlign: 'right',
    color: 'var(--ink-soft)',
    fontVariantNumeric: 'tabular-nums',
    whiteSpace: 'nowrap',
});

atLegacy('.cs-clear', {
    textAlign: 'right',
    color: 'var(--ok)',
    fontVariantNumeric: 'tabular-nums',
    whiteSpace: 'nowrap',
});

/* 欠账类列的非零值（待验收／作废／未收口批注／十一歩待处理）标橙·一眼看出该去哪一章 */
atLegacy('.cs-warn', {
    textAlign: 'right',
    color: 'var(--warn)',
    fontVariantNumeric: 'tabular-nums',
    whiteSpace: 'nowrap',
});

atLegacy('tr.cs-totals th,\ntr.cs-totals td', {
    fontWeight: '600',
    background: 'var(--surface-2)',
});

atLegacy('.cs-state', {
    fontSize: '12px',
    color: 'var(--ink-soft)',
    overflowWrap: 'anywhere',
});

atLegacy('.cs-files', {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '4px',
});

atLegacy('.cs-file', {
    fontSize: '11px',
    padding: '1px 6px',
    borderRadius: '999px',
    border: '1px solid var(--line)',
});

atLegacy('.cs-file.on', {
    color: 'var(--ink-soft)',
});

atLegacy('.cs-file.off', {
    color: 'var(--warn)',
    borderColor: 'var(--warn)',
});

atLegacy('.cs-search', {
    '@media': {
        '(max-width: 980px)': {
            flex: '1 1 100%',
        },
    },
});
