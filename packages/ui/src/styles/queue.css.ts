/** 旧平台「会话队列面」那一族的样式（旧 `tools/web/99b-layer.js` 注入的样式串·逐字节搬进来的过渡件）。
 *  挂 `legacy-unmigrated` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。
 *
 *  **本件的规则已全部删除**（M5-4 desk 后续清理·2026-12-05）：`.sq-stat`／`.sq-search`／`.sq-form`（含
 *  `-kind`／`-name`／`-title`／`-expect`／`-expectid`／`[hidden]`）／`.sq-body`／`.sq-row`（含 `:focus`）／
 *  `.sq-head`／`.sq-kind`／`.sq-title`／`.sq-at`／`.sq-detail`／`.sq-acts` 与 `panel-sessreq` 这一族在全仓
 *  **零产出者**——两种口径都核过：按挂法搜（模板串 `class="…"`、`class:`、`className =`、`classList.*`、
 *  `setAttribute`）与把全仓任意字符串里的词计入的保守核对。会话请求队列在新平台由 `common/sessReqQueue.ts`
 *  投递、呈现在右栏与批注面，用的是另一套类名，不再有独立的「队列面」外壳。
 *
 *  件暂时留空作占位：等 M5-5 `legacy-unmigrated` 归零时与其余过渡件一起从 barrel（`styles/legacy.ts`）退出。 */
