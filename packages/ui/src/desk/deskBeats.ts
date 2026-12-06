/** 台面的「剧情」面＝逐拍卡带（旧 `beatItem()`＋`dotChip()`＋`dotNote()`＋`paraBlock()` 照搬·
 *  真源 `tools/web/99b-layer.js:1540-1597`、`2195-2222`）。
 *  使用时机：台面 `.dtbar` 选到「剧情」时把卡拼进 `#d-list`。
 *  口径：**卡内不嵌正文段**——只给一枚跳到正文面的钮（负责人 m11298 定：「剧情页面内不应该也能看正文，
 *        而只是提供一个跳到正文的跳转按钮即可」·旧版在卡里内嵌这一拍的正文段·这一条按他为准）；
 *        台本默认展开（旧版同一做法）；
 *        验收态与批注计数一律读服务端投影行，这里不重算（§十七 3）。 */
import type { BeatDialogueView, BeatRowView, ProseRowView } from '@contracts';
import { esc } from '@ui/desk/deskHtml';
import { beatCard } from '@ui/desk/deskBeats.css';
import { guide as guideCls } from '@ui/desk/deskGuide.css';
import { addRow as addRowCls, addRowHint as addRowHintCls } from '@ui/design-system/addRow.css';
import { penBtn } from '@ui/desk/deskPanel.css';
import {
    cardActs,
    cardBatch,
    cardDialogue,
    cardFold,
    cardHead,
    cardId,
    cardSay,
    cardSyn,
    cardTens,
    cardTime,
    cardTitle,
    cardWho,
    dotNote as dotNoteCls,
    dotState as dotStateCls,
} from '@ui/desk/deskBeats.css';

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
    return `<i class="${dotStateCls} ${cls}" title="验收态：${lab}（Space 翻这一拍）"></i>`;
}

/** 旧 `dotNote()`：批注数＝小圈里的数。 */
function dotNote(row: BeatRowView): string {
    const open = row.openNoteCount;
    const closed = row.closedNoteCount;
    if (open === 0 && closed === 0) {
        return '';
    }
    return `<i class="${dotNoteCls}${open ? ' open' : ''}" title="批注：${open} 待处理 · ${closed} 已收口">${open || closed}</i>`;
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
        `<button class="act ${penBtn}" data-dv="${field}" type="button" title="${tip}">✎</button>`;
    return lines
        .map((line) => {
            return (
                `<div class="${cardDialogue}"${line.did ? ` data-did="${esc(line.did)}"` : ''}>` +
                `<div class="${cardWho}">` +
                `<span class="did">${esc(line.did)}</span>` +
                `<span class="dv spk" data-dv="speaker">${esc(line.speaker || '?')}</span>${pen('speaker', '改说话人')}` +
                '<span class="arr">→</span>' +
                `<span class="dv to" data-dv="to">${esc(line.to || '?')}</span>${pen('to', '改说给谁')}` +
                `<span class="dv man" data-dv="manner">${esc(line.manner)}</span>${pen('manner', '改怎么说（语气／场合）')}` +
                '</div>' +
                `<div class="${cardSay}"><span class="dv line" data-dv="line">${esc(line.line)}</span>${pen('line', '改这一句台词')}</div></div>`
            );
        })
        .join('');
}

/** 展开态：旧台面默认把台本展开（卡里直接列台词）·没手动收过就用默认。 */
function openOf(row: BeatRowView, all: Record<string, BeatFaceOpen>): BeatFaceOpen {
    return all[row.beatId] ?? { dlg: row.dialogue.length > 0, prose: false };
}

/** 一拍一张卡（旧 `beatItem()`）。选中态走 `deskSelect.markRow`：点一下只贴 class·不整块重画。 */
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
    const cur = i === args.selIndex;
    return (
        `<article class="${beatCard}${cur ? ' cur' : ''}${newBatch ? ' gstart' : ''}" ` +
        `data-bid="${esc(row.beatId)}" data-i="${i}" tabindex="0"${cur ? ' aria-current="true"' : ''}>` +
        (newBatch ? `<div class="${cardBatch}"><span>${esc(row.sceneLabel)}</span></div>` : '') +
        `<header class="${cardHead}">` +
        `<span class="${cardId}">${esc(row.beatId)}</span>` +
        `<h4 class="${cardTitle}">${esc(row.title || '（无题）')}</h4>` +
        (row.time ? `<span class="${cardTime}">${esc(row.time)}</span>` : '') +
        dotChip(row) +
        dotNote(row) +
        `<span class="${cardTens}" title="张力 ${tension || '—'}/5">${dots}</span>` +
        `<span class="${cardActs}">${aiBtnHtml(row.beatId)}` +
        `<button class="act${row.reviewState === 'ok' || row.reviewState === 'legacy' ? ' on' : ''}" data-bacc="${i}" type="button" title="${act.tip}">✓</button>` +
        `<button class="act" data-bed="${i}" type="button" title="改梗概">✎</button>` +
        `<button class="act" data-bnote="${i}" type="button" title="给这一拍写批注">＋</button></span></header>` +
        `<div class="${cardSyn}"><span class="synv">${esc(row.syn || '（无梗概）')}</span></div>` +
        `<div class="${cardFold}">` +
        (dlgCount ? `<span data-fold="dlg">台本 <b>${dlgCount}</b></span>` : '') +
        (args.hasBody
            ? `<button class="act bi-jp" data-jp="${esc(row.beatId)}" type="button" title="到「正文」面看这一拍的 ${row.paraIds.length} 段（剧情面不内嵌正文）">正文 <b>${row.paraIds.length} 段</b> ›</button>`
            : '') +
        '</div>' +
        (dlgCount ? sec('dlg', dlgHtml) : '') +
        '</article>'
    );
}

/** 卡上那枚「正文 N 段 ›」的落点＝这一拍在正文切片里的第一段序号（没对上回 -1·十项⑦ m11298）。 */
export function proseIndexOfBeat(paras: readonly ProseRowView[], beatId: string): number {
    return paras.findIndex((row) => row.beatId === beatId);
}

/** 跳过去落在哪一段＝这一拍在正文切片里的第一段序号（没对上回 -1·十项⑦ m11298）。
 *  落点的高亮与滚动在台面那一侧做（`desk/deskSelect.ts`：选中贴 `sel`、跳转落点闪 `.jump` 自己退）。 */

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
        : `<button class="${addRowCls}" data-newbeat="1" type="button" title="在「${esc(args.chapter)}」排下一张拍">＋ 新拍<span class="${addRowHintCls}">这一章接着排</span></button>`;
    return cards === '' ? `${beatFaceGuideHtml(args)}${addRow}` : `${cards}${addRow}`;
}

/** 没拍时的引导（负责人 2026-12 十三歩口径：剧情件在写正文之前排·第⑥步落件·入档那一步再按正文补锚）。 */
function beatFaceGuideHtml(args: BeatFaceArgs): string {
    if (!args.designState) {
        return (
            `<div class="dempty ${guideCls}"><b>这一章还没有剧情件。</b><span>十三歩流程里，逐拍剧情在第⑥步落进剧情件——骨架选型过了就先排拍，再由负责人验收，正文按已验收的逐拍写。</span>` +
            '<button class="act pri" data-goto-skel="pick" type="button">去骨架面 · 看骨架</button></div>'
        );
    }
    return (
        `<div class="dempty ${guideCls}"><b>当前剧情还未排拍。</b><span>这一章的拍还没落进剧情件——骨架选型过了就先排拍（第⑥步），正文按已验收的逐拍写；选型前先到骨架面比候选、定一份骨架。</span>` +
        '<button class="act pri" data-goto-skel="pick" type="button">去骨架面 · 看骨架</button></div>'
    );
}
