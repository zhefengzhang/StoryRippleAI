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
import { isPortedPiece } from './styleOrder.mts';

const ROOT = path.resolve(import.meta.dirname, '..');

/** 内容文字清单＝要读的小说内容与它的元信息（梗概、逐拍、正文、批注、会话文字、字段值、流程事务行）。
 *  写法按解算后的规范形（`normSel`），与样式件里怎么写无关。 */
const contentSelectors: readonly string[] = [
    '.bi-prose .para .tx',
    '.bi-ti',
    '.bi-id',
    '.bi-time',
    '.bi-land',
    '.bi-wait',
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
    '.ni-af-t',
    '.ni-c',
    '.ni-rc',
    '.nchd-note',
    '.note-head',
    '.note-reply',
    '.note-rf-text',
    '.note-rf-by',
    '.note-form-hint',
    '.note-form-keys',
    '.note-fold-h',
    '.note-edit textarea',
    '.ch-me',
    '.ch-ai',
    '.ch-live',
    '.md-body',
    '.md-body code',
    '.md-code',
    '.md-table',
    '.md h1',
    '.md h2',
    '.md h3',
    '.md h4',
    '.mkdlg textarea.mk-in',
    '.mkdlg .mk-in',
    '.mkdlg h3',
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
    '.pv-tx',
    '.books-prose',
    '.flow-edit-area',
];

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
    // 会话面（右栏与卡片）
    '.ch-card-h b',
    '.ch-card-s',
    '.ch-card-t',
    '.ch-egs span',
    '.ch-empty',
    '.ch-empty b',
    '.ch-empty code',
    '.ch-empty span',
    '.ch-rf',
    '.ch-rf em',
    '.ch-rf i',
    '.ch-sk',
    '.ch-sk i',
    '.ch-who',
    // 快捷键说明行
    '.keys b',
    '.keys code',
    // 新书建章芯片
    '.nchd-l',
    '.nchd-out',
    '.nchd-out code',
    '.nchd-out>i',
    '.nchd-to',
    '.nchd-to>i',
    '.nchd-warn',
    // 台面批注行
    '.ni-af-f',
    '.ni-af-h',
    '.ni-look',
    '.ni-rc em',
    '.ni-st',
    // 阅读预览
    '.pv-acc',
    '.pv-bt',
    '.pv-layer-k',
    '.pv-layer-v',
    '.pv-no',
    '.pv-nt',
    '.pv-st',
    // 骨架评审台
    '.sbk2-badge',
    '.sbk2-beats .tq.none',
    '.sbk2-beats>li>b',
    '.sbk2-c>.mt',
    '.sbk2-c>.tt',
    '.sbk2-card>b',
    '.sbk2-card>p',
    '.sbk2-cmpsel>em',
    '.sbk2-confirm>b',
    '.sbk2-confirm>span',
    '.sbk2-dh>.pk',
    '.sbk2-done',
    '.sbk2-err',
    '.sbk2-fb .inl',
    '.sbk2-nobeat',
    '.sbk2-note',
    '.sbk2-nw code',
    '.sbk2-nw>b',
    '.sbk2-nw>span',
    '.sbk2-paste',
    '.sbk2-prevh',
    '.sbk2-prow',
    '.sbk2-prow>b',
    '.sbk2-prow>em',
    '.sbk2-ro',
    '.sbk2-side .sbk2-note',
    '.sbk2-t',
    '.sbk2-table',
    '.sbk2-table tbody th',
    '.sbk2-table thead th',
    '.sbk2-table thead th>b',
    '.sbk2-tens>em',
    '.sbk2-tens>i',
    '.sbk2-terms>span',
    // 旧外壳件（`shell-legacy-*`）里的存量
    '.md .ln',
    '.md code',
    '.para .no',
];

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

/** 旧屏遗留、界面代码里没产出者的规则（等清死样式时一并删）：先挂在账上、不拦新增。只减不增。 */
const fontScaleDebt: readonly string[] = [
    '.flow-step',
    '.flow-step-open',
    '.flow-step-done',
    '.flow-tasks-title',
    '.flow-task-title',
    '.flow-task-evidence',
    '.flow-task-meta',
    '.flow-chip',
    '.md-h1',
    '.md-h2',
    '.md-h3',
    '.md-h4',
    '.md-h5',
    '.md-h6',
];

/** 选择器开头落在内容族里就算（只认段首的类名·避开 `.act` 这种被包在内容里的微件）。 */
function inContentFamily(sel: string): boolean {
    const head = sel.split(/\s+/)[0] ?? sel;
    return contentFamilies.some((fam) => head.startsWith(fam));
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
            level: isPortedPiece(last.file) ? 'warn' : 'error',
        });
    }
    // ② 反向：自家件里的内容族选择器不许写死字号／行高（已被覆盖表压回来的不算·无单位行高放行）。
    for (const [index, rule] of rules.entries()) {
        if (
            isPortedPiece(rule.file) ||
            !inContentFamily(rule.sel) ||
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
