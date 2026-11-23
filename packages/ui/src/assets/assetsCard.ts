/** 资产卡抽屉＝旧平台 `#acard` 那张 `.sheet`（`tools/platform_page.py:395-401` 的骨架＋`30-assets.js:138-204` 的行为）：
 *  右侧固定栏，`.sh`（标题＋路径＋五个页签＋✕）／`.sb`（正文）／`.sf`（写回与删除＋口径注）。
 *  五个页签照旧：阅读／编辑／账面／引用链／改动史。
 *  写回与删除不在这里：`POST /api/assetfile` 与 `POST /api/fileop` 还没迁（台账 §4 D），
 *  两个钮按旧 ink 层那句同样式报「服务端还没有这个写接口」；改动史走 `GET /api/history`（同样未迁）。
 *  限制：`.sheet` 的样式全在逐字节件里（`shell-legacy-2.css:26-34`＋`ink.css:186-187`），这里只摆 DOM。 */
import type { AssetCardView, ProseSlice } from '@contracts';
import { renderMarkdown } from '@ui/common/markdown';
import type { UiContext } from '@ui/common/panelSlot';
import { requestApi } from '@ui/common/requestApi';

type SheetTab = 'read' | 'edit' | 'ledger' | 'ref' | 'hist';

const tabLabels: readonly (readonly [SheetTab, string])[] = [
    ['read', '阅读'],
    ['edit', '编辑'],
    ['ledger', '账面'],
    ['ref', '引用链'],
    ['hist', '改动史'],
];

/** 旧 `30-assets.js:186 ledgerOf`：账面行＝「字段名：值」里字段名在受控词里的那些行。 */
const ledgerKeys = /^(持有|消耗|数量|额度|余量|库存|点数|点数变化|用量|使用次数|价|价格|账面|进出|结存|欠额)$/;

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

export function createAssetSheet(ctx: UiContext): AssetSheet {
    const sheet = document.createElement('div');
    sheet.className = 'sheet';
    sheet.id = 'acard';
    const handle = document.createElement('div');
    handle.className = 'rz';
    handle.id = 'ac-rz';
    handle.title = '拖宽';
    const head = div('sh');
    const title = div('dt');
    title.id = 'actitle';
    const path = div('dp');
    path.id = 'acpath';
    head.append(title, path);
    const tabButtons = new Map<SheetTab, HTMLButtonElement>();
    const footTabs = new Map<SheetTab, HTMLButtonElement>();
    for (const [tab, label] of tabLabels) {
        const b = button('act', label);
        b.dataset.atab = tab;
        b.addEventListener('click', () => paintTab(tab));
        tabButtons.set(tab, b);
        head.append(b);
    }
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
    const save = button('act pri', '保存写回');
    save.id = 'aiedit';
    save.style.display = 'none';
    const del = button('act dan', '删除这张卡');
    del.id = 'adel';
    del.style.display = 'none';
    const note = document.createElement('span');
    note.style.marginLeft = 'auto';
    note.append(
        document.createTextNode('写回 '),
        Object.assign(document.createElement('code'), { textContent: 'POST /api/assetfile' }),
        document.createTextNode('·删除走 '),
        Object.assign(document.createElement('code'), { textContent: 'POST /api/fileop' }),
        document.createTextNode('（二次确认＋备份＋事件日志）')
    );
    foot.append(save, del, note);
    // 页签条在两处：`.sh`（旧基线位置·实测被顶栏盖住按不到）与 `.sf`（能按到的同一组）
    for (const [tab, label] of tabLabels) {
        const f = button('act', label);
        f.id = `ac-t-${tab}`;
        f.dataset.atab = tab;
        f.addEventListener('click', () => paintTab(tab));
        footTabs.set(tab, f);
        foot.append(f);
    }
    // 旧基线只有 `.sh` 里那枚 ✕（实测被顶栏 z 70·高 66px 盖住）·底栏补一枚能按到的收起钮
    const footClose = button('act', '收起 ✕');
    footClose.id = 'ac-close2';
    footClose.style.marginLeft = '10px';
    footClose.addEventListener('click', () => sheet.classList.remove('on'));
    foot.append(footClose);
    sheet.append(handle, head, body, foot);

    let card: AssetCardView | null = null;
    let currentTab: SheetTab = 'read';

    const notMigrated = (route: string): void => {
        ctx.notify(`服务端还没有「${route}」这个写接口 · 这一版先只读`, 'warn');
    };

    save.onclick = () => {
        notMigrated('assetfile');
    };
    let armed = false;
    del.onclick = () => {
        if (!armed) {
            armed = true;
            del.textContent = '确认删除这张卡?';
            ctx.notify('删除要二次确认：写前归档 tmp/备份/删除/·引用未闭合会拦住', 'warn');
            return;
        }
        armed = false;
        del.textContent = '删除这张卡';
        notMigrated('fileop');
    };

    function paintTab(tab: SheetTab): void {
        currentTab = tab;
        for (const [name, b] of tabButtons) {
            b.classList.toggle('on', name === tab);
        }
        for (const [name, b] of footTabs) {
            b.classList.toggle('on', name === tab);
        }
        save.style.display = tab === 'edit' ? 'inline-block' : 'none';
        del.style.display = tab === 'read' && card !== null ? 'inline-block' : 'none';
        body.replaceChildren();
        const text = card === null ? '' : card.text;
        if (tab === 'read') {
            const md = div('md');
            md.style.maxHeight = 'none';
            if (card !== null && card.carrier === 'json' && card.fields !== null) {
                md.append(
                    Object.assign(document.createElement('pre'), { textContent: JSON.stringify(card.fields, null, 2) })
                );
            } else {
                renderMarkdown(md, text);
            }
            body.append(md);
            return;
        }
        if (tab === 'edit') {
            const grid = div('editgrid');
            grid.style.height = '100%';
            const area = document.createElement('textarea');
            area.id = 'ac-text';
            area.value = text;
            const preview = div('pv md');
            preview.id = 'ac-pv';
            renderMarkdown(preview, text);
            area.addEventListener('input', () => {
                renderMarkdown(preview, area.value);
            });
            grid.append(area, preview);
            body.append(grid);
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
        if (tab === 'ref') {
            const box = div('');
            box.style.padding = 'var(--s4)';
            box.style.fontSize = 'var(--fs2)';
            box.style.color = 'var(--ink2)';
            box.style.lineHeight = '2';
            const name = (card?.path ?? '').split('/').pop()?.replace(/\.md$/, '') ?? '';
            box.append(
                document.createTextNode(`卡名：${name}`),
                document.createElement('br'),
                document.createTextNode('本章引用：读本章正文中…')
            );
            body.append(box);
            void loadRefs(name, box);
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
        box.textContent = '读不到改动史：服务端还没有「history」这个读接口 · 这一版先只读';
    }

    async function loadRefs(name: string, box: HTMLElement): Promise<void> {
        let slice: ProseSlice;
        try {
            slice = await ctx.store.loadAs('prose', { chapter: ctx.chapter.current() });
        } catch (error) {
            box.replaceChildren(
                document.createTextNode(
                    `卡名：${name}\n本章引用：读不出本章正文（${error instanceof Error ? error.message : String(error)}）`
                )
            );
            return;
        }
        const hits = slice.rows.filter((row) => row.text.includes(name)).map((row) => `¶${row.paraId}`);
        box.replaceChildren(
            document.createTextNode(`卡名：${name}`),
            document.createElement('br'),
            document.createTextNode(
                `本章引用：${hits.length > 0 ? hits.join(' ') : '（这一章正文没有直接提到这张卡）'}`
            ),
            document.createElement('br'),
            Object.assign(
                Object.assign(document.createElement('span'), {
                    textContent: '跨章引用与持有链走 P3 引用图；删除前服务端口会跑引用闭合。',
                }),
                { style: 'color:var(--ink3);font-size:var(--fs1)' }
            )
        );
    }

    function paintHead(name: string, cardPath: string): void {
        title.textContent = `资产卡 · ${name}`;
        path.textContent = cardPath;
    }

    const onKey = (event: KeyboardEvent): void => {
        if (event.key === 'Escape' && sheet.classList.contains('on')) {
            sheet.classList.remove('on');
        }
    };
    document.addEventListener('keydown', onKey);

    return {
        element: sheet,
        open(cardPath: string, name: string, tab?: SheetTab): void {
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
                    body.replaceChildren(
                        div('empty', `读不出：${error instanceof Error ? error.message : String(error)}`)
                    );
                }
            })();
        },
        close(): void {
            sheet.classList.remove('on');
        },
        destroy(): void {
            document.removeEventListener('keydown', onKey);
            sheet.remove();
        },
    };
}
