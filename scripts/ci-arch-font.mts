/** 字号闸门（`ci:arch` 的一节·口径与机制见 `docs/font-scale-plan.md`）。两件事：
 *  ① 正向：内容清单里的选择器，按交付顺序解算级联后**最后生效**的那条 `font-size` 必须引用 `--fs*` 标尺——
 *     写死那条出自逐字节移植件＝warn（只能在靠后的自家件压回来），出自自家件＝error。
 *  ② 反向：自家样式件里、内容族选择器（`.bi-`／`.sbk2-`／`.note-`／`.md` …）不许把 `font-size`／`line-height`
 *     写成绝对值——新增即拦。微件尾段（按钮、chip、图标）按口径不跟字号，不算违规；
 *     旧屏遗留、界面代码里没产出者的规则挂在 `fontScaleDebt` 账上（只减不增·清死样式时一并删）。
 *  为什么按级联解算：逐字节件不能改一个字节（台账 §8 第 9 条），内容文字只能靠 `styles/fontScale.css`
 *  在拼接末尾压回来——判据必须用交付顺序（`styleOrder.mts`），按文件名排序扫会得到假的结论。
 *  使用时机：`ci-arch.mts` 调 `checkFontScale(findings)`。 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { StyleFinding } from './ci-arch-css.mts';
import { isPortedPiece, styleOrder } from './styleOrder.mts';

const ROOT = path.resolve(import.meta.dirname, '..');

/** 内容文字清单＝要读的小说内容与它的元信息（梗概、逐拍、正文、批注、会话文字、字段值、流程事务行）。
 *  写法按解算后的规范形（见 `normSel`），与样式件里怎么写无关。 */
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

/** 选择器规范形：压掉换行与多余空白、`>`／`+`／`~` 两侧不留空格（`.sbk2-h > b` 与 `.sbk2-h>b` 算同一条）。 */
function normSel(sel: string): string {
    return sel
        .replace(/\s+/g, ' ')
        .replace(/\s*([>+~])\s*/g, '$1')
        .trim();
}

interface CssRule {
    sel: string;
    decl: string;
    file: string;
    line: number;
}

/** 规则扫描（给级联解算用）：注释先按等量换行抹掉（保住行号），`@media` 里的规则按同层收进来。 */
function parseRules(rel: string, text: string, base: number): CssRule[] {
    const out: CssRule[] = [];
    let i = 0;
    let selStart = 0;
    while (i < text.length) {
        if (text[i] !== '{') {
            i += 1;
            continue;
        }
        const header = text.slice(selStart, i).trim();
        let depth = 1;
        let j = i + 1;
        while (j < text.length) {
            const c = text[j];
            if (c === '{') {
                depth += 1;
            } else if (c === '}') {
                depth -= 1;
                if (depth === 0) {
                    break;
                }
            }
            j += 1;
        }
        const body = text.slice(i + 1, j);
        if (header.startsWith('@')) {
            out.push(...parseRules(rel, body, base + i + 1));
        } else if (body.includes('font-size') || body.includes('line-height')) {
            const line = base + (text.slice(0, selStart).match(/\n/g) ?? []).length;
            for (const one of header.split(',')) {
                const sel = normSel(one);
                if (sel !== '') {
                    out.push({ sel, decl: body, file: rel, line });
                }
            }
        }
        i = j + 1;
        selStart = i;
    }
    return out;
}

/** 按交付顺序把全部样式件解算成规则表。 */
function allRules(): CssRule[] {
    const rules: CssRule[] = [];
    for (const rel of styleOrder) {
        const raw = readFileSync(path.join(ROOT, rel), 'utf8');
        const text = raw.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
        rules.push(...parseRules(rel, text, 0));
    }
    return rules;
}

export function checkFontScale(findings: StyleFinding[]): void {
    const rules = allRules();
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
    for (const rule of rules) {
        if (
            isPortedPiece(rule.file) ||
            !inContentFamily(rule.sel) ||
            isChromeTail(rule.sel) ||
            fontScaleDebt.includes(rule.sel)
        ) {
            continue;
        }
        const covered = rules.some(
            (other) => other.sel === rule.sel && other.file !== rule.file && /font-size:\s*[^;]*--/.test(other.decl)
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
                        ? '顶栏字号档位管不到它；改用 `fontScale.css` 里的标尺（`--fs-body`／`--fs-lead`／`--fs-meta` …）'
                        : '字号调大后会压行；改成无单位倍数（如 1.7）'),
                level: 'error',
            });
        }
    }
}
