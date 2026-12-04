/** 旧平台「纸墨」层（手写件·令牌与纸面·逐字节搬进来）——这一段装的是**右侧常驻栏（只留你写的那一句）、书签式收起入口、浮层与抽屉、状态条与角标**。
 *  由 `ink.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* ---------- 右侧常驻栏：只留「你写的那一句」 ---------- */
atLegacy('#airail', {
    background: 'var(--layer)',
    borderLeft: 'none',
});
atLegacy('#airail::before', {
    content: "''",
    position: 'absolute',
    left: '0',
    top: '0',
    bottom: '0',
    width: '1px',
    opacity: '.75',
    background: 'linear-gradient(180deg,transparent,var(--line) 12%,var(--line2) 50%,var(--line) 88%,transparent)',
});
atLegacy('body[data-rail="off"] #airail::before', {
    display: 'none',
});
atLegacy('.ar-h', {
    padding: '12px 14px',
    background: 'transparent',
    borderBottom: '1px solid var(--line)',
});
atLegacy('.ar-h b', {
    fontFamily: 'var(--serif)',
    fontWeight: '400',
    letterSpacing: '.16em',
    fontSize: 'var(--fs3)',
    color: 'var(--ink)',
});
atLegacy('.ar-fold', {
    borderColor: 'transparent',
    color: 'var(--ink3)',
});
atLegacy('.ar-fold:hover', {
    borderColor: 'var(--line2)',
    background: 'var(--wash)',
    color: 'var(--ink)',
});
atLegacy('.ar-cnt:hover', {
    borderColor: 'var(--line2)',
});
atLegacy('.ar-cnt.on', {
    background: 'transparent',
    borderColor: 'var(--line2)',
});
/* 收起态的唯一入口：贴在纸边上的书签（竖排字·带待处理条数） */
atLegacy('.ar-tab', {
    background: 'var(--layer)',
    borderColor: 'var(--line2)',
    color: 'var(--ink2)',
    borderRadius: '3px 0 0 3px',
});
atLegacy('.ar-tab:hover', {
    background: 'var(--layer2)',
    borderColor: 'var(--ink3)',
    color: 'var(--ink)',
});
atLegacy('.ar-tab-txt', {
    fontFamily: 'var(--serif)',
    letterSpacing: '.16em',
    lineHeight: '1.2',
});
atLegacy('.ar-tab-n', {
    background: 'var(--warn)',
    color: '#f7f1e6',
});
atLegacy('.ar-tab.zero .ar-tab-n', {
    background: 'transparent',
    borderColor: 'var(--line2)',
    color: 'var(--ink3)',
});
atLegacy('.ar-list', {
    padding: '12px 14px',
});
atLegacy('.nitem', {
    background: 'transparent',
    border: 'none',
    borderLeft: '1px solid var(--accent)',
    borderRadius: '0',
    padding: '10px 0 12px 14px',
    margin: '0 0 18px',
});
atLegacy('.nitem.hold', {
    opacity: '.45',
    borderLeftColor: 'var(--line2)',
});
atLegacy('.ni-h', {
    gap: '10px',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    letterSpacing: '.08em',
});
atLegacy('.ni-q', {
    margin: '8px 0 6px',
    padding: '0',
    borderLeft: 'none',
    background: 'transparent',
    color: 'var(--ink3)',
    fontSize: 'var(--fs2)',
    lineHeight: '1.7',
    maxHeight: '2.6em',
    overflow: 'hidden',
    fontFamily: 'var(--serif)',
});
atLegacy('.ni-c', {
    fontSize: 'var(--fs3)',
    lineHeight: '1.9',
    color: 'var(--ink)',
});
atLegacy('.ni-rec', {
    marginTop: '10px',
    paddingTop: '0',
    borderTop: 'none',
});
atLegacy('.ni-rc', {
    color: 'var(--ink2)',
});
atLegacy('.ni-acts', {
    gap: '2px',
    marginTop: '10px',
    opacity: '.35',
    transition: 'opacity .25s',
});
atLegacy('.nitem:hover .ni-acts', {
    opacity: '1',
});
atLegacy('.ni-acts .act', {
    borderColor: 'transparent',
    padding: '3px 8px',
    fontSize: '11px',
});
atLegacy('.ar-ai', {
    background: 'transparent',
    borderTop: '1px solid var(--line)',
});
/* ---------- 浮层与抽屉：纸上浮纸 ---------- */
atLegacy('.det,.sheet,.notebox', {
    background: 'var(--layer)',
    border: '1px solid var(--line2)',
    borderRadius: '3px',
    boxShadow: '0 18px 50px var(--shade)',
});
atLegacy('.det .dh,.sheet .sh', {
    background: 'var(--layer2)',
});
atLegacy('.toast', {
    background: 'var(--layer3)',
    border: '1px solid var(--line2)',
    color: 'var(--ink)',
    borderRadius: '2px',
});
/* ---------- 状态条与角标：最低存在感 ---------- */
atLegacy('.status', {
    color: 'var(--ink3)',
    fontSize: '10px',
    letterSpacing: '.06em',
});
atLegacy('.status b', {
    color: 'var(--ink2)',
});
atLegacy('.proto-badge', {
    background: 'var(--layer)',
    borderColor: 'var(--line2)',
    fontFamily: 'var(--sans)',
    boxShadow: '0 8px 26px var(--shade)',
});
atLegacy('.proto-badge .dot', {
    background: 'var(--amber)',
});
