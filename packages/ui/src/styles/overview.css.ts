/** M5 从 `styles/overview.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·对账见搬迁判据），
 *  挂 `legacy-unmigrated` 层的口径见 `docs/ui-rebuild-m5-plan.md` §2。
 *
 *  **本件的规则已全部删除**（M5-4 清理·2026-12-05）：`.panel-chapterstatus`／`table.table-chapterstatus`／
 *  `.cs-body`／`.cs-search`／`.cs-stat`／`.cs-totals`／`.cs-chapter`／`.cs-files`／`.cs-file`／`.cs-num`／
 *  `.cs-state`（含 `.cs-warn`／`.cs-zero`）／`.cs-clear` 共 21 条，在全仓**零产出者**（按挂法搜与
 *  「把全仓任意字符串里的词计入」两种口径都核过）。原因：旧平台的「章况总览屏」（第十三屏·全书每章一行读数）
 *  在新平台没有对应功能域——`packages/ui/src/` 下的功能域只有 assets／body／common／desk／foreshadow／graph／
 *  library／notes／plot／prefs／read／sessions／shell，`register.ts` 里也没有这一项，顶栏实测九屏。
 *  每章的读数现在由选章条（`.cchip` 上的点数与序号）与工作台章页签承担，不再单开一屏。
 *
 *  件暂时留空作占位：等 M5-5 `legacy-unmigrated` 归零时与其余过渡件一起从 barrel（`styles/legacy.ts`）退出。 */
