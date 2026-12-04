/** 已进 TS 的老样式件的唯一导入处（legacy barrel）：顺序＝`scripts/styleOrder.mts` 的**正序**。
 *
 *  为什么要有这一份：同一层内按出现先后定胜负，而 esbuild 按模块图求值顺序出规则 → 已迁件的先后必须
 *  与交付顺序一致，否则同名压层会翻盘（拆子层那次实测就是教训）。这一串写在 `ui.ts` 里既让壳越来越长，
 *  也没地方解释「为什么是这个顺序」。
 *  还没迁的老件由 `scripts/buildCss.mts` 拼在这一层里、排在下面这些之前（`docs/ui-rebuild-m5-plan.md` §2）。
 *  一件 `.css` 对应一件 `.css.ts`：不按行数切 part——把「文件太大」换成「文件很多」既没解决可维护性，
 *  又打断「一件 ↔ 一件」的可核对性（搬迁靠三元组对账与回滚对应）。这些件的行数红线由 `ci:arch` 豁免。
 *  限制：这份只做副作用导入，不导出任何东西；加件要按交付顺序插，不要按字母序。 */

// ── 逐字节移植件（M5 整层清退的对象）──
import '@ui/styles/shell-legacy-1.css';
import '@ui/styles/shell-legacy-2.css';
import '@ui/styles/tokens.css';
import '@ui/styles/legacy-1.css';
import '@ui/styles/legacy-2.css';
import '@ui/styles/legacy-3.css';

// ── 自家功能件（按交付顺序）──
import '@ui/styles/ink.css';
import '@ui/styles/ink-part2.css';
import '@ui/styles/base.css';
import '@ui/styles/shellChrome.css';
import '@ui/styles/bridge.css';
import '@ui/styles/review.css';
import '@ui/styles/library.css';
import '@ui/styles/check.css';
import '@ui/styles/overview.css';
import '@ui/styles/queue.css';
import '@ui/styles/desk.css';
import '@ui/styles/railSettings.css';
import '@ui/styles/graph.css';
import '@ui/styles/assetsCard.css';
import '@ui/styles/newBookChips.css';
import '@ui/styles/prefs.css';
import '@ui/styles/quoteChip.css';
import '@ui/styles/chatLive.css';
import '@ui/styles/deskNotes.css';

// 内容文字的字号标尺与封闭覆盖表：排在最后，才压得住上面那些写死 px 的内容文字。
import '@ui/styles/fontScale.css';
