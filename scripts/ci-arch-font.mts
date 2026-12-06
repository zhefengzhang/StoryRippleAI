/** 字号闸门（`ci:arch` 的一节·口径与机制见 `docs/font-scale-plan.md`）。两件事：
 *  ① 正向：内容清单里的选择器，按级联解算后**最后生效**的那条 `font-size` 必须引用 `--fs*` 标尺——
 *     写死那条出自逐字节移植件＝warn（只能在靠后的自家件压回来），出自自家件＝error。
 *  ② 反向：自家样式件里、内容族选择器（`.bi-`／`.sbk2-`／`.note-`／`.md` …）不许把 `font-size`／`line-height`
 *     写成绝对值——新增即拦。微件尾段（按钮、chip、图标）按口径不跟字号，不算违规；
 *     旧屏遗留、界面代码里没产出者的规则挂在 `fontScaleDebt` 账上（只减不增·清死样式时一并删）。
 *  级联怎么读：`./css-cascade.mts`（装配产物 `dist/app/ui.css` ＋ 源标记映射回源文件）。M5 起样式同时来自
 *  `.css`（还没迁的）与 `*.css.ts`（已迁的），源文件顺序不再等于级联顺序——这一节因此不再自己扫文件清单
 *  （拆子层那次按顺序推断推错、33 屏全红·见 `docs/ui-rebuild-m5-plan.md` §2）。
 *  使用时机：`ci-arch.mts` 调 `checkFontScale(findings)`。 */
import path from 'node:path';
import { cascadeRules, normSel } from './css-cascade.mts';
import type { StyleFinding } from './ci-arch-css.mts';

const ROOT = path.resolve(import.meta.dirname, '..');

/** 内容文字清单＝要读的小说内容与它的元信息（梗概、逐拍、正文、批注、会话文字、字段值、流程事务行）。
 *  写法按解算后的规范形（`normSel`），与样式件里怎么写无关。 */
const contentSelectors: readonly string[] = [
    '.bi-ti',
    '.bi-id',
    '.bi-time',
    '.bi-land',
    '.bi-syn',
    '.bi-say',
    '.bitem.fill .bi-syn .synv',
    '.bi-batch',
    '.bi-fold b',
    '.bi-fold span',
    '.sbk2-h>b',
    '.sbk2-h>em',
    '.sbk2-beats .bt',
    '.sbk2-beats .bs',
    '.sbk2-dh>h4',
    '.sbk2-dh>.met',
    '.sbk2-angle',
    '.sbk2-f',
    '.sbk2-f>i',
    '.dfill-h b',
    '.dfill-h span',
    '.fill-fix b',
    '.fill-fix span',
    '.fill-lb',
    '.fcol h4',
    '.fcol h4 em',
    '.trow .tk',
    '.trow .tk em',
    '.keys',
    '.dguide b',
    '.dguide span',
    '.note-fold-h',
    // `.note-edit textarea` 已随 M5-4 换符号变成编译期哈希类名·按字面选择器列不出来了；
    // 它的字号现在写在屏件 `common/noteRows.css.ts`（`fontSize: var(--fs-syn-sm)`）·本来就引用标尺。
    // 同理 `.note-head`／`.note-reply`／`.note-rf-text`／`.note-rf-by`／`.note-form-hint`／`.note-form-keys`
    // 也在屏件里引标尺·不再往本清单里补条目（反向闸门按段首类名判·哈希名也不以 `.note-` 开头·这一缺口
    // 与换符号当时已存在·补法属〔待裁定〕·见上面那段注）。
    '.ch-me',
    '.ch-ai',
    '.ch-live',
    '.mkdlg textarea.mk-in',
    '.mkdlg .mk-in',
    '.mkdlg h3',
    '.md h1',
    '.md h2',
    '.md h3',
    '.md h4',
    '.ck-excerpt',
    '.ck-label',
    '.ck-section',
    '.ck-meta',
    '.ck-none',
    '.ck-search',
    '.ck-kind',
    '.ck-at',
    '.acard .s',
    '.acard .h .bacc',
    '.fentry-cite',
    // `.pv-tx`（正文屏那段正文）已随 M5-4 换符号变成编译期哈希类名·按选择器列不出来了。
    // 它的字号现在写在屏件 `desk/deskProse.css.ts` 里（`fontSize: var(--fs-body)`）·本来就引用标尺；
    // 反向闸门那侧靠 `.pv-` 族前缀也命中不到了·但屏件不写绝对字号·无需补账。
    '.books-prose',
    '.flow-edit-area',
];

/* 已从本清单摘掉的条目（M5-5·2026-12-05·按装配产物核对）：
   一、旧规则已当死样式删掉、界面上没产出者：`.bi-prose .para .tx`（旧正文段族）、`.bi-wait`、
       `.ni-c`、`.ni-rc`、`.nchd-note`（建章对话框整族）、`.note-head`、`.note-reply`、`.note-rf-text`、
       `.note-rf-by`、`.note-form-hint`、`.note-form-keys`（旧批注面那一套）。
   二、已换符号、旧字面量在产物里匹配不上：`.acard .s`、`.acard .h .bacc`（资产卡→
       `assets/assetsView.css.ts` 的 `style()` 符号）、`.note-fold-h`（批注屏→`notes/notes.css.ts`）。
       〔记一笔〕这类条目摘掉后正向闸门就不再看它们：反向闸门按「段首类名在内容族里」判·
       哈希类名不以 `.acard`／`.note-` 开头·也管不到。这一缺口不是本次引入（换符号当时就已存在），
       要补得让内容族清单认屏件导出的符号名·属〔待裁定〕。 */

/** 内容族前缀＝反向闸门的判据：自家样式件里这些选择器不许写死字号／行高（新增即拦）。
 *  不在这一族里的（按钮、chip、标签、右栏、弹窗外壳）按口径不跟字号，写死 px 不算错。 */
const contentFamilies: readonly string[] = [
    '.bi-',
    '.bitem',
    '.sbk2-',
    '.trow',
    '.fcol',
    '.keys',
    '.para',
    '.dfill',
    '.fill-',
    '.note-',
    '.ni-',
    '.nb-',
    '.nchd-',
    '.md',
    '.ch-',
    '.det',
    '.pv-',
    '.acard',
    '.ck-',
    '.flow-',
    '.dguide',
    '.dempty',
];

/** 逐字节移植件里写死字号的内容族选择器（M5 搬迁带进来的存量·`fontScale` 覆盖表没盖到它们）。
 *  这些规则出自 `packages/ui/src/styles/legacy.ts` 那份 barrel 里的过渡件：搬进 TS 之前它们靠
 *  「文件是移植件」免检，搬进来之后产物里分不出文件形态（出码器会并块、重排），只能按选择器挂账。
 *  只减不增：新写的不在表里、照样拦红。M5-4 按屏符号化、M5-5 清覆盖表时逐条摘掉，
 *  过渡件清空后这张表应当一起归零。 */
const legacyFontDebt: readonly string[] = [
    // 旧外壳件里的档面族（`shell-markdown`）：渲染器退出后仍有命中面（结构化档面产 `.ln` 与行内 `code`）。
    // `.md` 一族已裁定不换（换层后与世界观屏件的胜负会改由 import 顺序决定·见 m5 计划 §A 台账）·
    // 所以这两条写死字号的条目要留在账上·直到 `.md` 那层有了语义清晰的归属再收。
    '.md .ln',
    '.md code',
];

/* 已从本账摘掉 18 条（M5-5·2026-12-06·脚本 `tmp/m5/fontcheck.mts` 逐条对装配产物核过·均匹配不上）：
   `.ch-empty` 及 `b`／`code`／`span`、`.ch-rf` 及 `em`／`i`、`.ch-sk` 及 `i`、`.ch-who`（对话流一族已换符号
   进 `shell/aiRailChat.css.ts`·其中 `.ch-sk` 一族作为零产出者已删）；`.keys b`／`.keys code`（读数行已换
   符号进 `desk/deskFlow.css.ts`·字号改引标尺 `--fs-meta`）；`.pv-acc`／`.pv-bt`／`.pv-layer-k`／`.pv-layer-v`／
   `.pv-no`／`.pv-st`（旧正文预览一族·零产出者、已删）。 */

/* 已从本账摘掉 52 条（M5-5·2026-12-05·按装配产物精确匹配核对·脚本 `tmp/m5/font-accounts.mts`）：
   ① 旧规则已当死样式删掉（M5-4 清理那一串）：`.ch-card-h b`、`.ch-card-s`、`.ch-card-t`、`.ch-egs span`、
      `.nchd-*` 六条、`.ni-af-f`、`.ni-af-h`、`.ni-look`、`.ni-rc em`、`.ni-st`、`.pv-nt`、`.fill-fix b`、
      `.fill-fix span`、`.fill-lb`、`.para .no`、`.sbk2-nw>b`、`.sbk2-nw>span` 等；
   ② 已换符号迁进屏件、旧字面量在产物里匹配不上：`.sbk2-badge`、`.sbk2-ro`、`.sbk2-t`、`.sbk2-table*` 四条、
      `.sbk2-beats*` 两条、`.sbk2-card*`、`.sbk2-c>*`、`.sbk2-prow*`、`.sbk2-tens*`、`.sbk2-confirm*`、
      `.sbk2-note`、`.sbk2-side .sbk2-note`、`.sbk2-dh>.pk`、`.sbk2-cmpsel>em`、`.sbk2-done`、`.sbk2-err`、
      `.sbk2-fb .inl`、`.sbk2-nobeat`、`.sbk2-paste`、`.sbk2-prevh`、`.sbk2-terms>span`。
   摘掉的依据是「产物里这条选择器不存在」，不是「看着像旧名字」：错摘一条会让反向闸门当场报红
   （它就是自校；实测过：从账里抽掉一条仍在的，闸门当场 error）。 */

/** 内容族里其实是微件的尾段（按钮、chip、图标、跳转小钮）：按口径不跟字号，不算违规。 */
const chromeTail: readonly string[] = [
    '.act',
    '.act-btn',
    '.chip',
    '.kbd',
    '.dpen',
    'button',
    '-btn',
    '-chip',
    '-acts',
    '-dot',
    '.sbk2-jl',
];

/** 旧屏遗留、界面代码里没产出者的规则（等清死样式时一并删）：先挂在账上、不拦新增。只减不增。
 *  **本账已清空**（M5-5·2026-12-05）：那 8 条 `.flow-*` 都已从产物里退场（旧流程面那一层、
 *  死样式清理时删掉）。账清空后留着空数组：闸门仍走同一段代码·新增的违规直接拦红。 */
const fontScaleDebt: readonly string[] = [];

/** 选择器开头落在内容族里就算（只认段首的类名·避开 `.act` 这种被包在内容里的微件）。
 *  换符号后的屏件符号（`deskProse_paraRow__…`）不在这里判·走下面的 `contentSymbols` 清单——
 *  试过把这里放宽成「段首类名含族名」·实测误配 6 条（`.det` 匹到 `deskSkelRows_detailHead`、
 *  `.keys` 匹到 `noteBox_keys`、`.para` 匹到 `deskProse_paraNo`）·所以只能显式列。 */
function inContentFamily(sel: string): boolean {
    const head = sel.split(/\s+/)[0] ?? sel;
    return contentFamilies.some((fam) => head.startsWith(fam));
}

/** 已换符号的内容族符号名（M5-4）：屏件里给它们挂了 `debugId`（旧族名）·出码成
 *  `<件名>_<旧族名>__<hash>`·闸门按符号名（不含 hash）匹配段首。
 *  只减不增＝新增内容族符号要在这里登记一行；不登记就没人管它的字号（见上方那段注）。 */
const contentSymbols: readonly string[] = [
    // 正文面（desk/deskProse.css.ts）：那一段正文本体·旧 `.pv-tx`。
    'pv-tx',
];

/** 段首类名是不是已登记的内容族符号（出码形如 `.deskProse_pv-tx__1ol8b814`）。 */
function isContentSymbolHead(sel: string): boolean {
    const head = sel.split(/\s+/)[0] ?? sel;
    return contentSymbols.some((sym) => head.includes(`_${sym}__`) || head.startsWith(`.${sym}__`));
}

/** 选择器最后一段是不是微件。 */
function isChromeTail(sel: string): boolean {
    const parts = sel.split(/\s+/);
    const tail = parts[parts.length - 1] ?? '';
    return chromeTail.some((frag) => tail.startsWith(frag) || tail.includes(frag));
}

export function checkFontScale(findings: StyleFinding[]): void {
    const { rules, problem } = cascadeRules();
    if (problem !== '') {
        findings.push({ file: path.join(ROOT, 'dist/app/ui.css'), line: 1, message: problem, level: 'error' });
        return;
    }
    // ① 正向：内容清单里的选择器，最后生效的那条必须是标尺。
    // 已换符号的内容族走下面单独一遍（哈希后缀会变·不能按字面选择器精确匹配）。
    for (const sel of contentSelectors) {
        const want = normSel(sel);
        const hits = rules.filter((rule) => rule.sel === want);
        const last = hits[hits.length - 1];
        if (last === undefined) {
            continue;
        }
        const value = (/font-size:\s*([^;]+)/.exec(last.decl)?.[1] ?? '').trim();
        if (value === '' || value.includes('--fs')) {
            continue;
        }
        findings.push({
            file: path.join(ROOT, last.file),
            line: last.line,
            message:
                `内容文字「${want}」的字号写死了（${value}）——顶栏字号档位管不到它。` +
                '按标尺压回来（`--fs-body`／`--fs-lead`／`--fs-meta` …·见 docs/font-scale-plan.md）',
            level: 'error',
        });
    }
    // ①b 正向（已换符号的内容族）：按登记的族名找最后生效的那条 `font-size`·必须引标尺。
    for (const sym of contentSymbols) {
        const hits = rules.filter(
            (rule) =>
                (rule.sel.includes(`_${sym}__`) || rule.sel.startsWith(`.${sym}__`)) && /font-size:/.test(rule.decl)
        );
        const last = hits[hits.length - 1];
        if (last === undefined) {
            continue;
        }
        const value = (/font-size:\s*([^;]+)/.exec(last.decl)?.[1] ?? '').trim();
        if (value === '' || value.includes('--fs')) {
            continue;
        }
        findings.push({
            file: path.join(ROOT, last.file),
            line: last.line,
            message:
                `内容族符号「${last.sel}」（旧族名 ${sym}）的字号写死了（${value}）——顶栏字号档位管不到它。` +
                '按标尺压回来（`--fs-body`／`--fs-lead`／`--fs-meta` …·见 docs/font-scale-plan.md）',
            level: 'error',
        });
    }
    // ② 反向：自家件里的内容族选择器不许写死字号／行高（已被覆盖表压回来的不算·无单位行高放行）。
    for (const [index, rule] of rules.entries()) {
        if (
            (!inContentFamily(rule.sel) && !isContentSymbolHead(rule.sel)) ||
            isChromeTail(rule.sel) ||
            fontScaleDebt.includes(rule.sel) ||
            legacyFontDebt.includes(rule.sel)
        ) {
            continue;
        }
        // 「被压回来了」＝级联里在它**之后**还有一条同选择器、且引标尺的 `font-size`。
        // 不比「出自不同文件」：已迁进 TS 的件在产物里都归到 `dist/app/ui.css`，按文件区分就失效了。
        const covered = rules.some(
            (other, otherIndex) =>
                otherIndex > index && other.sel === rule.sel && /font-size:\s*[^;]*--/.test(other.decl)
        );
        if (covered) {
            continue;
        }
        for (const prop of ['font-size', 'line-height'] as const) {
            const hit = new RegExp(`${prop}:\\s*([^;]+)`).exec(rule.decl);
            const value = (hit?.[1] ?? '').trim();
            if (value === '' || value.includes('--') || !/\d(px|pt|rem)\b/.test(value)) {
                continue;
            }
            findings.push({
                file: path.join(ROOT, rule.file),
                line: rule.line,
                message:
                    `内容族选择器「${rule.sel}」把 ${prop} 写成了绝对值（${value}）——` +
                    (prop === 'font-size'
                        ? '顶栏字号档位管不到它；改用 `styles/fontScale.css.ts` 里的标尺（`--fs-body`／`--fs-lead`／`--fs-meta` …）'
                        : '字号调大后会压行；改成无单位倍数（如 1.7）'),
                level: 'error',
            });
        }
    }
}
