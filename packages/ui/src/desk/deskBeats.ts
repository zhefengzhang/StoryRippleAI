/** 台面的「剧情」面＝逐拍卡带（旧 `beatItem()`＋`dotChip()`＋`dotNote()`＋`paraBlock()` 照搬·
 *  真源 `tools/web/99b-layer.js:1540-1597`、`2195-2222`）。
 *  使用时机：台面 `.dtbar` 选到「剧情」时把卡拼进 `#d-list`。
 *  口径：卡内直接嵌这一拍的正文段（旧版同一做法·不再另开一屏对读）；
 *        台本与正文两段默认收起，点开才取（台词走 `GET /api/beatdialogue`·载荷有界）；
 *        验收态与批注计数一律读服务端投影行，这里不重算（§十七 3）。 */
import type { BeatDialogueView, BeatRowView, ProseRowView } from '@contracts';
import { esc } from '@ui/desk/deskHtml';
import { deskStateKey, deskStateWord } from '@ui/desk/deskProse';

/** 每拍的展开态（旧 `D.open[beatId]`）。 */
export interface BeatFaceOpen {
    dlg?: boolean;
    prose?: boolean;
}

export interface BeatFaceArgs {
    rows: readonly BeatRowView[];
    selIndex: number;
    open: Record<string, BeatFaceOpen>;
    /** `pid` → 正文行（带它在正文切片里的序号）。 */
    parasByPid: Map<string, { row: ProseRowView; index: number }>;
    hasBody: boolean;
    designState: boolean;
    chapter: string;
}

/** 旧 `dotChip()`：验收态＝实心／空心／半墨。 */
function dotChip(row: BeatRowView): string {
    const st = row.reviewState;
    const cls =
        st === 'ok' || st === 'legacy' ? 'done' : st === 'rejected' ? 'rej' : st === 'processing' ? 'proc' : 'todo';
    const lab = cls === 'done' ? '已验收' : cls === 'rej' ? '已驳回' : cls === 'proc' ? '处理中' : '待验收';
    return `<i class="dotst ${cls}" title="验收态：${lab}（Space 翻这一拍）"></i>`;
}

/** 旧 `dotNote()`：批注数＝小圈里的数。 */
function dotNote(row: BeatRowView): string {
    const open = row.openNoteCount;
    const closed = row.closedNoteCount;
    if (open === 0 && closed === 0) {
        return '';
    }
    return `<i class="dotnote${open ? ' open' : ''}" title="批注：${open} 待处理 · ${closed} 已收口">${open || closed}</i>`;
}

/** 旧 `aiBtnHtml()`：把这一拍引用到会话框。 */
function aiBtnHtml(beatId: string): string {
    return (
        `<button class="act bi-ai" data-ai="${esc(beatId)}" type="button" ` +
        `title="把 ${esc(beatId)} 引用到会话框·直接说要怎么生成" aria-label="把 ${esc(beatId)} 引用到会话框">` +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M21 14.5a2.5 2.5 0 0 1-2.5 2.5H8l-4.5 4V6.5A2.5 2.5 0 0 1 6 4h12.5A2.5 2.5 0 0 1 21 6.5z"/></svg>AI</button>'
    );
}

/** 旧 `10-plot.js:155 beatAct()`：卡上那一枚验收动作按生效态给。 */
function beatAction(row: BeatRowView): { lab: string; tip: string } {
    const st = row.reviewState;
    const own = row.ownState !== null;
    if (st === 'ok' || st === 'legacy') {
        return own
            ? { lab: '↺ 撤销验收', tip: '撤销你在这一拍的判定（回到归档／批注的生效态）' }
            : { lab: '✗ 驳回', tip: '这一拍不认：写显式驳回·盖过归档与批注的生效态' };
    }
    if (st === 'rejected') {
        return { lab: '↺ 撤销驳回', tip: '撤销这一拍的驳回' };
    }
    return { lab: '✓ 验收', tip: '验收这一拍（再点＝撤销·Space 同这一钮）' };
}

/** 台本一段（旧 `beatItem()` 里的 `dlg` 拼装·`data-dv` 是就地改哪一字段）。 */
function dialogueHtml(lines: readonly BeatDialogueView[]): string {
    const pen = (field: string, tip: string): string =>
        `<button class="act dpen" data-dv="${field}" type="button" title="${tip}">✎</button>`;
    return lines
        .map((line) => {
            return (
                `<div class="bi-dl"${line.did ? ` data-did="${esc(line.did)}"` : ''}>` +
                '<div class="bi-who">' +
                `<span class="did">${esc(line.did)}</span>` +
                `<span class="dv spk" data-dv="speaker">${esc(line.speaker || '?')}</span>${pen('speaker', '改说话人')}` +
                '<span class="arr">→</span>' +
                `<span class="dv to" data-dv="to">${esc(line.to || '?')}</span>${pen('to', '改说给谁')}` +
                `<span class="dv man" data-dv="manner">${esc(line.manner)}</span>${pen('manner', '改怎么说（语气／场合）')}` +
                '</div>' +
                `<div class="bi-say"><span class="dv line" data-dv="line">${esc(line.line)}</span>${pen('line', '改这一句台词')}</div></div>`
            );
        })
        .join('');
}

/** 段上那一段带标记的正文（旧 `20-prose.js:187 markText()` 的台面版子集：台词与锚拍与批注）。
 *  资产词标记要的是正文切片里的 `assetTerms`（旧版从设计件取·新平台未进切片）→ 这一版先不标（台账 §6.3 挂账）。 */
function markText(row: ProseRowView, beatIds: string[]): string {
    let out = esc(row.text);
    for (const line of row.dialogues) {
        const quoted = `「${line.text}」`;
        if (!out.includes(esc(quoted))) {
            continue;
        }
        const kind = line.kind === 'inner' ? 'inner' : 'dlg';
        out = out.replace(
            esc(quoted),
            `<span class="mk ${kind}" data-mk="${kind}" data-spk="${esc(line.speaker)}" data-v="${esc(line.text)}">${esc(quoted)}</span>`
        );
    }
    if (beatIds.length > 0) {
        out += ` ${beatIds.map((id) => `<span class="mk beat" data-mk="beat" data-v="${esc(id)}">${esc(id)}</span>`).join(' ')}`;
    }
    if (row.openNoteCount + row.closedNoteCount > 0) {
        out += ` <span class="mk note" data-mk="note" title="${row.openNoteCount} 条待处理·${row.closedNoteCount} 条已收口">❝${row.openNoteCount + row.closedNoteCount}</span>`;
    }
    return out;
}

/** 卡内的一段正文（旧 `paraRow()`·`20-prose.js:114`）。 */
function paraRowHtml(row: ProseRowView, index: number, beatIds: string[]): string {
    const st = deskStateKey(row);
    const cls = st === 'ok' ? 'done' : st === 'proc' ? 'partial' : st === 'no' ? 'rej' : 'todo';
    return (
        `<div class="para" data-pi="${index}" data-pid="${row.paraId}">` +
        `<div class="no">¶${row.paraIndex}</div>` +
        `<div><div class="tx">${markText(row, beatIds)}</div></div>` +
        `<div><button class="stbtn ${cls}" data-pi="${index}" title="${deskStateWord(row)}">${deskStateWord(row)}</button>` +
        '<div class="tools">' +
        `<button class="act" data-ed="${index}" type="button" title="打开本段改稿抽屉">✎</button>` +
        `<button class="act dan" data-del="${index}" type="button" title="删除本段（二次确认·¶ 不漂移）">✕</button>` +
        '</div></div></div>'
    );
}

/** 卡内的正文一段（旧 `paraBlock()`·锚丢了要说清）。 */
function paraBlockHtml(row: BeatRowView, args: BeatFaceArgs): string {
    const out = row.paraIds
        .map((pid) => {
            const hit = args.parasByPid.get(pid);
            if (hit === undefined) {
                return `<div class="bi-p miss">¶${esc(pid)} 锚点丢失（这一 ¶ 不在本章正文里）</div>`;
            }
            return paraRowHtml(hit.row, hit.index, [row.beatId]);
        })
        .join('');
    return out || '<div class="bi-p miss">这一拍还没有 ¶ 锚</div>';
}

/** 展开态：旧台面默认把台本展开（卡里直接列台词）·没手动收过就用默认。 */
function openOf(row: BeatRowView, all: Record<string, BeatFaceOpen>): BeatFaceOpen {
    return all[row.beatId] ?? { dlg: row.dialogue.length > 0, prose: false };
}

/** 一拍一张卡（旧 `beatItem()`）。 */
function beatItem(row: BeatRowView, i: number, newBatch: boolean, args: BeatFaceArgs): string {
    const tension = row.tension ?? 0;
    let dots = '';
    for (let k = 1; k <= 5; k++) {
        dots += `<i class="${k <= tension ? 'on' : ''}"></i>`;
    }
    const open = openOf(row, args.open);
    const dlgCount = row.dialogue.length;
    const dlgHtml = dialogueHtml(row.dialogue);
    const act = beatAction(row);
    const sec = (key: 'dlg' | 'prose', inner: string): string =>
        `<div class="sec sec-${key}${open[key] ? ' on' : ''}">${inner}</div>`;
    return (
        `<article class="bitem${i === args.selIndex ? ' cur' : ''}${newBatch ? ' gstart' : ''}" data-bid="${esc(row.beatId)}" data-i="${i}">` +
        (newBatch ? `<div class="bi-batch"><span>${esc(row.sceneLabel)}</span></div>` : '') +
        '<header class="bi-h">' +
        `<span class="bi-id">${esc(row.beatId)}</span>` +
        `<h4 class="bi-ti">${esc(row.title || '（无题）')}</h4>` +
        (row.time ? `<span class="bi-time">${esc(row.time)}</span>` : '') +
        dotChip(row) +
        dotNote(row) +
        `<span class="bi-tens" title="张力 ${tension || '—'}/5">${dots}</span>` +
        `<span class="bi-acts">${aiBtnHtml(row.beatId)}` +
        `<button class="act${row.reviewState === 'ok' || row.reviewState === 'legacy' ? ' on' : ''}" data-bacc="${i}" type="button" title="${act.tip}">✓</button>` +
        `<button class="act" data-bed="${i}" type="button" title="改梗概">✎</button>` +
        `<button class="act" data-bnote="${i}" type="button" title="给这一拍写批注">＋</button></span></header>` +
        `<div class="bi-syn"><span class="synv">${esc(row.syn || '（无梗概）')}</span></div>` +
        '<div class="bi-fold">' +
        (dlgCount ? `<span data-fold="dlg">台本 <b>${dlgCount}</b></span>` : '') +
        (args.hasBody ? `<span data-fold="prose">正文 <b>${row.paraIds.length} 段</b></span>` : '') +
        '</div>' +
        (dlgCount ? sec('dlg', dlgHtml) : '') +
        (args.hasBody ? sec('prose', paraBlockHtml(row, args)) : '') +
        '</article>'
    );
}

/** 「剧情」面的整块 markup（旧 `paintList()` 剧情支路：逐拍卡＋末尾「＋ 新拍」）。 */
export function beatFaceHtml(args: BeatFaceArgs): string {
    let prev = '';
    const cards = args.rows
        .map((row, i) => {
            const lab = row.sceneLabel;
            const newBatch = i === 0 || lab !== prev;
            prev = lab;
            return beatItem(row, i, newBatch, args);
        })
        .join('');
    const addRow = args.designState
        ? ''
        : `<button class="d-addrow" data-newbeat="1" type="button" title="在「${esc(args.chapter)}」排下一张拍">＋ 新拍<span>这一章接着排</span></button>`;
    return cards === '' ? `${beatFaceGuideHtml(args)}${addRow}` : `${cards}${addRow}`;
}

/** 旧 `beatFaceGuide()`：没拍时不把骨架内容摆在剧情面，只递一句「先去骨架」。 */
function beatFaceGuideHtml(args: BeatFaceArgs): string {
    if (!args.designState) {
        return (
            '<div class="dempty dguide"><b>这一章还没有拍。</b><span>拍是剧情的最小单位——先排拍，再落正文。</span>' +
            '<button class="act pri" data-newbeat="1" type="button">排第一张拍</button></div>'
        );
    }
    return (
        '<div class="dempty dguide"><b>当前剧情还未生成。</b><span>这一版还没接旧平台的骨架候选读数（`GET /api/skeleton` 已有·台面骨架面在 S3 后半接）——先到骨架面看候选。</span>' +
        '<button class="act pri" data-goto-skel="pick" type="button">去骨架面 · 看骨架</button></div>'
    );
}
