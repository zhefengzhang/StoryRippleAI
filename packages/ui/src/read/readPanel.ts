/** 阅读面＝旧平台「阅读」那一屏：只读正文，不改正文也不改拍的验收（审查与验收在工作台的「正文」面）。
 *  DOM 与类名照旧平台（`99b-layer.js:5040-5159`·地图见台账 §6.1）：`.rd-bar`（目录钮·面包屑·‹ 上一章／下一章 ›·Aa）
 *  ＋`.rd-toc`（只列已落笔的章）＋`.rd-panel`（字号 16—28·行距 1.6/1.9/2.2·每行字数 24/32/40·字体 宋/黑·
 *  首行缩进·配色 纸墨/护眼/夜间·档位落 localStorage）＋`.rd-scroll`>`article.rd-page`（`h1.rd-ch`·`.rd-cht`·
 *  `p.rd-p[data-pid]`·`.rd-end`）＋`.rd-foot`（进度条与「第 n / N 段 · %」）；划词出 `.rd-selbtn`「写批注」。
 *  限制：换章按章号顺序走（读者一路往下读·不跟章轨的降序）；没有正文的章给「去读最近有正文的」跳钮（旧同口径）。 */
import type { ChapterListSlice, ProseRowView, ProseSlice } from '@contracts';
import { el } from '@ui/common/cells';
import { createFetchFailure, timeoutAfter } from '@ui/common/fetchFailure';
import { createNoteForm, type NoteDraft } from '@ui/common/noteCreateForm';
import { requestApi } from '@ui/common/requestApi';
import type { PanelModule, UiContext } from '@ui/common/panelSlot';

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
    let readable: string[] = [];
    let chapter: string = '';
    const rd = loadRd();
    let unsubscribe: (() => void) | null = null;
    let offChapter: (() => void) | null = null;
    let onKey: ((event: KeyboardEvent) => void) | null = null;
    let form: ReturnType<typeof createNoteForm> | null = null;
    let selBtn: HTMLButtonElement | null = null;

    const panel = el('div', 'panel-read');

    const bar = el('div', 'rd-bar');
    const tocBtn = makeButton('rd-ctl', '目录');
    tocBtn.id = 'rd-tocbtn';
    tocBtn.title = '目录（T）·只列已落笔的章';
    const crumb = el('div', 'rd-crumb');
    const navPrev = makeButton('rd-nav', '‹ 上一章');
    const navNext = makeButton('rd-nav', '下一章 ›');
    const aaBtn = makeButton('rd-ctl', 'Aa');
    aaBtn.id = 'rd-aabtn';
    aaBtn.title = '字号·行距·页宽·配色（A）';
    bar.append(tocBtn, crumb, el('span', 'rd-sp'), navPrev, navNext, aaBtn);

    // id 与类名照旧 `rdTocPanel()`（`99b-layer.js:5099-5105`）：`.rd-toc#rd-toc`、项 `.rd-toc-i`>`span.rd-toc-n`、空态 `.dempty`。
    const toc = el('div', 'rd-toc');
    toc.id = 'rd-toc';
    toc.hidden = true;
    const typeset = el('div', 'rd-panel');
    typeset.id = 'rd-panel';
    typeset.hidden = true;
    const failure = createFetchFailure('取正文失败', () => {
        void load(false);
    });

    const scroll = el('div', 'rd-scroll');
    scroll.id = 'rd-scroll';
    const page = el('article', 'rd-page');
    page.id = 'rd-page';
    scroll.append(page);

    const foot = el('div', 'rd-foot');
    const track = el('span', 'rd-track');
    const fill = el('i');
    fill.id = 'rd-fill';
    track.append(fill);
    const pos = el('span', 'rd-pos', '—');
    pos.id = 'rd-pos';
    foot.append(track, pos);

    panel.append(bar, toc, typeset, failure.node, scroll, foot);

    function applyRd(): void {
        page.style.setProperty('--rd-fs', `${rd.fs}px`);
        page.style.setProperty('--rd-lh', String(rd.lh));
        page.style.setProperty('--rd-w', `${rd.wid}em`);
        page.classList.toggle('rd-serif', rd.serif);
        page.classList.toggle('rd-noindent', !rd.indent);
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
        const row = el('div', 'rd-p-row');
        const box = el('div', 'rd-step');
        const minus = makeButton(null, '−');
        minus.setAttribute('aria-label', '减小');
        minus.addEventListener('click', () => step(key, -1));
        const plus = makeButton(null, '＋');
        plus.setAttribute('aria-label', '加大');
        plus.addEventListener('click', () => step(key, 1));
        box.append(minus, el('b', null, mid), plus);
        row.append(el('span', null, label), box);
        return row;
    }

    function segRow(label: string, opts: readonly { value: string; label: string; on: boolean }[]): HTMLElement {
        const row = el('div', 'rd-p-row');
        const box = el('div', 'rd-seg');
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
        row.append(el('span', null, label), box);
        return row;
    }

    function paintTypeset(): void {
        typeset.replaceChildren(el('div', 'rd-p-h', '阅读排版'));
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
            el(
                'div',
                'rd-p-foot',
                '阅读页不改正文、不改拍的验收；审查与验收在工作台的「正文」面。划选文字可以写一条批注。'
            )
        );
    }

    function paintToc(): void {
        toc.replaceChildren(el('div', 'rd-p-h', '目录'));
        if (readable.length === 0) {
            toc.append(el('div', 'dempty', '还没有已落笔的正文。'));
            return;
        }
        for (const name of readable) {
            const btn = makeButton(name === chapter ? 'rd-toc-i on' : 'rd-toc-i', '');
            btn.dataset.rch = name;
            btn.append(el('span', 'rd-toc-n', name));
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
    scroll.addEventListener('mouseup', offerSelNote);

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
        const nodes = page.querySelectorAll<HTMLElement>('.rd-p');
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
        crumb.append(el('b', null, chapter));
        // 旧平台的章表读链里没有章标题这一字段（`tools/platform_data.py chapters()` 不带 `title`）→旧阅读页从来不出
        // crumb 后面的那一段与页内 `.rd-cht`。新侧也不补这一行（要显示得先给章表读链补字段·那是数据链的活不是排版的活）。
        const rows: readonly ProseRowView[] = slice?.rows ?? [];
        page.append(el('h1', 'rd-ch', chapter));
        if (rows.length === 0) {
            const empty = el('div', 'rd-empty');
            empty.append(el('div', null, '这一章还没有正文（还在设计态）。'));
            const near = readable.find((name) => name !== chapter);
            if (near !== undefined) {
                const jump = makeButton('rd-jump', `去读最近有正文的：${near}`);
                jump.addEventListener('click', () => pickChapter(near));
                empty.append(jump);
            } else {
                empty.append(el('div', null, '这一本书还没有已落笔的正文。'));
            }
            page.append(empty);
        } else {
            for (const row of rows) {
                const node = el('p', 'rd-p', row.text);
                node.dataset['pid'] = row.paraId;
                page.append(node);
            }
            page.append(el('div', 'rd-end', `全 ${rows.length} 段`));
        }
        const at = readable.indexOf(chapter);
        navPrev.disabled = at <= 0;
        navNext.disabled = at < 0 || at >= readable.length - 1;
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
            readable = listed.chapters
                .filter((row) => row.paras > 0)
                .map((row) => row.chapter)
                .sort((a, b) => chapterOrder(a) - chapterOrder(b));
            paintToc();
        } catch (error) {
            ctx.notify(error instanceof Error ? error.message : String(error), 'error');
        }
    }

    function killSelBtn(): void {
        if (selBtn !== null) {
            selBtn.remove();
            selBtn = null;
        }
    }

    /** 划选后出「写批注」浮钮（旧同口径：阅读页只落批注，不改正文）。 */
    function offerSelNote(): void {
        killSelBtn();
        const sel = window.getSelection();
        if (sel === null || sel.isCollapsed) {
            return;
        }
        const text = sel.toString().trim();
        if (text.length < 2) {
            return;
        }
        const row = sel.anchorNode?.parentElement?.closest<HTMLElement>('.rd-p');
        if (row === undefined || row === null) {
            return;
        }
        const pid = row.dataset['pid'] ?? '';
        const box = sel.getRangeAt(0).getBoundingClientRect();
        const btn = makeButton('rd-selbtn', '写批注');
        btn.style.left = `${Math.max(8, Math.min(window.innerWidth - 96, box.left + box.width / 2 - 44))}px`;
        btn.style.top = `${Math.max(8, box.bottom + 10)}px`;
        btn.addEventListener('click', () => {
            openNoteAt(row, text, pid);
            killSelBtn();
        });
        document.body.append(btn);
        selBtn = btn;
    }

    async function submitNote(draft: NoteDraft): Promise<boolean> {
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
                beatId: draft.beatId,
                sceneId: draft.sceneId,
                path: draft.path,
                pid: draft.pid,
                rev: notesRev,
            });
            ctx.notify(`批注 #${result.note.id} 已落盘（阅读页只落批注·不动正文）`);
            return true;
        } catch (error) {
            ctx.notify(error instanceof Error ? error.message : String(error), 'error');
            return false;
        }
    }

    function openNoteAt(row: HTMLElement, quote: string, pid: string): void {
        if (form === null) {
            form = createNoteForm(submitNote);
        }
        const full = row.textContent ?? '';
        const at = full.indexOf(quote);
        const prefix = at > 0 ? full.slice(Math.max(0, at - 30), at) : '';
        const suffix = at >= 0 ? full.slice(at + quote.length, at + quote.length + 30) : '';
        if (form.node.parentElement === null) {
            panel.insertBefore(form.node, scroll);
        }
        form.setTarget('para', pid);
        form.setQuote(quote, prefix, suffix);
        form.focus();
    }

    return {
        id: 'read',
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
            { keys: '划选文字', action: '出「写批注」浮钮（阅读页不改正文）' },
        ],
        mount(host, nextCtx) {
            ctx = nextCtx;
            chapter = nextCtx.chapter.current();
            host.append(panel);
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
            unsubscribe = nextCtx.store.subscribe('prose', () => {
                void load(true);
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
            document.addEventListener('keydown', onKey);
        },
        unmount() {
            killSelBtn();
            offChapter?.();
            offChapter = null;
            if (unsubscribe !== null) {
                unsubscribe();
                unsubscribe = null;
            }
            if (onKey !== null) {
                document.removeEventListener('keydown', onKey);
                onKey = null;
            }
            if (form !== null) {
                form.clear();
                form.node.remove();
                form = null;
            }
            // 这一屏的条与页结构是建一份常驻的（`.rd-bar`/`.rd-toc`/`.rd-panel`/`.rd-scroll`）：
            // 卸载时不能把它清空——清了就变成「阅读 → 工作台 → 阅读」再进来什么都没有（负责人 m10844 报的那条）。
            // 宿体（`#body`）由壳在换屏时整块丢掉，这里只收尾交互件。
            ctx = null;
        },
    };
}
