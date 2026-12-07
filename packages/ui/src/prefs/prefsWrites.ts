/** 偏好屏（`#prefsheet` 抽屉与卡片墙）的读写辅助＝新增流程与件里原物的解析（从 `prefsPanel.ts`／`prefsSheet.ts` 拆出来：那两件顶在 400 行软上限上）。
 *  新增口径（负责人 2026-11-28 定：偏好屏要有「新增」的入口与流程）：
 *  - **先重取再写**：每一笔新增都现取 `GET /api/prefs` 的件里原物（`raw`）与现值指纹（`rev`），在原件上追加——
 *    不拿页面上那份旧副本，免得把别人刚加的那一节／那一条盖掉（409 只留给真并发）。
 *  - **只动件里原物形**（§8 第 12 条·不套契约默认值）：新节＝`{title, blocks: []}`；
 *    新条目＝这一节有列表块就并进它的 `items`，没有就在末尾加一块 `{t:'text', text}`。
 *  - 锁与其余写回口同一套（判 2）：带 `rev`，不符且无 `force`＝409 走共用冲突条（`conflictBar`）；写成由端口落 `事件/写回.jsonl` 留痕。
 *  限制：节名查重在界面这一侧先拦一句（同名的两节会让「点开这一节」找不着北）；表格块的行不在这里加（形状太多变·走编辑页签）。 */
import type { PrefBlockView, PrefSection, PrefSectionView } from '@contracts';
import { normalizePrefsFile } from '@contracts';
import { el } from '@ui/runtime/dom';
import { writeVia } from '@ui/common/writeButton';
import { startInlineEdit } from '@ui/common/inlineEdit';
import type { UiContext } from '@ui/common/panelSlot';
import * as view from '@ui/prefs/prefsView.css';
import { requestApi } from '@ui/common/requestApi';

/** 一个字段值只取标量可读部分（对象不拼 `[object Object]`）。 */
export function scalarText(value: unknown): string {
    if (value === null || value === undefined) {
        return '';
    }
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        return String(value);
    }
    return '';
}

export function asTextArray(value: unknown): string[] {
    return Array.isArray(value) ? value.map((cell: unknown) => scalarText(cell)) : [];
}

/** 编辑框里的 JSON 只用来预览：一块两种写法都认（切片的 `kind`·件里的 `t`），认不出的按 `other` 原样呈。 */
export function toBlock(raw: unknown): PrefBlockView {
    if (raw === null || typeof raw !== 'object') {
        return { kind: 'other', text: scalarText(raw), head: [], rows: [], items: [], h: '' };
    }
    const fields = raw as Record<string, unknown>;
    const tag =
        typeof fields['kind'] === 'string' ? fields['kind'] : typeof fields['t'] === 'string' ? fields['t'] : '';
    const kind: PrefBlockView['kind'] =
        tag === 'table' ? 'table' : tag === 'list' ? 'list' : tag === 'text' ? 'text' : 'other';
    const rows = Array.isArray(fields['rows']) ? fields['rows'].map((row: unknown) => asTextArray(row)) : [];
    const items = Array.isArray(fields['items']) ? asTextArray(fields['items']) : [];
    return { kind, text: scalarText(fields['text']), head: asTextArray(fields['head']), rows, items, h: '' };
}

/** 编辑框里的一份 JSON → 节表（缺 `sections` 就报错·旧 `prefsTab('edit')` 同一句）。
 *  简写形的节（`{topic, preference}`）先按契约那一把尺折成规范形（`normalizePrefsFile`）·预览与写回看到的才与卡片墙一致。 */
export function toSections(raw: unknown): PrefSectionView[] {
    if (raw === null || typeof raw !== 'object') {
        throw new Error('缺 sections 数组');
    }
    const fields = normalizePrefsFile(raw) as Record<string, unknown>;
    if (!Array.isArray(fields['sections'])) {
        throw new Error('缺 sections 数组');
    }
    const out: PrefSectionView[] = [];
    for (const item of fields['sections'] as unknown[]) {
        if (item === null || typeof item !== 'object') {
            out.push({ title: '', blocks: [] });
            continue;
        }
        const entry = item as Record<string, unknown>;
        const blocks = Array.isArray(entry['blocks']) ? entry['blocks'].map(toBlock) : [];
        out.push({ title: scalarText(entry['title']), blocks });
    }
    return out;
}

/** 件里原物的节表（读不出＝null·调用侧显性报·不静默）。简写形的节先折成规范形（与读侧同一处口径）·
 *  否则「在这一节加一条」按节名找时会在简写形那一节上找不着。 */
function sectionsOf(raw: string): unknown[] | null {
    let parsed: unknown;
    try {
        parsed = JSON.parse(raw);
    } catch {
        return null;
    }
    const sections = (normalizePrefsFile(parsed) as { sections?: unknown } | null)?.sections;
    return Array.isArray(sections) ? sections : null;
}

/** 一节的标题（取不到＝空串）。 */
function titleOf(section: unknown): string {
    if (section === null || typeof section !== 'object') {
        return '';
    }
    return scalarText((section as { title?: unknown }).title);
}

/** 现取一份偏好档（件里原物的节表＋这份件的现值指纹）。 */
async function freshPrefs(): Promise<{ sections: unknown[]; rev: string } | null> {
    const next = await requestApi('GET /api/prefs', {});
    const sections = sectionsOf(next.raw);
    return sections === null ? null : { sections, rev: next.rev };
}

export interface PrefsWriteDeps {
    ctx: UiContext;
    /** 写成之后（屏与抽屉都要重取重画）。 */
    onAdded: () => void;
    /** 报错落点（抽屉底栏或屏面）。 */
    anchor: () => HTMLElement;
}

/** 加一节偏好（节名查重先拦·写成回真）。 */
export async function addPrefsSection(
    deps: PrefsWriteDeps,
    title: string,
    sectionText: string = '',
    force: boolean = false
): Promise<boolean> {
    const current = await freshPrefs();
    if (current === null) {
        deps.ctx.notify('这份偏好档读不出节表，先修件再加', 'error');
        return false;
    }
    if (current.sections.some((one) => titleOf(one) === title)) {
        deps.ctx.notify(`已经有这一节了（${title}）——要补条目就点开这一节再加`, 'warn');
        return false;
    }
    const blocks = sectionText === '' ? [] : [{ t: 'text', text: sectionText }];
    const out = await writeVia(
        deps.ctx,
        'prefs',
        () =>
            requestApi('POST /api/prefs', {
                sections: [...current.sections, { title, blocks }] as PrefSection[],
                blockRevs: [],
                rev: current.rev,
                ...(force ? { force: true } : {}),
            }),
        {
            notify: (message, level) => deps.ctx.notify(message, level),
            forceRetry: () => void addPrefsSection(deps, title, sectionText, true),
            reload: () => deps.onAdded(),
            anchor: deps.anchor,
        }
    );
    if (out === null) {
        return false;
    }
    deps.ctx.notify(
        `已加一节「${title}」（${out.file}${out.backupRel === '' ? '' : `·改前已备份 ${out.backupRel.split('/').pop() ?? out.backupRel}`}）`
    );
    deps.onAdded();
    return true;
}

/** 在这一节加一条：有列表块就并进那一块的条目，没有就在末尾加一块文字（写成回真）。 */
export async function addPrefsItem(
    deps: PrefsWriteDeps,
    sectionTitle: string,
    text: string,
    force: boolean = false
): Promise<boolean> {
    const current = await freshPrefs();
    if (current === null) {
        deps.ctx.notify('这份偏好档读不出节表，先修件再加', 'error');
        return false;
    }
    const at = current.sections.findIndex((one) => titleOf(one) === sectionTitle);
    if (at === -1) {
        deps.ctx.notify('这一节在这份件里找不着（可能刚被别处改过）——先刷新再看', 'warn');
        return false;
    }
    const section = current.sections[at] as { blocks?: unknown };
    const rawBlocks: unknown[] = Array.isArray(section.blocks) ? section.blocks : [];
    const blocks = [...rawBlocks];
    const listAt = blocks.findIndex((one) => {
        if (one === null || typeof one !== 'object') {
            return false;
        }
        const block = one as { t?: unknown; items?: unknown };
        return block.t === 'list' && Array.isArray(block.items);
    });
    if (listAt === -1) {
        blocks.push({ t: 'text', text });
    } else {
        const list = blocks[listAt] as { items: unknown[] };
        blocks[listAt] = { ...list, items: [...list.items, text] };
    }
    const nextSections = current.sections.map((one, index) => {
        if (index !== at) {
            return one;
        }
        const base: Record<string, unknown> =
            one !== null && typeof one === 'object' ? (one as Record<string, unknown>) : {};
        return { ...base, blocks };
    });
    const out = await writeVia(
        deps.ctx,
        'prefs',
        () =>
            requestApi('POST /api/prefs', {
                sections: nextSections as PrefSection[],
                blockRevs: [],
                rev: current.rev,
                ...(force ? { force: true } : {}),
            }),
        {
            notify: (message, level) => deps.ctx.notify(message, level),
            forceRetry: () => void addPrefsItem(deps, sectionTitle, text, true),
            reload: () => deps.onAdded(),
            anchor: deps.anchor,
        }
    );
    if (out === null) {
        return false;
    }
    deps.ctx.notify(
        `已在「${sectionTitle}」加了一条${out.backupRel === '' ? '' : `·改前已备份 ${out.backupRel.split('/').pop() ?? out.backupRel}`}`
    );
    deps.onAdded();
    return true;
}

/** 抽屉里那一节末尾的「＋ 在这一节加一条」＝就地开一个多行框（`.inl`·样式在逐字节件里）·写成后走上面的追加。 */
export function wirePrefsAddRow(box: HTMLElement, deps: PrefsWriteDeps, sectionTitle: string): void {
    const bar = el('div', { class: view.cardFoot });
    bar.style.marginTop = 'var(--s3)';
    const btn = document.createElement('button');
    btn.className = 'act';
    btn.type = 'button';
    btn.id = 'ps-additem';
    btn.textContent = '＋ 在这一节加一条';
    btn.title = '在这一节末尾加一条（先点这枚·就地写·Ctrl+Enter 保存·Esc 取消）';
    const row = el('div', { class: view.itemLine });
    bar.append(btn, row);
    box.append(bar);
    btn.addEventListener('click', () => {
        startInlineEdit({
            original: row,
            value: '',
            multiline: true,
            button: btn,
            title: '写一条偏好（Ctrl+Enter 保存·Esc 取消）',
            onCommit: (value) => {
                const text = value.trim();
                if (text === '') {
                    deps.ctx.notify('这一条没写字·不加', 'warn');
                    return;
                }
                void addPrefsItem(deps, sectionTitle, text);
            },
        });
    });
}
