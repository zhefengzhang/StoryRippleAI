/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串）拆成的第二件里**档面正文排版**这一段。
 *  由 `shell-legacy-2.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致。
 *
 *  ## 本件的规则已全部删除（M5-4 换符号·2026-12-06 负责人裁定）
 *  负责人口径：「markdown 已经不再渲染了，`.md` 留着没意义；还在用的必须改造成现在的新渲染方式」。
 *  实测确认这一族确实还有命中面（不是纯死规则）：世界观铺开档与资产卡抽屉里 `.md` 容器各 1 个、
 *  内部 `h3` 10 个、`p` 9 个——它是**档面正文容器**（名字来自已删除的 `common/markdown.ts`）。
 *  所以按裁定整族迁进 `design-system/docSheet.css.ts`（容器 `docSheet`、段号 `lineNo`），
 *  产出者三处（`docViewParts.ensureDocSheet`／`docView` 的段号／`libraryFactPanel`、`assetsCard`、
 *  `libraryDoc` 的容器）一并换成符号；按字面量引用它的六处覆盖（世界观 6 条、图谱 2 条、
 *  `graph.css` 的动作钮 3 条、`assetsCard.css` 的 1 条）连层一起搬。
 *
 *  ## 随本刀退出的死成员（零产出者）
 *  `.md code`／`.md pre`／`.md pre code`／`.md blockquote` 四条：结构化渲染（`docView`／`docViewGrids`）
 *  与纯文本分行（`plainTextDoc`）都不产这些元素，页面实测 `code`／`pre`／`blockquote` 均为 0——
 *  它们本来就该随 markdown 排版一起退出，当初「先留着」的口径作废。`.md .gl` 五条更早已当死规则删掉。
 *
 *  ## 一句话教训（留给后面几刀）
 *  这一族当年「留在原位」的理由是跨层压制会翻盘（实测 33 屏红）。翻盘的真因不是「不能换」，
 *  而是**换的时候没把压它的那几条一起搬**：壳的 `body:not([data-win=desk]):not([data-win=read]) .panel h3`
 *  给世界观小节标题供了 11px／10px 18px 8px／下边框／字距，换层后它压不住新层，就得按当时实测的
 *  生效值把那一整套写进世界观自己的覆盖里（见 `library/libraryView.css.ts`）。
 *
 *  件暂时留空作占位：等 `legacy-unmigrated` 归零时与其余过渡件一起从 barrel（`styles/legacy.ts`）退出。 */
