/** StoryGraph 两份数据件的渲染器（`FactDoc`／`ChapterDoc` → DOM）＝替掉资产屏那处 `<pre>` 的 JSON 原样打印。
 *  使用时机：`assets/assetsCard.ts` 点开一份 json 载体、且后端给的 `fields` 是契约形状时调这里；
 *            B 段的可视化页复用 `renderFactDoc` 渲选中节点的 facts 区。
 *  限制：类名走 `design-system/docSheet.css.ts`（旧 `.md h1..h4`／`.md .ln`／`.md table` 那一族·
 *        M5-4 已换符号）与 `design-system/pill.css`／`factEntry.css`；只在这里用 `style.*` 设颜色，
 *        值一律 `var(--x)`；一律建节点，不拼 `innerHTML`；`data-line` 是虚拟行号，**只由 `lineCursor` 产生**
 *        （同一份 doc 两条渲染路径同号）。 */
import type { ChapterDoc, FactAct, FactDoc, FactDocRowList, FactEntry, FactDocTextField } from '@contracts';
import { sectionsFor } from '@contracts';
import { appendFactGrids } from '@ui/common/docViewGrids';
import { appendAddRow, appendItemOps, colorOf, ensureDocSheet, labelOf } from '@ui/common/docViewParts';
import { el } from '@ui/runtime/dom';
import * as ds from '@ui/design-system/pill.css';
import * as fe from '@ui/design-system/factEntry.css';
import { lineNo } from '@ui/design-system/docSheet.css';

/** 渲染选项。`startLine`＝虚拟行号的起点（默认 1）；`acts`＝章节件的动作表（动作记在事实档里，章节件本体没有）；
 *  `onFactOp`／`onQuestionOp`＝每条事实／未定右侧的改与删（不传就不渲染那两枚钮：图详情、只读场景不需要写入口）。 */
export interface ViewOpts {
    startLine?: number;
    acts?: readonly FactAct[];
    /** 作者侧事实是否显示（默认显示：资产屏是给负责人看的；写正文的会话走 `includeVisibility=written` 那一路）。 */
    showAuthorOnly?: boolean;
    /** 这一条事实上的动作（`index` 是在 `doc.facts` 里的下标）。 */
    onFactOp?: (index: number, op: 'edit' | 'delete') => void;
    /** 这一条 openQuestions 上的动作（`index` 是在 `doc.openQuestions` 里的下标）。 */
    onQuestionOp?: (index: number, op: 'edit' | 'delete') => void;
    /** 三段自由文本（腔调／边界／知情）的「改」：给当前文本，调用方展开编辑面。 */
    onTextField?: (field: FactDocTextField, text: string) => void;
    /** 末尾的「加一条」（不传就不渲染）。 */
    onAdd?: (list: 'facts' | 'openQuestions') => void;
    /** 三张结构化格（关系／账面／动线）的行级动作：改与删这一行（不传就纯读）。 */
    onRowOp?: (list: FactDocRowList, index: number, op: 'edit' | 'delete') => void;
    /** 某一格「加一行」（不传就不渲染那一钮）。 */
    onAddRow?: (list: FactDocRowList) => void;
    /** 不摆文档标题那一行与其下的别名行（卡名、种类、别名、首现已由外层卡头给——抽屉里再摆一遍就是重复）。 */
    hideTitle?: boolean;
    /** 缺的节「补这一节」（不传就不渲染那一钮·只读场景只说「还没写」）。 */
    onAddSection?: (key: string) => void;
}

/** 虚拟行号游标：每吐出一块占一行，从 1 起连续编号。
 *  `data-line` 的语义只在这里定一次——渲染器不自己数行号，所以两条路径不会各算一套。 */
export interface LineCursor {
    /** 下一块的虚拟行号。 */
    peek(): number;
    /** 取走一块的行号并前进 `count` 行（默认 1）。 */
    take(count?: number): number;
}

export function createLineCursor(start = 1): LineCursor {
    let at = start;
    return {
        peek: () => at,
        take: (count = 1) => {
            const line = at;
            at += count;
            return line;
        },
    };
}

/** 标题行：`名字`＋类型徽标＋首现章。 */
/** 实体种类的中文标（界面上不出现受控词原文·负责人 2026-11-26 定：不给用户看实现相关内容、不出现英文）。 */
const factTypeLabels: Record<string, string> = {
    character: '角色',
    race: '种族',
    faction: '组织',
    location: '场景',
    item: '道具',
    mechanism: '机制',
    ruleset: '规则层',
};

function appendTitle(host: HTMLElement, cursor: LineCursor, doc: FactDoc | ChapterDoc): void {
    const isFact = 'type' in doc;
    const title = isFact ? el('h2') : el('h2');
    title.dataset.line = String(cursor.take());
    title.append(document.createTextNode(isFact ? doc.name : doc.title === '' ? doc.chapter : doc.title));
    if (isFact) {
        title.append(el('span', { class: ds.pill, text: factTypeLabels[doc.type] ?? doc.type }));
        if (doc.firstChapter !== '') {
            title.append(el('span', { class: ds.pill, text: `首现 ${doc.firstChapter}` }));
        }
    } else {
        if (!doc.title.startsWith(doc.chapter)) {
            title.append(el('span', { class: ds.pill, text: doc.chapter }));
        }
        title.append(el('span', { class: ds.pill, text: doc.lifecycle === 'canonical' ? '定稿' : '草稿' }));
    }
    host.append(title);
}

/** 小节标题（`h3`＋计数）：`.md h3` 那一档字号。 */
function appendSectionTitle(host: HTMLElement, cursor: LineCursor, text: string, count?: number): void {
    const head = el('h3');
    head.dataset.line = String(cursor.take());
    head.append(document.createTextNode(text));
    if (count !== undefined) {
        head.append(el('span', { class: ds.pill, text: `${count} 条` }));
    }
    host.append(head);
}

/** 一条事实：key 左、可见档徽标右，`value` 在下一行；颜色按可见档上左边框。
 *  布局类名走 `.fentry`（样式在 `graph.css`·资产卡与世界观测屏同一套）；这里只用内联写颜色。 */
function appendFactEntry(
    host: HTMLElement,
    cursor: LineCursor,
    entry: FactEntry,
    index: number,
    onOp?: (index: number, op: 'edit' | 'delete') => void
): void {
    const box = el('div', { class: fe.entry });
    box.dataset.line = String(cursor.take());
    box.dataset.visibility = entry.visibility;
    const color = colorOf(entry.visibility);
    if (color !== '') {
        box.style.borderLeftColor = color;
    }
    const head = el('div', { class: fe.head });
    const key = el('b', { class: fe.key, text: entry.key });
    head.append(key);
    const badge = el('span', { class: `${ds.pill} ${fe.tag}`, text: labelOf(entry.visibility) });
    if (color !== '') {
        badge.style.color = color;
        badge.style.borderColor = color;
    }
    head.append(badge);
    if (onOp !== undefined) {
        appendItemOps(head, index, onOp);
    }
    box.append(head);
    box.append(el('div', { class: fe.value, text: entry.value }));
    if (entry.note !== '') {
        box.append(el('div', { class: fe.cite, text: `注：${entry.note}` }));
    }
    if (entry.cites.length > 0) {
        box.append(
            el('div', {
                class: fe.cite,
                text: entry.cites
                    .map((one) => [one.chapter, one.line, one.beat].filter((part) => part !== '').join(' '))
                    .join(' · '),
            })
        );
    }
    host.append(box);
}

/** 一段事实档的自由文本（`voice`／`limits`／`knowledge`）。 */
function appendProse(host: HTMLElement, cursor: LineCursor, text: string): void {
    const para = el('p', { text: text });
    para.dataset.line = String(cursor.take());
    host.append(para);
}

/** 事实档：标题＋别名＋facts（按可见档着色）＋未定＋腔调／边界／知情＋出场与动作摘要。 */
export function renderFactDoc(host: HTMLElement, doc: FactDoc, opts?: ViewOpts): void {
    ensureDocSheet(host);
    const cursor = createLineCursor(opts?.startLine ?? 1);
    if (opts?.hideTitle !== true) {
        appendTitle(host, cursor, doc);
    }
    if (opts?.hideTitle !== true && doc.aliases.length > 0) {
        const aliases = el('p');
        aliases.dataset.line = String(cursor.take());
        aliases.style.fontSize = 'var(--fs2)';
        aliases.style.color = 'var(--ink3)';
        aliases.textContent = `别名：${doc.aliases.join(' / ')}`;
        host.append(aliases);
    }

    /* 按这一类的词条摆：先摆该类的节（缺的显「还没写」＋「补这一节」），再把不属于这一类的条目归到「其余条目」。
     *  切过类型的卡会留下上一类的节（不删·不丢内容）——分开放才看得出哪些是这一类的。
     *  可见档过滤会改下标：每条留着自己 `doc.facts` 里的原下标（写回口认的是原下标）。 */
    const tagged = doc.facts
        .map((entry, index) => ({ entry, index }))
        .filter(({ entry }) => (opts?.showAuthorOnly ?? true) || entry.visibility !== 'author-only');
    const byKey = new Map<string, { entry: FactEntry; index: number }[]>();
    for (const one of tagged) {
        const list = byKey.get(one.entry.key) ?? [];
        list.push(one);
        byKey.set(one.entry.key, list);
    }
    const plan = sectionsFor(doc.type);
    const wanted = plan.sections.map((spec) => spec.key);
    const inPlan = new Set(wanted);
    const mine = tagged.filter(({ entry }) => inPlan.has(entry.key));
    appendSectionTitle(host, cursor, '事实', mine.length);
    for (const spec of plan.sections) {
        const found = byKey.get(spec.key) ?? [];
        if (found.length === 0) {
            const row = el('div', { class: fe.entry });
            row.dataset.line = String(cursor.take());
            row.dataset.visibility = 'undecided';
            row.style.borderLeftColor = 'var(--ink3)';
            const head = el('div', { class: fe.head });
            head.append(el('b', { class: fe.key, text: spec.key }));
            if (opts?.onAddSection !== undefined) {
                appendItemOps(head, 0, () => opts.onAddSection!(spec.key), false);
            }
            row.append(head);
            row.append(el('div', { class: fe.value, text: `（还没写）${spec.hint}` }));
            host.append(row);
            continue;
        }
        for (const one of found) {
            appendFactEntry(host, cursor, one.entry, one.index, opts?.onFactOp);
        }
    }
    const others = tagged.filter(({ entry }) => !inPlan.has(entry.key));
    if (others.length > 0) {
        appendSectionTitle(host, cursor, '其余条目（不属于这一类）', others.length);
        for (const one of others) {
            appendFactEntry(host, cursor, one.entry, one.index, opts?.onFactOp);
        }
    }
    if (opts?.onAdd !== undefined && doc.type !== 'ruleset') {
        appendAddRow(host, '加一条事实', () => opts.onAdd!('facts'));
    }

    if (doc.openQuestions.length > 0 && doc.type !== 'ruleset') {
        appendSectionTitle(host, cursor, '未定', doc.openQuestions.length);
        doc.openQuestions.forEach((line, index) => {
            const para = el('p');
            para.dataset.line = String(cursor.take());
            para.style.fontStyle = 'italic';
            para.style.color = 'var(--ink3)';
            para.style.display = 'flex';
            para.style.alignItems = 'baseline';
            para.style.gap = 'var(--s2)';
            const text = el('span', { text: `？ ${line}` });
            text.style.flex = '1';
            para.append(text);
            if (opts?.onQuestionOp !== undefined) {
                appendItemOps(para, index, opts.onQuestionOp);
            }
            host.append(para);
        });
    }
    if (opts?.onAdd !== undefined && doc.type !== 'ruleset') {
        appendAddRow(host, '加一条未定', () => opts.onAdd!('openQuestions'));
    }

    /* 三段自由文本（腔调／边界／知情）：可整段改。空段也上屏——不然新填的那一段没地方点。
     * 仅在调用方给了写入口（`onTextField`）时才把空段也列出来，只读场景保持原来的「空就不显」。 */
    /* 三段自由文本（腔调／边界／知情）是**实体卡**的字段：规则层（`ruleset`＝世界观）不该有它，
     * 否则世界观屏会出现三个空框（负责人 2026-11-25）。`limits`／`knowledge` 同理。 */
    const blocks: readonly (readonly [string, FactDocTextField, string])[] =
        doc.type === 'ruleset'
            ? []
            : [
                  ['语言腔调', 'voice', doc.voice],
                  ['边界', 'limits', doc.limits],
                  ['知情', 'knowledge', doc.knowledge],
              ];
    for (const [label, field, text] of blocks) {
        if (text === '' && opts?.onTextField === undefined) {
            continue;
        }
        const head = el('h3');
        head.dataset.line = String(cursor.take());
        head.style.display = 'flex';
        head.style.alignItems = 'baseline';
        head.style.gap = 'var(--s2)';
        head.append(document.createTextNode(label));
        if (opts?.onTextField !== undefined) {
            appendItemOps(head, 0, () => opts.onTextField!(field, text), false);
        }
        host.append(head);
        if (text === '') {
            const empty = el('p', { text: '（还没写）' });
            empty.dataset.line = String(cursor.take());
            empty.style.color = 'var(--ink3)';
            host.append(empty);
        } else {
            appendProse(host, cursor, text);
        }
    }

    /* 溯源与覆盖节是**转换期的审计读数**（原 md 路径、这一份覆盖了哪几节），不是内容：
     * 世界观屏上不该出现（负责人 2026-11-25）。台账用不到就靠档里那个字段，不在屏上列。 */

    /* 三张结构化格（关系／账面／动线）：列定义与渲染在 `docViewGrids.ts`（这一件顶在行数软上限上）；
     *  给了写入口就带「改／删」与「加一行」（图详情与世界观屏不给＝只读）。 */
    appendFactGrids(host, cursor, doc, {
        ...(opts?.onRowOp === undefined ? {} : { onRowOp: opts.onRowOp }),
        ...(opts?.onAddRow === undefined ? {} : { onAddRow: opts.onAddRow }),
    });

    if (doc.appears.length > 0 || doc.acts.length > 0) {
        appendSectionTitle(host, cursor, '图谱摘要');
        const list = el('ul');
        for (const appear of doc.appears) {
            const item = el('li', { text: `出场 · ${appear.chapter}（${appear.how}）` });
            item.dataset.line = String(cursor.take());
            list.append(item);
        }
        for (const act of doc.acts) {
            const item = el('li', { text: `动作 · ${act.from} → ${act.to}：${act.what}（${act.mode}）` });
            item.dataset.line = String(cursor.take());
            list.append(item);
        }
        host.append(list);
    }
}

/** 动作表的线型 → 颜色（solid 固证／dashed 推测／accent 强调）。 */
function actModeColor(mode: string): string {
    return mode === 'accent' ? 'var(--seal)' : mode === 'dashed' ? 'var(--ink3)' : 'var(--ink2)';
}

/** 章节件：正文段（带 `pid`）＋出场者＋动作表。 */
export function renderChapterDoc(host: HTMLElement, doc: ChapterDoc, opts?: ViewOpts): void {
    ensureDocSheet(host);
    const cursor = createLineCursor(opts?.startLine ?? 1);
    appendTitle(host, cursor, doc);

    if (doc.paras.length > 0) {
        appendSectionTitle(host, cursor, '正文', doc.paras.length);
        for (const para of doc.paras) {
            const node = el('p');
            node.dataset.line = String(cursor.take());
            node.dataset.pid = para.pid;
            /* 段 id 右对齐（试点页 `.pid{float:right}` 同形）：复用档面段号的小字等宽排版（旧 `.md .ln`·
               现为 `docSheet.css.ts` 的 `lineNo`），不另立一条样式。 */
            const pid = el('span', { class: lineNo, text: para.pid });
            pid.style.cssFloat = 'right';
            node.append(pid);
            node.append(document.createTextNode(para.t));
            host.append(node);
        }
    }

    if (doc.cast.length > 0) {
        appendSectionTitle(host, cursor, '出场', doc.cast.length);
        const list = el('ul');
        for (const one of doc.cast) {
            const item = el('li');
            item.dataset.line = String(cursor.take());
            const scenes = one.presentScenes.length === 0 ? '' : ` · 场景 ${one.presentScenes.join('/')}`;
            item.textContent = `${one.name} · ${one.kind}${one.role === '' ? '' : ` · ${one.role}`}${scenes}`;
            list.append(item);
        }
        host.append(list);
    }

    const acts = opts?.acts ?? [];
    if (acts.length > 0) {
        appendSectionTitle(host, cursor, '动作', acts.length);
        const table = document.createElement('table');
        table.dataset.line = String(cursor.take());
        const thead = document.createElement('thead');
        const headRow = document.createElement('tr');
        for (const name of ['从', '到', '事', '线型']) {
            headRow.append(el('th', { text: name }));
        }
        thead.append(headRow);
        table.append(thead);
        const tbody = document.createElement('tbody');
        for (const act of acts) {
            const row = document.createElement('tr');
            row.dataset.line = String(cursor.take());
            row.append(el('td', { text: act.from }), el('td', { text: act.to }), el('td', { text: act.what }));
            const mode = el('td', { text: act.mode });
            mode.style.color = actModeColor(act.mode);
            mode.style.fontFamily = 'var(--mono)';
            mode.style.fontSize = 'var(--fs1)';
            row.append(mode);
            tbody.append(row);
        }
        table.append(tbody);
        host.append(table);
    }

    if (doc.scenes.length > 0) {
        appendSectionTitle(host, cursor, '场景', doc.scenes.length);
        const list = el('ul');
        for (const scene of doc.scenes) {
            const item = el('li');
            item.dataset.line = String(cursor.take());
            const beats = scene.beats.length === 0 ? '' : ` · ${scene.beats.map((beat) => beat.id).join(' ')}`;
            item.textContent = `${scene.id} ${scene.name === '' ? scene.label : scene.name}${scene.time === '' ? '' : `（${scene.time}）`}${beats}`;
            list.append(item);
        }
        host.append(list);
    }
}
