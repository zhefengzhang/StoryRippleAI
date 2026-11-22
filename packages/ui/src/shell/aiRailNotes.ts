/** 右侧 AI 栏里的批注卡与计数芯片＝旧平台 `noteItem()`＋`cnt()`（真源 `tools/web/99b-layer.js:714-764`、`:789-799`·类名照它一份不改）。
 *  使用时机：`aiRail.ts` 画清单时逐条调 `noteCard()`；四态计数调 `countChip()`。
 *  限制：这里只管画与把动作交出去（写回在 `aiRailWrites.ts`·状态与数据在 `aiRail.ts`），不自己发请求。 */
import type { NoteRowView } from '@contracts';
import { el } from '@ui/common/cells';

export type RailGroup = 'todo' | 'proc' | 'hold' | 'done';

/** 状态词（去掉前面的符号·浮层提示里用）。 */
export function statusWord(status: string): string {
    return status.replace(/^\S+\s/, '');
}

/** 落点文字照旧 `noteWhere`（`99b-layer.js:154-157`）。 */
export function noteWhere(note: NoteRowView): string {
    if (note.target === 'beat') {
        return `拍 ${note.beatId ?? ''}`;
    }
    if (note.target === 'scene') {
        return `批 ${note.sceneId ?? ''}`;
    }
    if (note.target === 'chapter') {
        return '整章';
    }
    if (note.target === 'asset') {
        const path = note.path ?? '';
        return `资产 ${path.split('/').pop() ?? ''}`;
    }
    return `¶${note.paraId ?? note.pid ?? ''}`;
}

/** 状态点三档浓淡照旧（`.dotst`·`ink.css:73-77`）。 */
export function dotClass(note: NoteRowView): string {
    if (note.status === '✗ 驳回') {
        return 'rej';
    }
    if (note.status === '☑ 验收') {
        return 'done';
    }
    if (note.status === '◐ 处理中') {
        return 'proc';
    }
    return note.open ? 'todo' : 'partial';
}

export function railIcon(className: string, id: string, title: string, paths: readonly string[]): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.id = id;
    button.title = title;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('aria-hidden', 'true');
    const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    group.setAttribute('fill', 'none');
    group.setAttribute('stroke', 'currentColor');
    group.setAttribute('stroke-width', '1.5');
    group.setAttribute('stroke-linecap', 'round');
    group.setAttribute('stroke-linejoin', 'round');
    for (const d of paths) {
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', d);
        group.append(path);
    }
    svg.append(group);
    button.append(svg);
    return button;
}

/** 计数开关＝图标＋条数（不上中文·点一下收掉／放回来·旧 `cnt()` 同一做法）。 */
export function countChip(
    cls: RailGroup,
    label: string,
    count: number,
    on: boolean,
    onToggle: () => void
): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `ar-cnt ${cls}${on ? ' on' : ''}`;
    button.dataset.grp = cls;
    button.title = `${label} · ${count} 条（点一下${on ? '收起这一组' : '放回这一组'}）`;
    button.setAttribute('aria-label', `${label} ${count} 条`);
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
    button.append(el('b', null, String(count)));
    button.addEventListener('click', onToggle);
    return button;
}

export interface RailCardDeps {
    /** 本机「暂不处理」的那几条（旧版也不写进批注件）。 */
    heldKeys: ReadonlySet<string>;
    /** 已加进会话框的引用键。 */
    quoteKeys: readonly string[];
    /** 展开着「方案与回复」的那几条。 */
    openThreads: ReadonlySet<string>;
    /** 平台当前绑定的会话 id（画那条的会话芯片用）。 */
    boundSid: string;
    /** 正在改正文的那条（就地给输入框）。 */
    editingId: number | null;
    locate(note: NoteRowView): void;
    quote(note: NoteRowView): void;
    accept(note: NoteRowView): void;
    reject(note: NoteRowView): void;
    hold(note: NoteRowView, on: boolean): void;
    edit(note: NoteRowView): void;
    saveComment(note: NoteRowView, text: string): void;
    remove(note: NoteRowView): void;
    reply(note: NoteRowView, text: string): void;
    toggleThread(key: string): void;
}

export function noteCard(note: NoteRowView, key: string, d: RailCardDeps): HTMLElement {
    const settled = note.status === '☑ 验收' || note.status === '✗ 驳回';
    const onHold = d.heldKeys.has(key);
    const item = el('div', `nitem${onHold ? ' hold' : ''}`);
    item.dataset.nkey = key;

    const headRow = el('div', 'ni-h');
    const dot = el('i', `dotst ${dotClass(note)}`);
    dot.title = `批注状态：${note.status}`;
    headRow.append(dot, el('span', 'ni-id', `#${note.id}`));
    if (note.status === '◐ 处理中') {
        const rounds = note.replies.filter((reply) => reply.by !== '负责人').length;
        headRow.append(el('span', 'ni-st proc', `处理中${rounds ? ` · 已出 ${rounds} 版` : ''}`));
    }
    headRow.append(el('span', 'ni-loc', `${note.chapter} · ${noteWhere(note)}`));
    const chipCls = note.sid === '' ? 'schip none' : note.sid === d.boundSid ? 'schip me' : 'schip';
    const sessChip = el(
        'span',
        chipCls,
        note.sid === '' ? '未绑定' : (note.stit === '' ? note.sid : note.stit).slice(0, 18)
    );
    sessChip.title = `会话分区：${note.sid === '' ? '未绑定' : `${note.stit === '' ? note.sid : note.stit}（${note.sid}）`}`;
    headRow.append(sessChip);
    item.append(headRow);

    item.append(el('div', 'ni-c', note.comment));
    if (note.quote !== '') {
        item.append(el('div', 'ni-q', note.quote));
    }

    if (note.replies.length > 0) {
        const thread = el('div', `ni-rec${d.openThreads.has(key) ? ' on' : ''}`);
        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'ni-tog';
        toggle.dataset.rectog = key;
        toggle.textContent = `方案与回复 ${note.replies.length}`;
        toggle.addEventListener('click', () => {
            d.toggleThread(key);
        });
        const recs = el('div', 'ni-recs');
        for (const reply of note.replies) {
            const aiReply = reply.by !== '负责人';
            const line = el('div', `ni-rc ${aiReply ? 'ai' : 'me'}`);
            line.append(el('b', null, reply.by), el('span', null, reply.text), el('em', null, reply.created));
            recs.append(line);
        }
        const replyRow = el('div', 'ni-rr');
        const replyBox = document.createElement('textarea');
        replyBox.className = 'inl';
        replyBox.rows = 2;
        replyBox.dataset.nrt = key;
        replyBox.placeholder = '对这套方案的意见…（Ctrl+Enter 回复）';
        const replySend = document.createElement('button');
        replySend.type = 'button';
        replySend.className = 'act pri';
        replySend.dataset.nrs = key;
        replySend.textContent = '回复';
        replySend.addEventListener('click', () => {
            const text = replyBox.value.trim();
            if (text !== '') {
                d.reply(note, text);
            }
        });
        replyRow.append(replyBox, replySend);
        recs.append(replyRow);
        thread.append(toggle, recs);
        item.append(thread);
    }

    const acts = el('div', 'ni-acts');
    const actBtn = (
        label: string,
        cls: string,
        title: string,
        onClick: () => void,
        disabled: boolean = false
    ): HTMLButtonElement => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `act${cls === '' ? '' : ` ${cls}`}`;
        button.textContent = label;
        button.title = title;
        button.disabled = disabled;
        button.addEventListener('click', onClick);
        return button;
    };
    acts.append(actBtn('定位', '', '跳到那一拍', () => d.locate(note)));
    if (!settled) {
        const quoted = d.quoteKeys.includes(key);
        acts.append(
            actBtn(quoted ? '已加入会话' : '添加到会话', '', '把这条批注的引用加到会话框', () => d.quote(note), quoted)
        );
        acts.append(actBtn('✓', '', '验收', () => d.accept(note)));
        acts.append(
            onHold
                ? actBtn('▶', 'rst', '恢复处理（放回待处理）', () => d.hold(note, false))
                : actBtn('⏸', '', '暂不处理', () => d.hold(note, true))
        );
    } else {
        acts.append(actBtn('✗', '', '驳回（把已验收打回待处理）', () => d.reject(note)));
    }
    acts.append(actBtn('✎', '', '改批注正文', () => d.edit(note)));
    acts.append(actBtn('✕', 'dan', '删除', () => d.remove(note)));
    item.append(acts);

    if (d.editingId === note.id) {
        const box = el('div', 'ni-edit');
        const area = document.createElement('textarea');
        area.className = 'inl';
        area.rows = 3;
        area.value = note.comment;
        const save = document.createElement('button');
        save.type = 'button';
        save.className = 'act pri';
        save.textContent = '存这一条';
        save.addEventListener('click', () => {
            const text = area.value.trim();
            if (text !== '') {
                d.saveComment(note, text);
            }
        });
        box.append(area, save);
        item.append(box);
    }
    return item;
}
