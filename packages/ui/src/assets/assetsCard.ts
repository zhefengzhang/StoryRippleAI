/** 资产卡抽屉＝旧平台 `#acard` 那张 `.sheet` 的骨架，收成一屏：卡头一行（卡名＋种类＋归属与检索轴＋准入状态＋✕）·
 *  正文一屏（事实档按条读与按条改）·底栏一行（删除／改动史／口径注）。
 *  口径（负责人 2026-11-27 定）：卡面默认就是「读」——阅读与账面两页不再占页签位；种类下拉即切（选完就走写回口，
 *  不再另点一枚「切类型」钮）；档的路径不上屏（旧的 `.dp` 那一格撤掉，路径只在悬停与改动史里用得到）。
 *  写回口径：单条改走 `POST /api/factdoc`（按条、写前备份）·切种类走 `POST /api/assetretype`（锁＝这张卡全文指纹）·
 *  整卡删除走 `POST /api/fileop`（归档＋引用未闭合拦住）·改动史走 `GET /api/history`。
 *  限制：`.sheet` 的基础样式在逐字节件里（`shell-legacy-2.css:26-34`＋`ink.css:186-187`）·卡头不被顶栏盖住
 *  （`base.css` 的 `.sheet{top:var(--topbar-h)}`），`Esc` 也能收；这一屏自己那几条在 `styles/assetsCard.css`。 */
import type { AssetCardView, ChapterDoc, FactDoc, RetypeableFactType } from '@contracts';
import { chapterDocSchema, docTypeOf, factDocSchema, retypeableTypeLabels } from '@contracts';
import { renderChapterDoc, renderFactDoc } from '@ui/common/docView';
import { renderPlainDoc } from '@ui/common/plainTextDoc';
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
import { createCardMeta, paintCardMeta } from '@ui/assets/assetCardMeta';
import { requestApi } from '@ui/common/requestApi';
import * as sh from '@ui/design-system/sheet.css';
import { docSheet } from '@ui/design-system/docSheet.css';
import '@ui/assets/assetsDocSheet.css';

/** 正文摆哪一面：`read`＝卡面本身（默认）；`hist`＝这一份的 git 改动史。 */
type BodyView = 'read' | 'hist';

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
    open(path: string, name: string): void;
    close(): void;
    destroy(): void;
}

export function createAssetSheet(ctx: UiContext, onChanged: () => void): AssetSheet {
    const sheet = document.createElement('div');
    sheet.className = sh.box;
    sheet.id = 'acard';
    const handle = document.createElement('div');
    handle.className = sh.rz;
    handle.id = 'ac-rz';
    handle.title = '拖宽';
    makeResizable(handle, sheet, 460, 1000);

    /* 卡头一行：卡名 → 种类（选完即切）→ 归属与检索轴 → 准入状态 → 关闭。 */
    const head = div(sh.sh);
    const title = div(sh.dt);
    title.id = 'actitle';
    const typeSel = document.createElement('select');
    typeSel.id = 'ac-type';
    typeSel.title = '这一类是什么（选完就切过去·档会挪到对应的库·旧位置进备份目录可撑销）';
    for (const [value, label] of Object.entries(retypeableTypeLabels)) {
        const opt = document.createElement('option');
        opt.value = value;
        opt.textContent = label;
        typeSel.append(opt);
    }
    typeSel.addEventListener('change', () => void doRetype());
    const meta = createCardMeta();
    const close = button('act', '✕');
    close.id = 'aiclose';
    close.setAttribute('aria-label', '关闭');
    close.addEventListener('click', () => {
        sheet.classList.remove('on');
    });
    head.append(title, typeSel, meta.element, close);

    const body = div(sh.sb);
    body.id = 'acbody';
    const foot = div(sh.sf);
    const del = button('act dan', '删除这张卡');
    del.id = 'adel';
    const hist = button('act', '改动史');
    hist.id = 'ac-hist-btn';
    hist.title = '这一份的 git 改动史（再点一次回卡面）';
    hist.addEventListener('click', () => paintBody(view === 'hist' ? 'read' : 'hist'));
    const note = document.createElement('span');
    note.style.marginLeft = 'auto';
    note.textContent = '逐条改点条目旁的「改」与「删」';
    foot.append(del, hist, note);
    sheet.append(handle, head, body, foot);

    let card: AssetCardView | null = null;
    let view: BodyView = 'read';

    /** 删除那枚钮（二次确认与归档在 `assets/assetsCardWrites.ts`）。 */
    wireAssetCardWrites({
        ctx,
        sheet,
        del,
        card: () => card,
        onChanged,
        close: () => sheet.classList.remove('on'),
    });

    function paintBody(next: BodyView): void {
        view = next;
        hist.classList.toggle('on', view === 'hist');
        del.style.display = view === 'read' && card !== null ? 'inline-block' : 'none';
        paintCardMeta(meta.element, card);
        body.replaceChildren();
        const text = card === null ? '' : card.text;
        if (view === 'hist') {
            const box = div('');
            box.id = 'ac-hist';
            box.style.padding = 'var(--s4)';
            box.style.fontSize = 'var(--fs2)';
            box.style.color = 'var(--ink2)';
            box.style.lineHeight = '1.9';
            box.textContent = '读改动史…';
            body.append(box);
            void loadCardHistory({ ctx }, box, card === null ? '' : card.path);
            return;
        }
        const md = div(docSheet);
        md.style.maxHeight = 'none';
        if (card === null) {
            /* 还在取全文：保住占位话术（否则开卡那一瞬是一片空白——与取数并行）。 */
            md.append(div('empty', '读全文中…'));
            body.append(md);
            return;
        }
        const doc = structuredDoc(card);
        /* 种类只在认得出这一类时才可切（旧写法那份没有 `type` 轴，切了只会丢内容）。 */
        const retypeable = doc !== null && doc.kind === 'fact' && doc.doc.type in retypeableTypeLabels;
        typeSel.disabled = !retypeable;
        if (doc !== null && doc.kind === 'fact') {
            typeSel.value = doc.doc.type;
        }
        if (doc !== null) {
            /* 形状对不上而不报错会让卡面停在「读全文中」那种看起来没加载完的样子：
             * 渲染器抛错就在这一层折成一句可见的错（不静默）。 */
            try {
                if (doc.kind === 'fact') {
                    /* 按条可改：每条右侧的改／删与末尾的加，都走 `POST /api/factdoc`。 */
                    renderFactDoc(md, doc.doc, {
                        hideTitle: true,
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
                md.replaceChildren(div('empty', `渲染失败：${error instanceof Error ? error.message : String(error)}`));
            }
        } else if (card.carrier === 'json' && card.fields !== null) {
            /* 旧 `assetDocSchema` 那 122 份还没转成 v2 契约形状：不造兼容层（md 退役后它们本来就不上屏），
             * 只给一句说明，不再把整份 JSON 摊在屏上。 */
            md.append(div('empty', '这份档还是旧写法，逐条看不了。'));
        } else {
            renderPlainDoc(md, text);
        }
        body.append(md);
    }

    /** 切一次种类（下拉一改就发）：走 `POST /api/assetretype`（锁＝这张卡全文指纹），完事按新路径重开并刷清单。 */
    async function doRetype(): Promise<void> {
        if (card === null) {
            return;
        }
        const target = card;
        const doc = structuredDoc(target);
        if (doc === null || doc.kind !== 'fact') {
            ctx.notify('这张卡还是旧写法，逐条看不了，也切不了种类', 'warn');
            return;
        }
        const type = typeSel.value as RetypeableFactType;
        if (doc.doc.type === type) {
            return;
        }
        typeSel.disabled = true;
        try {
            const out = await requestApi('POST /api/assetretype', { path: target.path, type, rev: target.rev });
            const name = out.path.slice(out.path.lastIndexOf('/') + 1).replace(/\.json$/, '');
            const added = out.addedSections.length === 0 ? '' : `·补了 ${out.addedSections.length} 节`;
            const dropped =
                out.removedSections.length === 0
                    ? ''
                    : `·删了 ${out.removedSections.length} 节上一类的条目（旧内容在备份里拿得回）`;
            ctx.notify(`已改成${retypeableTypeLabels[type]}·这张卡挑到了对应库${added}${dropped}`, 'info');
            openCard(out.path, name);
            onChanged();
        } catch (error) {
            /* 切失败就把下拉拨回这一张原来的那一类（不留在「看着已经切了」的假现场）。 */
            typeSel.value = doc.doc.type;
            ctx.notify(error instanceof Error ? error.message : String(error), 'error');
        } finally {
            typeSel.disabled = false;
        }
    }

    /** 三张结构化格的行级写（关系／账面／动线）：写入口在 `assetsCardWrites.ts`（按条改·锁＝这张卡全文指纹）。 */
    const rowDeps = { ctx, cardOf: () => card, reload: (cardPath: string) => reloadCard(cardPath) };
    const openRowEdit = createFactRowWrites(rowDeps);

    /** 写完重取这张卡（指纹变了才能接着改下一条·§8 第 5 条）。 */
    async function reloadCard(cardPath: string): Promise<void> {
        try {
            card = await requestApi('GET /api/asset', { path: cardPath });
            paintBody(view);
        } catch (error) {
            ctx.notify(`重取这张卡没成：${error instanceof Error ? error.message : String(error)}`, 'error');
        }
    }

    /** 三段自由文本（腔调／边界／知情）的整段改。 */
    function openTextEdit(md: HTMLElement, field: 'voice' | 'limits' | 'knowledge', text: string): void {
        const labels: Record<'voice' | 'limits' | 'knowledge', string> = {
            voice: '语言腔调',
            limits: '边界',
            knowledge: '知情',
        };
        openTextEditNear(md, labels[field], field, text, factDeps(), () => paintBody('read'));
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
            anchor: () => sheet.querySelector(`.${sh.sf}`),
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
        openFactEditNear(md, doc, list, index, op, factDeps(), () => paintBody('read'));
    }

    /** 点开一张卡：先把旧的呈着，取了全文再重画（与旧版同一顺序）。 */
    function openCard(cardPath: string, name: string): void {
        sheet.classList.add('on');
        title.textContent = cardName(name);
        title.title = cardPath;
        card = null;
        view = 'read';
        paintCardMeta(meta.element, null);
        body.replaceChildren(div('empty', '读全文中…'));
        paintBody('read');
        void (async (): Promise<void> => {
            try {
                card = await requestApi('GET /api/asset', { path: cardPath });
                if (sheet.classList.contains('on')) {
                    paintBody(view);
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
