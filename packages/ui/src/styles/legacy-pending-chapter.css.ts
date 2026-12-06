/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**建章闭环：待形成章占位（`.pch`）、
 *  顶栏忙碌丸（`.busypill`／`.bdots`）、选章条上的待形成章（`.cchip.ghost`）**这一段。
 *  由 `legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`），挂 `legacy-unmigrated` 层的口径与过渡件身份
 *  见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。
 *
 *  **本件的规则已全部删除**（M5-4 清理·2026-12-05）：`.busypill`（含 `:hover`／`>em`）与 `.bdots`（含 `b`、
 *  `:nth-child(2|3)` 与 keyframes `bdot`）、`.cchip.ghost`（含 `.cdot`／`:hover` 与 keyframes `gdot`）、
 *  待形成面整族（`.pch`／`.pch-h` 及 `>b`／`>em`／`>em span`／`.pch-badge`／`.pch-track` 两条／`.pch-step`
 *  及 `>i`／`>b`／`>span`／`.on`／`.cur`／`.pch-wait`／`.pch-orb` 与 keyframes `pchor`／`.pch-wt`／`.pch-manual`／
 *  `.pch-mh` 一族／`.pch-pre`／`.pch-acts`／`.pch-tip`）共 38 条，在全仓**零产出者**——按挂法搜（模板串
 *  `class="…"`、`class:`、`className =`、`classList.*`、`setAttribute`）与「把全仓任意字符串里的词计入」的
 *  保守口径两种都核过。新平台没有「待形成章占位」这一面：点「＋新章」走 `desk/deskNewChapter` 那条建章流程，
 *  章直接落进选章条；顶栏也没有忙碌丸（AI 在做什么看右栏与会话面）。
 *
 *  件暂时留空作占位：等 M5-5 `legacy-unmigrated` 归零时与其余过渡件一起从 barrel（`styles/legacy.ts`）退出。 */
