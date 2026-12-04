/** 旧平台改版层手写件（旧 `layer.css`）拆成的三段之一——逐字节移植：拆段只为单文件行数，拼回来与旧件逐字节相同。
 *  这一段＝管理页／面板／资产卡那一族规则。
 *  M5 由 `scripts/migrate-legacy-css.mts` 从旧件机械搬进 TS（选择器与声明值原样·只做属性名驼峰化·注释原样带过去）；
 *  挂 `legacy-old` 层是为了保住与别的规则「同层内先后＋特异性」的胜负关系（`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { globalKeyframes } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* ---------- 原型角标 ---------- */
atLegacy('.proto-badge', {
    position: 'fixed',
    right: '12px',
    bottom: '34px',
    zIndex: '60',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '7px 10px',
    fontSize: '11px',
    color: 'var(--ink2)',
    background: 'rgba(18,24,31,.92)',
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    boxShadow: '0 8px 26px rgba(0,0,0,.45)',
    letterSpacing: '.02em',
});
atLegacy('.proto-badge b', {
    color: 'var(--ink)',
    fontWeight: '600',
});
atLegacy('.proto-badge a', {
    color: 'var(--accent)',
    textDecoration: 'none',
    borderBottom: '1px dotted var(--accent)',
});
atLegacy('.proto-badge .dot', {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    background: 'var(--warn)',
});
/* 会话管理窗已删（负责人 2026-11-18）：内容并入右侧「AI 批注」栏，这一块样式不再需要。 */
/* ---------- 管理页：窗头与主体照工作台的版式（负责人 2026-11-18） ----------
   工作台那一套＝一条 44px 的墨线工具条（左面名·右读数），下面直接是内容，没有大标题、
   没有白卡边框。这里把世界观／规则库／标准库／资产／伏笔／偏好／创作流程一起拉齐：
   .winhead 收成工具条、.srcbar 同底同高、.panel 去框去圆角、行靠墨痕分隔。 */
/* 这些页不看章（负责人 2026-11-18）：左侧选章条整列收起，内容吃满（右侧批注栏照旧） */
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .nav', {
    display: 'none',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"])[data-rail="on"] .wrap', {
    gridTemplateColumns: 'minmax(0,1fr) var(--railw)',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"])[data-rail="off"] .wrap', {
    gridTemplateColumns: 'minmax(0,1fr) var(--railtab)',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .winhead', {
    flex: '0 0 auto',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flexWrap: 'nowrap',
    minHeight: '44px',
    padding: '8px 14px',
    borderBottom: '1px solid var(--line)',
    background: 'var(--layer)',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .winhead h2', {
    display: 'none',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .winhead .stat', {
    marginLeft: '0',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .winhead .pill', {
    border: '0',
    background: 'none',
    padding: '0',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    letterSpacing: '.02em',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .winhead .pill b', {
    fontWeight: '600',
    color: 'var(--ink)',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .srcbar', {
    padding: '6px 14px',
    gap: '4px',
    alignItems: 'center',
});
/* 面板：不再是一张张白卡——去掉框线与圆角，改用一条组标题墨痕起头 */
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .cols', {
    padding: '0',
    gap: '0',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .panel', {
    border: '0',
    borderRadius: '0',
    background: 'transparent',
    padding: '0 0 4px',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .panel h3', {
    margin: '0',
    padding: '10px 18px 8px',
    borderBottom: '1px solid var(--line)',
    fontFamily: 'var(--sans)',
    fontSize: 'var(--fs1)',
    fontWeight: '600',
    letterSpacing: '.14em',
    color: 'var(--ink3)',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .kv', {
    padding: '7px 18px',
    borderBottom: '1px solid var(--line)',
    fontSize: 'var(--fs2)',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .kv:hover', {
    background: 'var(--wash)',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .kv b', {
    minWidth: '62px',
    paddingTop: '1px',
});
/* 多列面板：列之间留一条空气，别让两列的字贴到一起；只有一个面板时铺满整行 */
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .cols', {
    columnGap: '32px',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .cols > .panel:only-child', {
    gridColumn: '1 / -1',
});
/* 状态／路径这一类小标：与工作台同口径——无框无底，靠颜色说话 */
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .chip', {
    border: '0',
    background: 'none',
    padding: '0',
    borderRadius: '0',
    fontSize: '11px',
    letterSpacing: '.02em',
});
/* 资产卡：留着块状（封面格），但去掉框线与圆角，改成一层很淡的纸渍；
   卡底那行 md 路径不再显示（负责人 2026-11-18：界面上不露文件路径） */
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .acard', {
    border: '0',
    borderRadius: '0',
    background: 'var(--wash)',
    padding: '14px 16px',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .acard:hover', {
    background: 'var(--wash2)',
});
atLegacy('body[data-win="assets"] .acard .m', {
    display: 'none',
});
atLegacy('body[data-win="assets"] .acard', {
    minHeight: '0',
});
/* 创作流程：九列比任何一档版面都宽（可用 ~1100px）——换行排，编号①…⑨ 自己在序里；
   单行＋横向滚在滚动条全局隐藏的口径下等于一半事务看不见也没有线索。 */
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .flowcols', {
    padding: '0 18px',
    columnGap: '30px',
    rowGap: '18px',
    gridTemplateColumns: 'repeat(auto-fill,minmax(232px,1fr))',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .fcol', {
    border: '0',
    borderRadius: '0',
    background: 'transparent',
    padding: '0 14px 6px 0',
    minWidth: '0',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .fcol h4', {
    margin: '0 0 2px',
    padding: '10px 0 8px',
    borderBottom: '1px solid var(--line)',
    fontWeight: '600',
});
atLegacy(
    'body:not([data-win="desk"]):not([data-win="read"]) .trow .tk,\nbody:not([data-win="desk"]):not([data-win="read"]) .trow .tk em',
    {
        overflowWrap: 'anywhere',
    }
);
/* 「☑ 已做」这一类状态钮：同样去掉框，用颜色与一条虚线下划线表示可点 */
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .stbtn', {
    border: '0',
    background: 'none',
    padding: '4px 0',
    borderRadius: '0',
    fontSize: '12px',
    borderBottom: '1px dashed var(--line2)',
    lineHeight: '1.6',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .stbtn:hover', {
    borderBottomColor: 'var(--ink3)',
});
/* 「待验收」（原待判）：platform 的 unknown 是给深色界面配的浅灰，纸底上几乎看不见——换信息蓝 */
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .stbtn.unknown', {
    color: 'var(--info)',
    borderBottomColor: 'rgba(63,98,133,.55)',
});
/* 非工作台页没有「本章／这一拍」这回事：批注栏的范围切换收起来（负责人 2026-11-18） */
atLegacy('body:not([data-win="desk"]) .ar-scope', {
    display: 'none',
});
/* 偏好卡：固定高的一节，靠上下墨痕站住；序号徽标留着当这一节的标记 */
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .pcard', {
    borderBottom: '1px solid var(--line)',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .pcard:hover', {
    background: 'var(--wash)',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .pcard .pch', {
    padding: '10px 18px 8px',
    borderBottom: '1px solid var(--line)',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .pcard .pcb', {
    padding: '6px 18px',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .pcard .pcf', {
    padding: '5px 18px',
    borderTop: '0',
    color: 'var(--ink3)',
});
/* 伏笔行：动作钮收起来（悬停才出），行内以小字为主 */
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .lrow .acts', {
    display: 'flex',
    gap: '4px',
    opacity: '0',
    transition: 'opacity .12s',
});
atLegacy(
    'body:not([data-win="desk"]):not([data-win="read"]) .lrow:hover .acts,body:not([data-win="desk"]):not([data-win="read"]) .lrow:focus-within .acts',
    {
        opacity: '1',
    }
);
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .lrow .acts .act', {
    padding: '4px 6px',
    fontSize: '11px',
    lineHeight: '1.3',
});
/* ---------- v2：书切换器 / 小对话框 / 列表尾部的「＋」行 ---------- */
atLegacy('.bkbtn', {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    height: '30px',
    padding: '0 9px 0 5px',
    marginLeft: '12px',
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    background: 'var(--on)',
    color: 'var(--ink2)',
    fontFamily: 'var(--sans)',
    fontSize: '12px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'border-color .2s,box-shadow .2s,background .2s',
});
atLegacy('.bkic', {
    flex: 'none',
    width: '20px',
    height: '20px',
    borderRadius: '6px',
    display: 'grid',
    placeItems: 'center',
    background: 'linear-gradient(150deg,var(--accent),var(--info))',
    color: 'var(--on)',
    fontSize: '11px',
    fontWeight: '600',
    lineHeight: '1',
    textShadow: '0 1px 1px rgba(0,0,0,.12)',
});
atLegacy('.bkbtn b', {
    fontWeight: '600',
    color: 'var(--ink)',
    maxWidth: '140px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
});
atLegacy('.bkar', {
    flex: 'none',
    width: '13px',
    height: '13px',
    color: 'var(--ink3)',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.6',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    transition: 'color .2s,transform .2s',
});
atLegacy('.bkbtn:hover', {
    borderColor: 'var(--ink3)',
    boxShadow: '0 2px 10px rgba(42,37,31,.10)',
});
atLegacy('.bkbtn:hover .bkar', {
    color: 'var(--ink2)',
    transform: 'translateY(1px)',
});
atLegacy('#bkpop', {
    position: 'fixed',
    zIndex: '90',
    width: '302px',
    background: 'var(--on)',
    border: '1px solid var(--line2)',
    borderRadius: '6px',
    boxShadow: '0 14px 40px rgba(42,37,31,.30)',
    padding: '6px',
    fontFamily: 'var(--sans)',
});
atLegacy('.bkpop-h', {
    fontSize: '10px',
    letterSpacing: '.14em',
    color: 'var(--ink3)',
    padding: '6px 8px 4px',
});
/* 书库行：颜色随书的状态走——左色条＋圆点＝「在写 / 新书 / 其它」 */
atLegacy('.bkrow', {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    width: '100%',
    padding: '8px 10px',
    border: '0',
    borderRadius: '6px',
    background: 'none',
    font: 'inherit',
    fontSize: '13px',
    color: 'var(--ink2)',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'background .18s',
});
atLegacy('.bkrow:hover', {
    background: 'var(--wash)',
});
atLegacy('.bkdot', {
    flex: 'none',
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    background: 'var(--line2)',
    transition: 'background .18s,box-shadow .18s',
});
atLegacy('.bkrow.fresh .bkdot', {
    background: 'var(--warn)',
});
atLegacy('.bkrow.on', {
    background: 'var(--accent-soft)',
    color: 'var(--ink)',
});
atLegacy('.bkrow.on .bkdot', {
    background: 'var(--accent)',
    boxShadow: '0 0 0 3px var(--accent-soft)',
});
atLegacy('.bkrow b', {
    flex: '1',
    minWidth: '0',
    fontWeight: '600',
    color: 'var(--ink)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    textAlign: 'left',
});
atLegacy('.bkrow span', {
    fontFamily: 'var(--mono)',
    fontSize: '11px',
    color: 'var(--ink3)',
    whiteSpace: 'nowrap',
});
atLegacy('.bkflag', {
    flex: 'none',
    fontStyle: 'normal',
    fontSize: '9.5px',
    lineHeight: '1.6',
    padding: '1px 6px',
    borderRadius: '999px',
    letterSpacing: '.04em',
    whiteSpace: 'nowrap',
});
atLegacy('.bkflag.cur', {
    background: 'var(--accent)',
    color: '#fff',
});
atLegacy('.bkflag.new', {
    background: 'var(--warn)',
    color: '#fff',
});
/* 小对话框：新章／新拍／新段共用 */
atLegacy('.mkmask', {
    position: 'fixed',
    inset: '0',
    background: 'rgba(42,37,31,.30)',
    zIndex: '80',
    display: 'grid',
    placeItems: 'center',
});
atLegacy('.mkdlg', {
    width: 'min(430px,88vw)',
    background: 'var(--on)',
    border: '1px solid var(--line2)',
    borderRadius: '6px',
    padding: '18px 18px 14px',
    boxShadow: '0 18px 50px rgba(42,37,31,.35)',
    fontFamily: 'var(--sans)',
});
atLegacy('.mkdlg h3', {
    margin: '0 0 4px',
    fontSize: '16px',
    fontWeight: '600',
    color: 'var(--ink)',
    letterSpacing: '.02em',
});
atLegacy('.mkdlg .mk-sub', {
    fontSize: '11px',
    color: 'var(--ink3)',
    marginBottom: '12px',
    lineHeight: '1.6',
});
atLegacy('.mkdlg .mk-in', {
    width: '100%',
    boxSizing: 'border-box',
    font: 'inherit',
    fontSize: '14px',
    padding: '8px 10px',
    border: '1px solid var(--line2)',
    borderRadius: '4px',
    background: 'var(--layer)',
    color: 'var(--ink)',
});
atLegacy('.mkdlg .mk-in:focus', {
    borderColor: 'var(--accent)',
    outline: 'none',
});
atLegacy('.mkdlg .mk-acts', {
    display: 'flex',
    gap: '8px',
    justifyContent: 'flex-end',
    marginTop: '14px',
});
/* 待创建拍（选定骨架自带拍号与标题） */
atLegacy('.dfill-h', {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    gap: '10px',
    margin: '16px 2px 8px',
});
atLegacy('.dfill-h b', {
    fontFamily: 'var(--serif)',
    fontSize: '15px',
    fontWeight: '400',
    color: 'var(--ink)',
});
atLegacy('.dfill-h span', {
    flex: '1 1 240px',
    fontSize: '12px',
    lineHeight: '1.65',
    color: 'var(--ink3)',
});
atLegacy('.dfill-h .act', {
    flex: '0 0 auto',
});
atLegacy('.bitem.fill', {
    border: '0',
    background: 'transparent',
    boxShadow: 'inset 2px 0 0 var(--line2)',
});
/* 骨架面顶部那条视图切换带（骨架选择 ↔ 待生成剧情） */
atLegacy('.skbar', {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    margin: '0 0 12px',
    padding: '0 2px',
});
atLegacy('.skbar>span', {
    flex: '1 1 auto',
    minWidth: '0',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
});
atLegacy('.skfill', {
    marginTop: '2px',
});
/* 待创建拍行上的「AI」引用钮：跟同排文本钮同宽同高，图标只当前缀 */
atLegacy('.bitem.fill .bi-acts .bi-ai', {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
});
atLegacy('.bitem.fill .bi-acts .bi-ai svg', {
    width: '13px',
    height: '13px',
    flex: 'none',
});
atLegacy('.bitem.fill .bi-ti', {
    color: 'var(--ink2)',
});
atLegacy('.bitem.fill .bi-h .bi-acts', {
    marginLeft: 'auto',
    marginRight: '18px',
    display: 'inline-flex',
    gap: '6px',
    alignItems: 'center',
    flex: '0 0 auto',
});
atLegacy('.bitem.fill .bi-h .bi-acts .act', {
    flex: 'none',
    width: 'auto',
    minWidth: 'max-content',
    padding: '4px 11px',
    textAlign: 'center',
});
/* 剧情面的行头：AI 钮要装得下图标＋两个字（上游 .bi-acts .act 是 28px 方钮口径·会把「AI」顶到框外） */
atLegacy('.bitem .bi-acts .bi-ai', {
    flex: 'none',
    width: 'auto',
    minWidth: 'max-content',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '4px 9px',
});
atLegacy('.bitem .bi-acts .bi-ai svg', {
    width: '13px',
    height: '13px',
    flex: 'none',
});
atLegacy('.bitem.fill .bi-h .bi-wait', {
    flex: '0 0 auto',
});
atLegacy('.bitem.fill .bi-syn', {
    marginTop: '7px',
});
atLegacy('.bitem.fill .bi-syn .synv', {
    fontSize: '13px',
    lineHeight: '1.78',
    color: 'var(--ink2)',
});
atLegacy('.bitem.fill:hover', {
    background: 'var(--wash)',
});
/* 骨架面里已落成的拍：淡一档＋「已落成」标记（落成的也能引用到会话框·负责人 m02747） */
atLegacy('.bitem.fill.done', {
    opacity: '.7',
});
atLegacy('.bitem.fill.done:hover', {
    opacity: '.95',
});
atLegacy('.bitem.fill.done .bi-ti', {
    color: 'var(--ink3)',
});
atLegacy('.bi-land', {
    marginLeft: '8px',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    letterSpacing: '.03em',
});
atLegacy('.bi-wait', {
    marginLeft: '8px',
    fontSize: 'var(--fs1)',
    color: 'var(--amber)',
});
atLegacy('.mkdlg.wide', {
    width: 'min(560px,92vw)',
});
atLegacy('.mkdlg textarea.mk-in', {
    fontSize: '13px',
    lineHeight: '1.7',
    resize: 'vertical',
    minHeight: '76px',
});
atLegacy('.fill-fix', {
    margin: '12px 0',
    padding: '9px 11px',
    borderLeft: '3px solid var(--amber)',
    background: 'var(--wash)',
});
atLegacy('.fill-fix b', {
    display: 'block',
    fontSize: '13px',
    color: 'var(--ink)',
    marginBottom: '4px',
});
atLegacy('.fill-fix span', {
    display: 'block',
    fontSize: '12px',
    lineHeight: '1.7',
    color: 'var(--ink2)',
});
atLegacy('.fill-lb', {
    display: 'block',
    fontSize: '12px',
    color: 'var(--ink3)',
    marginBottom: '5px',
});
/* 工作台列表尾部的「＋」行与空态引导 */
atLegacy('.d-addrow', {
    display: 'flex',
    gap: '10px',
    alignItems: 'baseline',
    width: '100%',
    padding: '14px 26px',
    border: '0',
    borderTop: '1px dashed var(--line)',
    background: 'none',
    font: 'inherit',
    fontSize: '13px',
    color: 'var(--info)',
    cursor: 'pointer',
    textAlign: 'left',
});
atLegacy('.d-addrow:hover', {
    background: 'var(--wash)',
    color: 'var(--accent)',
});
atLegacy('.d-addrow span', {
    fontSize: '11px',
    color: 'var(--ink3)',
});
atLegacy('.dguide', {
    display: 'grid',
    justifyItems: 'start',
    gap: '8px',
    padding: '36px 26px',
});
atLegacy('.dguide b', {
    fontSize: '15px',
    color: 'var(--ink)',
    fontFamily: 'var(--serif)',
    fontWeight: '400',
});
atLegacy('.dguide span', {
    fontSize: '12px',
    color: 'var(--ink3)',
});
atLegacy('.dguide .act', {
    marginTop: '6px',
});
/* 批注栏双 tab：批注（原有）／创作（v2 对话流） */
atLegacy('.ar-tabs', {
    display: 'inline-flex',
    border: '1px solid var(--line2)',
    borderRadius: '6px',
    overflow: 'hidden',
    marginLeft: '8px',
    flex: 'none',
});
atLegacy('.ar-tab-b', {
    border: '0',
    background: 'transparent',
    color: 'var(--ink2)',
    font: 'inherit',
    fontFamily: 'var(--sans)',
    fontSize: '12px',
    padding: '4px 12px',
    cursor: 'pointer',
    letterSpacing: '.04em',
    whiteSpace: 'nowrap',
    flex: 'none',
});
atLegacy('.ar-tab-b + .ar-tab-b', {
    borderLeft: '1px solid var(--line)',
});
atLegacy('.ar-tab-b.on', {
    background: 'var(--layer3)',
    color: 'var(--ink)',
    fontWeight: '600',
});
atLegacy('.ar-tab-b:hover', {
    color: 'var(--ink)',
});
atLegacy('.ar-note.off,.ar-chat.off,.ar-sk.off,.ar-skchip.off,.ar-quotes.off', {
    display: 'none',
});
atLegacy('.ar-chat', {
    flex: '1',
    minHeight: '0',
    overflow: 'auto',
    padding: '10px 12px',
});
atLegacy('.ch-it', {
    marginBottom: '12px',
});
atLegacy('.ch-me,.ch-ai', {
    maxWidth: '96%',
    padding: '8px 10px',
    borderRadius: '6px',
    fontSize: '13px',
    lineHeight: '1.7',
});
atLegacy('.ch-me', {
    marginLeft: 'auto',
    background: 'var(--accent-soft)',
    borderRadius: '8px 2px 2px 8px',
});
atLegacy('.ch-ai', {
    background: 'var(--wash)',
    borderRadius: '2px 8px 8px 2px',
});
atLegacy('.ch-who', {
    fontSize: '10px',
    letterSpacing: '.06em',
    color: 'var(--ink3)',
    marginBottom: '3px',
    fontFamily: 'var(--sans)',
});
atLegacy('.ch-tx', {
    color: 'var(--ink)',
    whiteSpace: 'pre-wrap',
});
atLegacy('.ch-empty', {
    padding: '14px 12px',
    fontSize: '12px',
    color: 'var(--ink3)',
    lineHeight: '1.75',
    textAlign: 'center',
});
atLegacy('.ch-empty b', {
    display: 'block',
    fontSize: '12px',
    fontWeight: '600',
    color: 'var(--ink2)',
    marginBottom: '3px',
    letterSpacing: '.01em',
});
atLegacy('.ch-empty span', {
    display: 'block',
    fontSize: '11px',
    lineHeight: '1.8',
    color: 'var(--ink3)',
});
atLegacy('.ch-empty > b + span', {
    marginBottom: '10px',
});
atLegacy('.ch-egs', {
    margin: '2px auto 0',
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0 12px',
    textAlign: 'left',
    width: 'fit-content',
    maxWidth: '100%',
});
atLegacy('.ch-egs span', {
    color: 'var(--ink3)',
    fontSize: '11px',
    lineHeight: '1.75',
});
atLegacy('.ch-egs span::before', {
    content: '"·"',
    color: 'var(--line2)',
    marginRight: '6px',
});
atLegacy('.ar-chat.dim .ch-empty', {
    opacity: '0',
    visibility: 'hidden',
});
atLegacy('.ch-empty code', {
    fontFamily: 'var(--mono)',
    fontSize: '12px',
    color: 'var(--accent)',
    background: 'var(--layer3)',
    border: '1px solid var(--line2)',
    borderRadius: '3px',
    padding: '0 4px',
    margin: '0 1px',
});
/* 动作卡：将做（预览）／已做（带打开·撤销）／已撤销 */
atLegacy('.ch-card', {
    marginTop: '7px',
    background: 'var(--on)',
    border: '1px solid var(--line2)',
    borderRadius: '5px',
    padding: '8px 10px',
});
atLegacy('.ch-card.done', {
    borderColor: 'rgba(63,122,85,.45)',
});
atLegacy('.ch-card-h', {
    display: 'flex',
    gap: '7px',
    alignItems: 'baseline',
    flexWrap: 'wrap',
});
atLegacy('.ch-card-h b', {
    fontSize: '12px',
    color: 'var(--ink)',
    whiteSpace: 'nowrap',
});
atLegacy('.ch-card.done .ch-card-h b', {
    color: 'var(--ok)',
});
atLegacy('.ch-card-t', {
    fontSize: '12px',
    color: 'var(--ink)',
    fontFamily: 'var(--serif)',
    minWidth: '0',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
});
atLegacy('.ch-card-s', {
    fontSize: '11px',
    color: 'var(--ink3)',
    marginTop: '3px',
    lineHeight: '1.6',
});
atLegacy('.ch-card-a', {
    display: 'flex',
    gap: '6px',
    justifyContent: 'flex-end',
    marginTop: '8px',
});
atLegacy('.ch-card-a .act', {
    fontSize: '11px',
    padding: '3px 10px',
});
/* 已引用的 skill：输入框上方一枚 chip（一次一枚，语义＝这一段话挂谁的口径） */
atLegacy('.ar-skchip', {
    padding: '0 0 6px',
});
atLegacy('.skc', {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    maxWidth: '100%',
    border: '1px solid var(--accent)',
    borderRadius: '999px',
    background: 'var(--accent-soft)',
    color: 'var(--ink)',
    fontSize: '11px',
    lineHeight: '1',
    padding: '4px 4px 4px 8px',
});
atLegacy('.skc i', {
    flex: 'none',
    color: 'var(--accent)',
    fontStyle: 'normal',
    fontSize: '9px',
    lineHeight: '1',
});
atLegacy('.skc b', {
    fontWeight: '600',
    whiteSpace: 'nowrap',
});
atLegacy('.skc em', {
    fontStyle: 'normal',
    fontFamily: 'var(--mono)',
    fontSize: '10px',
    color: 'var(--ink3)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    minWidth: '0',
});
atLegacy('.skx', {
    flex: 'none',
    width: '16px',
    height: '16px',
    border: '0',
    borderRadius: '50%',
    background: 'transparent',
    color: 'var(--ink3)',
    cursor: 'pointer',
    fontSize: '10px',
    lineHeight: '1',
    padding: '0',
});
atLegacy('.skx:hover', {
    background: 'var(--layer3)',
    color: 'var(--ink)',
});
/* / 选择器：贴在输入框上沿向上弹（会话框下部），一屏 5 条、可滚 */
atLegacy('.ar-inwrap', {
    position: 'relative',
});
atLegacy('.ar-sk', {
    position: 'absolute',
    left: '0',
    right: '0',
    bottom: '100%',
    marginBottom: '6px',
    zIndex: '40',
    border: '1px solid var(--line2)',
    borderRadius: '8px',
    background: 'var(--layer)',
    boxShadow: '0 12px 30px var(--shade)',
    overflow: 'hidden',
});
atLegacy('.ar-sk-h', {
    display: 'flex',
    alignItems: 'baseline',
    gap: '6px',
    padding: '7px 10px 6px',
    borderBottom: '1px solid var(--line)',
    fontSize: '11px',
    color: 'var(--ink2)',
    letterSpacing: '.02em',
});
atLegacy('.ar-sk-h em', {
    marginLeft: 'auto',
    fontStyle: 'normal',
    fontFamily: 'var(--mono)',
    fontSize: '10px',
    color: 'var(--ink3)',
    flex: 'none',
    maxWidth: '55%',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
});
atLegacy('.ar-sk-l', {
    maxHeight: '244px',
    overflow: 'auto',
    padding: '3px 3px 7px',
    WebkitMaskImage: 'linear-gradient(#000 calc(100% - 13px),transparent)',
    maskImage: 'linear-gradient(#000 calc(100% - 13px),transparent)',
});
atLegacy('.ar-sk-i', {
    display: 'grid',
    gridTemplateColumns: '1fr auto',
    gridTemplateAreas: '"n a" "d d"',
    gap: '1px 8px',
    width: '100%',
    textAlign: 'left',
    border: '0',
    borderRadius: '5px',
    background: 'transparent',
    color: 'var(--ink2)',
    font: 'inherit',
    padding: '6px 8px',
    cursor: 'pointer',
});
atLegacy('.ar-sk-i.on', {
    background: 'var(--accent-soft)',
    boxShadow: 'inset 2px 0 0 var(--accent)',
});
atLegacy('.ar-sk-n', {
    gridArea: 'n',
    fontFamily: 'var(--mono)',
    fontSize: '11px',
    color: 'var(--ink)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
});
atLegacy('.ar-sk-i.on .ar-sk-n', {
    color: 'var(--accent)',
});
atLegacy('.ar-sk-a', {
    gridArea: 'a',
    fontSize: '11px',
    color: 'var(--ink3)',
    whiteSpace: 'nowrap',
});
atLegacy('.ar-sk-i.on .ar-sk-a', {
    color: 'var(--ink2)',
});
atLegacy('.ar-sk-d', {
    gridArea: 'd',
    fontSize: '10px',
    color: 'var(--ink3)',
    lineHeight: '1.55',
    display: '-webkit-box',
    WebkitLineClamp: '2',
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
});
atLegacy('.ar-sk-i.on .ar-sk-d', {
    color: 'var(--ink2)',
});
atLegacy('.ar-sk-none', {
    padding: '13px 10px',
    fontSize: '11px',
    color: 'var(--ink3)',
    lineHeight: '1.7',
    textAlign: 'center',
});
atLegacy('.ar-sk-f', {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '2px 8px',
    padding: '5px 10px',
    borderTop: '1px solid var(--line)',
    fontSize: '10px',
    color: 'var(--ink3)',
    lineHeight: '1.6',
});
atLegacy('.ar-sk-f b', {
    marginLeft: 'auto',
    fontFamily: 'var(--mono)',
    fontWeight: '400',
});
/* @ 引用面板：面包屑＋每项右侧一枚「引用」（点主体＝往下钻，点这枚＝就引这一级） */
atLegacy('.ar-sk.ar-at .ar-sk-h', {
    padding: '6px 8px 5px',
    gap: '2px',
});
atLegacy('.at-crumb', {
    display: 'flex',
    alignItems: 'center',
    gap: '1px',
    flexWrap: 'wrap',
    minWidth: '0',
});
atLegacy('.at-cb', {
    border: '0',
    background: 'transparent',
    color: 'var(--ink2)',
    font: 'inherit',
    fontSize: '11px',
    lineHeight: '1.6',
    padding: '1px 4px',
    borderRadius: '3px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    maxWidth: '132px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
});
atLegacy('.at-cb:hover', {
    color: 'var(--accent)',
    background: 'var(--layer3)',
});
atLegacy('.at-cb.on', {
    color: 'var(--ink)',
    fontWeight: '600',
});
atLegacy('.at-crumb i', {
    fontStyle: 'normal',
    color: 'var(--ink3)',
    fontSize: '10px',
    opacity: '.55',
});
atLegacy('.ar-sk-i.at-i', {
    gridTemplateColumns: '1fr auto',
    gridTemplateAreas: '"n p" "d p"',
    padding: '5px 8px',
    cursor: 'pointer',
});
atLegacy('.at-i .ar-sk-d', {
    lineHeight: '1.5',
    WebkitLineClamp: '1',
});
atLegacy('.at-pick', {
    gridArea: 'p',
    alignSelf: 'center',
    justifySelf: 'end',
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    background: 'transparent',
    color: 'var(--ink3)',
    font: 'inherit',
    fontSize: '10px',
    lineHeight: '1',
    padding: '3px 8px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    flex: 'none',
});
atLegacy('.at-pick:hover', {
    color: 'var(--accent)',
    borderColor: 'var(--accent)',
    background: 'var(--accent-soft)',
});
atLegacy('.ar-sk-i.on .at-pick', {
    color: 'var(--accent)',
    borderColor: 'var(--accent)',
});
/* 对话里的 @引用 徽章（可多枚并排） */
atLegacy('.ch-rf', {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    margin: '0 4px 5px 0',
    padding: '2px 7px',
    borderRadius: '999px',
    border: '1px dashed var(--line2)',
    background: 'var(--layer2)',
    fontSize: '10px',
    color: 'var(--ink2)',
    lineHeight: '1.6',
    maxWidth: '100%',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    verticalAlign: 'top',
});
atLegacy('.ch-rf i', {
    flex: 'none',
    fontStyle: 'normal',
    color: 'var(--info)',
    fontSize: '10px',
    fontFamily: 'var(--mono)',
});
atLegacy('.ch-rf em', {
    flex: 'none',
    fontStyle: 'normal',
    color: 'var(--ink3)',
    fontFamily: 'var(--mono)',
    fontSize: '9px',
    marginLeft: '1px',
});
/* 对话里那条消息挂了哪个 skill */
atLegacy('.ch-sk', {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    margin: '0 0 5px',
    padding: '2px 7px',
    borderRadius: '999px',
    border: '1px solid var(--line2)',
    background: 'var(--layer2)',
    fontSize: '10px',
    color: 'var(--ink3)',
    lineHeight: '1.6',
    maxWidth: '100%',
});
atLegacy('.ch-sk i', {
    flex: 'none',
    fontStyle: 'normal',
    color: 'var(--accent)',
    fontSize: '8px',
});
atLegacy('.ch-sk em', {
    fontStyle: 'normal',
    fontFamily: 'var(--mono)',
    color: 'var(--ink3)',
    opacity: '.8',
    marginLeft: '2px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
});
/* ---------- 书库底部：新建作品入口 ---------- */
/* 新建作品：渐变描边 + 圆形加号 + 右箭头，hover 抬一下（书库这块唯一的「往里走」动作） */
atLegacy('.bknewgo', {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    gap: '9px',
    width: '100%',
    marginTop: '6px',
    padding: '9px 10px',
    border: '0',
    borderRadius: '8px',
    background: 'linear-gradient(100deg,rgba(122,79,128,.10),rgba(63,98,133,.13))',
    color: 'var(--ink2)',
    font: 'inherit',
    fontFamily: 'var(--sans)',
    fontSize: '12px',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'transform .18s,box-shadow .18s,background .18s',
});
atLegacy('.bknewgo::before', {
    content: "''",
    position: 'absolute',
    inset: '0',
    borderRadius: 'inherit',
    padding: '1px',
    pointerEvents: 'none',
    background: 'linear-gradient(100deg,var(--accent),var(--info))',
    opacity: '.68',
    transition: 'opacity .18s',
    WebkitMask: 'linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0)',
    WebkitMaskComposite: 'xor',
    mask: 'linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0)',
    maskComposite: 'exclude',
});
atLegacy('.bknewgo i', {
    flex: 'none',
    width: '20px',
    height: '20px',
    borderRadius: '50%',
    display: 'grid',
    placeItems: 'center',
    background: 'linear-gradient(140deg,var(--accent),var(--info))',
    color: '#fff',
    fontStyle: 'normal',
    fontSize: '13px',
    lineHeight: '1',
    boxShadow: '0 2px 7px rgba(122,79,128,.32)',
});
atLegacy('.bknewtx', {
    flex: '1',
    minWidth: '0',
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    textAlign: 'left',
});
atLegacy('.bknewtx b', {
    fontWeight: '600',
    color: 'var(--ink)',
    fontSize: '12.5px',
    letterSpacing: '.02em',
});
atLegacy('.bknewtx em', {
    fontStyle: 'normal',
    fontSize: '9.5px',
    color: 'var(--ink3)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
});
atLegacy('.bknewar', {
    flex: 'none',
    color: 'var(--ink3)',
    fontSize: '13px',
    lineHeight: '1',
    transition: 'transform .18s,color .18s',
});
atLegacy('.bknewgo:hover', {
    transform: 'translateY(-1px)',
    boxShadow: '0 7px 20px rgba(122,79,128,.18)',
    background: 'linear-gradient(100deg,rgba(122,79,128,.17),rgba(63,98,133,.20))',
});
atLegacy('.bknewgo:hover::before', {
    opacity: '1',
});
atLegacy('.bknewgo:hover .bknewar', {
    transform: 'translateX(3px)',
    color: 'var(--accent)',
});
atLegacy('.bknewgo:active', {
    transform: 'translateY(0)',
});
/* ---------- 新建作品：作品信息表单（照起点／番茄的建书页） ---------- */
atLegacy('.toast', {
    zIndex: '200',
});
/* 提示条要压在表单遮罩（120）之上，否则"标签最多选 5 个"看不见 */
atLegacy('.nbk', {
    position: 'fixed',
    inset: '0',
    zIndex: '120',
    display: 'grid',
    placeItems: 'center',
    padding: '22px',
    background: 'rgba(26,21,16,.40)',
    backdropFilter: 'blur(1.5px)',
});
atLegacy('.nbk-card', {
    width: 'min(780px,100%)',
    maxHeight: 'calc(100vh - 44px)',
    overflow: 'auto',
    background: 'var(--on)',
    border: '1px solid var(--line2)',
    borderRadius: '14px',
    boxShadow: '0 26px 70px rgba(24,20,16,.35)',
    fontFamily: 'var(--sans)',
});
atLegacy('.nbk-h', {
    display: 'flex',
    alignItems: 'baseline',
    gap: '10px',
    padding: '14px 20px 12px',
    borderBottom: '1px solid var(--line)',
});
atLegacy('.nbk-h b', {
    fontSize: '15px',
    letterSpacing: '.04em',
    color: 'var(--ink)',
});
atLegacy('.nbk-h em', {
    fontStyle: 'normal',
    fontSize: '11px',
    color: 'var(--ink3)',
});
atLegacy('.nbk-x', {
    marginLeft: 'auto',
    alignSelf: 'center',
    width: '26px',
    height: '26px',
    border: '1px solid transparent',
    borderRadius: '6px',
    background: 'transparent',
    color: 'var(--ink3)',
    fontSize: '12px',
    lineHeight: '1',
    cursor: 'pointer',
});
atLegacy('.nbk-x:hover', {
    color: 'var(--ink)',
    borderColor: 'var(--line2)',
    background: 'var(--layer2)',
});
atLegacy('.nbk-body', {
    display: 'grid',
    gridTemplateColumns: '196px minmax(0,1fr)',
    gap: '22px',
    padding: '18px 20px 16px',
});
atLegacy('.nbk-left', {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
});
atLegacy('.nbk-cov', {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '7px',
    width: '100%',
    aspectRatio: '3/4',
    padding: '18px 14px',
    borderRadius: '10px',
    textAlign: 'center',
    color: 'var(--cov-ink,#fff)',
    overflow: 'hidden',
    boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.16),0 12px 26px rgba(24,20,16,.20)',
});
atLegacy('.nbk-cov::after', {
    content: "''",
    position: 'absolute',
    inset: '0',
    background: 'linear-gradient(200deg,rgba(255,255,255,.18),transparent 48%)',
    pointerEvents: 'none',
});
atLegacy('.nbk-cov b', {
    position: 'relative',
    fontSize: '17px',
    lineHeight: '1.4',
    fontWeight: '600',
    letterSpacing: '.03em',
    maxHeight: '4.2em',
    overflow: 'hidden',
    wordBreak: 'break-word',
});
atLegacy('.nbk-cov .nbk-ca', {
    position: 'relative',
    fontSize: '11.5px',
    letterSpacing: '.08em',
    opacity: '.82',
});
atLegacy('.nbk-cov em', {
    position: 'relative',
    fontStyle: 'normal',
    fontSize: '9.5px',
    letterSpacing: '.1em',
    opacity: '.58',
});
atLegacy('.nbk-covtools', {
    display: 'flex',
    flexDirection: 'column',
    gap: '7px',
    marginTop: '2px',
});
atLegacy('.nbk-swatches', {
    display: 'flex',
    gap: '5px',
    justifyContent: 'center',
    flexWrap: 'wrap',
});
atLegacy('.nbk-sw', {
    width: '22px',
    height: '22px',
    padding: '0',
    border: '1px solid rgba(0,0,0,.14)',
    borderRadius: '6px',
    cursor: 'pointer',
    boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.28)',
    transition: 'transform .15s,outline-color .15s',
    outline: '2px solid transparent',
    outlineOffset: '2px',
});
atLegacy('.nbk-sw:hover', {
    transform: 'translateY(-1px)',
});
atLegacy('.nbk-sw.on', {
    outlineColor: 'var(--accent)',
});
/* 第 6 枚＝自定义：彩虹底＋加号，点开系统取色器（input 透明铺满） */
atLegacy('.nbk-swc', {
    position: 'relative',
    display: 'grid',
    placeItems: 'center',
    overflow: 'hidden',
    background: 'conic-gradient(from 210deg,#ff6b6b,#ffc861,#7bd88f,#4cc9f0,#9b7bff,#ff6b6b)',
});
atLegacy('.nbk-swc i', {
    fontStyle: 'normal',
    fontSize: '13px',
    lineHeight: '1',
    color: '#fff',
    textShadow: '0 1px 2px rgba(0,0,0,.45)',
    pointerEvents: 'none',
});
atLegacy('.nbk-swc input', {
    position: 'absolute',
    inset: '0',
    width: '100%',
    height: '100%',
    margin: '0',
    padding: '0',
    border: '0',
    opacity: '0',
    cursor: 'pointer',
    appearance: 'none',
    WebkitAppearance: 'none',
});
atLegacy('.nbk-up', {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '5px',
    border: '1px dashed var(--line2)',
    borderRadius: '6px',
    background: 'transparent',
    color: 'var(--ink3)',
    font: 'inherit',
    fontFamily: 'var(--sans)',
    fontSize: '10.5px',
    padding: '5px 8px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'border-color .15s,color .15s',
});
atLegacy('.nbk-up em', {
    fontStyle: 'normal',
    fontSize: '9px',
    opacity: '.72',
});
atLegacy('.nbk-up:hover', {
    borderColor: 'var(--accent)',
    color: 'var(--ink2)',
});
atLegacy('.nbk-right', {
    display: 'flex',
    flexDirection: 'column',
    gap: '11px',
    minWidth: '0',
});
atLegacy('.nbk-f', {
    display: 'grid',
    gridTemplateColumns: '78px minmax(0,1fr) auto',
    alignItems: 'center',
    gap: '10px',
    minWidth: '0',
});
atLegacy('.nbk-f>span', {
    fontSize: '11.5px',
    color: 'var(--ink2)',
    letterSpacing: '.04em',
    whiteSpace: 'nowrap',
});
atLegacy('.nbk-f>em', {
    fontStyle: 'normal',
    fontFamily: 'var(--mono)',
    fontSize: '9.5px',
    color: 'var(--ink3)',
    minWidth: '38px',
    textAlign: 'right',
});
atLegacy('.nbk-f .inl', {
    width: '100%',
    minWidth: '0',
});
atLegacy('.nbk-req', {
    color: 'var(--warn)',
    fontWeight: '600',
});
atLegacy('.nbk-areaf', {
    alignItems: 'start',
});
atLegacy('.nbk-areaf>span', {
    paddingTop: '7px',
});
atLegacy('.nbk-areaf textarea', {
    resize: 'vertical',
    minHeight: '64px',
    lineHeight: '1.65',
});
atLegacy('.nbk-areaf>em', {
    alignSelf: 'end',
    paddingBottom: '4px',
});
atLegacy('.nbk-seg', {
    display: 'inline-flex',
    gap: '0',
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    overflow: 'hidden',
    width: 'fit-content',
});
atLegacy('.nbk-sb', {
    border: '0',
    background: 'transparent',
    color: 'var(--ink2)',
    font: 'inherit',
    fontSize: '11.5px',
    padding: '4px 14px',
    cursor: 'pointer',
    borderRight: '1px solid var(--line)',
    transition: 'background .15s,color .15s',
});
atLegacy('.nbk-sb:last-child', {
    borderRight: '0',
});
atLegacy('.nbk-sb:hover', {
    color: 'var(--ink)',
    background: 'var(--layer2)',
});
atLegacy('.nbk-sb.on,.nbk-sb[aria-pressed="true"]', {
    background: 'var(--accent)',
    color: '#fff',
});
atLegacy('.nbk-chips', {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '5px',
    minWidth: '0',
});
atLegacy('.nbk-chip', {
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    background: 'transparent',
    color: 'var(--ink2)',
    font: 'inherit',
    fontSize: '11px',
    padding: '3px 10px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'all .15s',
});
atLegacy('.nbk-chip:hover', {
    borderColor: 'var(--accent)',
    color: 'var(--ink)',
});
atLegacy('.nbk-chip.on', {
    background: 'var(--accent-soft)',
    borderColor: 'var(--accent)',
    color: 'var(--accent)',
});
atLegacy('.nbk-count', {
    display: 'block',
    fontStyle: 'normal',
    fontSize: '9.5px',
    color: 'var(--ink3)',
    marginTop: '3px',
    fontFamily: 'var(--mono)',
});
atLegacy('.nbk-f2', {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 20px',
    borderTop: '1px solid var(--line)',
    background: 'var(--layer2)',
});
atLegacy('.nbk-err', {
    flex: '1',
    minWidth: '0',
    fontSize: '11px',
    color: 'var(--warn)',
});
atLegacy('.nbk-body', {
    '@media': {
        '(max-width:660px)': {
            gridTemplateColumns: '1fr',
            gap: '14px',
        },
    },
});
atLegacy('.nbk-left', {
    '@media': {
        '(max-width:660px)': {
            flexDirection: 'row',
            alignItems: 'center',
            gap: '12px',
        },
    },
});
atLegacy('.nbk-cov', {
    '@media': {
        '(max-width:660px)': {
            width: '104px',
            flex: 'none',
        },
    },
});
atLegacy('.nbk-tip', {
    '@media': {
        '(max-width:660px)': {
            textAlign: 'left',
        },
    },
});
atLegacy('.nbk-f', {
    '@media': {
        '(max-width:660px)': {
            gridTemplateColumns: '70px minmax(0,1fr) auto',
        },
    },
});
/* 等待回执的小转圈（卡内） */
atLegacy('.ch-spin', {
    display: 'inline-block',
    width: '13px',
    height: '13px',
    borderRadius: '50%',
    border: '2px solid var(--line2)',
    borderTopColor: 'var(--accent)',
    animation: 'chspin .8s linear infinite',
});
globalKeyframes('chspin', {
    to: {
        transform: 'rotate(360deg)',
    },
});
atLegacy('.ch-card.sent .ch-card-h b', {
    color: 'var(--accent)',
});
/* ================= 建章闭环：待形成章 · 骨架评审台 · 顶栏忙碌丸 =================
   三段是同一个流程：点「＋新章」→ 这一章以「待形成」占住工作台（.pch）→ 骨架落件后原地换成评审台（.sbk2）。
   配色只走纸墨令牌：底＝--on／--layer，线＝--line／--line2，墨＝--ink／2／3，印＝--seal，成＝--ok，候＝--warn。 */
/* 顶栏忙碌丸：不展开批注栏也看得见「AI 在做什么、做了多久」 */
atLegacy('.busypill', {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    flex: '0 0 auto',
    height: '26px',
    padding: '0 10px',
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    background: 'var(--on)',
    color: 'var(--ink2)',
    font: 'inherit',
    fontFamily: 'var(--sans)',
    fontSize: 'var(--fs1)',
    letterSpacing: '.02em',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
});
atLegacy('.busypill:hover', {
    borderColor: 'var(--seal)',
    color: 'var(--ink)',
});
atLegacy('.busypill>em', {
    fontFamily: 'var(--mono)',
    fontStyle: 'normal',
    fontSize: '10.5px',
    color: 'var(--ink3)',
});
atLegacy('.bdots', {
    display: 'inline-flex',
    gap: '3px',
    flex: 'none',
});
atLegacy('.bdots b', {
    width: '4px',
    height: '4px',
    borderRadius: '50%',
    background: 'var(--seal)',
    opacity: '.3',
    animation: 'bdot 1.25s infinite',
});
atLegacy('.bdots b:nth-child(2)', {
    animationDelay: '.16s',
});
atLegacy('.bdots b:nth-child(3)', {
    animationDelay: '.32s',
});
globalKeyframes('bdot', {
    '0%,70%,100%': {
        opacity: '.22',
        transform: 'translateY(0)',
    },
    '35%': {
        opacity: '1',
        transform: 'translateY(-2px)',
    },
});
/* 选章条上的待形成章：虚线＋一颗呼吸的印点（跟已存在的章区分开，不抢当前章的高亮） */
atLegacy('.cchip.ghost', {
    color: 'var(--ink3)',
    borderStyle: 'dashed',
    borderColor: 'var(--seal)',
    background: 'transparent',
});
atLegacy('.cchip.ghost .cdot', {
    background: 'var(--seal)',
    animation: 'gdot 1.5s ease-in-out infinite',
});
atLegacy('.cchip.ghost:hover', {
    color: 'var(--ink)',
    background: 'var(--wash)',
});
globalKeyframes('gdot', {
    '0%,100%': {
        opacity: '.25',
        transform: 'scale(.7)',
    },
    '50%': {
        opacity: '1',
        transform: 'scale(1)',
    },
});
/* ---------- 待形成面 ---------- */
atLegacy('.pch', {
    maxWidth: '860px',
    margin: '18px auto 0',
    padding: '0 18px 28px',
});
atLegacy('.pch-h', {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flexWrap: 'wrap',
});
atLegacy('.pch-badge', {
    flex: 'none',
    fontSize: '10.5px',
    lineHeight: '1.7',
    padding: '1px 9px',
    borderRadius: '999px',
    letterSpacing: '.06em',
    background: 'var(--seal)',
    color: 'var(--on)',
});
atLegacy('.pch-h>b', {
    fontFamily: 'var(--serif)',
    fontSize: '17px',
    fontWeight: '600',
    letterSpacing: '.04em',
    color: 'var(--ink)',
});
atLegacy('.pch-h>em', {
    fontStyle: 'normal',
    fontSize: '10.5px',
    color: 'var(--ink3)',
});
atLegacy('.pch-h>em span', {
    fontFamily: 'var(--mono)',
    color: 'var(--ink2)',
});
atLegacy('.pch-track', {
    display: 'grid',
    gridTemplateColumns: 'repeat(3,minmax(0,1fr))',
    gap: '10px',
    marginTop: '16px',
});
atLegacy('.pch-track', {
    '@media': {
        '(max-width:760px)': {
            gridTemplateColumns: 'minmax(0,1fr)',
        },
    },
});
atLegacy('.pch-step', {
    position: 'relative',
    padding: '10px 12px 10px 32px',
    border: '1px solid var(--line)',
    borderRadius: '9px',
    background: 'var(--layer)',
    minHeight: '64px',
});
atLegacy('.pch-step>i', {
    position: 'absolute',
    left: '11px',
    top: '13px',
    width: '9px',
    height: '9px',
    borderRadius: '50%',
    border: '1.5px solid var(--line2)',
    background: 'transparent',
});
atLegacy('.pch-step>b', {
    display: 'block',
    fontSize: '11.5px',
    fontWeight: '600',
    color: 'var(--ink2)',
    letterSpacing: '.02em',
});
atLegacy('.pch-step>span', {
    display: 'block',
    marginTop: '3px',
    fontSize: '10.5px',
    lineHeight: '1.65',
    color: 'var(--ink3)',
});
atLegacy('.pch-step.on>i', {
    borderColor: 'var(--seal)',
    background: 'var(--seal)',
});
atLegacy('.pch-step.on>b', {
    color: 'var(--ink)',
});
atLegacy('.pch-step.cur', {
    borderColor: 'var(--seal)',
    background: 'rgba(184,64,44,.05)',
});
atLegacy('.pch-step.cur>i', {
    borderColor: 'var(--seal)',
    background: 'transparent',
    animation: 'gdot 1.5s ease-in-out infinite',
});
atLegacy('.pch-wait', {
    display: 'flex',
    gap: '14px',
    alignItems: 'flex-start',
    marginTop: '16px',
    padding: '14px 16px',
    border: '1px solid var(--line)',
    borderRadius: '10px',
    background: 'var(--on)',
});
atLegacy('.pch-orb', {
    flex: 'none',
    width: '30px',
    height: '30px',
    borderRadius: '50%',
    marginTop: '2px',
    background: 'conic-gradient(from 0deg,transparent 0deg,var(--seal) 150deg,transparent 230deg)',
    WebkitMask: 'radial-gradient(farthest-side,transparent calc(100% - 3px),#000 0)',
    mask: 'radial-gradient(farthest-side,transparent calc(100% - 3px),#000 0)',
    animation: 'pchor 1.7s linear infinite',
});
globalKeyframes('pchor', {
    to: {
        transform: 'rotate(360deg)',
    },
});
atLegacy('.pch-wt>b', {
    display: 'block',
    fontFamily: 'var(--serif)',
    fontSize: '13.5px',
    color: 'var(--ink)',
    letterSpacing: '.03em',
});
atLegacy('.pch-wt>span', {
    display: 'block',
    marginTop: '4px',
    fontSize: '11px',
    lineHeight: '1.8',
    color: 'var(--ink2)',
});
atLegacy('.pch-manual', {
    marginTop: '14px',
    border: '1px solid var(--warn)',
    borderRadius: '9px',
    overflow: 'hidden',
    background: 'rgba(150,101,28,.06)',
});
atLegacy('.pch-mh', {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '8px 12px',
    borderBottom: '1px solid rgba(150,101,28,.25)',
});
atLegacy('.pch-mh>b', {
    fontSize: '11.5px',
    color: 'var(--ink)',
});
atLegacy('.pch-mh>span', {
    fontSize: '10.5px',
    color: 'var(--ink3)',
    lineHeight: '1.6',
});
atLegacy('.pch-mh>.act', {
    marginLeft: 'auto',
});
atLegacy('.pch-pre', {
    margin: '0',
    padding: '10px 12px',
    maxHeight: '220px',
    overflow: 'auto',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    fontFamily: 'var(--mono)',
    fontSize: '10.5px',
    lineHeight: '1.8',
    color: 'var(--ink2)',
});
atLegacy('.pch-acts', {
    display: 'flex',
    gap: '8px',
    flexWrap: 'wrap',
    marginTop: '16px',
});
atLegacy('.pch-tip', {
    marginTop: '14px',
    fontSize: '10.5px',
    lineHeight: '1.8',
    color: 'var(--ink3)',
});
