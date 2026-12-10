/** 阅读面＝旧平台「阅读」那一屏：只读正文，不改正文也不改拍的验收（审查与验收在工作台的「正文」面）。
 *  DOM 与类名照旧平台（`99b-layer.js:5040-5159`·地图见台账 §6.1）：`.rd-bar`（目录钮·面包屑·‹ 上一章／下一章 ›·Aa）
 *  ＋`.rd-toc`（只列已落笔的章）＋`.rd-panel`（字号 16—28·行距 1.6/1.9/2.2·每行字数 24/32/40·字体 宋/黑·
 *  首行缩进·配色 纸墨/护眼/夜间·档位落 localStorage）＋`.rd-scroll`>`article.rd-page`（`h1.rd-ch`·`.rd-cht`·
 *  `p.rd-p[data-pid]`·`.rd-end`）＋`.rd-foot`（进度条与「第 n / N 段 · %」）；划词就地出批注浮框
 *  （`common/selectionNotePop.ts`＝旧 `80-selection-notes.js` 的 `.notebox` 那一套·不再出「写批注」浮钮）。
 *  限制：换章按章号顺序走（读者一路往下读·不跟章轨的降序）；没有正文的章给「去读最近有正文的」跳钮（旧同口径）
 *        页内标题一行写完＝中文章号＋章节名（`第八章 江岸清缴`·作者 2026-12-03 提）；章号只在「读」的这几面转中文
 *        （目录与翻章钮同口径），编辑那几面（章轨／正文条／批注屏）仍认文件身份 `第N章`。 */
import { chapterLabel } from '@ui/common/chapterLabel';
import type { ChapterListSlice, ProseRowView, ProseSlice } from '@contracts';
import { el } from '@ui/runtime/dom';
import { bindSlice, type SliceBinding } from '@ui/runtime/bindSlice';
import { createFetchFailure, timeoutAfter } from '@ui/common/fetchFailure';
import { createSelectionNotePop } from '@ui/common/selectionNotePop';
import type { SelNoteDraft, SelNoteHit, SelectionNotePop } from '@ui/common/selectionNotePop';
import { requestApi } from '@ui/common/requestApi';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';
import { Surface, fsScopeAttr } from '@ui/design-system/surface.css';
import * as styles from './read.css';

const rdLsKey = 'novel-platform:read';
const fsSteps: readonly number[] = [16, 18, 20, 22, 25, 28];
const lhSteps: readonly number[] = [1.6, 1.9, 2.2];
const widSteps: readonly number[] = [24, 32, 40];
function lhLabel(value: number): string {
    if (value === 1.6) {
        return '紧凑';
    }
    if (value === 1.9) {
        return '适中';
    }
    return '宽松';
}
const themeLabels: Record<RdTheme, string> = { paper: '纸墨', sepia: '护眼', dark: '夜间' };

type RdTheme = 'paper' | 'sepia' | 'dark';

interface RdState {
    fs: number;
    lh: number;
    wid: number;
    serif: boolean;
    indent: boolean;
    theme: RdTheme;
}

const rdDefaults: RdState = { fs: 20, lh: 1.9, wid: 32, serif: true, indent: true, theme: 'paper' };

function isTheme(value: unknown): value is RdTheme {
    return value === 'paper' || value === 'sepia' || value === 'dark';
}

function loadRd(): RdState {
    try {
        const raw = window.localStorage.getItem(rdLsKey);
        if (raw === null) {
            return { ...rdDefaults };
        }
        const parsed = JSON.parse(raw) as Partial<RdState>;
        return {
            fs: typeof parsed.fs === 'number' ? parsed.fs : rdDefaults.fs,
            lh: typeof parsed.lh === 'number' ? parsed.lh : rdDefaults.lh,
            wid: typeof parsed.wid === 'number' ? parsed.wid : rdDefaults.wid,
            serif: parsed.serif !== false,
            indent: parsed.indent !== false,
            theme: isTheme(parsed.theme) ? parsed.theme : rdDefaults.theme,
        };
    } catch {
        return { ...rdDefaults };
    }
}

function saveRd(state: RdState): void {
    try {
        window.localStorage.setItem(rdLsKey, JSON.stringify(state));
    } catch {
        // 存不进去（隐私模式）只是下次开屏回到默认档·不影响这一屏能用。
    }
}

/** 章号的可读顺序：序章＝0，`第N章`＝N，别的排到最后（换章按这个走·不跟章轨降序）。 */
function chapterOrder(name: string): number {
    const hit = /^第(\d+)章$/.exec(name);
    if (hit !== null && hit[1] !== undefined) {
        return Number(hit[1]);
    }
    return name === '序章' ? 0 : Number.MAX_SAFE_INTEGER;
}

function stepValue(steps: readonly number[], current: number, delta: number): number {
    let at = 0;
    let best = Number.POSITIVE_INFINITY;
    for (let i = 0; i < steps.length; i += 1) {
        const value = steps[i] ?? current;
        const gap = Math.abs(value - current);
        if (gap < best) {
            best = gap;
            at = i;
        }
    }
    return steps[Math.max(0, Math.min(steps.length - 1, at + delta))] ?? current;
}

function makeButton(className: string | null, text: string): HTMLButtonElement {
    const btn = document.createElement('button');
    if (className !== null) {
        btn.className = className;
    }
    btn.type = 'button';
    btn.textContent = text;
    return btn;
}

export function createReadPanel(): PanelModule {
    let ctx: UiContext | null = null;
    let slice: ProseSlice | null = null;
    /** 已落笔的章（章号顺序，读者一路往下读）。 */
    let readable: string[] = [];
    /** 章号 → 章节名（没起名＝空串）。目录项、页内标题、翻章钮都读它。 */
    let titles = new Map<string, string>();
    let chapter: string = '';
    const rd = loadRd();
    let binding: SliceBinding | null = null;
    let offChapter: (() => void) | null = null;
    let onKey: ((event: KeyboardEvent) => void) | null = null;
    let selNote: SelectionNotePop | null = null;

    const panel = el('div', { class: styles.panel });

    const bar = el('div', { class: styles.bar });
    const tocBtn = makeButton(styles.ctl, '目录');
    tocBtn.id = 'rd-tocbtn';
    tocBtn.title = '目录（T）·只列已落笔的章';
    const crumb = el('div', { class: styles.crumb });
    const navPrev = makeButton(styles.nav, '‹ 上一章');
    const navNext = makeButton(styles.nav, '下一章 ›');
    // 翻章钮里再带一段目标章的号与名（作者 2026-12-03 提：不点也知道要去哪一章）。
    const prevName = el('span', { class: styles.navT });
    const nextName = el('span', { class: styles.navT });
    navPrev.append(prevName);
    navNext.append(nextName);
    const aaBtn = makeButton(styles.ctl, 'Aa');
    aaBtn.id = 'rd-aabtn';
    aaBtn.title = '字号·行距·页宽·配色（A）';
    bar.append(tocBtn, crumb, el('span', { class: styles.sp }), navPrev, navNext, aaBtn);

    // id 与类名照旧 `rdTocPanel()`（`99b-layer.js:5099-5105`）：`.rd-toc#rd-toc`、项 `.rd-toc-i`>`span.rd-toc-n`、空态 `.dempty`。
    const toc = el('div', { class: styles.toc });
    toc.id = 'rd-toc';
    toc.hidden = true;
    const typeset = el('div', { class: styles.typeset });
    typeset.id = 'rd-panel';
    typeset.hidden = true;
    const failure = createFetchFailure('取正文失败', () => {
        void load(false);
    });

    const scroll = el('div', { class: styles.scroll });
    scroll.id = 'rd-scroll';
    const page = el('article', { class: styles.page });
    page.id = 'rd-page';
    // 阅读页自带字号／行高／栏宽三档（`--rd-fs`）：不再吃顶栏的字号乘子，免得两套控件叠在一起。
    page.setAttribute(fsScopeAttr, Surface.fixed);
    scroll.append(page);

    const foot = el('div', { class: styles.foot });
    const track = el('span', { class: styles.track });
    const fill = el('i');
    fill.id = 'rd-fill';
    track.append(fill);
    const pos = el('span', { class: styles.pos, text: '—' });
    pos.id = 'rd-pos';
    foot.append(track, pos);

    panel.append(bar, toc, typeset, failure.node, scroll, foot);

    function applyRd(): void {
        page.style.setProperty('--rd-fs', `${rd.fs}px`);
        page.style.setProperty('--rd-lh', String(rd.lh));
        page.style.setProperty('--rd-w', `${rd.wid}em`);
        page.classList.toggle(styles.serif, rd.serif);
        page.classList.toggle(styles.noindent, !rd.indent);
        // 配色挂在 `body[data-rdtheme]`（旧 `99b-layer.js:5053` 同一挂点）：legacy-1.css:423-428 那几条按它排·
        // 挂在屏内元素上样式永远对不上＝点了没反应（负责人报的那条）。
        document.body.dataset.rdtheme = rd.theme;
        paintTypeset();
    }

    function step(key: 'fs' | 'lh' | 'wid', delta: number): void {
        const table = key === 'fs' ? fsSteps : key === 'lh' ? lhSteps : widSteps;
        rd[key] = stepValue(table, rd[key], delta);
        saveRd(rd);
        applyRd();
    }

    function stepRow(label: string, key: 'fs' | 'lh' | 'wid', mid: string): HTMLElement {
        const row = el('div', { class: styles.pRow });
        const box = el('div', { class: styles.step });
        const minus = makeButton(null, '−');
        minus.setAttribute('aria-label', '减小');
        minus.addEventListener('click', () => step(key, -1));
        const plus = makeButton(null, '＋');
        plus.setAttribute('aria-label', '加大');
        plus.addEventListener('click', () => step(key, 1));
        box.append(minus, el('b', { text: mid }), plus);
        row.append(el('span', { text: label }), box);
        return row;
    }

    function segRow(label: string, opts: readonly { value: string; label: string; on: boolean }[]): HTMLElement {
        const row = el('div', { class: styles.pRow });
        const box = el('div', { class: styles.seg });
        for (const opt of opts) {
            const btn = makeButton(opt.on ? 'on' : null, opt.label);
            btn.addEventListener('click', () => {
                if (label === '配色') {
                    rd.theme = isTheme(opt.value) ? opt.value : 'paper';
                } else if (label === '字体') {
                    rd.serif = opt.value === '1';
                } else {
                    rd.indent = opt.value === '1';
                }
                saveRd(rd);
                applyRd();
            });
            box.append(btn);
        }
        row.append(el('span', { text: label }), box);
        return row;
    }

    function paintTypeset(): void {
        typeset.replaceChildren(el('div', { class: styles.pHead, text: '阅读排版' }));
        typeset.append(stepRow('字号', 'fs', `${rd.fs} px`));
        typeset.append(stepRow('行距', 'lh', lhLabel(rd.lh)));
        typeset.append(stepRow('每行字数', 'wid', `${rd.wid} 字`));
        typeset.append(
            segRow('字体', [
                { value: '1', label: '宋体', on: rd.serif },
                { value: '0', label: '黑体', on: !rd.serif },
            ])
        );
        typeset.append(
            segRow('首行缩进', [
                { value: '1', label: '两字', on: rd.indent },
                { value: '0', label: '无', on: !rd.indent },
            ])
        );
        typeset.append(
            segRow(
                '配色',
                (Object.keys(themeLabels) as RdTheme[]).map((key) => ({
                    value: key,
                    label: themeLabels[key],
                    on: rd.theme === key,
                }))
            )
        );
        typeset.append(
            el('div', {
                class: styles.pFoot,
                text: '阅读页不改正文、不改拍的验收；审查与验收在工作台的「正文」面。划选文字可以写一条批注。',
            })
        );
    }

    function paintToc(): void {
        toc.replaceChildren(el('div', { class: styles.pHead, text: '目录' }));
        if (readable.length === 0) {
            toc.append(el('div', { class: 'dempty', text: '还没有已落笔的正文。' }));
            return;
        }
        for (const name of readable) {
            const btn = makeButton(name === chapter ? `${styles.tocItem} on` : styles.tocItem, '');
            btn.dataset.rch = name;
            btn.append(el('span', { class: styles.tocN, text: chapterLabel(name) }));
            const sub = titles.get(name) ?? '';
            if (sub !== '') {
                btn.append(el('span', { class: styles.tocN, text: sub }));
            }
            btn.addEventListener('click', () => pickChapter(name));
            toc.append(btn);
        }
    }

    function pickChapter(name: string): void {
        chapter = name;
        ctx?.chapter.set(name);
    }

    function goNeighbor(delta: number): void {
        const at = readable.indexOf(chapter);
        if (at < 0) {
            return;
        }
        const next = readable[at + delta];
        if (next === undefined) {
            ctx?.notify(delta > 0 ? '后面没有已落笔的章了' : '前面没有已落笔的章了', 'info');
            return;
        }
        pickChapter(next);
        scroll.scrollTop = 0;
    }

    navPrev.addEventListener('click', () => goNeighbor(-1));
    navNext.addEventListener('click', () => goNeighbor(1));
    tocBtn.addEventListener('click', () => {
        typeset.hidden = true;
        toc.hidden = !toc.hidden;
    });
    aaBtn.addEventListener('click', () => {
        toc.hidden = true;
        typeset.hidden = !typeset.hidden;
    });
    scroll.addEventListener('scroll', progress);

    function progress(): void {
        const rows = slice?.rows.length ?? 0;
        if (rows === 0) {
            pos.textContent = '无正文';
            fill.style.width = '0%';
            return;
        }
        const max = scroll.scrollHeight - scroll.clientHeight;
        const pct = max > 4 ? Math.max(0, Math.min(100, Math.round((scroll.scrollTop / max) * 100))) : 0;
        fill.style.width = `${pct}%`;
        const top = scroll.scrollTop + 12;
        let n = 1;
        const nodes = page.querySelectorAll<HTMLElement>(`.${styles.p}`);
        for (let i = 0; i < nodes.length; i += 1) {
            const node = nodes[i];
            if (node !== undefined && node.offsetTop <= top) {
                n = i + 1;
            } else {
                break;
            }
        }
        pos.textContent = `第 ${n} / ${rows} 段 · ${pct}%`;
    }

    function paintPage(): void {
        page.replaceChildren();
        crumb.replaceChildren();
        crumb.append(el('b', { text: chapter }));
        // 章表读链现在带 `title`（契约 `chapterRow.title`·服务端从正文件的 `title` 格读）：
        // 标题一行写完：中文章号＋章节名（作者 2026-12-03 提：「第八章 江岸清缴」这样·不要分成两行）。
        const rows: readonly ProseRowView[] = slice?.rows ?? [];
        const label = chapterLabel(chapter);
        const chapterTitle = (titles.get(chapter) ?? '').trim();
        const heading = el('h1', { class: styles.ch, text: label });
        if (chapterTitle !== '' && chapterTitle !== label) {
            heading.append(el('span', { class: styles.cht, text: chapterTitle }));
        }
        page.append(heading);
        if (rows.length === 0) {
            const empty = el('div', { class: styles.empty });
            empty.append(el('div', { text: '这一章还没有正文（剧情已排拍·还没执笔）。' }));
            const near = readable.find((name) => name !== chapter);
            if (near !== undefined) {
                const jump = makeButton(styles.jump, `去读最近有正文的：${near}`);
                jump.addEventListener('click', () => pickChapter(near));
                empty.append(jump);
            } else {
                empty.append(el('div', { text: '这一本书还没有已落笔的正文。' }));
            }
            page.append(empty);
        } else {
            for (const row of rows) {
                const node = el('p', { class: styles.p, text: row.text });
                node.dataset['pid'] = row.paraId;
                page.append(node);
            }
            page.append(el('div', { class: styles.end, text: `全 ${rows.length} 段` }));
        }
        const at = readable.indexOf(chapter);
        navPrev.disabled = at <= 0;
        navNext.disabled = at < 0 || at >= readable.length - 1;
        const labelOf = (name: string | undefined): string => {
            if (name === undefined) {
                return '';
            }
            const t = (titles.get(name) ?? '').trim();
            return t === '' ? chapterLabel(name) : `${chapterLabel(name)} ${t}`;
        };
        prevName.textContent = labelOf(readable[at - 1]);
        nextName.textContent = labelOf(readable[at + 1]);
        applyRd();
        progress();
    }

    async function load(force: boolean): Promise<void> {
        if (ctx === null || chapter === '') {
            return;
        }
        try {
            const next = await Promise.race([
                ctx.store.loadAs('prose', { chapter, force }),
                timeoutAfter(9000, '取这一章的正文超时'),
            ]);
            slice = next;
            failure.clear();
            paintPage();
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            failure.show(message);
            ctx.notify(`取正文失败：${message}`, 'error');
        }
    }

    async function loadChapters(): Promise<void> {
        if (ctx === null) {
            return;
        }
        try {
            const listed: ChapterListSlice = await ctx.store.loadAs('chapters', { params: { kind: 'body' } });
            // 章名表：所有章的 title 都收（不只已落笔的——空章也可能起了名）。
            titles = new Map(listed.chapters.map((row) => [row.chapter, row.title]));
            readable = listed.chapters
                .filter((row) => row.paras > 0)
                .map((row) => row.chapter)
                .sort((a, b) => chapterOrder(a) - chapterOrder(b));
            paintToc();
        } catch (error) {
            ctx.notify(error instanceof Error ? error.message : String(error), 'error');
        }
    }

    /** 认面：选区落在哪一段（旧 `selTarget()` 的阅读支路认 `.para`·新侧一段一个 `p.rd-p[data-pid]`）。 */
    function selHit(sel: Selection): SelNoteHit | null {
        const host = sel.anchorNode?.parentElement;
        if (host === null || host === undefined) {
            return null;
        }
        const row = host.closest<HTMLElement>(`.${styles.p}`);
        if (row === null) {
            return null;
        }
        const pid = row.dataset['pid'] ?? '';
        if (pid === '') {
            return null;
        }
        return { target: 'para', where: pid, block: row, placeholder: '写批注…（阅读页只落批注·不动正文）' };
    }

    async function submitNote(draft: SelNoteDraft): Promise<boolean> {
        if (ctx === null) {
            return false;
        }
        if (draft.quote === '') {
            ctx.notify('引文不能为空——批注要指到原文里的一句话（划选带进来最快）', 'warn');
            return false;
        }
        try {
            const notesRev = (await ctx.store.loadAs('notes', { chapter, force: true })).rev;
            const result = await requestApi('POST /api/note', {
                chapter,
                target: draft.target,
                quote: draft.quote,
                comment: draft.comment,
                prefix: draft.prefix,
                suffix: draft.suffix,
                beatId: draft.target === 'beat' ? draft.where : '',
                sceneId: '',
                path: '',
                pid: draft.target === 'para' ? draft.where : '',
                rev: notesRev,
            });
            // 写完就把这条批注的引用递进右栏会话框（划词这一条路自动做）。
            ctx.cite(`${chapter}#${result.note.id}`);
            ctx.notify(`批注 #${result.note.id} 已落盘（阅读页只落批注·不动正文）·引用已加到会话框`);
            return true;
        } catch (error) {
            ctx.notify(error instanceof Error ? error.message : String(error), 'error');
            return false;
        }
    }

    return {
        id: 'read',
        surface: 'fixed',
        title: '阅读',
        // 旧平台阅读屏没有屏头（只有一条 `.rd-bar` 在屏内）。
        noHead: true,
        // 正文与章清单都是按章取（面板自己走 store·不把带章号的切片登记成预取片）。
        slices: [],
        // 认章：换章自己重取（不靠壳拆屏重挂）
        chapterLocal: true,
        writes: ['POST /api/note'],
        keymap: [
            { keys: 'T', action: '开／关目录（只列已落笔的章）' },
            { keys: 'A', action: '开／关阅读排版（字号·行距·页宽·字体·缩进·配色）' },
            { keys: '[ / ]', action: '上一章 / 下一章' },
            { keys: '划选文字', action: '就地出批注浮框（贴选区下方 8px·阅读页不改正文）' },
        ],
        mount(host, nextCtx) {
            ctx = nextCtx;
            chapter = nextCtx.chapter.current();
            host.append(panel);
            // 划词就地起批注框：监听挂在 `document` 上（旧 `initNoteSel()` 同一位置）·`unmount()` 里注销。
            selNote = createSelectionNotePop({ resolve: selHit, submit: submitNote });
            applyRd();
            // 章清单先到：当前章没正文时不空屏，自动落到最近有正文的一章并在提示里说明（负责人 m10822 报的「阅读页看不到内容」）。
            void loadChapters().then(() => {
                if (chapter !== '' && !readable.includes(chapter)) {
                    const near = readable[readable.length - 1];
                    if (near !== undefined) {
                        ctx?.notify(`${chapter} 还没有正文，已切到最近有正文的：${near}`, 'info');
                        pickChapter(near);
                        return;
                    }
                }
                void load(false);
            });
            // 切片绑定：这一片变了就重取重画。
            binding = bindSlice(nextCtx.store, 'prose', {
                render: () => undefined,
                onInvalidate: () => {
                    void load(true);
                },
            });
            // 认章：壳不拆这一屏了，换章自己跟着走（目录高亮·正文重取·位置回到顶部）。
            offChapter = nextCtx.chapter.onChanged((next) => {
                chapter = next;
                paintToc();
                scroll.scrollTop = 0;
                void load(false);
            });
            onKey = (event: KeyboardEvent): void => {
                const target = event.target;
                if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
                    return;
                }
                const key = event.key.toLowerCase();
                if (key === 't') {
                    event.preventDefault();
                    typeset.hidden = true;
                    toc.hidden = !toc.hidden;
                } else if (key === 'a') {
                    event.preventDefault();
                    toc.hidden = true;
                    typeset.hidden = !typeset.hidden;
                } else if (event.key === '[') {
                    event.preventDefault();
                    goNeighbor(-1);
                } else if (event.key === ']') {
                    event.preventDefault();
                    goNeighbor(1);
                }
            };
            ctx.scope().listen(document, 'keydown', onKey);
        },
        unmount() {
            selNote?.destroy();
            selNote = null;
            offChapter?.();
            offChapter = null;
            if (binding !== null) {
                binding.dispose();
                binding = null;
            }
            if (onKey !== null) {
                onKey = null;
            }
            // 这一屏的条与页结构是建一份常驻的（`.rd-bar`/`.rd-toc`/`.rd-panel`/`.rd-scroll`）：
            // 卸载时不能把它清空——清了就变成「阅读 → 工作台 → 阅读」再进来什么都没有（负责人 m10844 报的那条）。
            // 宿体（`#body`）由壳在换屏时整块丢掉，这里只收尾交互件。
            ctx = null;
        },
    };
}
