/** M5 从 `styles/railSettings.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·对账见搬迁判据）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-old` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/** 右栏设置钮与弹出面板＝`shell/railSettings.ts` 的样子（新规则·不进逐字节移植件）。
 *  限制：令牌只用 `tokens.css` 已声明的 `var()`·不新写十六进制色；面板封顶 `380×520`（口径见 ts 头注）。 */
atLegacy('.ar-set', {
    flex: '0 0 auto',
    width: '26px',
    height: '24px',
    display: 'grid',
    placeItems: 'center',
    padding: '0',
    cursor: 'pointer',
    border: '1px solid transparent',
    borderRadius: '6px',
    background: 'transparent',
    color: 'var(--ink3)',
});

atLegacy('.ar-set svg', {
    width: '14px',
    height: '14px',
    display: 'block',
});

atLegacy('.ar-set:hover', {
    color: 'var(--ink)',
    borderColor: 'var(--line2)',
    background: 'var(--layer3)',
});

atLegacy('.ar-set.on', {
    color: 'var(--accent)',
    borderColor: 'var(--accent)',
    background: 'var(--accent-soft)',
});

atLegacy('.ar-setpop', {
    position: 'fixed',
    top: 'calc(var(--topbar-h) + 46px)',
    right: '12px',
    zIndex: '40',
    width: 'min(392px, calc(100vw - 220px))',
    maxHeight: 'min(560px, calc(100vh - var(--topbar-h) - 56px))',
    overflow: 'auto',
    border: '1px solid var(--line2)',
    borderRadius: 'var(--r3)',
    background: 'var(--layer2)',
    boxShadow: '0 12px 30px var(--shade)',
    padding: '12px 12px 10px',
});

/* 顶部一行：标题居左、那一枚「向宿主拉一次」贴着右缘（面板里唯一的动作·不要它跟列表抢位置）。 */
atLegacy('.ar-set-top', {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    paddingBottom: '10px',
    borderBottom: '1px solid var(--line)',
});

atLegacy('.ar-set-h', {
    flex: '1 1 auto',
    minWidth: '0',
    fontFamily: 'var(--sans)',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    letterSpacing: '0.1em',
});

/* 上一次上报的说词：成则淡、没成则上颜色与左标，不把失败咽下去。 */
atLegacy('.ar-set-note', {
    fontFamily: 'var(--sans)',
    fontSize: 'var(--fs1)',
    lineHeight: '1.5',
    color: 'var(--ink3)',
    padding: '7px 0 0',
});

atLegacy('.ar-set-note.bad', {
    color: 'var(--warn)',
    borderLeft: '2px solid var(--warn)',
    paddingLeft: '8px',
});

atLegacy('.ar-set-grp', {
    marginTop: '10px',
});

atLegacy('.ar-set-grp-h', {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontFamily: 'var(--sans)',
    fontSize: '10px',
    color: 'var(--ink3)',
    fontWeight: '600',
    letterSpacing: '0.12em',
    padding: '0 2px 4px',
    borderBottom: '1px solid var(--line)',
});

atLegacy('.ar-set-grp-b', {
    padding: '3px 0 0',
});

/* 会话那一串单独滚动：工作区选择器不能被顶出窗口（换区要点得到）。
   底下留一道发丝线＋一点内边，半行被切时看着像「还能往下滚」，不像断在那儿。 */
atLegacy('.ar-set-grp.sessions .ar-set-grp-b', {
    maxHeight: '252px',
    overflow: 'auto',
    padding: '0 3px 6px 0',
    borderBottom: '1px solid var(--line)',
});

atLegacy('.ar-set-grp.sessions .ar-set-grp-b::-webkit-scrollbar', {
    width: '8px',
});

atLegacy('.ar-set-grp.sessions .ar-set-grp-b::-webkit-scrollbar-thumb', {
    background: 'var(--line2)',
    borderRadius: '99px',
});

atLegacy('.ar-set-row', {
    display: 'flex',
    alignItems: 'center',
    gap: '7px',
    padding: '6px 8px 6px 6px',
    borderRadius: 'var(--r2)',
    borderLeft: '2px solid transparent',
    cursor: 'pointer',
});

atLegacy('.ar-set-row:hover', {
    background: 'var(--layer3)',
});

/* 选中那一区：左侧一道朱印竖标＋朱印淡底（不靠「已选」两个字讲话）。 */
atLegacy('.ar-set-row.cur', {
    background: 'var(--accent-soft)',
    borderLeftColor: 'var(--seal)',
});

/* 已经绑上的那一条不抢朱印：走墨底＋绿竖标（朱印只说「你现在挑的区」，绿只说「已绑」）。 */
atLegacy('.ar-set-row.bound', {
    background: 'var(--wash2)',
    borderLeftColor: 'var(--ok)',
});

atLegacy('.ar-set-row.bound b', {
    color: 'var(--ink)',
});

atLegacy('.ar-set-row b', {
    flex: '0 1 auto',
    fontWeight: '400',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
    minWidth: '0',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
});

atLegacy('.ar-set-row.cur b', {
    color: 'var(--ink)',
});

atLegacy('.ar-set-row.arch b', {
    color: 'var(--ink3)',
    textDecoration: 'line-through',
});

/* 分工标签（剧情总监／作家这一类）走小牌，不与会话标题同重量。 */
atLegacy('.ar-set-role', {
    flex: 'none',
    fontStyle: 'normal',
    fontFamily: 'var(--sans)',
    fontSize: '10px',
    lineHeight: '16px',
    padding: '0 6px',
    borderRadius: '4px',
    border: '1px solid var(--line2)',
    color: 'var(--ink3)',
});

/* 条数胶囊：选择器与会话表头都用它·数字上齐线。 */
atLegacy('.ar-set-n', {
    flex: 'none',
    fontFamily: 'var(--sans)',
    fontSize: '10px',
    lineHeight: '15px',
    padding: '0 6px',
    borderRadius: '99px',
    background: 'var(--layer3)',
    color: 'var(--ink3)',
    fontVariantNumeric: 'tabular-nums',
});

atLegacy('.ar-set-sid,\n.ar-set-cur', {
    flex: 'none',
    marginLeft: 'auto',
    fontFamily: 'var(--sans)',
    fontSize: '10px',
    padding: '1px 7px',
    borderRadius: '99px',
    border: '1px dashed var(--line2)',
    color: 'var(--ink3)',
});

atLegacy('.ar-set-cur', {
    border: '1px solid var(--ok)',
    color: 'var(--ok)',
});

atLegacy('.ar-set-cur.pick', {
    borderColor: 'var(--seal)',
    color: 'var(--seal)',
    background: 'var(--accent-soft)',
});

atLegacy('.ar-set-empty', {
    fontFamily: 'var(--sans)',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    lineHeight: '1.6',
    padding: '8px 9px',
    marginTop: '4px',
    border: '1px dashed var(--line2)',
    borderRadius: 'var(--r2)',
});

/* 面板顶部那一枚＝手动「向宿主拉一次」（新规则·不进逐字节移植件）。
   它是面板里唯一的一个动作，所以跟「交给 AI」那一枚同一套语言（朱印描边、淡底）；
   等的时候只换颜与虚线边，不动尺寸（不抖位）。 */
/* 两枚钮一套轻重：「刷新工作区会话」是朱印胶囊（选中那一区的主动作），
   「获取工作区」是发丝描边的次动作（只换区名单·不动会话）。 */
atLegacy('.ar-set-ghost', {
    flex: 'none',
    fontFamily: 'var(--sans)',
    fontSize: 'var(--fs1)',
    lineHeight: '1',
    letterSpacing: '0.03em',
    padding: '6px 10px',
    borderRadius: '99px',
    border: '1px solid var(--line2)',
    background: 'transparent',
    color: 'var(--ink3)',
    cursor: 'pointer',
});

atLegacy('.ar-set-ghost:hover', {
    borderColor: 'var(--ink3)',
    color: 'var(--ink)',
    background: 'var(--layer3)',
});

atLegacy('.ar-set-ghost:disabled', {
    borderColor: 'var(--line)',
    borderStyle: 'dashed',
    color: 'var(--ink3)',
    cursor: 'progress',
});

atLegacy('.ar-set-scan-btn', {
    flex: 'none',
    fontFamily: 'var(--sans)',
    fontSize: 'var(--fs1)',
    lineHeight: '1',
    letterSpacing: '0.03em',
    padding: '6px 12px',
    borderRadius: '99px',
    border: '1px solid var(--seal)',
    background: 'var(--accent-soft)',
    color: 'var(--seal)',
    cursor: 'pointer',
});

atLegacy('.ar-set-scan-btn:hover', {
    background: 'var(--seal)',
    color: 'var(--on)',
});

atLegacy('.ar-set-scan-btn:disabled', {
    borderColor: 'var(--line)',
    borderStyle: 'dashed',
    background: 'transparent',
    color: 'var(--ink3)',
    cursor: 'progress',
});

/* 对话流空态（上位后这一栏只剩对话·空态是它的第一屏）：
   旧规则是四行各自居中、断行零碎（`legacy-2.css:182`），窄栏里会甩出孤字。
   改成左对齐的一则引导：一句主句（衬线）＋几条小注，用行距与缩进分节奏。
   只改这一处的读感，不动消息气泡与引用芯片那几条（那几条要跟旧侧像素对齐）。 */
atLegacy('#ar-chat .ch-empty', {
    textAlign: 'left',
    padding: '16px 14px 18px',
    borderLeft: '2px solid var(--line)',
    margin: '6px 2px 0',
});

atLegacy('#ar-chat .ch-empty b', {
    display: 'block',
    fontFamily: 'var(--serif)',
    fontWeight: '400',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
    letterSpacing: '0.04em',
    marginBottom: '8px',
});

atLegacy('#ar-chat .ch-empty span', {
    display: 'block',
    fontSize: 'var(--fs1)',
    lineHeight: '1.85',
    color: 'var(--ink3)',
    paddingLeft: '10px',
    textIndent: '-10px',
});

atLegacy('#ar-chat .ch-empty > b + span', {
    marginBottom: '12px',
});

/* 引用芯片行封顶内滚（负责人 2026-11-29 定：底部那块不该自己变高·要能露出更多正文行）。
   为什么：芯片只往横向排（`legacy-1.css:224` 的 `flex-wrap:wrap`），引用一多「交给」那一块就一行一行长高，
   把右栏内容顶得比它自己那一格还高——整页被撑出可滚·正文面底下露出一条空白（拖一下栏宽芯片重新排、空白就没了）。
   现在：芯片多到三行就自己滚（横滚条本局不显·`legacy-1.css:22`），输入块不再长高；
   台面那一格跟着窗口高·正文面因此能多露几行。`overflow:hidden` 是兜底：栏里任何东西都不再能把版面撑高
   （芯片详情浮层 `.ar-qpop` 与设置面板 `.ar-setpop` 都是 `position:fixed`·挂 body·不受这一条影响）。
   2026-11-29 再收两档（负责人定：这一区还要更矮·再窄一半）：胶囊改小（尺寸在 `quoteChip.css`）＋封顶收到 48px，
   胶囊收小后大约两行——再多就自己滞。
   这一族芯片详情层只由点开（不再悬浮出），滞条就得看得见——不然多出来的引用没任何提示（负责人 2026-11-29 定）。
   样式照右栏设置面板会话那一串的先例（上面 `.ar-set-grp.sessions .ar-set-grp-b` 那三条）：
   6px 细条、`--line2` 圆角滞块、轨道透不占位；全局那条「不出滞条」（`legacy-1.css:22-23`）在这一格上摸回。
   只走 webkit 那三条（与会话那一串同一个写法）＋`scrollbar-width: auto` 把全局那条 `*{scrollbar-width:none}` 摸回来：
   Chrome 158 实测（`tmp/sb-test.mjs`）——不摸回来 webkit 三条完全不生效（占宽 0）；
   写 `thin` 会被 Chrome 换成自家细条（占 10px、圆角不生效）；`auto` 才是那条 6px 圆角条。
   `scrollbar-gutter: stable` 让没溢出时也不串位。 */
atLegacy('.ar-quotes', {
    maxHeight: 'min(48px, 8vh)',
    overflowY: 'auto',
    alignContent: 'flex-start',
    gap: '3px',
    paddingRight: '2px',
    scrollbarWidth: 'auto',
    scrollbarGutter: 'stable',
});

atLegacy('.ar-quotes::-webkit-scrollbar', {
    width: '6px',
    display: 'block',
});

atLegacy('.ar-quotes::-webkit-scrollbar-track', {
    background: 'transparent',
});

atLegacy('.ar-quotes::-webkit-scrollbar-thumb', {
    background: 'var(--line2)',
    borderRadius: '99px',
});

atLegacy('.ar-quotes::-webkit-scrollbar-thumb:hover', {
    background: 'var(--ink3)',
});

atLegacy('#airail', {
    overflow: 'hidden',
});
