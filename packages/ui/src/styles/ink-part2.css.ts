/** ink.css 拆分的第 2 段：按原文件内的规则顺序接着排。 */
/** M5 从 `styles/ink.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·对账见搬迁判据）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-old` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

atLegacy('.dcurve', {
    vars: {
        '--cvpad': '22px',
    },
    background: 'transparent',
    padding: '10px var(--cvpad) 6px',
    flex: '0 0 auto',
    overflow: 'hidden',
});

atLegacy('body[data-curve="off"] .dcurve', {
    display: 'none',
});

atLegacy('.cv-line', {
    fill: 'none',
    stroke: 'var(--amber)',
    strokeWidth: '1.6',
});

/* 曲线下方：一层往下渐隐的暖墨面 */
atLegacy('.cv-area', {
    fill: 'url(#cv-wash)',
});

atLegacy('.cv-wash-a', {
    stopColor: 'var(--amber)',
    stopOpacity: '.26',
});

atLegacy('.cv-wash-b', {
    stopColor: 'var(--amber)',
    stopOpacity: '.07',
});

/* 曲线图窗口的下边缘：与曲线图区域同宽的一条琥珀边缘色（两头不渐隐）*/
atLegacy('.dcurve::after', {
    content: "''",
    position: 'absolute',
    left: 'var(--cvpad)',
    right: 'var(--cvpad)',
    bottom: '0',
    height: '2px',
    background: 'var(--amber)',
    opacity: '.85',
});

atLegacy('.cv-pt', {
    fill: 'var(--amber)',
});

atLegacy('.cv-pt.ok', {
    fill: 'var(--ok)',
});

/* 当前被选中的拍：柔和的夕阳黄昏色（与已验收的绿、未验收的赭墨区分开）*/
atLegacy('.cv-pt.cur', {
    fill: 'var(--dusk)',
    stroke: 'var(--amber)',
    strokeWidth: '1.4',
    filter: 'drop-shadow(0 0 5px rgba(224,163,90,.7))',
});

atLegacy('.cv-pt.ok.cur', {
    fill: 'var(--dusk)',
    stroke: 'var(--ok)',
    strokeWidth: '1.6',
});

atLegacy('.cv-badge', {
    fill: 'var(--warn)',
});

atLegacy('.cv-blab', {
    fill: 'var(--bg)',
    fontSize: '9px',
});

atLegacy('.cv-grid', {
    stroke: 'var(--line)',
});

atLegacy('.cv-batch', {
    stroke: 'var(--line2)',
    strokeDasharray: '2 4',
});

atLegacy('.cv-lab', {
    fill: 'var(--ink3)',
    fontSize: '10px',
    fontFamily: 'var(--sans)',
});

atLegacy('.cv-key', {
    display: 'inline-flex',
    gap: '5px',
    alignItems: 'center',
    marginRight: '14px',
    fontSize: '10px',
    color: 'var(--ink3)',
    letterSpacing: '.08em',
});

atLegacy('.dtbar', {
    padding: '10px 26px',
});

atLegacy('.cchip', {
    padding: '4px 11px',
    fontSize: 'var(--fs2)',
    borderColor: 'transparent',
    background: 'transparent',
    color: 'var(--ink3)',
    position: 'relative',
    borderRadius: '2px',
});

atLegacy('.cchip:hover', {
    color: 'var(--ink)',
    background: 'var(--wash)',
});

atLegacy('.cchip .cdot', {
    display: 'inline-block',
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    marginRight: '7px',
    verticalAlign: '1px',
});

atLegacy('.cchip.arch .cdot', {
    background: 'var(--ok)',
});

atLegacy('.cchip.design .cdot', {
    background: 'var(--warn)',
});

atLegacy('.cchip.written .cdot', {
    background: 'var(--info)',
});

atLegacy('.cchip.none .cdot', {
    background: 'transparent',
    border: '1px solid var(--ink3)',
});

atLegacy('.cchip.on', {
    background: 'transparent',
    color: 'var(--ink)',
    borderColor: 'var(--seal)',
});

atLegacy('.cchip .ccnt', {
    background: 'transparent',
    color: 'var(--warn)',
    marginLeft: '7px',
    fontFamily: 'var(--mono)',
});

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
