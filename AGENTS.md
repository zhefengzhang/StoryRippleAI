# AGENTS.md：novel-platform 平台仓记忆锚点

> 在**平台仓**里干活的会话开局先读这一份：只放命令怎么跑、哪些坑踩过。
> 建书时注入给每本书的是 `templates/AGENTS.md`（创作侧口径与文件地图）——两份各管各的，不互相抄。
> 硬约束、现状实测、待做台账在 `任务计划.md`；怎么派单在 `派单手册.md`。

## 命令与环境

- **`ci:schemas` 要把临时目录指进仓**：`TMP=./tmp/citmp TMPDIR=./tmp/citmp TEMP=./tmp/citmp npm run ci:schemas`。
  默认落 `%TEMP%`，受限沙箱写不进时报的是 `Failed to write to output file … Access is denied.`——那是沙箱拦写，**不是契约对不上**，别去改契约或对照件。
- **改到编译期常量要重启服务**（`dist/server.mjs` 里编死的名单／版本号这类）。页面侧 `dist/app/` 与现读盘的模板件刷新即生效。
- **端口分工**：`:8766`＝负责人正式环境（不动它、不碰它的配置）；`:8767`＝架构实验：
  `cd /d/Work/Git/novel-platform-arch && node dist/server.mjs --project "D:/Work/Git/novel-platform-arch" --port 8767 --ui-dist dist/app`。
  基线与探针只打 8767。

## 校验分级（每刀提交前 `npm run verify`·阶段收口 `npm run verify:full`）

实测各段耗时（2026-12-06）：42 屏全批自比 **165 秒**（单屏 55 秒）＝绝对瓶颈；eslint 全量 23.5 秒／4 文件 9.6 秒
（固定启动开销约 7 秒·局部扫描只省 14 秒·收益有限）；prettier 8.6 秒／tsc 7.7 秒／ci:arch 3.0 秒／build 2.8 秒。
提速的关键不是砍校验而是**按改动类型选范围**：`scripts/verify-staged.mts` 自动读 git 改动决定跑什么——
只改闸门／工具／脚本时跳过自比（这些不进界面·像素不可能变），改了 `packages/ui` 只比相关屏（按功能域映射·
映射不上退回全批）。实测快路 18 秒·对比之前每刀全跑约 5 分半。

- **默认提交方案＝快路（负责人 2026-12-06 定）**：每一刀提交前只跑 `npm run verify`（实测 8～20 秒）·
  不再每刀跑 `npm run ci`（那会把全批自比重复一遍）。全量校验只在阶段收口／一批改完时跑：
  `npm run verify:full`（全量 lint＋42 屏全批自比＋ci:schemas）。例外：本轮改动本身动了闸门／契约／出码·
  提交前补跑一次 `npm run ci` 确认全绿。
- 最终全绿判据仍是 `npm run ci`（含 ci:schemas）·`verify` 是提交前的快路·不替代它。
- 闸门必须在**最后一次改动之后**跑（上一笔 `b483287` 就是先跑绿后又改文件）。
- **动作屏的动作必须幂等·不能是无脑 toggle**。实测（2026-12-06）：`desk-railoff` 原本写「点一下 `#ai-btn`」·
  而右栏开合存本机 localStorage·跑过探针（开过栏）之后初始态就变了·无脑点一下会把这一屏截成相反态
  （差 12.7%、几何 5 处）。更糟的是旧对照集 `act-d` 里这一屏其实就是**开栏态**（存时初始 off·被点成 on）·
  名字与内容相反·直到改幂等时才发现。现按当前态决定要不要点（如 `rail === 'on'` 才点）。
- **截图前要把本机态定住·不能只靠动作幂等**（`cdpShots.resetStateScript`）。右栏开合与曲线开关都存本机
  localStorage·任何探针开／收过栅后续屏就跟着变。真正的问题在 2026-12-06 才挖到：旧对照集 `act-e`
  **内部就不统一**（存的过程中动作改了态·后面的屏就在另一态上截）·所以同一条屏反复报差、数字还一样。
  现进页先定默认（右栏展开、曲线收起——取存对照集那一态·不是「收起更干净」的偏好·定错方向每屏都差），
  需要改栅的动作屏自己在动作里改。重存的 `tmp/m5/act-f`（48 屏）在两种相反的预设本机态下都能 48 屏全一致
  （最大 0.006%＝资产面已记档噪声）·这才算护栏可用。对照集换了就要全批重存一遍·别拿陈集当对照。
  同理：跑过会改本机态的探针（开栏／开曲线／起窗）之后·要么先复位要么重存对照集·别拿陈态当对照。
- **`dist/server.mjs` 与 `--ui-dist` 都按当前工作目录解析**：不在本仓根跑，服务返的就是别的目录的产物。自查：`curl -s http://127.0.0.1:8767/app/ui.css | grep -c graphView_`（应 >0），字节数跟 `wc -c dist/app/ui.css` 对上。
- **`--project` 只准传平台仓根**：传成书目录会让服务把书级自述 `项目.json` 改名成 `平台登记.json`，那一本的书级自述当场失效。

## 提交纪律

- **`prettier --write` → `npm run build` → `npm run ci` → `git add`/`commit` 必须用 `&&` 串成一条**，不能用 `;`：否则前一步失败（常见是卡 `ci:fmt`）而提交照发生。
- **闸门必须在「最后一次改动之后」跑**，不能引用早先那次绿的结果：实测（2026-12-05）我先跑完自比＋CI 拿到绿、之后又改了 `deskSkel` 的查询点（改了选择器忘加 import），提交时直接用了早先的绿·结果那笔带个 `tsc` 错进了仓（事后 `git checkout <那笔> && npm run ci` 退出码 2）。`npm run build` 走 esbuild·**不做类型检查**·所以出码绿不代表 tsc 绿。
- **出码失败时，自比结果一律作废**：`ui-baseline --check` 读的是 `dist/app` 里的旧产物，"33 屏全一致"是假绿。自比前先确认 `build-exit=0`。
- **自比的通过线**：最大像素差 ≤0.02%、几何不符 0 处、页面报错 0 条。`assets-*` 三屏的顶栏读数噪声已单独排除，其余屏仍按 0.02% 卡；不能只认「0 屏有差异」（会误回滚正确的刀）。
- **出现真差异先做真对照**：`git checkout <上一笔>^ -- <文件>` → build → `--save` → `git checkout HEAD -- <文件>` → build → `--check`，分清是我的改动还是数据态。`git stash push` 只在改动**未提交**时能用来做对照。
- **提交信息里的读数从命令取变量填**，不要手抄（字节数、像素差这类我抄错过）。

## 工具入口

- **查代码先用 codegraph**（负责人定下的口径）：`mcp__codegraph__codegraph_explore` 一次给出相关符号的逐字源码＋调用链＋blast radius，比 grep／读文件高效得多。找精确字符串、日志、配置仍用 `ops_grep`。
  **每笔提交后同步图谱**：`cd 仓根 && codegraph sync .`（增量，报 up to date 就是新的）。
- **`tmp/m5/` 下的一次性探针**（不入库）：`eval.mts`（页面上求值／截图）、`diffbox.mts`（差异像素包围盒＋旧新并排裁块，0.0x% 级屏差靠它才定到元素）、`diffpng.mts`（热图）、`cls.mts`／`deadcheck.mts`／`domcheck.mts`（判死类名三道口径）、`effective.mts`（按产物读声明）、`dotcheck.mts`（见下）。

## 样式与换符号（M5 期间踩实的规则）

- **换符号前先搜两件事**：① 这一族有没有**多个产出者共用同一批类名**（如右栏 `/` 面板在 `skillPicker.ts`、`@` 面板在 `atPicker.ts`＋`atView.ts`·只换一边另一边就命不到）；② 有没有**多族共用一条组合选择器**（实测：`.ar-note.off,.ar-chat.off,.ar-sk.off,.ar-skchip.off,.ar-quotes.off{display:none}` 这一条·换掉其中两族后那两族的「没内容就整块收掉」默默失效——芯片行常占位、输入框撑高 8px、贴在它上沿的面板跟着上移·17 探针里 12 处报差）。这种条不能只按被换的那族搜·要反过来搜整条里的**每个成员**。**挂点也要按类名搜全仓**·不能只看自己改过的那个函数（实测：`topBar.ts` 里 `dropGroup()` 与 `renderTabs()` 各挂一次 `.tgroup`·漏了后者就导致 desk 三屏差 0.046%～0.075%）。同理·**搜旧类名时要连已经符号化的屏件一起搜·别只搜 `styles/` 过渡件**：实测漏过一条「半符号化」的规则 `notes/notes.css.ts` 写 `.${fold} .note-replies`（前半已是符号、后半还是旧字面量）·它给 `margin:6px 0 0` 压过过渡件里的 `margin-top:8px`·换符号后它命不到→往来那块 margin 变 8px、15 探针里 7 处报差。符号名与产出件里的局部变量／函数同名会相互遮蔽（已犯两次：`scanBtn(scanBtn,…)`、`${dropGroup}` 插的是同名函数）·一律用别名·lint 报「未使用」就是信号。
- **骨架的真源在 TS、但类名仍是全局契约（M6-1）**：`packages/ui/index.html` 的顶栏壳（`.top`／`.brand`／`.tabs`／`.tools`）与 `#tabs`／`#tools` 这类 id·换成编译期哈希后 HTML 里写不进去·而且 `.top` 还被 `shell/topBarHeight.ts` 按类名查询（把高度写进 `--topbar-h`）。所以这一族只收 JS 动态造的那一半。遇到这种先定范围再说。
- **层序高于特异性·换层会把旧层的高特异性规则打废**。实测（2026-12-06·`#agridinfo`）：改前给资产面读数胶囊 12px 的是旧层里
  `#agridinfo,.keys,.keys b,.keys code{font-size:12px}`（id 选择器·特异性最高所以赢）；`.pill` 换符号进 `components` 层后·
  旧层那条 id 规则反而**比不过**新层的 `.pill{font-size:var(--fs1)}`——胶囊 12px→11px、srcbar 矮 2px、资产三屏整块上移
  （差 1.287%～1.504%·27058 像素）。所以换一族之前要先问：**旧层里有没有靠 id／属性选择器赢过这一族的规则**·
  有就得把它一并搬进同一层（或拆开后只搬相关部分）·不能只搬类名那一半。
- **主题层不该跳过、也不该整层换层**：`ink-paper` 这类（纸墨对共用微件的定义·`:root`·`body`）不是旧屏遗留·
  留在 `legacy-unmigrated` 只会让「归零」变假的；但也不能整层搬到 `components`（实测这些共用类在产物里被 135 条规则引用·
  `.act` 44 处）。止确做法：**按族**把互压的闭环整体搬、按生效值合成一份。
- **相互覆盖的规则必须作为一个整体一起搬**：若一个元素同时被两条规则压·而胜负靠**特异性**（类个数）而非层内顺序·只搬其中一条到具名层就会改变胜负——具名层高于 `legacy-unmigrated`·搬上去那条对旧层的任何规则都算赢·无论怎么写 `:not()` 都补不回来。实测（2026-12-05·卡内动作排）：`.bi-acts .act`（2 个类·宽 28px）与 `.bitem .bi-acts .bi-ai`（3 个类·宽 auto／min-width max-content）互相压·AI 钮靠特异性才是「图标＋AI」的宽钮；只搬前者进 `components` 层后 AI 钮被压成 28px、卡头错位、desk 三屏差 5.4%～7.7%。把这一闭环（含 `.bi-ai svg` 与 fill 侧变体）整体搬、保持各自特异性与先后·一次通过。**遇到搬不动不要逐条试、更不要撤销**：搬不动只说明闭环没拆完整。
- **类名符号当选择器用必须自己加前导点**：vanilla-extract 的 `style()` 回的是不带点的类名，写进 `querySelector`／`closest`／`matches` 会永远命中 0 行。现象是**点了没反应**，而样式完全正常（`globalStyle` 由 vanilla-extract 加点），自比和截图都看不出。自查跑 `tmp/m5/dotcheck.mts`；**常量定义里的 `selector` 字段要手查**（扫描器只看调用点）。
- **换一族必搜旧字面量的「查询／监听」而不只是样式**：`querySelectorAll('.dseg-b')` 这类查到空集合会静默挂不上监听。改完 `grep -rn <旧类名> packages apps --include=*.ts --include=*.html | grep -v src/styles/` 搜净。
- **挂在旧前缀下的规则要一起搬**：以旧类名为前缀的共用类（`.act.ic`、`svg` 等）换符号后命不到；用「符号前缀＋共用类字面量」的 `globalStyle` 写进屏件，并在过渡件里删掉。
- **屏件里写死的 `display`／`visibility` 会压过旧层的隐藏规则**（层序 `legacy-unmigrated < components`）。旧层的收起／折叠态常写成 `body[data-x=…] #id > *{display:none}`，换符号不会让它失效但会被新层具名声明盖掉——屏件里只要写 `display`，就去旧层搜同一元素有没有 `display:none`，有就在同层补一条更具体的。
- **`selectors` 键不接受「复合后再接东西」**：`'& b'`、`'&.stale b'`、`'&.arch .cdot'` 会被 build 拒。这类组合改用 `globalStyle` 插值符号类名。状态短名（`on`／`stale`／`arch` 等）按口径保持字面量。
- **屏件的 `globalStyle` 不要转手给本地 helper**：包进 `at(…)`／`inLayer(…)` 后那些调用可能一条都不进产物（同件 `style()` 正常出码），浮层与联动态静默失去样式。过渡件里的 `atLegacy` 包装是出码的，但别照搬到屏件。查：`grep -c "<选择器>" dist/app/ui.css`。
- **`effective.mts` 的读数不能直接当「最终生效值」**：它按属性名收集后者胜，但**不认 CSS 简写展开**（`border-bottom` 会重置 `border-color`，它把两者当不同属性），也**不认 `@media`**（把媒体查询里的声明当无条件声明列出来）。涉及简写或动画／过渡时，用两版 `getComputedStyle` 实测对比，或按产物顺序把同一选择器的声明块看全。
- **同一个类名在过渡件里写了两组时，不要合并两组属性**：以旧版页面实测的生效值为准（`eval.mts` 对同一元素量 `getBoundingClientRect()`，新旧两版对着比）。
- **生效值要取级联最末那一次**：写错不会崩，只留下 0.04x%～0.07x% 的屏差。
- **判死类名要三道口径一起用**：① 按挂法搜（`cls.mts`）② 全仓字符串保守核对（`deadcheck.mts`，子串口径只当线索）③ **页面上量命中元素数**（`domcheck.mts`）。单凭 `grep -r <类名>` 会双向错判：注释里的词算产出者、条件拼接（`'bitem' + (first ? ' gstart' : '')`）又漏。命中数 >0 一律不删。
- **换符号的验收不能只看 33 屏基线**：基线截图里浮层／抽屉／弹窗都是收起状态，交互态与动画也不在截图路径上。每换一屏要真人点开浮层、实测点击与跳转。
