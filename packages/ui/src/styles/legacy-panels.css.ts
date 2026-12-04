/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**管理页版式与面板：去卡片化、多列留空、状态小标、资产卡、创作流程、偏好卡、伏笔行**这一段。
 *  由 `legacy-2.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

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
