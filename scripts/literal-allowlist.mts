/** 旧层允许保留的字面量选择器账（M5-5 的收尾判据载体·「只减不增」）。
 *
 *  ## 这张账是什么
 *  `packages/ui/src/styles/` 里那些 `atLegacy()` 过渡件，按口径本来就该有一部分保持字面量
 *  （写在 `index.html` 静态骨架里的类与 id、跨屏共用微件、状态短名宿主），另一部分是「还没迁完、
 *  将来要迁」的屏专属族。这张账把这两类分开登记，并给每一组写清**为什么**留在这里。
 *
 *  ## 怎么用（`ci:arch` 的 `checkLiteralAllowlist` 机械执行）
 *  - 旧层选择器里出现一个**账上没有的**字面量类名／id／属性 → **error**：要么它是新引入的耦合（该改），
 *    要么它确实是刻意保留（那就得进来登记一条理由）。「只减不增」靠这一条保证。
 *  - 账上有、旧层里**已经找不到**的条目 → **warn**：说明那一族已经迁走或删掉了，条目该摘掉
 *    （账本身也要只减不增，不能留着过期条目当豁免池）。
 *  - 迁走一族 → 从 `notYetMigrated` 里删名字；如果它转成永久保留，就移到上面某一组并写理由。
 *
 *  ## 现值口径
 *  按 `tmp/m5/genallow.mts` 对旧层 `atLegacy()` 选择器的实盘扫描登记（2026-12-06：类 99／id 20／属性 4·
 *  共 324 条选择器条目）。改名后的层（P2-C1）同样吃这张账。 */

/** 写在骨架声明里（M6-1 后由 `packages/ui/src/shell/scaffold.ts` 生成 HTML）的类与 id：
//  骨架按全局名排版、面板按 id 找挂载点，换不成编译期符号（真源已在 TS，但名字仍是契约的一部分）。
 *  实测来源：`index.html` 里的 `class="…"` 与 `id="…"`（不是凭印象——见 `AGENTS.md` 的硬口径）。 */
export const staticScaffold: readonly { kind: '类' | 'id'; name: string }[] = [
    { kind: '类', name: 'wrap' },
    { kind: '类', name: 'nav' },
    { kind: '类', name: 'top' },
    { kind: '类', name: 'stage' },
    { kind: '类', name: 'status' },
    { kind: '类', name: 'brand' },
    { kind: '类', name: 'tabs' },
    { kind: '类', name: 'tools' },
    { kind: '类', name: 'det' },
    { kind: '类', name: 'mark' },
    { kind: '类', name: 'toast' },
    { kind: '类', name: 'bkbtn' },
    { kind: 'id', name: 'airail' },
    { kind: 'id', name: 'body' },
    { kind: 'id', name: 'nav' },
    { kind: 'id', name: 'stage' },
    { kind: 'id', name: 'status' },
    { kind: 'id', name: 'tabs' },
    { kind: 'id', name: 'tools' },
    { kind: 'id', name: 'det' },
    { kind: 'id', name: 'toast' },
    { kind: 'id', name: 'bkbtn' },
    { kind: 'id', name: 'brandSub' },
];

/** 跨屏共用微件：两个以上功能域各自挂同一个类名、且在不同宿主下值不同（改名要同步所有产出者，
 *  收益不抵风险）。
 *  〔口径改写·M6-0·负责人 2026-12-06 指出〕这一组**不是「换不了」**：实测这些类名一个都不在
 *  `index.html` 静态骨架里、全部由 JS 挂——所以它们留在旧层只是成本判断，不是物理约束。
 *  物理上换不了的只有 `staticScaffold` 那一组（HTML 不参与构建·哈希类名写不进去）。
 *  两者的区别必须在账上说清，否则后来的人会误读成架构约束。
 *  本组已定案按 B 收尾（见 `docs/ui-rebuild-m6-plan.md` §5）：只换实盘判出的单一归属族（已换 12 族）·
 *  剩下这些留在本层。
 *  〔逐族实盘数据不在这里拄〕跑 `node scripts/style-ownership.mts` 现算：每族「旧层几条／散在几份过渡件／
 *  挂点落在几个域」·以及哪些仍满足「单一归属可搬」。数字拄进注释就会过期（已经错过一次：旧版这里按
 *  「挂点数／按文件计」列了一串·与普查口径对不上）。
 *  为什么这些算「真共用」而不是漏迁：两条尺任一条不成就归本组——条目散在**多份**过渡件（同层互压·
 *  搬走要连带搬压它的规则）或挂点在**多个域**（没有单一归属）。注意 `tab`／`chap`／`stat` 虽然只有一个域·
 *  但条目散在 2～5 份过渡件·同样不满足单一归属。还有 `line`：条数少、域也只有一个·但规则带 `.det`
 *  骶架宿主前缀（`.det .line b`）·而 `.det` 是骶架契约不换·搬它要拆前缀·收益不抵成本。这一族的区分
 *  大量靠 `body:not([data-win=…])` 这种全局态前缀（旧层实测 33 条）·换符号后前缀仍是全局选择器·
 *  护栏盲区只消除一半。 */
export const sharedWidget: readonly string[] = [
    'act',
    'act-btn',
    'act-pri',
    'act-reject',
    'act-clear',
    'stbtn',
    'sbtn',
    'tab',
    'chip',
    'kv',
    'inl',
    'panel',
    'cols',
    'line',
    'stat',
    'ops',
    'chap',
];

/* 〔M6-2·B 段已换符号、从本组摘掉〕`grid`（→ `plot/plotTable.css.ts`）、`prefs`（→ `prefs/prefsDoc.css.ts`）：
   它们其实只有一份过渡件＋一个域的挂点·不是真跳屏共用·当初误登记在这一组。

/** 状态短名与受控词：由 `classList.add/toggle('on')` 这类挂上，或由契约里的受控值拼出来
 *  （`reviewState` 的 `ok`／`todo`／`partial`／`unknown`／`na`／`rejected`…）。它们是状态不是族。 */
export const stateShortName: readonly string[] = [
    'on',
    'pri',
    'dan',
    'new',
    'ok',
    'todo',
    'partial',
    'unknown',
    'na',
    'done',
    'rejected',
    'stale',
    'empty',
    'n',
    'sec',
    'cnt',
];

/* 〔M6-2·B 段摘掉两条〕`none` 与 `lab`：当初登记在这里是因为旧层按 `.schip.none`／`.nbind .lab`
   写过规则·那两条已迁进 `common/sessBind.css.ts`·旧层已找不到对应选择器（字面量账报「条目过期」）。
   两个名字本身仍在用（`sessChip` 的 `&.none`、`bindRow` 的 globalStyle 后代 `.lab`）·只是不再属于旧层账。 */

/** 壳与跨屏容器：由壳（`ui.ts`／`shell/`）挂上、被多个功能域共用的版面骨架。
 *  与 `staticScaffold` 的区别：这一组不在 `index.html` 里，是 JS 挂的，但仍跨屏。 */
export const shellHost: readonly string[] = ['win', 'winhead', 'desk-head', 'chapstrip', 'srcbar', 'dempty', 'toast'];

/* 〔M6-2·B 段已换符号、从本组摘掉〕`dscroll`／`dpen`／`ctxbar`（→ `desk/deskPanel.css.ts`）、
   `conflict-bar`／`conflict-msg`（→ `common/conflictBar.css.ts`）、`nbind`／`schip`（→ `common/sessBind.css.ts`）、
   `ai-dot`／`ai-b`（→ `shell/topBar.css.ts`）、`ar-resizing`（→ `shell/railDrag.css.ts`）：
   这一批全部是实盘判出来的单一归属族（只在一份过渡件、挂点只在一个域）·登记在「跳屏共用」组里不准确。 */

/** 还没迁完的屏专属族（只减不增：迁走一族就从这里删名字）·M5-4 已清空·
 *  留着这一位作为闸门开口登记处：新出现的旧族要先登记在这里才能过 `ci-arch-literal`·下一刀再换掉。 */
export const notYetMigrated: readonly string[] = [];

/** 旧层里按 id 写的选择器：id 不换（M5-4 定口径），分三档登记。
 *  `scaffold`＝写在 `index.html` 里；`panelHost`＝面板自己造的容器 id（有产出者、名字与面板同生命周期）；
 *  `readoutSlot`＝读数位的 id（壳或面板 JS 直接 `getElementById` 填字）。 */
export const idLiteral: readonly { group: 'scaffold' | 'panelHost' | 'readoutSlot'; name: string }[] = [
    // 静态骨架（与 `staticScaffold` 里的 id 一致）。
    { group: 'scaffold', name: 'airail' },
    { group: 'scaffold', name: 'body' },
    { group: 'scaffold', name: 'nav' },
    { group: 'scaffold', name: 'stage' },
    { group: 'scaffold', name: 'status' },
    { group: 'scaffold', name: 'tabs' },
    { group: 'scaffold', name: 'tools' },
    { group: 'scaffold', name: 'det' },
    { group: 'scaffold', name: 'toast' },
    { group: 'scaffold', name: 'bkbtn' },
    { group: 'scaffold', name: 'brandSub' },
    // 面板自己造的容器 id：资产卡抽屉与右栏输入框这类。
    { group: 'panelHost', name: 'acmeta' },
    { group: 'panelHost', name: 'ac-type' },
    { group: 'panelHost', name: 'ar-in' },
    { group: 'panelHost', name: 'd-svg' },
    { group: 'panelHost', name: 'ar-bound' },
    // 读数位的 id：旧平台搬过来的几格计数与当前步。
    { group: 'readoutSlot', name: 'acnt' },
    { group: 'readoutSlot', name: 'aview' },
    { group: 'readoutSlot', name: 'livepill' },
    { group: 'readoutSlot', name: 'ctlbtn' },
    { group: 'readoutSlot', name: 'ai-btn' },
];

/** 旧层选择器里用到的属性名（宿主状态与断点钩子）：属性选择器不换、也不该进微件件。 */
export const hostAttributes: readonly string[] = ['data-win', 'data-rail', 'hidden'];

/** 全部登记项的扁平视图（闸门用）。 */
export function allowlistSets(): { names: Set<string>; ids: Set<string>; attrs: Set<string> } {
    const names = new Set<string>();
    const ids = new Set<string>();
    for (const row of staticScaffold) {
        if (row.kind === '类') {
            names.add(row.name);
        } else {
            ids.add(row.name);
        }
    }
    for (const row of idLiteral) {
        ids.add(row.name);
    }
    for (const list of [sharedWidget, stateShortName, shellHost, notYetMigrated]) {
        for (const n of list) {
            names.add(n);
        }
    }
    return { names, ids, attrs: new Set(hostAttributes) };
}

/** 账上条目的出处标签（报错时说得清是哪一组）。 */
export function groupOf(name: string): string {
    if (staticScaffold.some((row) => row.name === name)) return 'staticScaffold';
    if (sharedWidget.includes(name)) return 'sharedWidget';
    if (stateShortName.includes(name)) return 'stateShortName';
    if (shellHost.includes(name)) return 'shellHost';
    if (notYetMigrated.includes(name)) return 'notYetMigrated';
    if (idLiteral.some((row) => row.name === name))
        return `idLiteral:${idLiteral.find((row) => row.name === name)?.group ?? ''}`;
    if (hostAttributes.includes(name)) return 'hostAttributes';
    return '';
}
