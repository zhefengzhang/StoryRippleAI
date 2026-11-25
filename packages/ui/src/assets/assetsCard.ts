/** 资产卡抽屉＝旧平台 `#acard` 那张 `.sheet` 的骨架（`.sh` 标题＋路径＋页签＋✕／`.sb` 正文／`.sf` 删除与口径注）。
 *  页签＝阅读／账面／改动史：「编辑」与「引用链」已移除（负责人 2026-11-25 定）——
 *  正文改成按条改之后，整份文本编辑页签不再需要；引用链那一页只在 md 卡上有意义，json 档没这东西。
 *  写回口径：单条改走 `POST /api/factdoc`（按条、写前备份）·整卡删除走 `POST /api/fileop`（归档＋引用未闭合拦住）·
 *  改动史走 `GET /api/history`。
 *  限制：`.sheet` 的基础样式在逐字节件里（`shell-legacy-2.css:26-34`＋`ink.css:186-187`）·页签行不被顶栏盖住（`base.css` 的 `.sheet{top:var(--topbar-h)}`），`Esc` 也能收。 */
import type { AssetCardView, ChapterDoc, FactDoc, RetypeableFactType } from '@contracts';
import { chapterDocSchema, docTypeOf, factDocSchema, retypeableTypeLabels } from '@contracts';
import { renderChapterDoc, renderFactDoc } from '@ui/common/docView';
import { renderMarkdown } from '@ui/common/markdown';
import {
    loadCardHistory,
    cardName,
    wireAssetCardWrites,
    createFactRowWrites,
    addFactSection,
} from '@ui/assets/assetsCardWrites';
import { openFactEditNear, openTextEditNear, type FactEditDeps } from '@ui/common/factEdits';
import type { UiContext } from '@ui/common/panelSlot';
import { makeResizable } from '@ui/common/sheetResize';
import { requestApi } from '@ui/common/requestApi';

type SheetTab = 'read' | 'ledger' | 'hist';

const tabLabels: readonly (readonly [SheetTab, string])[] = [
    ['read', '阅读'],
    ['ledger', '账面'],
    ['hist', '改动史'],
];

/** 旧 `30-assets.js:186 ledgerOf`：账面行＝「字段名：值」里字段名在受控词里的那些行。 */
const ledgerKeys = /^(持有|消耗|数量|额度|余量|库存|点数|点数变化|用量|使用次数|价|价格|账面|进出|结存|欠额)$/;

/** 后端给的 `fields` 过契约形状后是哪一种 doc（认不出＝旧 `assetDocSchema` 那批或形状已歪）。 */
type StructuredDoc = { kind: 'fact'; doc: FactDoc } | { kind: 'chapter'; doc: ChapterDoc };

function structuredDoc(card: AssetCardView): StructuredDoc | null {
    if (card.carrier !== 'json' || card.fields === null) {
        return null;
    }
    const kind = docTypeOf(card.fields);
    if (kind === 'fact') {
        const parsed = factDocSchema.safeParse(card.fields);
        return parsed.success ? { kind: 'fact', doc: parsed.data } : null;
    }
    if (kind === 'chapter') {
        const parsed = chapterDocSchema.safeParse(card.fields);
        return parsed.success ? { kind: 'chapter', doc: parsed.data } : null;
    }
    return null;
}

function ledgerRows(text: string): { key: string; value: string }[] {
    const rows: { key: string; value: string }[] = [];
    for (const line of text.split('\n')) {
        const m = /^\s*[-*|]?\s*([^：|]{1,14})\s*[：:]\s*(.+)$/.exec(line);
        if (m !== null && ledgerKeys.test((m[1] ?? '').trim())) {
            rows.push({ key: (m[1] ?? '').trim(), value: (m[2] ?? '').trim() });
        }
    }
    return rows;
}

function div(className: string, text?: string): HTMLElement {
    const node = document.createElement('div');
    if (className !== '') {
        node.className = className;
    }
    if (text !== undefined) {
        node.textContent = text;
    }
    return node;
}

function button(className: string, label: string): HTMLButtonElement {
    const node = document.createElement('button');
    node.className = className;
    node.type = 'button';
    node.textContent = label;
    return node;
}

export interface AssetSheet {
    /** 挂进 `document.body` 的那张 `.sheet`（未开＝`display:none`）。 */
    readonly element: HTMLElement;
    open(path: string, name: string, tab?: SheetTab): void;
    close(): void;
    destroy(): void;
}

export function createAssetSheet(ctx: UiContext, onChanged: () => void): AssetSheet {
    const sheet = document.createElement('div');
    sheet.className = 'sheet';
    sheet.id = 'acard';
    const handle = document.createElement('div');
    handle.className = 'rz';
    handle.id = 'ac-rz';
    handle.title = '拖宽';
    makeResizable(handle, sheet, 460, 1000);
    const head = div('sh');
    const title = div('dt');
    title.id = 'actitle';
    const path = div('dp');
    path.id = 'acpath';
    head.append(title, path);
    const tabButtons = new Map<SheetTab, HTMLButtonElement>();
    for (const [tab, label] of tabLabels) {
        const b = button('act', label);
        b.dataset.atab = tab;
        b.addEventListener('click', () => paintTab(tab));
        tabButtons.set(tab, b);
        head.append(b);
    }
    /** 切类型那一排：库与区跟着种类走（切了会把这张卡挑到对应库·旧位置进备份目录可撑销）。 */
    const typeSel = document.createElement('select');
    typeSel.id = 'ac-type';
    typeSel.title = '这一类是什么（切了会把这张卡挑到对应的库）';
    for (const [value, label] of Object.entries(retypeableTypeLabels)) {
        const opt = document.createElement('option');
        opt.value = value;
        opt.textContent = label;
        typeSel.append(opt);
    }
    const retypeBtn = button('act', '切类型');
    retypeBtn.id = 'ac-retype';
    retypeBtn.addEventListener('click', () => void doRetype());
    head.append(typeSel, retypeBtn);
    const close = button('act', '✕');
    close.id = 'aiclose';
    close.style.marginLeft = 'auto';
    close.setAttribute('aria-label', '关闭');
    close.addEventListener('click', () => {
        sheet.classList.remove('on');
    });
    head.append(close);
    const body = div('sb');
    body.id = 'acbody';
    const foot = div('sf');
    const del = button('act dan', '删除这张卡');
    del.id = 'adel';
    del.style.display = 'none';
    const note = document.createElement('span');
    note.style.marginLeft = 'auto';
    note.append(document.createTextNode('删除要二次确认（写前归档·可撤销）·逐条改点条目旁的「改」与「删」'));
    foot.append(del, note);
    sheet.append(handle, head, body, foot);

    let card: AssetCardView | null = null;
    let currentTab: SheetTab = 'read';

    /** 删除那枚钮（二次确认与归档在 `assets/assetsCardWrites.ts`）。 */
    wireAssetCardWrites({
        ctx,
        sheet,
        del,
        card: () => card,
        onChanged,
        close: () => sheet.classList.remove('on'),
    });

    function paintTab(tab: SheetTab): void {
        currentTab = tab;
        for (const [name, b] of tabButtons) {
            b.classList.toggle('on', name === tab);
        }
        del.style.display = tab === 'read' && card !== null ? 'inline-block' : 'none';
        body.replaceChildren();
        const text = card === null ? '' : card.text;
        if (tab === 'read') {
            const md = div('md');
            md.style.maxHeight = 'none';
            if (card === null) {
                /* 还在取全文：保住占位话术（否则开卡那一瞬是一片空白——`paintTab` 与取数并行）。 */
                md.append(div('empty', '读全文中…'));
                body.append(md);
                return;
            }
            const doc = structuredDoc(card);
            if (doc !== null && doc.kind === 'fact' && doc.doc.type in retypeableTypeLabels) {
                typeSel.value = doc.doc.type;
            }
            if (doc !== null) {
                /* 形状对不上而不报错会让卡面停在「读全文中」那种看起来没加载完的样子：
                 * 渲染器抛错就在这一层折成一句可见的错（不静默）。 */
                try {
                    if (doc.kind === 'fact') {
                        /* 按条可改：每条右侧的改／删与末尾的加，都走 `POST /api/factdoc`
                         * （只开给试点目录的事实档；不改得到的档点下去会被端口拒，屏上显性报错）。 */
                        renderFactDoc(md, doc.doc, {
                            onFactOp: (index, op) => openFactEdit(md, doc.doc, 'facts', index, op),
                            onQuestionOp: (index, op) => openFactEdit(md, doc.doc, 'openQuestions', index, op),
                            onTextField: (field, text) => openTextEdit(md, field, text),
                            onAdd: (list) => openFactEdit(md, doc.doc, list, -1, 'edit'),
                            onRowOp: (list, index, op) => openRowEdit(md, doc.doc, list, index, op),
                            onAddRow: (list) => openRowEdit(md, doc.doc, list, -1, 'edit'),
                            onAddSection: (key) => void addFactSection(rowDeps, key),
                        });
                    } else {
                        renderChapterDoc(md, doc.doc);
                    }
                } catch (error) {
                    md.replaceChildren(
                        div('empty', `渲染失败：${error instanceof Error ? error.message : String(error)}`)
                    );
                }
            } else if (card.carrier === 'json' && card.fields !== null) {
                /* 旧 `assetDocSchema` 那 122 份还没转成 v2 契约形状：不造兼容层（md 退役后它们本来就不上屏），
                 * 只给一句说明，不再把整份 JSON 摊在屏上。 */
                md.append(div('empty', '这份档还是旧写法，逐条看不了。'));
            } else {
                renderMarkdown(md, text);
            }
            body.append(md);
            return;
        }
        if (tab === 'ledger') {
            const box = div('');
            box.style.padding = 'var(--s4)';
            box.style.fontSize = 'var(--fs2)';
            box.style.color = 'var(--ink2)';
            box.style.lineHeight = '2';
            box.append(Object.assign(document.createElement('b'), { textContent: '账面' }));
            box.append(document.createElement('br'));
            const rows = ledgerRows(text);
            if (rows.length > 0) {
                for (const row of rows) {
                    const line = div('kv');
                    line.append(
                        Object.assign(document.createElement('b'), { textContent: row.key }),
                        Object.assign(document.createElement('span'), { textContent: row.value })
                    );
                    box.append(line);
                }
            } else {
                const numeric = text
                    .split('\n')
                    .filter((line) => /\d/.test(line) && /[：:]/.test(line))
                    .slice(0, 12);
                if (numeric.length > 0) {
                    const hint = div('empty');
                    hint.style.padding = '0 0 8px';
                    hint.textContent =
                        '这张卡没有「持有／消耗／数量／额度／余量／点数」这类账面行；下面是带数字的字段行，供核对：';
                    box.append(hint);
                    for (const line of numeric) {
                        const row = div('kv');
                        row.append(
                            Object.assign(document.createElement('span'), { textContent: line.trim().slice(0, 140) })
                        );
                        box.append(row);
                    }
                } else {
                    box.append(div('empty', '这张卡没有可解析的账面行（字段名：值 的形式）·账面要落在这张卡里才能算'));
                }
            }
            body.append(box);
            return;
        }
        const box = div('');
        box.id = 'ac-hist';
        box.style.padding = 'var(--s4)';
        box.style.fontSize = 'var(--fs2)';
        box.style.color = 'var(--ink2)';
        box.style.lineHeight = '1.9';
        box.textContent = '读改动史…';
        body.append(box);
        void loadCardHistory({ ctx }, box, card === null ? '' : card.path);
    }

    /** 切一次类型：走 `POST /api/assetretype`（锁＝这张卡全文指纹），完事按新路径重开这张卡并刷清单。 */
    async function doRetype(): Promise<void> {
        if (card === null) {
            return;
        }
        const doc = structuredDoc(card);
        if (doc === null || doc.kind !== 'fact') {
            ctx.notify('这张卡还是旧写法，逐条看不了，也切不了类型', 'warn');
            return;
        }
        const type = typeSel.value as RetypeableFactType;
        if (doc.doc.type === type) {
            ctx.notify(`这张卡已经是${retypeableTypeLabels[type]}了`, 'info');
            return;
        }
        try {
            const out = await requestApi('POST /api/assetretype', { path: card.path, type, rev: card.rev });
            const name = out.path.slice(out.path.lastIndexOf('/') + 1).replace(/\.json$/, '');
            const added = out.addedSections.length === 0 ? '' : `·补了 ${out.addedSections.length} 节`;
            const dropped =
                out.removedSections.length === 0
                    ? ''
                    : `·删了 ${out.removedSections.length} 节上一类的条目（旧内容在备份里拿得回）`;
            ctx.notify(`已改成${retypeableTypeLabels[type]}·这张卡挑到了对应库${added}${dropped}`, 'info');
            openCard(out.path, name, currentTab);
            onChanged();
        } catch (error) {
            ctx.notify(error instanceof Error ? error.message : String(error), 'error');
        }
    }

    /** 三张结构化格的行级写（关系／账面／动线）：写入口在 `assetsCardWrites.ts`（按条改·锁＝这张卡全文指纹）。 */
    const rowDeps = { ctx, cardOf: () => card, reload: (cardPath: string) => reloadCard(cardPath) };
    const openRowEdit = createFactRowWrites(rowDeps);

    /** 写完重取这张卡（指纹变了才能接着改下一条·§8 第 5 条）。 */
    async function reloadCard(cardPath: string): Promise<void> {
        try {
            card = await requestApi('GET /api/asset', { path: cardPath });
            paintTab(currentTab);
        } catch (error) {
            ctx.notify(`重取这张卡没成：${error instanceof Error ? error.message : String(error)}`, 'error');
        }
    }

    function paintHead(name: string, cardPath: string): void {
        title.textContent = `资产卡 · ${name}`;
        path.textContent = cardPath;
    }

    /** 三段自由文本（腔调／边界／知情）的整段改。 */
    function openTextEdit(md: HTMLElement, field: 'voice' | 'limits' | 'knowledge', text: string): void {
        const labels: Record<'voice' | 'limits' | 'knowledge', string> = {
            voice: '语言腔调',
            limits: '边界',
            knowledge: '知情',
        };
        openTextEditNear(md, labels[field], field, text, factDeps(), () => paintTab('read'));
    }

    /** 按条／按段写都要的那份 deps（写完整取一张新卡）。 */
    function factDeps(): FactEditDeps {
        return {
            ctx,
            target: () => (card === null ? null : { path: card.path, rev: card.rev }),
            reload: () => {
                if (card !== null) {
                    openCard(card.path, cardName(card.path));
                }
            },
            anchor: () => sheet.querySelector('.sf'),
        };
    }

    /** 按条改：改就展开一张就地编辑面，删就直接发（不再问一遍——旁边就是「删」且写前有备份）。 */
    function openFactEdit(
        md: HTMLElement,
        doc: FactDoc,
        list: 'facts' | 'openQuestions',
        index: number,
        op: 'edit' | 'delete'
    ): void {
        openFactEditNear(md, doc, list, index, op, factDeps(), () => paintTab('read'));
    }

    /** 点开一张卡：先把旧的呈着，取了全文再重画（与旧版同一顺序）。 */
    function openCard(cardPath: string, name: string, tab?: SheetTab): void {
        sheet.classList.add('on');
        paintHead(name, cardPath);
        body.replaceChildren(div('empty', '读全文中…'));
        paintTab(tab ?? 'read');
        void (async (): Promise<void> => {
            try {
                card = await requestApi('GET /api/asset', { path: cardPath });
                if (sheet.classList.contains('on')) {
                    paintTab(currentTab);
                }
            } catch (error) {
                card = null;
                body.replaceChildren(div('empty', `读不出：${error instanceof Error ? error.message : String(error)}`));
            }
        })();
    }

    const onKey = (event: KeyboardEvent): void => {
        if (event.key === 'Escape' && sheet.classList.contains('on')) {
            sheet.classList.remove('on');
        }
    };
    document.addEventListener('keydown', onKey);

    return {
        element: sheet,
        open: openCard,
        close(): void {
            sheet.classList.remove('on');
        },
        destroy(): void {
            document.removeEventListener('keydown', onKey);
            sheet.remove();
        },
    };
}
