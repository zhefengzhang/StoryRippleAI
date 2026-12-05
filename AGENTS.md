# AGENTS.md：novel-platform 平台仓记忆锚点

> 用途：在**平台仓**里干活的会话开局先读这一份。这里只放平台仓自己的操作记忆（命令怎么跑、哪些坑踩过）。
> 建书时注入给每本书的那一份是 `templates/AGENTS.md`（创作侧的口径与文件地图）——两份各管各的，不要互相抄。
> 硬约束、现状实测、待做台账在 `任务计划.md`；怎么派单在 `派单手册.md`。

## 命令记忆

- **`npm run ci:schemas`（也就是 `npm run ci` 的最后一道）要把临时目录指到仓内再跑**。它先用 esbuild 出一份契约单件、再拿它跟 `schemas/` 对照件比，默认落点＝系统临时目录（`%TEMP%`）；在受限沙箱里那儿写不进去，报的是
  `Failed to write to output file: …\novel-contracts-XXXX\contracts.mjs: Access is denied.`
  ——**那是沙箱拦写，不是契约对不上**，别去改契约或对照件。跑法：

    ```bash
    TMP=./tmp/citmp TMPDIR=./tmp/citmp TEMP=./tmp/citmp npm run ci:schemas
    ```

    过的时候读数是 `ci:schemas 对平通过：<N> 份对照件与契约一致`（N 随端点与 schema 增减·2026-12 现值 171）。

- **改到编译期常量要重启服务**：`packages/contracts/src/flow.ts` 的 `stepNames` 兜底名单、`planBookCreate.ts` 里 `flowSeedValue` 的 `schemaVersion` 这类都编进 `dist/server.mjs`。页面侧（`dist/app/`）与「现读盘的模板件」（`templates/流程模板.json`）刷新即生效，不用重启。
- **屏件里的 `globalStyle` 不要转手给本地 helper**：`packages/ui/src/<屏>/*.css.ts` 里把 `globalStyle` 包进本地函数（`at(...)`／`inLayer(...)` 这类）后，那些调用可能**一条都不进 `dist/app/ui.css`**（同件的 `style()` 正常出码），表现是浮层与联动态静默失去样式。实测（2026-12-04）：`shell/bookPop.css.ts` 里 16 条规则全丢，顶栏胶囊点开的书库菜单跑到左下角。做法：屏件里直接调 `globalStyle`；过渡件（`styles/*.css.ts`）里的 `atLegacy` 包装是出码的，但别照搬到屏件。查法：`grep -c "<选择器>" dist/app/ui.css`。
- **换符号的验收不能只看 33 屏基线**：基线截图里浮层／抽屉／弹窗都是收起状态，“点开才有”的界面不在截图路径上。每换一屏要真人点开那一屏的浮层与抽屉（这次的静默失效就是负责人点出来的）。
- **端口分工**：`:8766`＝负责人正式环境（插件拉起的安装副本·`--project C:\Users\Administrator\.dsh\novel-platform`·正式书「全球超能危机」）；`:8767`＝架构实验（`node dist/server.mjs --project <本仓根> --port 8767 --ui-dist dist/app`·实验书「全球超能危机（架构实验）」·登记件是本仓根那份 `平台登记.json`）。基线与探针只打 8767。
- **`--project` 只准传平台仓根**：传成书目录会让服务按自己的启动迁移把书级自述 `项目.json` 改名成 `平台登记.json`，那一本的书级自述当场失效（2026-12-05 实测）。
- **起服务必须显式把工作目录定在本仓**：`node dist/server.mjs --project <仓根> --port 8767 --ui-dist dist/app` 里 `dist/server.mjs` 与 `--ui-dist` 都按**当前工作目录**解析——在别的目录跑就会服务那份目录的产物（实测：会话默认目录是老仓 `D:/Work/Git/novel-platform`，于是 8767 返的是老架构 `ui.css`＝250,385 字节、0 处编译期哈希类，而本仓那份是 230,673 字节、30 处 `graphView_`）。写法：命令前带 `cd /d/Work/Git/novel-platform-arch &&`，或给工具的 `workdir`。自查：`curl -s http://127.0.0.1:8767/app/ui.css | grep -c graphView_`（应该 >0），字节数跟 `wc -c dist/app/ui.css` 对上。
- **改完样式先 `prettier --write`，再跑 `npm run ci`，过了才能提交——这几步与 `git add`/`commit` 必须用 `&&` 串成一条**：用 `;` 串会让前一步失败（常见是卡在 `ci:fmt`）但提交照发生，等于提交了没过闸门的代码（2026-12-05 我自己犯过一次）。模板：`npx prettier --write <改过的路径> && npm run build && TMP=./tmp/citmp TMPDIR=./tmp/citmp TEMP=./tmp/citmp npm run ci && git add -A && git commit -q -m …`。
- **提交信息里的读数（产物字节、像素差这类）一律从命令里取变量填**、不要手抄：我连错两次（写成 221,987／217,091·实际 220,406／214,054）。模板：`SZ=$(wc -c < dist/app/ui.css) && git commit -q -m "… 产物 $SZ 字节 …"`。
- **`vanilla-extract` 的 `selectors` 键不接受「复合后再接东西」**：`'& b'`、`'&.stale b'`、`'&.arch .cdot'` 这类都会被拒（build 当场报 `Invalid selector`）。要写「符号类＋元素/另一符号类」的组合，用 `globalStyle` 插值符号类名（符号仍是编译期绑定）。状态短名（on／stale／arch／design／written／none／newchap）仍按口径保持字面量。实测（2026-12-05）连踩三次。
- **出码（`npm run build`）失败时，同数据态自比的结果一律作废**：`ui-baseline --check` 跑的是 `dist/app` 里的**旧产物**，“33 屏全一致”只是假绿。自比前必须确认 `build-exit=0`：已经两次靠这一条才没让坏改动混过闸门。
- **`tmp/m5/effective.mts` 的读数不能直接当「最终生效值」用**：它按属性名收集后者胜·但**不认 CSS 简写展开**——
  `border-bottom: 1px solid var(--line)`（简写）会重置 `border-color`·而它把两者当不同属性·于是把早就被重置掉的
  `border-color: transparent` 仍列为“生效”。实测（2026-12-05·右栏栏头）：按它的读数写了 borderColor＋渐隐墨痕那一组·
  desk/notes/prose/beats 各屏差 0.057%～0.079%（差异全在 y=92-93 那条底线上）；两版 `getComputedStyle` 实测旧版是
  `bb=1px solid oklch(… /0.16)`、`bgImg=none`。同理它也不展开 `background` 简写对 `background-image` 的重置。
  **口径**：涉及 `border-*`／`background*`／`font-*`／`padding-*` 这类简写与长写共存时·别只读 effective·
  要用两版 `getComputedStyle` 实测对比（`tmp/m5/eval.mts`·stash 回退旧版各量一次）·或先按产物顺序把同一选择器的
  声明块按先后看全（`grep -n -A12` 产物）。
- **定位小屏差用 `tmp/m5/diffbox.mts`**：它算差异像素的包围盒＋输出旧/新并排裁块·并能按行统计差异落在哪些 y·
  0.0x% 级的屏差靠它才能定到具体元素（`diffpng` 整图缩略看不出来）。
- **换符号时屏件里写死的 `display`／`visibility` 会压过旧层的隐藏规则**（层序：`legacy-old` < `components`）。
  旧层的收起／折叠态规则常写成 `body[data-x=...] #id > *{display:none}` 这种通配形·换符号不会让它失效·
  但会被新层的具名声明盖掉。实测（2026-12-05·右栏）：屏件给栏头写了 `display:flex`·于是
  `body[data-rail=off] #airail > *{display:none}` 失效·收起后栏头仍占 34px·「AI 会话」被挤成竖排。
  **口径**：屏件里只要写了 `display`·就要去旧层搜有没有针对同一元素的 `display:none`·有就在屏件同层补一条
  更具体的隐藏规则。
- **`effective.mts` 也不认 `@media`：它把媒体查询里的声明当无条件声明列出来**。实测（2026-12-05·正文屏）：
  旧版 `animation-duration:.01s` 在 `@media (prefers-reduced-motion: reduce)` 里·我照读数把它与
  `animation: jumpmark 1.5s` 写进同一条·结果跳转高亮动画**永远不播**（负责人真机指出）。
  **口径**：换完一族后跑一遗排查——扫过渡件里所有 `@media` 内的选择器×已换符号的族·交叉的都补进屏件的
  `@media`；涉及动画／过渡的屏还要在页面上实测 `getComputedStyle` 的 `animation-duration`／`animation-name`。
- **查代码一律先用 codegraph（负责人 2026-12-05 定下的口径）**：本仓已建索引（`packages`＋`apps`＋`scripts`·430 文件）·
  MCP 工具 `mcp__codegraph__codegraph_explore` 一次就能拿到相关符号的逐字源码＋调用链＋blast radius（谁在调它、几个调用方）·
  效率是 `grep`／`inspect_local_file`／`read_files` 的好几倍·而且一次调用就能把一条交互链摊开。
  找精确字符串、日志、配置仍用 `ops_grep`。
  **改完一个版本（一笔提交）后用 CLI 同步图谱**：`cd 仓根 && codegraph sync .`（增量·报 up to date 就是新的）·
  下一轮再查就不会拿到旧的边。MCP 服务版本比 CLI 旧（1.6.2 vs 1.6.7）不影响使用·升级归负责人。
- **换符号时把类名符号当选择器用必须自己加前导点**（这是本轮最阴的一个坑）：vanilla-extract 的 `style()`
  回的是**不带点**的类名（如 `deskProse_paraRow__1ol8b814`）·写进 `querySelector`／`closest`／`matches`
  就变成「找一个叫这个名字的元素」·永远命中 0 行。现象是**点了没反应**（选中不贴、跳转落点拿不到行）·
  而样式完全正常（`globalStyle` 由 vanilla-extract 自己加点）·所以 33 屏自比全绿、从截图看不出来。
  实测（2026-12-05·负责人连报两条：点正文段没高亮、从剧情面跳正文动画不播）：同一个错一共 6 处·
  其中一处在 `RowSel` 常量定义里（不是调用点·只扫调用会漏）。
  **口径**：每换一族·跑 `tmp/m5/dotcheck.mts`（从 `*.css.ts` 抓 `export const` 的类名·扫查询里插值前没加点的）·
  并且要手查「常量定义里的 selector 字段」（扫描器只看调用）；改完还要在页面上实测点击与跳转·不能只看自比。
- **换符号那一刀必做两个动作，漏一个就是现场缺陷**（M5-4 第一刀实测·负责人两次截图指出）：
  ① **搜旧字面量的“查询/监听”而不只是样式**：面板栏换成哈希类后，`deskBar.ts` 里挂点击监听的
  `querySelectorAll('.dseg-b')` 查到空集合·监听静默挂不上·页签点了没反应（我只改了重画那一处）。
  改完要 `grep -rn <旧类名> packages/ui/src apps --include=*.ts --include=*.html | grep -v src/styles/` 搜净。
  ② **挂在旧前缀下的规则与跨层胜负**：以 `.dtbar` 为前缀的 `.act.ic`／`svg` 换符号后命不到（钮里的 svg 塔成空框）；
  而 `body[data-mode=prose] #d-curve{display:none}` 在 `legacy-old` 层·会被新写的 `components` 层规则压住
  （正文页曲线钮不消失）。修法：用「符号前缀＋共用类字面量」的 `globalStyle` 搬进屏件·并在过渡件里删掉。
  ③ 生效值要取**最末那一个**：`.dnote` 的字号不是 `desk.css` 的 `--fs1`·而是更后面字号覆盖那段的 `--fs-ui-sm`；
  写错了不会崩、只会留下 0.045%～0.074% 的屏差（差异热图只亮在右上那枚胶囊上）。
- **自比读数里 `assets` 三屏的差是已知噪声·不算失败**：`#agridinfo` 那行虚拟画布读数自反馈（容器宽→读数长→工具条换行→可用高→在架数），
  实测 0.010%～0.132% 浮动（负责人 2026-12-05 定：这一行后期不显示）。闸门按噪声底判时把 `assets-*` 单独排除、
  其余屏仍按 ≤0.02% 卡；拿不准就用 `tmp/m5/diffpng.mts` 出热图看亮在哪（几何比对 0 处不符＋卡阵列一致＝不是观感缺陷）。
- **判产出者时 grep 命中可能是注释**：实测（2026-12-05）`filter-chip` 在 `notes/filterMenu.ts` 里只出现在头注（那句「原来是三排 `.filter-chip`」），我一度据此判它「有产出者」而保留·实际代码里没有、批注屏实测也命中 0。定性要么用按挂法搜（`tmp/m5/cls.mts` 只匹配真正的挂法模式·不会被注释误命中），要么在页面上量命中数；单凭 `grep -r <类名>` 会双向错判（注释算产出者·拼接挂法又漏）。
- **判死类名要三道口径一起用，缺一不算死**：① 按挂法搜（`tmp/m5/cls.mts`：模板串 `class="…"`、`class:`、`className =`、`classList.*`、`setAttribute`）；② 把全仓任意字符串里的词计入的保守核对（`tmp/m5/deadcheck.mts`·子串口径·只当线索）；③ **在真实页面上量该选择器命中几个元素**（`tmp/m5/domcheck.mts "<选择器,…>" [路由] [视口宽]`）。实测（2026-12-05）：`gstart` 前两种都报 0，但 desk 页上 `.bitem.gstart` 命中 2 个——它是**条件拼接**挂上去的（`'bitem' + (first ? ' gstart' : '')`），不在五种挂法模式里；误删后 desk 三屏差 5.487%／5.615%／5.671%。命中数 >0 一律不删。
- **自比读数作为提交前置断言、但阈值按噪声底定**：跑完 `node scripts/ui-baseline.mts --check <对照集> --port 8767` 后用一段 node 解析读数：**最大像素差 ≤ 0.02%、几何不符 0 处、页面报错 0 条 → PASS**；否则回滚不提交。不能只认「0 屏有差异」——`assets-1180` 那行顶栏读数是已记档的噪声（实测在 0.003%～0.011% 之间波动），按「必须 0 屏」会误回滚正确的刀（2026-12-05 发生过一次）。出现真差异时先做真对照（`git checkout <上一笔>^ -- <文件>` → build → `--save` → `git checkout HEAD -- <文件>` → build → `--check`）分清是我的改动还是数据态；`git stash push` 只在改动**未提交**时能用来做对照。
- **同一个类名在过渡件里写了两组时，不能把两组属性合并**：迁符号要拿**旧版页面实测**的生效值当准。实测（2026-12-05）：`.tq` 在 `legacy-skel-table.css.ts` 里有两组——先「五段小条」（`gap:2px`／`padding-top:8px`）、后「一条 34px 墨轨」（无 `padding-top`），我把前组的两条也搬进屏件 → 轨道变 34×8、`>i` 的 `height:100%` 在 `overflow:hidden` 下算出内容高 0 → 张力条只剩灰轨。旧版实测：`padding-top:0`、轨道 34×4、填充块 20×4。查法：`tmp/m5/eval.mts` 里对同一元素量 `getBoundingClientRect()`，新旧两版对着比（旧版用 `git checkout <上一刀>^ -- <路径>` 出码再量）；`tmp/m5/effective.mts` 只能读声明的层序，算不出 used 值。
- **登记件里 `cur`／`books` 改了，服务不会重开句柄**：`GET /api/books` 现读文件（看得到书与章数），数据层还用启动时那个旧句柄 → 页面表现是「书在、章没了」（`GET /api/chapters` 回空）。修法：页面上切一次书（切书＝整页重载＋句柄重开），或者重启服务。
