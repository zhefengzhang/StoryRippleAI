/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）——这一段装的是**逐拍兑现核对
 *  （正文窗第四视图）的列与头**。由 `shell-legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`），
 *  规则顺序与原文完全一致、切点只落在原注释分区边界上 → `legacy-unmigrated` 层内先后不变。
 *  挂 `legacy-unmigrated` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。
 *
 *  **本件的规则已全部删除**（M5-4 清理·2026-12-05）：`#ckcols`（含 `[hidden]`）、`.ckcol`（含 `.wide`）、
 *  `.ckhead`、`.ckinfo`、`.ckbtns`、`.ckscroll`、`.ckbrow`（含 `:hover`／`.on`／`b`／`.t`／`.p`／`.miss .p`／
 *  `.susp`／`.susp .p`）、`.ckprow.susp`、`.lchip`（含 `.ok`／`.stale`／`.none`）、`.lchip.stale+.vbtn.lscan`
 *  共 23 条，在全仓**零产出者**——三道口径都过：① 按挂法搜（`tmp/m5/cls.mts`）；② 全仓字符串保守核对
 *  （`tmp/m5/deadcheck.mts`）；③ **页面上实测命中数**（desk 视口 1440：`.ckbrow`／`.ckcol`／`.ckhead`／
 *  `.ckinfo`／`.ckbtns`／`.ckscroll`／`.ckprow`／`.lchip`／`.lscan`／`.miss`／`.susp`／`.vbtn`／`#ckcols`
 *  全部为 0，连 id 也不存在）。原因：旧平台正文窗的「逐拍兑现核对」第四视图在新平台没有对应面——
 *  逐拍与正文的对应关系现在由剧情面与正文面的锚点承担（见 `平台登记.json` 的 `design`／`body` 两行注）。
 *
 *  件暂时留空作占位：等 M5-5 `legacy-unmigrated` 归零时与其余过渡件一起从 barrel（`styles/legacy.ts`）退出。 */
