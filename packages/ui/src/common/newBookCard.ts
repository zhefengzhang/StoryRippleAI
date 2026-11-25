/** 新建作品卡片＝旧 `99b-layer.js:2687-2864` 那张 `.nbk-card`（作品信息表单·封面用「配色＋书名」的占位封面·点一下换一套色）。
 *  口径：遮罩与卡片的所有类名／id 照旧（`#nbk`·`.nbk-h`·`.nbk-body`·`.nbk-left`·`.nbk-cov`·`.nbk-covtools`·`.nbk-swatches`·
 *        `.nbk-right`·`.nbk-f`·`.nbk-seg`·`.nbk-chips`·`.nbk-f2`·`#nbk-go`）·样式全在逐字节移植件 `legacy-2.css:295-356`，这里只贴类名；
 *        三张表与取色算法在 `common/newBookForm.ts`（照旧一份不改）·封面前景色写进那枚元素的 `--cov-ink`（旧 `:2750`·§4 A 那一条）；
 *        提交走 `POST /api/book`（`op:'create'`·带书目登记件现值指纹做 `rev`·判 2）·成功后的 toast 文案照旧 `:2856`。
 *  限制：「上传封面」旧版就是摆着不实现（原型不传图）·这里照旧给一句显性说明，不做假上传。 */
import { el } from '@ui/common/cells';
import {
    channels,
    nbCovers,
    nbCounters,
    nbFields,
    nbGenre,
    nbTags,
    nbDefaultCover,
    nbGrad,
    nbInk,
} from '@ui/common/newBookForm';
import { createDirRow } from '@ui/common/newBookDirRow';
import { createBookFactsRow } from '@ui/common/newBookFactsRow';
import { requestApi } from '@ui/common/requestApi';

export interface NewBookDeps {
    notify(message: string, level?: 'info' | 'warn' | 'error'): void;
    /** 建书＝往书目登记里追加·锁＝那份登记件的现值指纹（判 2）·由调用侧现取。 */
    revOf(): Promise<string>;
    /** 建成之后调用侧重取书目与章表（旧 `resetToBook` 里那一段的对应物）。 */
    onCreated(title: string): void;
}

export function openNewBookCard(deps: NewBookDeps): void {
    const state = { channel: '男频', genre: '都市', tags: [] as string[], cover: 0, touched: false, custom: '#7a4f80' };

    const mask = el('div', 'nbk');
    mask.id = 'nbk';
    const card = el('div', 'nbk-card');
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-label', '新建作品');

    const head = el('div', 'nbk-h');
    head.append(el('b', null, '新建作品'), el('em', null, '填好这些就能写第一章'));
    const closeBtn = el('button', 'nbk-x', '✕');
    closeBtn.setAttribute('type', 'button');
    closeBtn.dataset.nbx = '1';
    closeBtn.setAttribute('aria-label', '关闭');
    head.append(closeBtn);

    const cov = el('div', 'nbk-cov');
    cov.id = 'nbk-cov';
    const covTitle = el('b', null, '未命名');
    covTitle.id = 'nbk-ct';
    const covAuthor = el('span', 'nbk-ca', '佚名');
    covAuthor.id = 'nbk-ca';
    const covGenre = el('em', null, '男频 · 都市');
    covGenre.id = 'nbk-cg';
    cov.append(covTitle, covAuthor, covGenre);
    const swatches = el('div', 'nbk-swatches');
    swatches.id = 'nbk-sw';
    const upload = el('button', 'nbk-up', '上传封面');
    upload.id = 'nbk-up';
    upload.setAttribute('type', 'button');
    upload.title = '原型不实现上传，部署后接本地选图';
    upload.append(el('em', null, '原型不实现'));
    const covTools = el('div', 'nbk-covtools');
    covTools.append(swatches, upload);
    const left = el('div', 'nbk-left');
    left.append(cov, covTools);

    /** 旧 `:2704` 那一行的骨架：`<div class="nbk-f"><span>标 <b class="nbk-req">*</b></span>…<em>字数</em></div>`。 */
    function fieldRow(label: string, required: boolean): HTMLElement {
        const row = el('div', 'nbk-f');
        const span = document.createElement('span');
        span.textContent = `${label} `;
        if (required) {
            span.append(el('b', 'nbk-req', '*'));
        }
        row.append(span);
        return row;
    }

    /** 旧 `:2704-2709`／`:2715-2716`：一行单行输入＋字数读数（没有读数的字段给一个空 `<em>` 占位·排法才对齐）。 */
    function inputRow(specIndex: number): HTMLElement {
        const spec = nbFields[specIndex];
        if (spec === undefined) {
            return el('div', 'nbk-f');
        }
        const row = fieldRow(spec.label, spec.required);
        const input = document.createElement('input');
        input.className = 'inl';
        input.id = spec.id;
        input.type = 'text';
        input.maxLength = spec.max;
        input.placeholder = spec.placeholder;
        input.autocomplete = 'off';
        const counter = el('em', null, spec.counter === '' ? '' : `0/${spec.max}`);
        if (spec.counter !== '') {
            counter.id = spec.counter;
        }
        row.append(input, counter);
        return row;
    }

    const right = el('div', 'nbk-right');
    right.append(inputRow(0), inputRow(1), inputRow(2));

    const introRow = el('div', 'nbk-f nbk-areaf');
    introRow.append(el('span', null, '作品简介'));
    const intro = document.createElement('textarea');
    intro.className = 'inl';
    intro.id = 'nbk-intro';
    intro.maxLength = 500;
    intro.rows = 3;
    intro.placeholder = '50–500 字：主角是谁、要做什么、卡在哪';
    const introCount = el('em', null, '0/500');
    introCount.id = 'nbk-ic';
    introRow.append(intro, introCount);
    right.append(introRow);

    const seg = el('div', 'nbk-seg');
    seg.id = 'nbk-ch';
    const readerRow = fieldRow('目标读者', false);
    readerRow.append(seg);
    right.append(readerRow);

    const genreChips = el('div', 'nbk-chips');
    genreChips.id = 'nbk-ge';
    const genreRow = fieldRow('分类', false);
    genreRow.append(genreChips);
    right.append(genreRow);

    // 创作模式（原创／二创）与对标书籍（书名＋本机那份书档）：选中的值随建书那笔送出，服务端写进 `项目.json`。
    const facts = createBookFactsRow({ notify: (m, l) => deps.notify(m, l) });
    right.append(facts.modeRow, facts.bookRow);

    const tagRow = el('div', 'nbk-f');
    const tagLabel = document.createElement('span');
    tagLabel.textContent = '作品标签';
    const tagCount = el('em', 'nbk-count', '已选 0 / 5');
    tagCount.id = 'nbk-tn';
    tagLabel.append(tagCount);
    const tagChips = el('div', 'nbk-chips');
    tagChips.id = 'nbk-tg';
    tagRow.append(tagLabel, tagChips);
    right.append(tagRow);

    right.append(inputRow(3));

    // 目录那一行：真系统文件夹窗口（可选到工作区之外·§4 Q(a)·2026-11-26 判）·不让人手打路径。
    const dirRow = createDirRow({ notify: (m, l) => deps.notify(m, l) });
    right.append(dirRow.row);

    const body = el('div', 'nbk-body');
    body.append(left, right);

    const foot = el('div', 'nbk-f2');
    const err = el('span', 'nbk-err');
    err.id = 'nbk-err';
    const cancel = document.createElement('button');
    cancel.className = 'act';
    cancel.type = 'button';
    cancel.textContent = '取消';
    cancel.dataset.nbx = '1';
    const go = document.createElement('button');
    go.className = 'act pri';
    go.type = 'button';
    go.textContent = '创建并开始写';
    go.id = 'nbk-go';
    foot.append(err, cancel, go);

    card.append(head, body, foot);
    mask.append(card);
    document.body.append(mask);

    const value = (id: string): string => {
        const node = document.getElementById(id);
        return node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement ? node.value : '';
    };

    /** 旧 `paintNB()`（`:2722`）：频道段选／分类／标签整块重画（不 toggle 单个钮·避免残留）＋封面配色与书名三段。 */
    function paint(): void {
        seg.replaceChildren(
            ...channels.map((name) => {
                const on = state.channel === name;
                const b = el('button', `nbk-sb${on ? ' on' : ''}`, name);
                b.setAttribute('type', 'button');
                b.dataset.nbch = name;
                b.setAttribute('aria-pressed', String(on));
                return b;
            })
        );
        genreChips.replaceChildren(
            ...(nbGenre[state.channel] ?? []).map((name) => {
                const b = el('button', `nbk-chip${state.genre === name ? ' on' : ''}`, name);
                b.setAttribute('type', 'button');
                b.dataset.nbge = name;
                return b;
            })
        );
        tagChips.replaceChildren(
            ...(nbTags[state.channel] ?? []).map((name) => {
                const b = el('button', `nbk-chip${state.tags.includes(name) ? ' on' : ''}`, name);
                b.setAttribute('type', 'button');
                b.dataset.nbtg = name;
                return b;
            })
        );
        tagCount.textContent = `已选 ${state.tags.length} / 5`;
        if (state.cover < 0) {
            cov.style.background = nbGrad(state.custom);
            cov.style.setProperty('--cov-ink', nbInk(state.custom));
        } else {
            const picked = nbCovers[state.cover % nbCovers.length];
            if (picked !== undefined) {
                cov.style.background = picked[0];
                cov.style.setProperty('--cov-ink', picked[1]);
            }
        }
        swatches.replaceChildren(
            ...nbCovers.map((pair, index) => {
                const b = el('button', `nbk-sw${state.cover === index ? ' on' : ''}`);
                b.setAttribute('type', 'button');
                b.dataset.nbsw = String(index);
                b.style.background = pair[0];
                b.setAttribute('aria-label', `封面配色 ${index + 1}`);
                b.title = `封面配色 ${index + 1}`;
                return b;
            }),
            customSwatch()
        );
        covTitle.textContent = value('nbk-name').trim() === '' ? '未命名' : value('nbk-name').trim();
        covAuthor.textContent = value('nbk-author').trim() === '' ? '佚名' : value('nbk-author').trim();
        covGenre.textContent = `${state.channel} · ${state.genre}`;
    }

    /** 旧 `:2759`：色板末尾那一枚自定义取色（`<label class="nbk-sw nbk-swc">`＋`<input type="color">`）。 */
    function customSwatch(): HTMLElement {
        const label = el('label', `nbk-sw nbk-swc${state.cover < 0 ? ' on' : ''}`);
        label.title = '自定义颜色：点开系统取色器';
        const input = document.createElement('input');
        input.type = 'color';
        input.id = 'nbk-color';
        input.value = state.custom;
        input.setAttribute('aria-label', '自定义封面颜色');
        const plus = el('i', null, '＋');
        plus.setAttribute('aria-hidden', 'true');
        label.append(input, plus);
        return label;
    }

    /** 旧 `nbCounts()`（`:2772`）：四行字数读数。 */
    function counts(): void {
        for (const [fieldId, counterId, max] of nbCounters) {
            const out = document.getElementById(counterId);
            if (out !== null) {
                out.textContent = `${value(fieldId).length}/${max}`;
            }
        }
    }

    function close(): void {
        mask.remove();
    }

    async function submit(): Promise<void> {
        const name = value('nbk-name').trim();
        if (name.length < 2) {
            err.textContent = '作品名称至少 2 个字';
            document.getElementById('nbk-name')?.focus();
            return;
        }
        const author = value('nbk-author').trim();
        if (author === '') {
            err.textContent = '填个笔名——它会印在封面上';
            document.getElementById('nbk-author')?.focus();
            return;
        }
        const factsProblem = facts.problem();
        if (factsProblem !== '') {
            err.textContent = factsProblem;
            return;
        }
        const factsValue = facts.value();
        err.textContent = '';
        const meta = {
            author,
            line: value('nbk-line').trim(),
            intro: value('nbk-intro').trim(),
            channel: state.channel,
            genre: state.genre,
            tags: [...state.tags],
            lead: value('nbk-lead').trim(),
            cover: state.cover < 0 ? state.custom : state.cover,
        };
        go.disabled = true;
        go.textContent = '正在建…';
        try {
            const rev = await deps.revOf();
            const dir = dirRow.input.value.trim();
            const result = await requestApi('POST /api/book', {
                op: 'create',
                title: name,
                meta,
                rev,
                dir,
                creationMode: factsValue.creationMode,
                benchmarks: factsValue.benchmarks,
            });
            close();
            deps.onCreated(result.created);
            deps.notify(
                `《${result.created}》· ${meta.author} · ${meta.channel}·${meta.genre}${
                    meta.tags.length > 0 ? ` · ${meta.tags.join('／')}` : ''
                } · 自带第1章`
            );
        } catch (error) {
            err.textContent = error instanceof Error ? error.message : String(error);
            go.disabled = false;
            go.textContent = '创建并开始写';
        }
    }

    mask.addEventListener('click', (event: MouseEvent) => {
        const target = event.target;
        if (!(target instanceof Element)) {
            return;
        }
        if (target === mask || target.closest('[data-nbx]') !== null) {
            close();
            return;
        }
        const ch = target.closest<HTMLElement>('[data-nbch]');
        if (ch !== null) {
            state.channel = ch.dataset.nbch ?? '男频';
            state.genre = (nbGenre[state.channel] ?? ['其他'])[0] ?? '其他';
            state.tags = [];
            if (!state.touched) {
                state.cover = nbDefaultCover(state.channel);
            }
            paint();
            return;
        }
        const ge = target.closest<HTMLElement>('[data-nbge]');
        if (ge !== null) {
            state.genre = ge.dataset.nbge ?? state.genre;
            paint();
            return;
        }
        const tg = target.closest<HTMLElement>('[data-nbtg]');
        if (tg !== null) {
            const tag = tg.dataset.nbtg ?? '';
            const at = state.tags.indexOf(tag);
            if (at >= 0) {
                state.tags.splice(at, 1);
            } else if (state.tags.length >= 5) {
                deps.notify('标签最多选 5 个', 'warn');
                return;
            } else {
                state.tags.push(tag);
            }
            paint();
            return;
        }
        const sw = target.closest<HTMLElement>('[data-nbsw]');
        if (sw !== null) {
            state.cover = Number(sw.dataset.nbsw) || 0;
            state.touched = true;
            paint();
            return;
        }
        if (target.closest('#nbk-up') !== null) {
            deps.notify('原型不实现上传 · 部署后接本地选图（这里换成文件选择）', 'info');
            return;
        }
        if (target.closest('#nbk-go') !== null) {
            void submit();
        }
    });

    mask.addEventListener('input', (event: Event) => {
        const target = event.target;
        if (target instanceof HTMLInputElement && target.id === 'nbk-color') {
            state.custom = target.value;
            state.cover = -1;
            state.touched = true;
            paint();
            return;
        }
        if (target instanceof HTMLElement && (target.id === 'nbk-name' || target.id === 'nbk-author')) {
            paint();
        }
        counts();
    });

    mask.addEventListener('keydown', (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
            event.preventDefault();
            close();
            return;
        }
        const inName = targetIs(event, 'nbk-name');
        if (event.key === 'Enter' && (inName || event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            void submit();
        }
    });

    paint();
    counts();
    window.setTimeout(() => {
        document.getElementById('nbk-name')?.focus();
    }, 60);
}

function targetIs(event: KeyboardEvent, id: string): boolean {
    return event.target instanceof HTMLElement && event.target.id === id;
}
