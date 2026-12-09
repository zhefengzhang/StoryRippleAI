/** 新建作品卡片＝旧 `99b-layer.js:2687-2864` 那张 `.nbk-card`（作品信息表单·封面用「配色＋书名」的占位封面·点一下换一套色）。
 *  口径：遮罩与卡片的所有类名／id 照旧（`#nbk`·`.nbk-h`·`.nbk-body`·`.nbk-left`·`.nbk-cov`·`.nbk-covtools`·`.nbk-swatches`·
 *        `.nbk-right`·`.nbk-f`·`.nbk-seg`·`.nbk-chips`·`.nbk-f2`·`#nbk-go`）·样式全在逐字节移植件 `legacy-2.css:295-356`，这里只贴类名；
 *        三张表与取色算法在 `common/newBookForm.ts`（照旧一份不改）·封面前景色写进那枚元素的 `--cov-ink`（旧 `:2750`·§4 A 那一条）；
 *        提交走 `POST /api/book`（`op:'create'`·带书目登记件现值指纹做 `rev`·判 2）·成功后的 toast 文案照旧 `:2856`。
 *  限制：「上传封面」旧版就是摆着不实现（原型不传图）·这里照旧给一句显性说明，不做假上传；
 *        全书篇幅／叙事节奏／单章篇幅三档单选（作者 2026-12-03 提）随 `meta` 原样落进书目那一行与书的 `项目.json`·
 *        一句话简介限 20 字（同一条提）。 */
import { el } from '@ui/runtime/dom';
import {
    channels,
    nbCovers,
    nbCounters,
    nbFields,
    nbGenre,
    nbDefaultCover,
    nbGrad,
    nbInk,
} from '@ui/common/newBookForm';
// 本件局部变量本来就有 card／head／closeBtn／left／cov 这些名字·导入用 css* 别名避开。
import {
    body as cssBody,
    card as cssCard,
    closeBtn as cssClose,
    cover as cssCover,
    coverAuthor as cssCoverAuthor,
    coverTools as cssCoverTools,
    head as cssHead,
    left as cssLeft,
    overlay as cssOverlay,
} from '@ui/common/newBookCard.css';
import {
    count as cssCount,
    err as cssErr,
    field as cssField,
    areaField as cssAreaField,
    foot as cssFoot,
    right as cssRight,
    seg as cssSeg,
    segBtn as cssSegBtn,
    swatch as cssSwatch,
    swatches as cssSwatches,
    upload as cssUpload,
} from '@ui/common/newBookForm.css';
import { createBookChips } from '@ui/common/newBookChips';
import { createDirRow } from '@ui/common/newBookDirRow';
import { createBookFactsRow } from '@ui/common/newBookFactsRow';
import { customSwatchEl, fieldRow } from '@ui/common/newBookRows';
import { createScaleRows } from '@ui/common/newBookScaleRows';
import { requestApi } from '@ui/common/requestApi';

export interface NewBookDeps {
    notify(message: string, level?: 'info' | 'warn' | 'error'): void;
    /** 建书＝往书目登记里追加·锁＝那份登记件的现值指纹（判 2）·由调用侧现取。 */
    revOf(): Promise<string>;
    /** 建成之后调用侧重取书目与章表（旧 `resetToBook` 里那一段的对应物）。 */
    onCreated(title: string): void;
}

export function openNewBookCard(deps: NewBookDeps): void {
    const state = {
        channel: '男频',
        genre: '都市',
        tags: [] as string[],
        cover: 0,
        touched: false,
        custom: '#7a4f80',
        /** 全书篇幅／叙事节奏／单章篇幅（作者 2026-12-03 提）：都有默认·随 `meta` 原样落。 */
        bookLength: '长篇（50万字）',
        pace: '适中',
        chapterLength: '主线支线穿插（3000~4500字）',
    };

    const mask = el('div', { class: cssOverlay });
    mask.id = 'nbk';
    const card = el('div', { class: cssCard });
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-label', '新建作品');

    const head = el('div', { class: cssHead });
    head.append(el('b', { text: '新建作品' }), el('em', { text: '填好这些就能写第一章' }));
    const closeBtn = el('button', { class: cssClose, text: '✕' });
    closeBtn.setAttribute('type', 'button');
    closeBtn.dataset.nbx = '1';
    closeBtn.setAttribute('aria-label', '关闭');
    head.append(closeBtn);

    const cov = el('div', { class: cssCover });
    cov.id = 'nbk-cov';
    const covTitle = el('b', { text: '未命名' });
    covTitle.id = 'nbk-ct';
    const covAuthor = el('span', { class: cssCoverAuthor, text: '佚名' });
    covAuthor.id = 'nbk-ca';
    const covGenre = el('em', { text: '男频 · 都市' });
    covGenre.id = 'nbk-cg';
    cov.append(covTitle, covAuthor, covGenre);
    const swatches = el('div', { class: cssSwatches });
    swatches.id = 'nbk-sw';
    const upload = el('button', { class: cssUpload, text: '上传封面' });
    upload.id = 'nbk-up';
    upload.setAttribute('type', 'button');
    upload.title = '原型不实现上传，部署后接本地选图';
    upload.append(el('em', { text: '原型不实现' }));
    const covTools = el('div', { class: cssCoverTools });
    covTools.append(swatches, upload);
    const left = el('div', { class: cssLeft });
    left.append(cov, covTools);

    /** 旧 `:2704-2709`／`:2715-2716`：一行单行输入＋字数读数（没有读数的字段给一个空 `<em>` 占位·排法才对齐）。 */
    function inputRow(specIndex: number): HTMLElement {
        const spec = nbFields[specIndex];
        if (spec === undefined) {
            return el('div', { class: cssField });
        }
        const row = fieldRow(spec.label, spec.required);
        const input = document.createElement('input');
        input.className = 'inl';
        input.id = spec.id;
        input.type = 'text';
        input.maxLength = spec.max;
        input.placeholder = spec.placeholder;
        input.autocomplete = 'off';
        const counter = el('em', { text: spec.counter === '' ? '' : `0/${spec.max}` });
        if (spec.counter !== '') {
            counter.id = spec.counter;
        }
        row.append(input, counter);
        return row;
    }

    const right = el('div', { class: cssRight });
    right.append(inputRow(0), inputRow(1), inputRow(2));

    const introRow = el('div', { class: `${cssField} ${cssAreaField}` });
    introRow.append(el('span', { text: '作品简介' }));
    const intro = document.createElement('textarea');
    intro.className = 'inl';
    intro.id = 'nbk-intro';
    intro.maxLength = 500;
    intro.rows = 3;
    intro.placeholder = '50–500 字：主角是谁、要做什么、卡在哪';
    const introCount = el('em', { text: '0/500' });
    introCount.id = 'nbk-ic';
    introRow.append(intro, introCount);
    right.append(introRow);

    const seg = el('div', { class: cssSeg });
    seg.id = 'nbk-ch';
    const readerRow = fieldRow('目标读者', false);
    readerRow.append(seg);
    right.append(readerRow);

    // 全书篇幅／叙事节奏／单章篇幅（作者 2026-12-03 提）：一排单选 chip·样式吃分类那一族。
    const scaleRows = createScaleRows(state, () => paint());
    for (const row of scaleRows.rows) {
        right.append(row);
    }

    // 分类与标签两族（含自定义添加·`common/newBookChips.ts`）。
    const tagCount = el('em', { class: cssCount, text: '已选 0 / 5' });
    tagCount.id = 'nbk-tn';
    const chips = createBookChips({
        state,
        tagCount,
        notify: (message, level) => deps.notify(message, level),
        onChanged: () => paint(),
    });
    const genreRow = fieldRow('分类', false);
    genreRow.append(chips.genreChips);
    right.append(genreRow);

    // 创作模式（原创／二创）与对标书籍（书名＋本机那份书档）：选中的值随建书那笔送出，服务端落进书目那一行（每本书一份）。
    const facts = createBookFactsRow({ notify: (m, l) => deps.notify(m, l) });
    right.append(facts.modeRow, facts.bookRow, facts.auxRow);

    const tagRow = el('div', { class: cssField });
    const tagLabel = document.createElement('span');
    tagLabel.textContent = '作品标签';
    tagLabel.append(tagCount);
    tagRow.append(tagLabel, chips.tagChips);
    right.append(tagRow);

    right.append(inputRow(3));

    // 目录那一行：真系统文件夹窗口（可选到工作区之外·§4 Q(a)·2026-11-26 判）·不让人手打路径。
    const dirRow = createDirRow({ notify: (m, l) => deps.notify(m, l) });
    right.append(dirRow.row);

    const body = el('div', { class: cssBody });
    body.append(left, right);

    const foot = el('div', { class: cssFoot });
    const err = el('span', { class: cssErr });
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

    /** 旧 `paintNB()`（`:2722`）：频道段选重画＋分类／标签两族（chip 由 `newBookChips` 自画）＋封面配色与书名三段。 */
    function paint(): void {
        seg.replaceChildren(
            ...channels.map((name) => {
                const on = state.channel === name;
                const b = el('button', { class: `${cssSegBtn}${on ? ' on' : ''}`, text: name });
                b.setAttribute('type', 'button');
                b.dataset.nbch = name;
                b.setAttribute('aria-pressed', String(on));
                return b;
            })
        );
        chips.paint();
        scaleRows.paint();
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
                const b = el('button', { class: `${cssSwatch}${state.cover === index ? ' on' : ''}` });
                b.setAttribute('type', 'button');
                b.dataset.nbsw = String(index);
                b.style.background = pair[0];
                b.setAttribute('aria-label', `封面配色 ${index + 1}`);
                b.title = `封面配色 ${index + 1}`;
                return b;
            }),
            customSwatchEl(state.cover, state.custom)
        );
        covTitle.textContent = value('nbk-name').trim() === '' ? '未命名' : value('nbk-name').trim();
        covAuthor.textContent = value('nbk-author').trim() === '' ? '佚名' : value('nbk-author').trim();
        covGenre.textContent = `${state.channel} · ${state.genre}`;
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
        if (dirRow.input.value.trim() === '') {
            err.textContent = '先选这本书建在哪个文件夹（目录必填）';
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
            bookLength: state.bookLength,
            pace: state.pace,
            chapterLength: state.chapterLength,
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
                } · ${meta.bookLength} · 单章${meta.chapterLength} · 自带第1章`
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
        // 分类与标签的选中／自定义添加在 `newBookChips` 里自接（不再走这一层委托）。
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
