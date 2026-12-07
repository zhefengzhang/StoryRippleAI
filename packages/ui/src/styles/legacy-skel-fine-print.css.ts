/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**小字债收尾、版面微调、详情行宽**这一段。
 *  由 `legacy-3.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `globals` 层内的先后不变（同名压层不受影响）。
 *  挂 `globals` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。
 *  其中「AI 回话弹窗」（`#aipops`／`.aip*` 与 keyframes）与「草稿位回执态」（`has-draft`／`.dchip`／`.plg-warn`）
 *  两族已删：全仓零产出者（口径见计划 §5）。 */
import { globalStyle } from '@vanilla-extract/css';
import { globals } from '@ui/design-system/layers.css';
import { hostId } from '@ui/shell/scaffold';

/** 本件的规则一律挂在 `globals` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [globals]: rule } });
}

/* 小字债收尾（1440×900 一档口径）：生成件里 10–11px 的那一族抬到 12px——
   中文在 11px 以下读不出笔画，而这一面是天天读的（卡面副行·流程列小字·
   批注栏分组计数·选章与筛选芯片·状态条）。顶栏与工具钮同步到 12px：1440 有余量、不换行。
   放在文件末尾是为了压住上面那些更具体的 11px 规则；定稿后回写 platform_page.py 的 CSS 常量。 */
atLegacy(`#${hostId.status},#${hostId.status} b`, {
    fontSize: '12px',
});
atLegacy('.act,.sbtn,.tab,.chip', {
    fontSize: '12px',
});
/* `.winhead .pill` 已随 M5-4 换符号迁进 `design-system/pill.css.ts`（屏件里按 `.winhead` 字面量＋符号尾段写）。 */
/* `.bi-batch`／`.bi-fold span`／`.bi-fold b` 的字号已随 M5-4 换符号收进 `desk/deskBeats.css.ts`（引 `--fs-meta`）：
   这一条按旧字面量写·换符号后既命不到又会被字号闸门当作「写死绝对值」报红。 */
/* `.fcol h4`／`.fcol h4 em` 已从这一组里摘出（随 M5-4 进 `desk/deskFlow.css.ts`·字号 12px 按生效值
   写进屏件）：本组只留 `.trow` 那两条与几个 id 读数位。 */
/* 这一组里的 `.trow .tk`／`.trow .tk em` 两个成员已随 M5-4 换符号迁进 `desk/deskFlow.css.ts`
   （字号 12px 就是现在引的标尺 `--fs-meta`）。
   四个读数位里 `#curstep`／`#flowopen` 已实测判死（资产屏与台面各面都没有这两个元素·
   失效引用闸门的 id 方向报出的）·本组只剩资产屏那两个读数：`#acnt`／`#aview`。 */
atLegacy('#acnt,#aview', {
    fontSize: '12px',
});
/* `.ar-cnt` 两条已删（零产出者）；下面这条只留活着的 `#ar-bound`——死成员 `.ar-sess .act`、
   `.ar-ai-h`（及 `span`）与 `.ar-hint` 都已由 `ci:arch` 的失效引用闸门证实零挂点（右栏头部与提示
   现在在 `shell/aiRail.css.ts` 里按符号产出）。 */
atLegacy('#ar-bound', {
    fontSize: '12px',
});
/* 下面这条与 `body:not(…) .winhead .pill` 已随 M5-4 换符号迁进 `design-system/pill.css.ts`。 */
/* 旧 `#agridinfo,.keys,.keys b,.keys code {font-size:12px}` 已拆开：`#agridinfo`（资产面读数胶囊）
   搬进 `assets/assetsView.css.ts`——它要跟已换符号的 `.pill` 同层才能比过（层序高于特异性）。
   `.keys` 那三条留在本件。 */
/* `.keys` 三条已从这一组里摘出（随 M5-4 进 `desk/deskFlow.css.ts`·字号引同一个标尺 `--fs-meta`）：
   本件至此不再持有这一族。 */
/* 看图判的三处版面（都不是行为）：
   1) 批注栏空时「交给会话」那块浮在半空：让批注区吃掉多余高度，会话块贴栏底，
      空的是列表区（条目一多就填上），不是栏底一块无来由的空白。
   2) 创作流程换行排后第二行被底栏切掉、又没有滚动线索（滚动条全局隐藏）：
      流程板底部一层渐隐，看不全的那一行看得见「还有」。
   3) 批的分隔太轻（最淡墨色＋虚线），而批是工作台的第一层分组。 */
/* 右栏批注块展开时占掉剩余高度那一条（旧 `body:not([data-rail="off"]) #airail > .ar-note:not(.off)`）
   已删：死规则（`.ar-note` 零挂点·批注块已上位到顶栏「批注」屏·右栏里不再摆它）。由 `ci:arch` 的
   失效引用闸门证实并拓出。 */
/* 收起态下栏里任何一块都不参与版面（窄窗口里它们会把整页顶宽） */
atLegacy(`body[data-rail="off"] #${hostId.rail}>*`, {
    display: 'none',
});
/* 旧 `body[data-win="flow"] .flowcols` 两条已删：死规则。`data-win` 取的是屏名（desk／read／assets…）·
   从来不会取 `flow`（台面四面走的是另一个属性 `data-mode`·实测值＝flow|beat|prose|skel）·
   这一族选择器永远命不到·那两条底部渐隐（mask-image）从来没落到屏上。 */
/* 骨架评审台（负责人 2026-11-19 三条标注）：
   1) 宽屏：1000px 居中卡在宽窗口只占四成，读起来像没适配——放开到 1460px，候选列 320px、
      详情列跟着走；长文行宽仍收在 78ch（一行拉到底反而更难读）。
   2) 看不全：梗概注（.sbk2-note）两行裁切去掉，全文摆出来；候选标题不再省略号。
   3) 字号与层级：这一面是逐字读的地方——面标题 17px、候选标题 19px、立论与事实 14px、
      逐拍 14/12.5px、标签与元数据 11–12px；胜负来源·章末断法·代价＝重点信息，用正墨色。
   4) 张力：候选卡上的小图与「峰 X」删掉（详情里那条张力说的是同一件事），
      逐拍张力点改用同一条朱红（var(--seal)）。
   放在文件末尾是为了压住上面更具体的旧规则；定稿后回写 platform_page.py 的 CSS 常量。 */
/* 结构族（`.sbk2`／`.sbk2-h>b`／`.sbk2-h>em`）已迁进 `desk/deskSkel.css.ts`（按生效值）：
   下面这几条就是当时赢的那一组（宽屏放开、标题字号上调），搬过去后不再需要「排在末尾」这个条件。 */
/* 徽标与说明条的小字覆盖（`.sbk2-badge`／`.sbk2-ro`）已并进屏件 `desk/deskSkelRows.css.ts` 的生效值
   （徽标 11.5px／`2px 10px`·说明条 12.5px）。 */
/* 旧候选页签容器（`.sbk2-tabs`）已随换符号退出·旧字面量不再命中（页签现在在 `desk/deskSkel.css.ts` 的 `tabRow`）。 */
/* 候选页签族（`.sbk2-t` 含 `:hover`／`.on`／`.picked`／`.on.picked`）已迁进 `desk/deskSkel.css.ts`（`tab`）：
   本件就是当时赢的那一组（`--seal` 那套选中色）。`on`／`picked` 是共用状态短名·保持字面量。 */
/* 行宽收敛那两条（`.sbk2-angle`／`.sbk2-f>span`）已并进屏件：`max-width` 取当时赢的那一组
   （立论 78ch、事实值那一格 74ch·本件里早先那条 66ch 被后面的 78ch 压过）。 */
/* 详情抬头与逐拍行的小字覆盖（`.sbk2-dh>h4`／`.met`／`.pk`／`.sbk2-beats>li>b`／`.bt`／`.bs`／`.sbk2-nobeat`）已并进
   屏件 `desk/deskSkelRows.css.ts` 的生效值（19px／11.5px／11px／11px／14px／12.5px＋1.85／12.5px）·
   搬过去后不再靠「排在末尾」。 */
/* 本件这一段小字债收尾（`.sbk2-done`／`.sbk2-confirm>b`／`>span`／`.sbk2-nw>b`／`>span`／`.sbk2-card>b`／`>p`／
   `.sbk2-paste`／`.sbk2-fb .inl`）已并进屏件的生效值里（`desk/deskSkel.css.ts` 与 `desk/deskSkelRows.css.ts`）：
   它们就是当时赢的那一组（14px／13.5px／12.5px／13px／12px），搬过去后不再靠「排在末尾」。 */
/* `.bi-batch` 已删：死规则（分批那行场景名早已换符号进 `desk/deskBeats.css.ts` 的 `cardBatch`·
   页面上实测 `.bi-batch`=0）。由 `ci:arch` 的失效引用闸门拓出。 */
/* 「AI 回话弹窗」（旧 `#aipops`／`.aip*` 与 keyframes `aipin`／`aipout`）已删：这一族在全仓零产出者
   （`packages`／`apps`／`templates` 都搜过·只有出码产物里有），新平台没接这个提醒面·与 `docs/ui-rebuild-m5-plan.md` §5 同一口径。 */
/* 系统记录那一行（旧 `.ch-sys` 及 `span`）已随 M5-4 换符号迁进 `shell/aiRailChat.css.ts`
   （`sysLine`）：产出者只有 `shell/aiRailChat.ts` 一处（`pushSys` 落的那一行）。 */
/* 草稿位与「交给会话」的回执态（改版层 JS 在用、样式在这一块补齐）：
   有草稿的输入框＝底边一条朱砂细线；「接回上次草稿」＝一枚胶囊钮。
   等待项三种状态分开上色：中性＝已送到等它开始处理，warn＝真没发出去/没见它跑。 */
/* 旧「交给会话」回执态的两条（`.bi-wait.bad`、`#ar-bound.dead`）已删：`bi-wait`／`dead` 零产出者、
   页面实测 0（`#ar-bound` 本身不删·它还在用）。 */
