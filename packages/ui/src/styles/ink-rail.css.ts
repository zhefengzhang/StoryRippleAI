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
/* 旧 AI 栏的一族已删（全部零产出者·按挂法搜与全仓字符串两种口径）：计数胶囊 `.ar-cnt:hover`／`.on`、
   收起态贴在纸边上的书签入口（`.ar-tab` 及其 `:hover`／`.ar-tab-txt`／`.ar-tab-n`／`.ar-tab.zero .ar-tab-n`）、
   批注行容器 `.ar-list`、批注行 `.nitem`（含 `.hold`）与行内结构（`.ni-h`／`.ni-q`／`.ni-c`／`.ni-rec`／`.ni-rc`／
   `.ni-acts` 及 `.nitem:hover .ni-acts`／`.ni-acts .act`）。新平台的右栏在 `shell/aiRail.ts`·不用这一套。 */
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
/* `.proto-badge` 与其 `.dot` 已删：零产出者（旧版的「原型」角标）。 */
