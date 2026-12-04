/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**骨架评审台：候选卡、详情、动作与状态**这一段。
 *  由 `legacy-3.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* ---------- 骨架评审台 ---------- */
atLegacy('.sbk2', {
    maxWidth: '1000px',
    margin: '16px auto 8px',
    padding: '14px 16px 16px',
    border: '1px solid var(--line2)',
    borderRadius: '11px',
    background: 'var(--on)',
});
atLegacy('.sbk2-h', {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flexWrap: 'wrap',
});
atLegacy('.sbk2-h>b', {
    fontFamily: 'var(--serif)',
    fontSize: '15px',
    fontWeight: '600',
    letterSpacing: '.03em',
    color: 'var(--ink)',
});
atLegacy('.sbk2-h>em', {
    fontStyle: 'normal',
    fontSize: '10px',
    color: 'var(--ink3)',
    fontFamily: 'var(--mono)',
});
atLegacy('.sbk2-switch', {
    marginLeft: 'auto',
    display: 'inline-flex',
    border: '1px solid var(--line2)',
    borderRadius: '8px',
    overflow: 'hidden',
    flex: '0 0 auto',
});
atLegacy('.sbk2-switch .act', {
    border: '0',
    borderRadius: '0',
    background: 'transparent',
    minHeight: '24px',
    padding: '2px 12px',
});
atLegacy('.sbk2-switch .act+.act', {
    borderLeft: '1px solid var(--line)',
});
atLegacy('.sbk2-switch .act.on', {
    background: 'var(--layer3)',
    color: 'var(--ink)',
    fontWeight: '600',
});
atLegacy('.sbk2-note', {
    marginTop: '9px',
    padding: '7px 10px',
    borderLeft: '3px solid var(--seal)',
    borderRadius: '0 6px 6px 0',
    background: 'var(--wash)',
    fontSize: '11px',
    lineHeight: '1.75',
    color: 'var(--ink2)',
    overflow: 'hidden',
    display: '-webkit-box',
    WebkitLineClamp: '2',
    WebkitBoxOrient: 'vertical',
});
atLegacy('.sbk2-body', {
    display: 'grid',
    gridTemplateColumns: '238px minmax(0,1fr)',
    gap: '16px',
    marginTop: '13px',
});
atLegacy('.sbk2-body', {
    '@media': {
        '(max-width:840px)': {
            gridTemplateColumns: 'minmax(0,1fr)',
        },
    },
});
atLegacy('.sbk2-list', {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    minWidth: '0',
});
atLegacy('.sbk2-c', {
    display: 'grid',
    gridTemplateColumns: 'auto minmax(0,1fr)',
    gap: '5px 8px',
    alignItems: 'center',
    padding: '9px 10px',
    border: '1px solid var(--line)',
    borderRadius: '9px',
    background: 'var(--layer)',
    textAlign: 'left',
    font: 'inherit',
    color: 'var(--ink2)',
    cursor: 'pointer',
});
atLegacy('.sbk2-c:hover', {
    borderColor: 'var(--line2)',
});
atLegacy('.sbk2-c.on', {
    borderColor: 'var(--seal)',
    background: 'var(--on)',
    boxShadow: '0 0 0 1.5px var(--accent-soft)',
});
atLegacy('.sbk2-c>.tt', {
    gridColumn: '2',
    fontSize: '12px',
    color: 'var(--ink)',
    lineHeight: '1.5',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
});
atLegacy('.sbk2-c>.mt', {
    gridColumn: '1/-1',
    fontSize: '10px',
    color: 'var(--ink3)',
});
atLegacy('.sbk2-c>.mt b', {
    fontFamily: 'var(--mono)',
    color: 'var(--ink2)',
    fontWeight: '600',
});
atLegacy('.sbk2-c>.spark', {
    gridColumn: '1/-1',
});
atLegacy('.oid', {
    display: 'inline-block',
    minWidth: '22px',
    textAlign: 'center',
    padding: '0 5px',
    borderRadius: '4px',
    fontFamily: 'var(--mono)',
    fontSize: '10px',
    fontStyle: 'normal',
    letterSpacing: '.04em',
    background: 'var(--ink3)',
    color: 'var(--on)',
});
atLegacy('.sbk2-c.on .oid,.sbk2-dh .oid', {
    background: 'var(--seal)',
});
atLegacy('.sbk2-c.picked .oid', {
    background: 'var(--ok)',
});
atLegacy('.spark', {
    display: 'flex',
    alignItems: 'flex-end',
    gap: '2px',
    height: '16px',
    minWidth: '0',
    overflow: 'hidden',
    width: '100%',
});
atLegacy('.spark>i', {
    flex: '1 1 0',
    maxWidth: '7px',
    height: 'var(--h,20%)',
    minHeight: '2px',
    background: 'var(--ink3)',
    opacity: '.45',
    borderRadius: '1px',
});
atLegacy('.spark.big', {
    height: '32px',
    gap: '3px',
});
atLegacy('.spark.big>i', {
    maxWidth: '11px',
    opacity: '.6',
    background: 'var(--seal)',
});
atLegacy('.spark.none', {
    height: '16px',
});
atLegacy('.sbk2-d', {
    minWidth: '0',
    borderLeft: '1px solid var(--line)',
    paddingLeft: '18px',
});
atLegacy('.sbk2-d', {
    '@media': {
        '(max-width:840px)': {
            borderLeft: '0',
            paddingLeft: '0',
            borderTop: '1px solid var(--line)',
            paddingTop: '13px',
        },
    },
});
atLegacy('.sbk2-dh', {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap',
});
atLegacy('.sbk2-dh>h4', {
    margin: '0',
    fontFamily: 'var(--serif)',
    fontSize: '15px',
    fontWeight: '600',
    letterSpacing: '.02em',
    color: 'var(--ink)',
});
atLegacy('.sbk2-dh>.met', {
    fontSize: '10.5px',
    color: 'var(--ink3)',
    fontFamily: 'var(--mono)',
});
atLegacy('.sbk2-dh>.pk', {
    fontStyle: 'normal',
    fontSize: '10px',
    color: 'var(--ok)',
    border: '1px solid var(--ok)',
    borderRadius: '99px',
    padding: '0 7px',
});
atLegacy('.sbk2-angle', {
    margin: '8px 0 0',
    fontFamily: 'var(--serif)',
    fontSize: '12.5px',
    lineHeight: '1.85',
    color: 'var(--ink2)',
});
atLegacy('.sbk2-facts', {
    marginTop: '10px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
});
atLegacy('.sbk2-f', {
    display: 'grid',
    gridTemplateColumns: '62px minmax(0,1fr)',
    gap: '9px',
    fontSize: '11.5px',
    lineHeight: '1.75',
});
atLegacy('.sbk2-f>i', {
    fontStyle: 'normal',
    fontSize: '10px',
    letterSpacing: '.04em',
    color: 'var(--ink3)',
    paddingTop: '2px',
});
atLegacy('.sbk2-f>span', {
    color: 'var(--ink2)',
    minWidth: '0',
    wordBreak: 'break-word',
});
atLegacy('.sbk2-terms', {
    display: 'flex',
    gap: '5px',
    flexWrap: 'wrap',
    marginTop: '9px',
});
atLegacy('.sbk2-terms>span', {
    fontSize: '10px',
    color: 'var(--ink2)',
    border: '1px dashed var(--line2)',
    borderRadius: '99px',
    padding: '0 7px',
});
atLegacy('.sbk2-tens', {
    display: 'flex',
    alignItems: 'flex-end',
    gap: '10px',
    marginTop: '12px',
    paddingTop: '9px',
    borderTop: '1px dashed var(--line)',
});
atLegacy('.sbk2-tens>i', {
    fontStyle: 'normal',
    fontSize: '10px',
    letterSpacing: '.12em',
    color: 'var(--ink3)',
    flex: 'none',
});
atLegacy('.sbk2-tens>em', {
    fontStyle: 'normal',
    fontFamily: 'var(--mono)',
    fontSize: '10px',
    color: 'var(--ink3)',
    marginLeft: 'auto',
});
atLegacy('.sbk2-beats', {
    listStyle: 'none',
    margin: '11px 0 0',
    padding: '0',
    borderTop: '1px solid var(--line)',
});
atLegacy('.sbk2-beats>li', {
    display: 'grid',
    gridTemplateColumns: '46px minmax(0,1fr) auto',
    gap: '10px',
    padding: '8px 0',
    borderBottom: '1px solid var(--line)',
    alignItems: 'start',
});
atLegacy('.sbk2-beats>li>b', {
    fontFamily: 'var(--mono)',
    fontSize: '10.5px',
    color: 'var(--ink3)',
    fontWeight: '400',
    paddingTop: '3px',
});
atLegacy('.sbk2-beats .bt', {
    display: 'block',
    fontSize: '12.5px',
    color: 'var(--ink)',
    lineHeight: '1.6',
});
atLegacy('.sbk2-beats .bs', {
    display: 'block',
    fontSize: '11px',
    color: 'var(--ink2)',
    lineHeight: '1.75',
    marginTop: '2px',
});
atLegacy('.tq', {
    display: 'inline-flex',
    gap: '2px',
    paddingTop: '6px',
});
atLegacy('.tq>i', {
    width: '4px',
    height: '4px',
    borderRadius: '50%',
    background: 'var(--line2)',
});
atLegacy('.tq>i.on', {
    background: 'var(--amber)',
});
atLegacy('.sbk2-nobeat', {
    marginTop: '11px',
    padding: '9px 11px',
    border: '1px dashed var(--line2)',
    borderRadius: '8px',
    fontSize: '11px',
    lineHeight: '1.7',
    color: 'var(--ink3)',
});
atLegacy('.sbk2-acts', {
    display: 'flex',
    gap: '8px',
    justifyContent: 'flex-end',
    marginTop: '14px',
    flexWrap: 'wrap',
});
atLegacy('.sbk2-done', {
    fontSize: '11px',
    color: 'var(--ok)',
    alignSelf: 'center',
    marginRight: 'auto',
});
atLegacy('.sbk2-confirm', {
    marginTop: '14px',
    padding: '11px 13px',
    border: '1px solid var(--seal)',
    borderRadius: '9px',
    background: 'rgba(184,64,44,.06)',
});
atLegacy('.sbk2-confirm>b', {
    display: 'block',
    fontFamily: 'var(--serif)',
    fontSize: '12.5px',
    color: 'var(--ink)',
    letterSpacing: '.02em',
});
atLegacy('.sbk2-confirm>span', {
    display: 'block',
    marginTop: '4px',
    fontSize: '11px',
    lineHeight: '1.75',
    color: 'var(--ink2)',
});
atLegacy('.sbk2-confirm>div', {
    display: 'flex',
    gap: '8px',
    justifyContent: 'flex-end',
    marginTop: '10px',
});
