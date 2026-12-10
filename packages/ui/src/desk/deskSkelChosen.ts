/** 选定骨架那一页＝选型之后骨架面的唯一一页（作者 2026-12-03 定：拆掉「骨架选择／骨架详情」两枚切换钮，
 *  选定之后只看这一页；其余候选在选定那一笔已从骨架件里删掉，没有第二份可比）。
 *  一页三段：选定那份候选的详情（讲法·胜负／断法／代价·张力）＋按它逐拍的剧情（落没落成·创建剧情／AI 引用）
 *  ＋页底动作（落账留痕·撤回选型·提意见交回）。
 *  使用时机：`desk/deskSkel.ts` 的 `html()`——件里有 `choice` 就出这一页，还没选型才出评审页（`pickFaceHtml`）。
 *  限制：只画不写（写盘与动作都归 `deskSkel.ts`）；详情头部与逐拍行共用 `deskSkelView.ts` 那两段（不另写一份 markup）。 */
import { esc } from '@ui/desk/deskHtml';
import { badgeOf, fillFaceHtml, optionOf, optionTopHtml, type SkelState } from '@ui/desk/deskSkelView';
import * as sk from '@ui/desk/deskSkel.css';
import * as skd from '@ui/desk/deskSkelRows.css';

/** 选型之后骨架面该不该出这一页（有 `choice` 就出；候选没落件时也出·页里把缺口说出来）。 */
export function hasChosenSkeleton(state: SkelState): boolean {
    const chosen = state.slice?.choice ?? null;
    return chosen !== null && chosen.id !== '';
}

/** 选定骨架详情页。 */
export function chosenFaceHtml(state: SkelState): string {
    const slice = state.slice;
    if (slice === null) {
        return '';
    }
    const cid = slice.choice?.id ?? '';
    const badge = badgeOf(slice, state.beatsCount);
    const head =
        `<div class="${sk.chosenHead}"><span class="${skd.badge} ${badge.cls}">${esc(badge.text)}</span>` +
        `<b>选定骨架 · ${esc(slice.chapter)}${cid === '' ? '' : ` · ${esc(cid)}`}</b>` +
        `<em title="骨架件最后落笔时间">${esc(slice.updatedAt === '' ? '未标' : slice.updatedAt)}</em></div>`;
    const option = optionOf(slice, cid);
    if (option === null) {
        // 选了但候选记录没落件：这一段不能空着，把缺口与出路写在页上。
        return (
            `<div class="${sk.chosen}" data-sbk2="1">${head}` +
            `<div class="${sk.chosenNone}"><div><b>已选定 ${esc(cid)}，但候选记录没落进骨架件</b>` +
            '<div>候选由剧情总监写进骨架件的 options；落账后这一页就摆得出它的详情与逐拍。</div>' +
            '</div><button class="act pri" data-sbreq="1" type="button">请它落候选</button></div></div>'
        );
    }
    const left = slice.options.length - 1;
    const acts =
        `<div class="${sk.chosenActs}">` +
        `<span class="${skd.doneNote}">已选定 ${esc(cid)}${slice.choice?.at ? ' · ' + esc(slice.choice.at) : ''} · ${
            left > 0 ? `件里还留着 ${left} 份没选过的候选（新选定那一笔才会删掉）` : '其余候选已删（写前备份可回）'
        }</span>` +
        '<button class="act" data-sbunpick="1" type="button" title="清掉件里的选型记录；候选已在选定那一笔删掉，要另选请剧情总监再出候选">撤回选型</button>' +
        `<button class="act" data-sbfocus="${esc(cid)}" type="button">对这一份提意见</button>` +
        '</div>' +
        `<div class="${sk.chosenFb}"><textarea class="inl" id="sb-fb" rows="2" placeholder="对这一份骨架提意见（交回剧情总监改·不改信息层）"></textarea>` +
        `<button class="act" data-sbfback="${esc(cid)}" type="button">提意见交回</button></div>`;
    return (
        `<div class="${sk.chosen}" data-sbk2="1">${head}` +
        `<div class="${sk.chosenOne}"><section class="${skd.detail}" aria-label="选定骨架详情">` +
        optionTopHtml(state, option, true) +
        '</section>' +
        `<div class="${sk.fillWrap}">${fillFaceHtml(state)}</div></div>` +
        acts +
        '</div>'
    );
}
