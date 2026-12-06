/** `/` 技能选择器（§4 M-b 的左半边）：输入框里敲「行首或空格后的 `/词`」弹面板，可选两类条目——
 *  页面快捷指令（旧 `CMD_KINDS` 七条）与技能（`GET /api/skills` 那八条·清单由服务端出·前端不硬编码）。
 *  使用时机：右栏会话框 `#ar-in` 的 `input` 与 `keydown` 都先过这一件（`sync()`／`onKey()`）——
 *            它和 `atPicker.ts` 抢同一个输入框，两套面板同时只开一个（`open()` 前先问对方关没关）。
 *  口径照旧平台 `tools/web/99b-layer.js:3632-3780`：`matchSkill`＝(name＋简名＋描述) 小写单向包含；
 *            快捷指令另走一套「词与查询互为包含」（`ACT_WORDS`）——所以 `/建正文` 能挑到「写一段正文」那条。
 *  `slashHeld`＝「/词」后面已经接了正文时面板不退、查询仍取那段词：没有这一条，`/建正文 把这一拍落成正文`
 *  一敲空格面板就关，看上去就是「/ 认不出快捷指令」。
 *  限制：选中快捷指令只把标签词写回输入框（`book`／`chapter` 这类要接建书写回口与命名对话框，
 *        本件不接假动作）；选中技能＝写进输入框上方那枚 skill 芯片，由 `submit()` 拼进发出去的话里。 */
import { el } from '@ui/runtime/dom';
import { requestApi } from '@ui/common/requestApi';
import { actWords, cardLab, cmdDesc, cmdKinds } from '@ui/shell/skillCards';
import { group } from '@ui/shell/atTree';
import {
    itemName,
    itemAlias,
    itemDesc,
    pickerBox,
    pickerFoot,
    pickerHead,
    pickerItem,
    pickerList,
    pickerNone,
} from '@ui/shell/railPicker.css';

/** 面板里的一条：技能（`id` 非空）或页面快捷指令（`cmd` 非空）。 */
interface SkillItem {
    /** 面板第一行那串（技能＝目录名／快捷指令＝标签词）。 */
    name: string;
    /** 简名或「快捷指令」。 */
    alias: string;
    /** 第二行那段说明（技能＝`description` 原文，快捷指令＝`CMD_DESC`）。 */
    desc: string;
    /** 技能目录 id（快捷指令＝空串）。 */
    id: string;
    /** 快捷指令种类（技能＝空串）。 */
    cmd: string;
}

export interface SkillPickerDeps {
    /** 面板挂哪儿＝`.ar-inwrap`（`.ar-sk` 是 `position:absolute;bottom:100%`，靠这一格定位）。 */
    host: HTMLElement;
    /** 要盯的那个输入框（`#ar-in`）。 */
    input: HTMLTextAreaElement;
    /** 已经开着 `@` 面板时不许抢（两套同时只开一个）。 */
    atOpen(): boolean;
    /** 这一下要开面板：叫 `@` 面板让位。 */
    closeAt(): void;
    /** 面板开／关（`.ar-chat` 的空态引导让位用）。 */
    onDim(open: boolean): void;
    /** 选中一条技能之后（输入框上方那枚芯片要重画）。 */
    onRef(changed: boolean): void;
}

export interface SkillPicker {
    /** 面板开着＝这一下的 ↑↓／↵／Tab／Esc 归面板。 */
    open(): boolean;
    /** 输入框任何改动之后调：决定弹不弹、查询词是什么、列表重排。 */
    sync(): void;
    /** 输入框 `keydown`：面板吃着这一下就回 true（调用侧不再往下走＝裸 ↵ 不发送）。 */
    onKey(event: KeyboardEvent): boolean;
    /** 已引用的技能（没有＝null）：`submit` 拼话头用。 */
    ref(): { id: string; name: string; alias: string } | null;
    /** 发出去之后清掉引用。 */
    clearRef(): void;
    /** 技能加载失败的原因（空串＝没有失败）：屏那头要在状态条里说出来。 */
    lastError(): string;
    destroy(): void;
}

/** 面板里总共几条（底部「匹配 x / y」的分母）：七条快捷指令＋技能条数（技能取回前按八条算）。 */
const cmdTotal = cmdKinds.length;

/** 技能条的读数顺序：`matchSkill` 查的就是这三样的拼接。 */ function skillText(row: {
    name: string;
    description: string;
    id: string;
}): string {
    return `${row.id} ${row.name} ${row.description}`.toLowerCase();
}

/** 一句正文里的一段「/词」：`start`＝`/` 在框里的下标、`q`＝那段词。 */
interface SlashHit {
    start: number;
    q: string;
    held: boolean;
}

export function createSkillPicker(deps: SkillPickerDeps): SkillPicker {
    const { host, input } = deps;
    const box = el('div', { class: `${pickerBox} off` });
    box.id = 'ar-sk';
    box.setAttribute('role', 'listbox');
    box.setAttribute('aria-label', '引用 skill');
    const head = el('div', { class: pickerHead });
    head.append(el('span', { text: '引用 skill' }));
    const headNote = el('em', { text: '.agents/skills' });
    head.append(headNote);
    const list = el('div', { class: pickerList });
    list.id = 'ar-sk-l';
    const foot = el('div', { class: pickerFoot });
    foot.id = 'ar-sk-f';
    foot.textContent = '↑↓ 选择 · ↵ 引用 · Esc 关闭';
    box.append(head, list, foot);
    host.append(box);

    let rows: readonly { id: string; name: string; description: string }[] = [];
    let loadError = '';
    let ready: Promise<void> | null = null;
    let isOpen = false;
    let query = '';
    let sel = 0;
    let hit: SlashHit | null = null;
    let items: SkillItem[] = [];
    let referred: { id: string; name: string; alias: string } | null = null;
    let destroyed = false;

    /** 取技能清单（只取一次·失败也不抛：面板照旧列快捷指令，原因留在 `lastError()`）。 */
    function ensure(): Promise<void> {
        ready ??= requestApi('GET /api/skills')
            .then((slice) => {
                rows = slice.rows;
                loadError = '';
            })
            .catch((error: unknown) => {
                rows = [];
                loadError = `技能清单没取到（GET /api/skills：${error instanceof Error ? error.message : String(error)}）·面板只列页面快捷指令`;
            })
            .then(() => {
                if (destroyed) {
                    return;
                }
                if (isOpen) {
                    rebuild();
                }
            });
        return ready;
    }

    /** 光标前是不是「行首或空白/括号/引号后的 `/词`」：句中的 `a/b`、`http://` 不会误弹（旧正则照抄）。 */
    function slashAt(): SlashHit | null {
        const value = input.value;
        const pos = input.selectionStart ?? value.length;
        const found = /(^|[\s（(【「])\/([^\s/]*)$/.exec(value.slice(0, pos));
        if (found === null) {
            return null;
        }
        return { start: found.index + group(found, 1).length, q: group(found, 2), held: false };
    }

    /** 「/词」后面已经接了正文：面板不退，查询仍取那段词（旧 `slashHeld` 同口径）。 */
    function slashHeld(): SlashHit | null {
        const value = input.value;
        const pos = input.selectionStart ?? value.length;
        const found = /(^|[\s（(【「])\/([^\s/]*)/.exec(value.slice(0, pos));
        if (found === null) {
            return null;
        }
        const end = found.index + group(found, 1).length + 1 + group(found, 2).length;
        if (end >= pos) {
            return null;
        }
        return { start: found.index + group(found, 1).length, q: group(found, 2), held: true };
    }

    /** 技能匹配＝(目录名＋name＋描述) 小写里有没有查询词（单向包含·旧 `matchSkill`）。 */
    function matchSkill(row: { id: string; name: string; description: string }, q: string): boolean {
        if (q === '') {
            return true;
        }
        return skillText(row).includes(q.toLowerCase());
    }

    /** 快捷指令匹配＝词与查询互为包含（旧 `cmdMatch`）：`/建正文` 命中「写一段正文」那条。 */
    function cmdMatch(kind: string, q: string): boolean {
        if (q === '') {
            return true;
        }
        const words = actWords[kind] ?? [];
        return words.some((word) => word.includes(q) || q.includes(word));
    }

    function cmdItems(q: string): SkillItem[] {
        return cmdKinds
            .filter((kind) => cmdMatch(kind, q))
            .map((kind) => ({
                name: cardLab[kind] ?? kind,
                alias: '快捷指令',
                desc: cmdDesc[kind] ?? '',
                id: '',
                cmd: kind,
            }));
    }

    function rebuild(): void {
        items = cmdItems(query).concat(
            rows
                .filter((row) => matchSkill(row, query))
                .map((row) => ({
                    name: row.id,
                    alias: row.name,
                    desc: row.description,
                    id: row.id,
                    cmd: '',
                }))
        );
        sel = Math.min(sel, Math.max(0, items.length - 1));
        paint();
    }

    function paint(): void {
        box.classList.toggle('off', !isOpen);
        headNote.textContent = loadError === '' ? '.agents/skills' : '只列页面快捷指令';
        headNote.title = loadError;
        list.replaceChildren();
        if (items.length === 0) {
            const none = el('div', { class: pickerNone });
            none.textContent = `没有匹配的快捷指令或 skill${query === '' ? '' : `「${query}」`}——回车就把它原样发出去`;
            list.append(none);
            foot.innerHTML = '<span>↵ 原样发出 · Esc 关闭</span>';
            return;
        }
        items.forEach((item, index) => {
            const row = document.createElement('button');
            row.type = 'button';
            row.className = index === sel ? `${pickerItem} on` : pickerItem;
            row.setAttribute('role', 'option');
            row.setAttribute('aria-selected', index === sel ? 'true' : 'false');
            row.title = `${item.name} · ${item.alias}`;
            row.addEventListener('mousedown', (event) => {
                // mousedown 抢在 blur 之前：点选不该丢掉输入框里已经写好的字。
                event.preventDefault();
                take(items[index]);
            });
            row.append(el('span', { class: itemName, text: item.name }));
            row.append(el('span', { class: itemAlias, text: item.alias }));
            row.append(el('span', { class: itemDesc, text: item.desc }));
            list.append(row);
        });
        const total = cmdTotal + (rows.length === 0 ? 8 : rows.length);
        foot.innerHTML = `<span>↑↓ 移动 · ↵／Tab 选中 · Esc 关闭</span><b>${query === '' ? `共 ${total} 项` : `匹配 ${items.length} / ${total}`}</b>`;
        // 查询要补前导点：vanilla-extract 的符号不带点·不补就永远命中 0（面板不会滚到选中那条）。
        const on = list.querySelector(`.${pickerItem}.on`);
        if (on !== null && 'scrollIntoView' in on) {
            (on as HTMLElement).scrollIntoView({ block: 'nearest' });
        }
        fit();
    }

    /** 面板向上弹，可用高度＝输入框顶到视口顶；不够就把列表压矮（窗口矮／缩放时别顶出视口）。 */
    function fit(): void {
        if (!isOpen) {
            return;
        }
        const room = input.getBoundingClientRect().top - 14;
        const chrome = box.offsetHeight - list.offsetHeight;
        const height = Math.max(92, Math.min(244, Math.round(room - chrome)));
        const now = Number.parseFloat(list.style.maxHeight) || 0;
        if (Math.abs(now - height) > 1) {
            list.style.maxHeight = `${height}px`;
        }
    }

    function show(): void {
        if (isOpen) {
            return;
        }
        isOpen = true;
        sel = 0;
        deps.onDim(true);
    }

    function open(hitNow: SlashHit): void {
        deps.closeAt();
        show();
        const changed = hitNow.q !== query;
        query = hitNow.q;
        hit = hitNow;
        if (changed) {
            sel = 0;
        }
        void ensure();
        rebuild();
    }

    function close(): void {
        if (!isOpen) {
            return;
        }
        isOpen = false;
        query = '';
        hit = null;
        items = [];
        sel = 0;
        box.classList.add('off');
        list.replaceChildren();
        deps.onDim(false);
    }

    /** 选中一条：快捷指令把词写回记号处（后面写的话留着），技能抹掉记号并挂成芯片。 */
    function take(item: SkillItem | undefined): void {
        if (item === undefined) {
            close();
            return;
        }
        const value = input.value;
        const pos = input.selectionStart ?? value.length;
        const start = hit?.start ?? pos;
        const markEnd = start + 1 + (hit?.q ?? '').length;
        if (item.cmd !== '') {
            const next = `${value.slice(0, start)}${item.name} ${value.slice(Math.max(markEnd, start)).replace(/^ /, '')}`;
            input.value = next;
            const caret = start + item.name.length + 1;
            input.setSelectionRange(caret, caret);
            close();
            input.focus();
            return;
        }
        input.value = value.slice(0, start) + value.slice(markEnd);
        input.setSelectionRange(start, start);
        referred = { id: item.id, name: item.name, alias: item.alias };
        close();
        deps.onRef(true);
        input.focus();
    }

    function move(step: number): void {
        if (items.length === 0) {
            return;
        }
        sel = (sel + step + items.length) % items.length;
        paint();
    }

    return {
        open(): boolean {
            return isOpen;
        },
        sync(): void {
            const direct = slashAt();
            if (direct !== null) {
                // 两套面板同时只开一个：`@` 开着时先把它关掉再开 `/`（反过来那一半在 `atPicker.sync()`）。
                if (deps.atOpen()) {
                    deps.closeAt();
                }
                open(direct);
                return;
            }
            if (deps.atOpen()) {
                close();
                return;
            }
            const held = isOpen ? slashHeld() : null;
            if (held === null) {
                close();
                return;
            }
            open(held);
        },
        onKey(event: KeyboardEvent): boolean {
            if (!isOpen) {
                return false;
            }
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                move(event.key === 'ArrowDown' ? 1 : -1);
                return true;
            }
            if (event.key === 'Enter' || event.key === 'Tab') {
                if (event.ctrlKey || event.metaKey || event.altKey) {
                    // 面板开着时 Ctrl+Enter 仍然发送（这一条不许被抢）。
                    return false;
                }
                event.preventDefault();
                if (items.length > 0) {
                    take(items[sel]);
                    return true;
                }
                // 一条也没匹配上：Tab 只收面板；裸 ↵ 由调用侧决定（原样发出去）。
                close();
                return event.key === 'Enter';
            }
            if (event.key === 'Escape') {
                event.preventDefault();
                close();
                return true;
            }
            return false;
        },
        ref(): { id: string; name: string; alias: string } | null {
            return referred;
        },
        clearRef(): void {
            if (referred === null) {
                return;
            }
            referred = null;
            deps.onRef(false);
        },
        lastError(): string {
            return loadError;
        },
        destroy(): void {
            destroyed = true;
            close();
            box.remove();
        },
    };
}
