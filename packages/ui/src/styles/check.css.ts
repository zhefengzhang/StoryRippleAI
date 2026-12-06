/** M5 从 `styles/check.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·对账见搬迁判据），
 *  挂 `legacy-unmigrated` 层的口径见 `docs/ui-rebuild-m5-plan.md` §2。
 *
 *  **本件的规则已全部删除**（M5-4 清理·2026-12-05）：`.panel-check`／`.ck-search`（含 `:focus-visible`）／
 *  `.ck-body`／`.ck-stat`／`.ck-section`／`.ck-none`／`.ck-row`（含 `:focus-visible`／`.ck-void`）／`.ck-head`／
 *  `.ck-kind`／`.ck-kind-beat`／`.ck-label`／`.ck-at`／`.ck-excerpt`／`.ck-meta` 共 19 条，在全仓**零产出者**
 *  （按挂法搜与「把全仓任意字符串里的词计入」两种口径都核过）。原因：旧平台的「验收台账屏」（第十二屏·段与拍
 *  的判定汇总）在新平台**没有对应功能域**——`packages/ui/src/` 下没有 `check/` 目录、面板登记表
 *  （`register.ts`）里没有这一项，顶栏实测只有九屏（工作台／阅读／批注／创作事实／世界观／资产／故事图谱／
 *  伏笔／偏好）。判定与验收这件事现在内联在正文段的验收判定与批注面里（见 `平台登记.json` 的 `body` 行注）。
 *
 *  件暂时留空作占位：等 M5-5 `legacy-unmigrated` 归零时与其余过渡件一起从 barrel（`styles/legacy.ts`）退出。 */
