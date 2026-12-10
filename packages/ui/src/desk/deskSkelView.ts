/** 台面第三面（骨架评审台）的画与读数＝纯函数：拿状态出 markup，不取数、不写盘、不碰事件。
 *  使用时机：`desk/deskSkel.ts` 的 `createSkelFace` 把状态喂进来拼 `#d-list`。
 *  限制：结构与类名照旧平台 `tools/web/99b-layer.js` 的 `skFaceHtml()`（:2137）、`skeletonReviewHtml()`（:1803）、
 *        `sbEmptyHtml()`（:1838）、`sbBodyHtml()`（:1863）、`sbCmpHtml()`（:1910）——像素级对平按台账那份地图走；
 *        选中态只是把 `cur` 画上去，贴与摘由 `desk/deskSelect.ts` 做（点一下不整块重画）。 */
import type { BeatRowView, SkeletonOptionView, SkeletonSlice } from '@contracts';
import { esc } from '@ui/desk/deskHtml';
import * as sk from '@ui/desk/deskSkel.css';
import * as skd from '@ui/desk/deskSkelRows.css';
import { beatCard, fillCard } from '@ui/desk/deskBeats.css';
import { cardActs, cardHead, cardId, cardSyn, cardTens, cardTitle, landedTag } from '@ui/desk/deskBeats.css';

export interface SkelState {
    slice: SkeletonSlice | null;
    /** 已按选定骨架落成的拍数（旧 `mat`＝这一面只作回看）。 */
    beatsCount: number;
    selId: string;
    ask: string;
    view: 'list' | 'cmp';
    /** 设计件里已落成的拍（旧 `beats()`·用来对骨架拍落没落）。 */
    design: readonly BeatRowView[];
    /** 还没落成的骨架拍数（决定页头读数与要不要出「整章交给会话补齐」）。 */
    unfilledCount: number;
    /** 单看视图里选中那一行骨架拍（骨架拍号）。 */
    selBeat: string;
    /** 逐拍那一块里选中哪一行（骨架拍号）。 */
    selFill: string;
    /** 取件失败的原文（看得见·不静默换空屏）。 */
    lastError: string;
}

export function optionOf(slice: SkeletonSlice, id: string): SkeletonOptionView | null {
    return slice.options.find((item) => item.id === id) ?? slice.options[0] ?? null;
}

function statOf(option: SkeletonOptionView): { n: number; peak: number; terms: number; avg: string } {
    const tens = option.tension.filter((value) => Number.isFinite(value));
    const sum = tens.reduce((acc, value) => acc + value, 0);
    return {
        n: option.beats.length,
        peak: tens.length > 0 ? Math.max(...tens) : 0,
        terms: option.newTerms.length,
        avg: tens.length > 0 ? (sum / tens.length).toFixed(1) : '0.0',
    };
}

/** 徽章五态（旧 `:1808-1812` 同一串文案）。 */
export function badgeOf(slice: SkeletonSlice, beatsCount: number): { text: string; cls: string } {
    const chosen = slice.choice;
    if (beatsCount > 0) {
        return slice.options.length > 0
            ? { text: `已落成 ${beatsCount} 拍`, cls: 'ok' }
            : { text: `已排 ${beatsCount} 拍 · 无候选记录`, cls: 'ok' };
    }
    if (chosen !== null && chosen.id !== '') {
        return slice.designState
            ? { text: '已选型 · 等写正文', cls: 'ok' }
            : { text: `已选 ${chosen.id} · 等落账`, cls: 'warn' };
    }
    if (slice.options.length > 0) {
        return { text: `待选型 · ${slice.options.length} 份候选`, cls: 'warn' };
    }
    return { text: '候选待落件', cls: 'warn' };
}

function rowHtml(label: string, value: string): string {
    return value === '' ? '' : `<div class="${sk.factRow}"><i>${esc(label)}</i><span>${esc(value)}</span></div>`;
}

/** 张力条（旧 `sparkHtml(tens, big)` 同一把尺：只画前 26 拍·`--h` 按 10＋n×18）。 */
function sparkHtml(values: readonly number[], big: boolean = false): string {
    const v = values.slice(0, 26);
    if (v.length === 0) {
        return `<span class="${skd.sparkBars} none${big ? ' big' : ''}" title="这份候选没给逐拍张力"></span>`;
    }
    return (
        `<span class="${skd.sparkBars}${big ? ' big' : ''}" aria-hidden="true">` +
        v
            .map((x) => `<i style="--h:${Math.round(10 + Math.max(0, Math.min(5, Number(x) || 0)) * 18)}%"></i>`)
            .join('') +
        '</span>'
    );
}

/** 旧 `beatKey()`：只留数字字母与汉字·小写（拿标题兜底对上设计件里的拍）。台面找落点也要同一把尺。 */
export function beatKey(text: string): string {
    return text.replace(/[^\u4e00-\u9fa50-9A-Za-z]/g, '').toLowerCase();
}

export interface FillRow {
    id: string;
    did: string;
    done: boolean;
    title: string;
    syn: string;
    tension: number;
}

/** 一份候选自带的拍对上设计件里的拍号（旧 `fillRows()` 同一套匹配：整号·尾号·标题）。 */
export function matchRows(state: SkelState, optionId: string): FillRow[] {
    const slice = state.slice;
    if (slice === null || optionId === '') {
        return [];
    }
    const optionBeats = slice.options.find((item) => item.id === optionId)?.beats ?? [];
    if (optionBeats.length === 0) {
        return [];
    }
    const byKey = new Map<string, string>();
    for (const row of state.design) {
        byKey.set(row.beatId, row.beatId);
        byKey.set(row.beatId.split('.').pop() ?? row.beatId, row.beatId);
        const key = beatKey(row.title);
        if (key !== '') {
            byKey.set('t' + key, row.beatId);
        }
    }
    const allDone = state.design.length >= optionBeats.length;
    return optionBeats.map((beat) => {
        const did =
            byKey.get(beat.id) ??
            byKey.get(beat.id.split('.').pop() ?? beat.id) ??
            byKey.get('t' + beatKey(beat.title)) ??
            '';
        return {
            id: beat.id,
            did,
            done: allDone || did !== '',
            title: beat.title,
            syn: beat.syn,
            tension: beat.tension ?? 0,
        };
    });
}

/** 选定候选那一栅的行（旧 `planRows()` 的口径：只看 `choice` 那一份）。 */
export function planRows(state: SkelState): FillRow[] {
    return matchRows(state, state.slice?.choice?.id ?? '');
}

/** 引用钮（旧 `aiBtnHtml()` 同一枚 svg）：把这一拍引到会话框。 */
function aiBtnHtml(id: string): string {
    return (
        `<button class="act bi-ai" data-ai="${esc(id)}" type="button" title="把 ${esc(id)} 引用到会话框·直接说要怎么生成" aria-label="把 ${esc(id)} 引用到会话框">` +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M21 14.5a2.5 2.5 0 0 1-2.5 2.5H8l-4.5 4V6.5A2.5 2.5 0 0 1 6 4h12.5A2.5 2.5 0 0 1 21 6.5z"/></svg>AI</button>'
    );
}

/** 逐拍剧情那一栅（旧 `fillBeatsHtml()`）：骨架里全部拍都列·没落成的给「创建剧情」·落成的给引用钮。 */
export function fillFaceHtml(state: SkelState): string {
    const rows = planRows(state);
    const cid = state.slice?.choice?.id ?? '';
    const miss = rows.filter((row) => !row.done).length;
    if (rows.length === 0) {
        // 这一块只摆选定骨架的拍：选定那一份只给了讲法（没给逐拍），说清它、不留一片空白。
        return `<div class="${skd.noBeat}">选定这一份只给了讲法，没给逐拍·剧情总监按它填拍时会补上。</div>`;
    }
    let h =
        `<div class="${sk.fillHead}"><b>按选定骨架 ` +
        esc(cid) +
        '·共 ' +
        rows.length +
        ' 拍·' +
        (miss > 0 ? `还缺 ${miss} 拍` : `已落成 ${rows.length} 拍`) +
        '</b><span>骨架里已有梗概；没落成的逐拍把剧情与台本交给会话写，落成的可以直接点「AI」把这一拍引用到会话框接着提要求。</span>' +
        (miss > 0 ? '<button class="act" data-fillall="1" type="button">整章交给会话补齐</button>' : '') +
        '</div>';
    for (const row of rows) {
        const dots = Array.from(
            { length: 5 },
            (_unused, index) => `<i${index < row.tension ? ' class="on"' : ''}></i>`
        ).join('');
        const shown = row.done && row.did !== '' ? row.did : row.id;
        const cur = row.id === state.selFill;
        h +=
            `<div class="${beatCard} ${fillCard}${row.done ? ' done' : ''}${cur ? ' cur' : ''}" data-fillid="${esc(row.id)}" tabindex="0"${
                cur ? ' aria-current="true"' : ''
            }">` +
            `<header class="${cardHead}"><span class="${cardId}">` +
            esc(shown) +
            '</span>' +
            `<h4 class="${cardTitle}">${esc(row.title === '' ? '（骨架没给标题）' : row.title)}</h4>` +
            `<span class="${cardTens}" title="骨架给的张力 ${row.tension}/5">${dots}</span>` +
            (row.done ? `<span class="${landedTag}">已落成</span>` : '') +
            `<span class="${cardActs}">` +
            aiBtnHtml(shown) +
            (row.done ? '' : `<button class="act pri" data-fill="${esc(row.id)}" type="button">创建剧情</button>`) +
            '</span></header>' +
            (row.syn === '' ? '' : `<div class="${cardSyn}"><span class="synv">${esc(row.syn)}</span></div>`) +
            '</div>';
    }
    return h;
}

/** 骨架件里没有候选＝两张卡（旧 `sbEmptyHtml()`·贴文本那条通道这一版没接）。 */
export function emptyHtml(state: SkelState): string {
    const chosen = state.slice?.choice ?? null;
    const note =
        chosen !== null && chosen.id !== ''
            ? `这一章已选定 ${chosen.id}，但候选记录没落进骨架件——落账后这里就能比。`
            : '这一章还没有骨架候选。候选由剧情总监出、只由负责人判接受与选型。';
    return (
        `<div class="${sk.emptyWrap}"><div class="${sk.emptyNote}"><b>骨架件里没有候选</b><span>` +
        esc(note) +
        `</span></div><div class="${sk.twoCol}">` +
        `<div class="${sk.pathCard}"><h4>让它自己落件</h4><p>把「请出骨架候选」这条请求交回会话·剧情总监按字段写进骨架件后这里自动出。</p>` +
        '<button class="act pri" data-sbreq="1" type="button">请它落候选</button></div>' +
        `<div class="${sk.pathCard}"><h4>你把会话里的候选贴进来</h4><p>贴文本落件的通道这一版没接（要不要留这条双写入口等负责人定）。</p>` +
        `<textarea class="inl ${sk.paste}" id="sb-paste" rows="3" placeholder="A1｜标题｜立论｜胜负来源｜断法｜代价" disabled></textarea>` +
        `<div class="${sk.pasteActs}"><button class="act" data-sbparse="1" type="button" disabled>解析预览</button>` +
        '<button class="act" data-sbfile="1" type="button" disabled>落进骨架件</button></div>' +
        `<div class="${sk.pastePrev}"></div></div></div></div>`
    );
}

/** 一份候选的详情头部（标题行＋立论＋胜负／断法／代价＋新术语＋张力曲线）＝单看页与选定详情页共用那一段。 */
export function optionTopHtml(state: SkelState, option: SkeletonOptionView, picked: boolean): string {
    const st = statOf(option);
    return (
        `<div class="${skd.detailHead}"><b class="${skd.idChip}">${esc(option.id)}</b><h4>${esc(option.title || '（未给标题）')}</h4>` +
        `<span class="met">${st.n} 拍${st.peak > 0 ? ` · 峰值 ${st.peak}` : ''}${
            st.terms > 0 ? ` · 新术语 ${st.terms}` : ''
        }</span>` +
        (picked ? `<em class="pk">${state.beatsCount > 0 ? '已落账' : '你选的'}</em>` : '') +
        '</div>' +
        (option.angle === '' ? '' : `<p class="${sk.angle}">${esc(option.angle)}</p>`) +
        `<div class="${sk.facts}">${rowHtml('胜负来源', option.winBy)}${rowHtml('章末断法', option.hook)}${rowHtml('代价 / 风险', option.risk)}</div>` +
        (st.terms > 0
            ? `<div class="${sk.terms}">${option.newTerms.map((term) => `<span>${esc(term)}</span>`).join('')}</div>`
            : '') +
        (option.tension.length > 0
            ? `<div class="${sk.tension}"><i>张力</i>${sparkHtml(option.tension, true)}<em>峰 ${st.peak} · 均 ${st.avg}</em></div>`
            : '')
    );
}

/** 单看视图（旧 `sbBodyHtml()`）。 */
export function bodyHtml(state: SkelState): string {
    const slice = state.slice as SkeletonSlice;
    const cid = slice.choice?.id ?? '';
    const option = optionOf(slice, state.selId);
    if (option === null) {
        return emptyHtml(state);
    }
    const st = statOf(option);
    const asking = state.ask === option.id;
    const picked = option.id === cid;
    /** 这一份候选的自带拍对上设计件里的拍号没（落成的行多一枚「去剧情面」）。 */
    const landed = new Map(matchRows(state, option.id).map((row) => [row.id, row.did]));
    const tabs = slice.options
        .map(
            (item) =>
                `<button class="${sk.tab}${item.id === option.id ? ' on' : ''}${
                    item.id === cid ? ' picked' : ''
                }" data-sbsel="${esc(item.id)}" type="button" role="tab" aria-selected="${
                    item.id === option.id
                }" title="${esc(item.title || '（未给标题）')}">${esc(item.id)}${item.id === cid ? ' ✓' : ''}</button>`
        )
        .join('');
    const beats = option.beats.length
        ? `<ol class="${skd.beats}">${option.beats
              .map((beat) => {
                  const n = Math.max(0, Math.min(5, Number(beat.tension) || 0));
                  const did = landed.get(beat.id) ?? '';
                  const cur = beat.id === state.selBeat;
                  return (
                      `<li class="${did !== '' ? 'landed' : ''}${cur ? ' cur' : ''}" data-sbbeat="${esc(beat.id)}" tabindex="0"${
                          cur ? ' aria-current="true"' : ''
                      }">` +
                      '<b>' +
                      esc(beat.id) +
                      '</b><div><span class="bt">' +
                      esc(beat.title) +
                      '</span>' +
                      (beat.syn === '' ? '' : `<span class="bs">${esc(beat.syn)}</span>`) +
                      '</div>' +
                      (n > 0
                          ? `<span class="${skd.tensionDots}" title="张力 ${n}/5"><i style="--w:${Math.round((n / 5) * 100)}%"></i></span>`
                          : `<span class="${skd.tensionDots} none" title="这份候选没给这一拍的张力">—</span>`) +
                      (did === ''
                          ? ''
                          : `<button class="${sk.jumpToBeat}" data-jb="${esc(did)}" type="button" title="这一拍已落成设计件里的 ${esc(did)}·点去剧情面看">去剧情面</button>`) +
                      '</li>'
                  );
              })
              .join('')}</ol>`
        : `<div class="${skd.noBeat}">这份候选只给了立论，没给逐拍。</div>`;
    const acts =
        /* 已落成逐拍不是不再选的理由（作者 2026-12-03 报：撤回选型后这一面没出现选择钮）——
           「只作回看」只挂在选定那一份上，没选定的候选照旧给「选定这份」。 */
        state.beatsCount > 0 && picked
            ? `<div class="${skd.acts}"><span class="${skd.doneNote}">已按选定骨架落成 ${state.beatsCount} 拍 · 这一面只作回看</span></div>`
            : asking
              ? `<div class="${skd.confirm}"><b>选定 ` +
                esc(option.id) +
                '？</b><span>会把你的裁定写进骨架件的 <code>choice</code>（留痕·带时刻与署名）·**其余候选当场从件里删掉**（写前已备份·可从备份拿回），再让剧情总监按这份填逐拍。' +
                (state.beatsCount > 0
                    ? `这一章已落成 ${state.beatsCount} 拍（上一次选定那份排的）·换选后这些拍要对不上，需要按新骨架重排。`
                    : '') +
                '</span><div><button class="act" data-sbcancel="1" type="button">再想想</button>' +
                `<button class="act pri" data-sbgo="${esc(option.id)}" type="button">确定选定 ${esc(option.id)}</button></div></div>`
              : `<div class="${skd.acts}">` +
                (picked
                    ? slice.designState
                        ? `<span class="${skd.doneNote}">已落账${
                              slice.choice?.at ? ' · ' + esc(slice.choice.at) : ''
                          } · 等填拍</span>`
                        : `<span class="${skd.doneNote}">已记下 · 等剧情总监落账</span><button class="act" data-sbunpick="1" type="button">撤回选定</button>`
                    : `<button class="act pri" data-sbpick="${esc(option.id)}" type="button"${
                          state.beatsCount > 0
                              ? ` title="这一章已落成 ${state.beatsCount} 拍（上一次选定那份排的）·换选后要按新骨架重排"`
                              : ''
                      }>选定这份</button>`) +
                `<button class="act" data-sbfocus="${esc(option.id)}" type="button">对这份提意见</button></div>`;
    return (
        `<div class="${sk.body}"><div class="${sk.main}">` +
        `<nav class="${sk.tabBar}" role="tablist" aria-label="候选切换">${tabs}</nav>` +
        `<section class="${skd.detail}" aria-label="候选详情">` +
        `<div class="${skd.detailHead}"><b class="${skd.idChip}">${esc(option.id)}</b><h4>${esc(option.title || '（未给标题）')}</h4>` +
        `<span class="met">${st.n} 拍${st.peak > 0 ? ` · 峰值 ${st.peak}` : ''}${
            st.terms > 0 ? ` · 新术语 ${st.terms}` : ''
        }</span>` +
        (picked ? `<em class="pk">${state.beatsCount > 0 ? '已落账' : '你选的'}</em>` : '') +
        '</div>' +
        (option.angle === '' ? '' : `<p class="${sk.angle}">${esc(option.angle)}</p>`) +
        `<div class="${sk.facts}">${rowHtml('胜负来源', option.winBy)}${rowHtml('章末断法', option.hook)}${rowHtml(
            '代价 / 风险',
            option.risk
        )}</div>` +
        (st.terms > 0
            ? `<div class="${sk.terms}">${option.newTerms.map((term) => `<span>${esc(term)}</span>`).join('')}</div>`
            : '') +
        (option.tension.length > 0
            ? `<div class="${sk.tension}"><i>张力</i>${sparkHtml(option.tension, true)}<em>峰 ${st.peak} · 均 ${st.avg}</em></div>`
            : '') +
        beats +
        acts +
        '</section></div></div>' +
        `<div class="${sk.feedback}"><textarea class="inl" id="sb-fb" rows="2" placeholder="对这一份骨架提意见（交回剧情总监改·不改信息层）"></textarea>` +
        `<button class="act" data-sbfback="${esc(option.id)}" type="button">提意见交回</button></div>`
    );
}

/** 骨架评审页的页头那一栏：这一面只有一页（选型之前评审・选定之后出选定页），不再有切换钮。
 *  作者 2026-12-03 定：拆掉「骨架选择／骨架详情」两枚钮——选定之后只剩下那一份，没得可比。 */
export function skBarHtml(state: SkelState): string {
    const slice = state.slice;
    if (slice === null) {
        return '';
    }
    const cid = slice.choice?.id ?? '';
    if (slice.options.length === 0 || (cid === '' && state.unfilledCount === 0)) {
        return '';
    }
    return `<div class="${sk.bar}"><span>这里比候选、选一份；选定之后就只留那一份，按它逐拍生成剧情</span></div>`;
}

/** 骨架选择那一栅＝评审头（徒章·时刻·单看／对比）＋体。 */
export function pickFaceHtml(state: SkelState): string {
    const slice = state.slice as SkeletonSlice;
    const badge = badgeOf(slice, state.beatsCount);
    const reviewSwitch =
        `<div class="${sk.switchBox}" role="group" aria-label="评审视图">` +
        `<button class="act${state.view === 'list' ? ' on' : ''}" data-sbmode="list" type="button">单看</button>` +
        `<button class="act${state.view === 'cmp' ? ' on' : ''}" data-sbmode="cmp" type="button">对比 ${
            slice.options.length
        }</button></div>`;
    const head =
        `<div class="${sk.head}"><span class="${skd.badge} ${badge.cls}">${esc(badge.text)}</span>` +
        `<b>骨架评审 · ${esc(slice.chapter)}</b>` +
        `<em title="骨架件最后落笔时间">${esc(slice.updatedAt === '' ? '未标' : slice.updatedAt)}</em>${reviewSwitch}</div>`;
    const look =
        state.beatsCount > 0 && slice.options.length > 0
            ? `<div class="${skd.readOut}">这一章已按选定骨架落成逐拍·这里只作回看与另选（要改拍去剧情面）。</div>`
            : '';
    const body =
        slice.options.length === 0 && state.view === 'list'
            ? emptyHtml(state)
            : state.view === 'cmp' && slice.options.length > 1
              ? cmpHtml(state)
              : bodyHtml(state);
    return `<div class="${sk.face}" data-sbk2="1">${head}${look}${body}</div>`;
}

/** 对比视图（旧 `sbCmpHtml()`）＝一屏把关键取舍摊平。 */
export function cmpHtml(state: SkelState): string {
    const slice = state.slice as SkeletonSlice;
    const cid = slice.choice?.id ?? '';
    const viewId = optionOf(slice, state.selId)?.id ?? '';
    const head = slice.options
        .map(
            (item) =>
                `<th class="${[item.id === cid ? 'pk' : '', item.id === viewId ? 'on' : '']
                    .filter((one) => one !== '')
                    .join(' ')}" data-sbsel="${esc(item.id)}" ` +
                `title="把这一份设为在看的那份（与单看的页签同一件事）">${esc(item.id)} ${esc(item.title)}</th>`
        )
        .join('');
    const line = (label: string, cell: (item: SkeletonOptionView) => string): string =>
        `<tr><th>${esc(label)}</th>${slice.options.map((item) => `<td>${cell(item)}</td>`).join('')}</tr>`;
    return (
        `<div class="${sk.cmp}"><table><thead><tr><th>看什么</th>` +
        head +
        '</tr></thead><tbody>' +
        line('拍数', (item) => String(item.beats.length)) +
        line('峰值', (item) => String(statOf(item).peak)) +
        line('均值', (item) => statOf(item).avg) +
        line('立论', (item) => esc(item.angle)) +
        line('胜负来源', (item) => esc(item.winBy)) +
        line('章末断法', (item) => esc(item.hook)) +
        line('代价 / 风险', (item) => esc(item.risk)) +
        '</tbody></table></div>'
    );
}
