/** 剧情面的详情抽屉＝改这一拍的字面（标题／梗概／张力／在场）与改台词（旧平台详情面板的对应物）。
 *  使用时机：行上的「详情」钮（或行焦点按 E）打开；改完只写点到的字段（白名单由契约挡）。
 *  限制：台词只在打开这一拍时按需取（`GET /api/beatdialogue`·逐拍列表里不带台词·载荷有界）；
 *        锁＝整拍指纹（与旧口径同位）·每保存一次就把服务端回的新指纹接着用（同一拍连改几个字段不会自己撞 409）；
 *        加拍／删拍／删台词句不在页面上做（结构改动归剧情总监写设计件·§0.2）。 */
import type { BeatDialogueSlice, BeatRowView, DesignBeatFields, DesignDialogueFields } from '@contracts';
import { writeVia } from '@ui/common/writeButton';
import { el } from '@ui/runtime/dom';
import { requestApi } from '@ui/common/requestApi';
import type { UiContext } from '@ui/common/panelSlot';
import * as css from '@ui/plot/plot.css';

/** 打开抽屉所需的行读数（切片里的原样）。 */
interface DetailRow {
    readonly chapter: string;
    readonly row: BeatRowView;
}

export interface BeatDetailHandle {
    readonly node: HTMLElement;
    open(target: DetailRow): void;
    close(): void;
}

/** 逗号／顿号／空白都算分隔（在场名单的常见写法）。 */
function splitActors(raw: string): string[] {
    return raw
        .split(/[、,，;；\s]+/)
        .map((one) => one.trim())
        .filter((one) => one !== '');
}

/** 抽屉开着时把拍号写进地址栏（刷新与分享都落回这一拍·与章号深链同一做法）。 */
function syncBeatUrl(beatId: string | null): void {
    const url = new URL(window.location.href);
    if (beatId === null) {
        url.searchParams.delete('beat');
    } else {
        url.searchParams.set('beat', beatId);
    }
    window.history.replaceState(null, '', url);
}

export function createBeatDetail(ctx: UiContext, onSaved: () => void): BeatDetailHandle {
    const node = el('div', { class: css.detail });
    node.hidden = true;

    let target: DetailRow | null = null;
    /** 当前锁（每次保存后换成服务端回的新值·同一拍连改几个字段不撞自己）。 */
    let beatRev = '';

    function close(): void {
        target = null;
        node.hidden = true;
        node.replaceChildren();
        syncBeatUrl(null);
    }

    async function saveBeatFields(fields: DesignBeatFields, force: boolean = false): Promise<boolean> {
        if (target === null) {
            return false;
        }
        const t0 = target;
        const result = await writeVia(
            ctx,
            'design-beat',
            () =>
                requestApi('POST /api/design/beat', {
                    chapter: t0.chapter,
                    beatId: t0.row.beatId,
                    fields,
                    rev: beatRev,
                    force,
                }),
            {
                notify: (...args: Parameters<UiContext['notify']>) => ctx.notify(...args),
                forceRetry: () => void saveBeatFields(fields, true),
                reload: () => void openAgain(),
                anchor: () => node,
            }
        );
        if (result === null) {
            return false;
        }
        beatRev = result.beatRev;
        ctx.notify(`第 ${t0.row.beatId} 拍已改·写回前已备份 ${result.backupRel ?? '无'}`);
        onSaved();
        return true;
    }

    async function saveDialogueLine(
        did: string,
        fields: DesignDialogueFields,
        force: boolean = false
    ): Promise<boolean> {
        if (target === null) {
            return false;
        }
        const t0 = target;
        const result = await writeVia(
            ctx,
            'design-dialogue',
            () =>
                requestApi('POST /api/design/dialogue', {
                    chapter: t0.chapter,
                    beatId: t0.row.beatId,
                    did,
                    fields,
                    rev: beatRev,
                    force,
                }),
            {
                notify: (...args: Parameters<UiContext['notify']>) => ctx.notify(...args),
                forceRetry: () => void saveDialogueLine(did, fields, true),
                reload: () => void openAgain(),
                anchor: () => node,
            }
        );
        if (result === null) {
            return false;
        }
        beatRev = result.beatRev;
        ctx.notify(`第 ${t0.row.beatId} 拍 · ${did} 已改·写回前已备份 ${result.backupRel ?? '无'}`);
        onSaved();
        return true;
    }

    function openAgain(): void {
        if (target !== null) {
            open(target);
        }
    }

    function renderFieldsForm(row: BeatRowView): HTMLElement {
        const form = el('div', { class: css.formBox });
        const title = document.createElement('input');
        title.type = 'text';
        title.className = css.field;
        title.value = row.title;
        title.placeholder = '拍的标题';
        const syn = document.createElement('textarea');
        syn.className = `${css.field} ${css.synopsis}`;
        syn.rows = 5;
        syn.value = row.syn;
        syn.placeholder = '这一拍的梗概（位置与在场写在梗概里）';
        const tension = document.createElement('select');
        tension.className = css.field;
        const tensionOptions: readonly (readonly [string, string])[] = [
            ['', '张力不改'],
            ['1', '1'],
            ['2', '2'],
            ['3', '3'],
            ['4', '4'],
            ['5', '5'],
        ];
        for (const [value, label] of tensionOptions) {
            const item = document.createElement('option');
            item.value = value;
            item.textContent = label;
            if (row.tension !== null && String(row.tension) === value) {
                item.selected = true;
            }
            tension.append(item);
        }
        const actors = document.createElement('input');
        actors.type = 'text';
        actors.className = `${css.field} ${css.actors}`;
        actors.value = row.actors.join('、');
        actors.placeholder = '在场（顿号或逗号分隔）';
        const save = el('button', { class: 'act-btn primary', text: '保存字面' });
        save.setAttribute('type', 'button');
        save.addEventListener('click', () => {
            const fields: DesignBeatFields = {};
            if (title.value.trim() !== row.title) {
                fields.title = title.value;
            }
            if (syn.value.trim() !== row.syn) {
                fields.syn = syn.value;
            }
            if (tension.value !== '' && Number(tension.value) !== row.tension) {
                fields.tension = Number(tension.value);
            }
            const next = splitActors(actors.value);
            if (next.join('、') !== row.actors.join('、')) {
                fields.actors = next;
            }
            if (Object.keys(fields).length === 0) {
                ctx.notify('没有改动要写（改一个字面再保存）', 'warn');
                return;
            }
            void saveBeatFields(fields);
        });
        form.append(
            el('div', { class: css.label, text: '标题' }),
            title,
            el('div', { class: css.label, text: '梗概' }),
            syn,
            el('div', { class: css.inline }),
            tension,
            actors,
            save,
            el('span', { class: css.hint, text: `锁 ${beatRev}（旧口径：整拍指纹·改完接着用新锁）` })
        );
        return form;
    }

    async function renderDialogue(): Promise<void> {
        if (target === null) {
            return;
        }
        const box = el('div', { class: css.formBox });
        box.append(el('div', { class: css.section, text: '台词（一句一句改·原句不能清空）' }));
        box.append(el('div', { class: 'panel-empty', text: '取这一拍的台词中…' }));
        node.append(box);
        let detail: BeatDialogueSlice;
        try {
            detail = await requestApi('GET /api/beatdialogue', { chapter: target.chapter, beatId: target.row.beatId });
        } catch (error) {
            box.replaceChildren(
                el('div', {
                    class: 'panel-empty',
                    text: `取台词失败：${error instanceof Error ? error.message : String(error)}`,
                })
            );
            return;
        }
        if (detail.rows.length === 0) {
            box.replaceChildren(
                el('div', { class: css.section, text: '台词（一句一句改·原句不能清空）' }),
                el('div', { class: 'panel-empty', text: '这一拍没有台本句' })
            );
            return;
        }
        box.replaceChildren();
        box.append(el('div', { class: css.section, text: `台词 ${detail.rows.length} 句（一句一句改·原句不能清空）` }));
        for (const line of detail.rows) {
            const row = el('div', { class: css.dialogueRow });
            const lineBox = document.createElement('textarea');
            lineBox.rows = 2;
            lineBox.value = line.line;
            lineBox.placeholder = '台词原句';
            const speaker = document.createElement('input');
            speaker.type = 'text';
            speaker.value = line.speaker;
            speaker.placeholder = '说话人';
            const to = document.createElement('input');
            to.type = 'text';
            to.value = line.to;
            to.placeholder = '对谁说';
            const manner = document.createElement('input');
            manner.type = 'text';
            manner.value = line.manner;
            manner.placeholder = '怎么说';
            const save = el('button', { class: 'act-btn', text: '保存这一句' });
            save.setAttribute('type', 'button');
            save.addEventListener('click', () => {
                const fields: DesignDialogueFields = {};
                if (lineBox.value.trim() !== line.line) {
                    fields.line = lineBox.value;
                }
                if (speaker.value.trim() !== line.speaker) {
                    fields.speaker = speaker.value;
                }
                if (to.value.trim() !== line.to) {
                    fields.to = to.value;
                }
                if (manner.value.trim() !== line.manner) {
                    fields.manner = manner.value;
                }
                if (Object.keys(fields).length === 0) {
                    ctx.notify('这一句没有改动要写', 'warn');
                    return;
                }
                void saveDialogueLine(line.did, fields);
            });
            const cells: HTMLElement[] = [
                el('span', { class: css.dialogueId, text: line.did }),
                speaker,
                to,
                manner,
                lineBox,
                save,
            ];
            if (line.storedLine === '') {
                cells.push(el('span', { class: css.hint, text: '件里这一句原先只存了 text 字段·保存后落到 line' }));
            }
            row.append(...cells);
            box.append(row);
        }
    }

    function open(next: DetailRow): void {
        target = next;
        beatRev = next.row.beatRev;
        node.hidden = false;
        syncBeatUrl(next.row.beatId);
        node.replaceChildren(
            el('div', { class: css.detailHead, text: `第 ${next.row.beatId} 拍 · ${next.row.title}` }),
            el('div', {
                class: css.detailSub,
                text: `批 ${next.row.batchName || next.row.batchId} · 场景 ${next.row.sceneLabel || next.row.sceneName} · 段锚 ${next.row.paraIds.length} · 台本 ${next.row.dialogueCount} 句`,
            }),
            renderFieldsForm(next.row)
        );
        void renderDialogue();
    }

    return { node, open, close };
}
