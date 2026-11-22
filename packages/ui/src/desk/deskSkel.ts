/** 台面第三面＝骨架评审台（选型只由负责人判·每章一次）。
 *  使用时机：`deskPanel` 的 `mode === 'skel'` 时调 `load()` 取骨架件、`html()` 填进 `#d-list`、点击交给 `click()`。
 *  限制：结构与类名照旧平台 `tools/web/99b-layer.js` 的 `skFaceHtml()`（:2137）、`skeletonReviewHtml()`（:1803）、
 *        `sbEmptyHtml()`（:1838）、`sbBodyHtml()`（:1863）、`sbCmpHtml()`（:1910）——像素级对平按台账 §6.1 那份地图走；
 *        写盘只有两条（选定／撤回）且只页面同源（`POST /api/skeleton`·带骨架件指纹·409 走共用冲突提示条）；
 *        「请落候选」与「按选定填拍」走会话请求队列（不代写创作事实）；投递出口在插件侧半（P5）没接→状态记「转人工」；
 *        「把会话里的候选贴进来」这条通道未迁（要不要留这个双写入口等负责人裁）·卡照常摆但钮禁点并写明原因，不留假完成。 */
import type { SkeletonChoiceWriteResult, SkeletonOptionView, SkeletonSlice } from '@contracts';
import { handleWriteFailure } from '@ui/common/conflictBar';
import type { UiContext } from '@ui/common/panelSlot';
import { queueSessionRequest } from '@ui/common/sessReqQueue';
import { esc } from '@ui/desk/deskHtml';
import { requestApi } from '@ui/common/requestApi';

interface SkelState {
    slice: SkeletonSlice | null;
    /** 已按选定骨架落成的拍数（旧 `mat`＝这一面只作回看）。 */
    beatsCount: number;
    selId: string;
    ask: string;
    view: 'list' | 'cmp';
    /** 这一面看评审还是已落成的逐拍（旧 `skFaceHtml()` 的 `v`＝pick|fill）。 */
    faceView: 'pick' | 'fill';
    faceViewSet: boolean;
    /** 取件失败的原文（看得见·不静默换空屏）。 */
    lastError: string;
}

interface SkelHooks {
    pick(id: string): void;
    unpick(): void;
    requireOptions(): void;
}

function optionOf(slice: SkeletonSlice, id: string): SkeletonOptionView | null {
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
function badgeOf(slice: SkeletonSlice, beatsCount: number): { text: string; cls: string } {
    const chosen = slice.choice;
    if (beatsCount > 0) {
        return slice.options.length > 0
            ? { text: `已落成 ${beatsCount} 拍`, cls: 'ok' }
            : { text: `已排 ${beatsCount} 拍 · 无候选记录`, cls: 'ok' };
    }
    if (chosen !== null && chosen.id !== '') {
        return slice.designState
            ? { text: '已选型 · 等按它填拍', cls: 'ok' }
            : { text: `已选 ${chosen.id} · 等落账`, cls: 'warn' };
    }
    if (slice.options.length > 0) {
        return { text: `待选型 · ${slice.options.length} 份候选`, cls: 'warn' };
    }
    return { text: '候选待落件', cls: 'warn' };
}

function rowHtml(label: string, value: string): string {
    return value === '' ? '' : `<div class="sbk2-f"><i>${esc(label)}</i><span>${esc(value)}</span></div>`;
}

function sparkHtml(values: readonly number[]): string {
    return `<span class="sbk2-spark">${values
        .slice(0, 40)
        .map((value) => `<i style="--w:${Math.round((Math.max(0, Math.min(5, value)) / 5) * 100)}%"></i>`)
        .join('')}</span>`;
}

/** 骨架件里没有候选＝两张卡（旧 `sbEmptyHtml()`·贴文本那条通道这一版没接）。 */
function emptyHtml(state: SkelState): string {
    const chosen = state.slice?.choice ?? null;
    const note =
        chosen !== null && chosen.id !== ''
            ? `这一章已选定 ${chosen.id}，但候选记录没落进骨架件——落账后这里就能比。`
            : '这一章还没有骨架候选。候选由剧情总监出、只由负责人判接受与选型。';
    return (
        '<div class="sbk2-none"><div class="sbk2-nw"><b>骨架件里没有候选</b><span>' +
        esc(note) +
        '</span></div><div class="sbk2-two">' +
        '<div class="sbk2-card"><h4>让它自己落件</h4><p>把「请出骨架候选」这条请求交回会话·剧情总监按字段写进骨架件后这里自动出。</p>' +
        '<button class="act pri" data-sbreq="1" type="button">请它落候选</button></div>' +
        '<div class="sbk2-card"><h4>你把会话里的候选贴进来</h4><p>贴文本落件的通道这一版没接（要不要留这条双写入口等负责人定）。</p>' +
        '<textarea class="inl sbk2-paste" id="sb-paste" rows="3" placeholder="A1｜标题｜立论｜胜负来源｜断法｜代价" disabled></textarea>' +
        '<div class="sbk2-pacts"><button class="act" data-sbparse="1" type="button" disabled>解析预览</button>' +
        '<button class="act" data-sbfile="1" type="button" disabled>落进骨架件</button></div>' +
        '<div class="sbk2-prev"></div></div></div></div>'
    );
}

/** 单看视图（旧 `sbBodyHtml()`）。 */
function bodyHtml(state: SkelState): string {
    const slice = state.slice as SkeletonSlice;
    const cid = slice.choice?.id ?? '';
    const option = optionOf(slice, state.selId);
    if (option === null) {
        return emptyHtml(state);
    }
    const st = statOf(option);
    const asking = state.ask === option.id;
    const picked = option.id === cid;
    const tabs = slice.options
        .map(
            (item) =>
                `<button class="sbk2-t${item.id === option.id ? ' on' : ''}${
                    item.id === cid ? ' picked' : ''
                }" data-sbsel="${esc(item.id)}" type="button" role="tab" aria-selected="${
                    item.id === option.id
                }" title="${esc(item.title || '（未给标题）')}">${esc(item.id)}${item.id === cid ? ' ✓' : ''}</button>`
        )
        .join('');
    const beats = option.beats.length
        ? `<ol class="sbk2-beats">${option.beats
              .map((beat) => {
                  const n = Math.max(0, Math.min(5, Number(beat.tension) || 0));
                  return (
                      `<li><b>${esc(beat.id)}</b><div><span class="bt">${esc(beat.title)}</span>` +
                      (beat.syn === '' ? '' : `<span class="bs">${esc(beat.syn)}</span>`) +
                      '</div>' +
                      (n > 0
                          ? `<span class="tq" title="张力 ${n}/5"><i style="--w:${Math.round((n / 5) * 100)}%"></i></span>`
                          : '<span class="tq none" title="这份候选没给这一拍的张力">—</span>') +
                      '</li>'
                  );
              })
              .join('')}</ol>`
        : '<div class="sbk2-nobeat">这份候选只给了立论，没给逐拍。</div>';
    const acts =
        state.beatsCount > 0
            ? `<div class="sbk2-acts"><span class="sbk2-done">已按选定骨架落成 ${state.beatsCount} 拍 · 这一面只作回看</span></div>`
            : asking
              ? '<div class="sbk2-confirm"><b>选定 ' +
                esc(option.id) +
                '？</b><span>会把你的裁定写进骨架件的 <code>choice</code>（留痕·带时刻与署名），再让剧情总监按这份填逐拍。其余 ' +
                (slice.options.length - 1) +
                ' 份由它收走。</span><div><button class="act" data-sbcancel="1" type="button">再想想</button>' +
                `<button class="act pri" data-sbgo="${esc(option.id)}" type="button">确定选定 ${esc(option.id)}</button></div></div>`
              : '<div class="sbk2-acts">' +
                (picked
                    ? slice.designState
                        ? `<span class="sbk2-done">已落账${
                              slice.choice?.at ? ' · ' + esc(slice.choice.at) : ''
                          } · 等填拍</span>`
                        : '<span class="sbk2-done">已记下 · 等剧情总监落账</span><button class="act" data-sbunpick="1" type="button">撤回选定</button>'
                    : `<button class="act pri" data-sbpick="${esc(option.id)}" type="button">选定这份</button>`) +
                `<button class="act" data-sbfocus="${esc(option.id)}" type="button">对这份提意见</button></div>`;
    return (
        '<div class="sbk2-body"><div class="sbk2-main">' +
        `<nav class="sbk2-tabs" role="tablist" aria-label="候选切换">${tabs}</nav>` +
        '<section class="sbk2-d" aria-label="候选详情">' +
        `<div class="sbk2-dh"><b class="oid">${esc(option.id)}</b><h4>${esc(option.title || '（未给标题）')}</h4>` +
        `<span class="met">${st.n} 拍${st.peak > 0 ? ` · 峰值 ${st.peak}` : ''}${
            st.terms > 0 ? ` · 新术语 ${st.terms}` : ''
        }</span>` +
        (picked ? `<em class="pk">${state.beatsCount > 0 ? '已落账' : '你选的'}</em>` : '') +
        '</div>' +
        (option.angle === '' ? '' : `<p class="sbk2-angle">${esc(option.angle)}</p>`) +
        `<div class="sbk2-facts">${rowHtml('胜负来源', option.winBy)}${rowHtml('章末断法', option.hook)}${rowHtml(
            '代价 / 风险',
            option.risk
        )}</div>` +
        (st.terms > 0
            ? `<div class="sbk2-terms">${option.newTerms.map((term) => `<span>${esc(term)}</span>`).join('')}</div>`
            : '') +
        (option.tension.length > 0
            ? `<div class="sbk2-tens"><i>张力</i>${sparkHtml(option.tension)}<em>峰 ${st.peak} · 均 ${st.avg}</em></div>`
            : '') +
        beats +
        acts +
        '</section></div></div>' +
        '<div class="sbk2-fb"><textarea class="inl" id="sb-fb" rows="2" placeholder="对这一份骨架提意见（交回剧情总监改·不改信息层）"></textarea>' +
        `<button class="act" data-sbfback="${esc(option.id)}" type="button">提意见交回</button></div>`
    );
}

/** 对比视图（旧 `sbCmpHtml()`）＝一屏把关键取舍摊平。 */
function cmpHtml(state: SkelState): string {
    const slice = state.slice as SkeletonSlice;
    const cid = slice.choice?.id ?? '';
    const head = slice.options
        .map((item) => `<th${item.id === cid ? ' class="pk"' : ''}>${esc(item.id)} ${esc(item.title)}</th>`)
        .join('');
    const line = (label: string, cell: (item: SkeletonOptionView) => string): string =>
        `<tr><th>${esc(label)}</th>${slice.options.map((item) => `<td>${cell(item)}</td>`).join('')}</tr>`;
    return (
        '<div class="sbk2-cmp"><table><thead><tr><th>看什么</th>' +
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

export function createSkelFace(ctx: UiContext, chapterOf: () => string, fillBody: () => string) {
    const state: SkelState = {
        slice: null,
        beatsCount: 0,
        selId: '',
        ask: '',
        view: 'list',
        faceView: 'pick',
        faceViewSet: false,
        lastError: '',
    };

    /** 取骨架件（失败把原文留在屏上与状态条里·不静默换空屏）。 */
    async function load(force: boolean): Promise<void> {
        try {
            state.slice = await ctx.store.loadAs('skeleton', { chapter: chapterOf(), force });
            state.lastError = '';
            if (!state.slice.options.some((item) => item.id === state.selId)) {
                const chosen = state.slice.choice;
                state.selId = chosen !== null && chosen.id !== '' ? chosen.id : (state.slice.options[0]?.id ?? '');
            }
        } catch (error) {
            state.slice = null;
            state.lastError = error instanceof Error ? error.message : String(error);
            ctx.notify(`骨架件读不到：${state.lastError}`, 'warn');
        }
    }

    /** 选定／撤回：写骨架件（只页面同源·带件指纹），选定后顺手把「按它填拍」的请求进会话请求队列。 */
    async function writeSkel(op: 'choose' | 'unpick', id: string, force?: boolean): Promise<void> {
        if (state.slice === null) {
            return;
        }
        const chapter = chapterOf();
        try {
            const result: SkeletonChoiceWriteResult = await requestApi('POST /api/skeleton', {
                chapter,
                op,
                id,
                rev: state.slice.rev,
                ...(force === true ? { force: true } : {}),
            });
            state.slice = { ...state.slice, choice: result.choice, options: result.options };
            ctx.notify(
                op === 'choose'
                    ? `已选定 ${result.choice?.id ?? ''}（写进骨架件 · 只负责人判 · 写前已备份）`
                    : '选型已撤回（件里的选型记录已清·可另选）'
            );
            if (op === 'choose') {
                await queueSessionRequest(ctx, {
                    kind: 'choice',
                    name: chapter,
                    title: `按 ${result.choice?.id ?? ''} 填拍`,
                    ask: `「${chapter}」骨架选型已定：选定 ${result.choice?.id ?? ''}，请落账并按这份候选填逐拍`,
                    expect: '设计件按选定骨架填拍',
                });
            }
        } catch (error) {
            handleWriteFailure(error, {
                notify: (message, level) => ctx.notify(message, level),
                forceRetry: () => void writeSkel(op, id, true),
                reload: () => void load(true),
                anchor: () => document.querySelector('.sbk2'),
            });
        }
    }

    /** 本章没有候选时：请剧情总监把候选落进骨架件（走会话请求·不代写创作事实）。 */
    async function askSkeletonOptions(): Promise<void> {
        const chapter = chapterOf();
        await queueSessionRequest(ctx, {
            kind: 'skel',
            name: chapter,
            title: `骨架候选（${chapter}）`,
            ask: `请把「${chapter}」的骨架候选写进本章骨架件的 options（按 id 追加与更新·不删历史候选）`,
            expect: '骨架件里有候选可比',
        });
    }

    const hooks: SkelHooks = {
        pick: (id) => void writeSkel('choose', id),
        unpick: () => void writeSkel('unpick', ''),
        requireOptions: () => void askSkeletonOptions(),
    };

    return {
        load,
        setBeats(count: number): void {
            state.beatsCount = count;
            // 旧口径：已落成逐拍的默认看逐拍（`fill`），没落成才进评审台（`pick`）·手动切过就不再跟着改。
            if (!state.faceViewSet) {
                state.faceView = count > 0 ? 'fill' : 'pick';
            }
        },
        html(): string {
            const slice = state.slice;
            if (slice === null) {
                const why =
                    state.lastError === ''
                        ? '取这一章的骨架件中…（候选与选型都在骨架件里·现读）'
                        : `骨架件读不到：${state.lastError}`;
                return `<div class="dempty${state.lastError === '' ? '' : ' dguide'}">${esc(why)}</div>`;
            }
            const badge = badgeOf(slice, state.beatsCount);
            const reviewSwitch =
                '<div class="sbk2-switch" role="group" aria-label="评审视图">' +
                `<button class="act${state.view === 'list' ? ' on' : ''}" data-sbmode="list" type="button">单看</button>` +
                `<button class="act${state.view === 'cmp' ? ' on' : ''}" data-sbmode="cmp" type="button">对比 ${
                    slice.options.length
                }</button></div>`;
            const bar =
                '<div class="skbar"><span>骨架评审＝候选由剧情总监出、选型只由负责人判（每章一次）·选定后由剧情总监按它填拍。</span>' +
                '<div class="sbk2-switch" role="group" aria-label="这一面看什么">' +
                `<button class="act${state.faceView === 'pick' ? ' on' : ''}" data-skview="pick" type="button">骨架评审</button>` +
                `<button class="act${state.faceView === 'fill' ? ' on' : ''}" data-skview="fill" type="button">${
                    state.beatsCount > 0 ? `骨架详情 ${state.beatsCount}` : `待生成剧情 ${state.beatsCount}`
                }</button></div></div>`;
            if (state.faceView === 'fill') {
                return `<div class="skface" data-skface="1">${bar}<div class="skfill">${fillBody()}</div></div>`;
            }
            const head =
                `<div class="sbk2-h"><span class="sbk2-badge ${badge.cls}">${esc(badge.text)}</span>` +
                `<b>骨架评审 · ${esc(slice.chapter)}</b>` +
                `<em title="骨架件最后落笔时间">${esc(slice.updatedAt === '' ? '未标' : slice.updatedAt)}</em>${reviewSwitch}</div>`;
            const look =
                state.beatsCount > 0 && slice.options.length > 0
                    ? '<div class="sbk2-ro">这一章已按选定骨架落成逐拍·这里只作回看与另选（要改拍去剧情面）。</div>'
                    : '';
            const body =
                slice.options.length === 0 && state.view === 'list'
                    ? emptyHtml(state)
                    : state.view === 'cmp' && slice.options.length > 1
                      ? cmpHtml(state)
                      : bodyHtml(state);
            return `<div class="skface" data-skface="1">${bar}<div class="sbk2" data-sbk2="1">${head}${look}${body}</div></div>`;
        },
        /** 返回 true＝这一击已由骨架面处理（调用侧重画）。 */
        click(target: Element): boolean {
            const near = (selector: string): HTMLElement | null => target.closest<HTMLElement>(selector);
            const mode = near('[data-sbmode]');
            if (mode !== null) {
                state.view = mode.dataset['sbmode'] === 'cmp' ? 'cmp' : 'list';
                return true;
            }
            const view = near('[data-skview]');
            if (view !== null) {
                state.faceView = view.dataset['skview'] === 'fill' ? 'fill' : 'pick';
                state.faceViewSet = true;
                return true;
            }
            const sel = near('[data-sbsel]');
            if (sel !== null) {
                state.selId = String(sel.dataset['sbsel'] ?? '');
                state.ask = '';
                return true;
            }
            const pick = near('[data-sbpick]');
            if (pick !== null) {
                const id = String(pick.dataset['sbpick'] ?? '');
                if (state.ask === id) {
                    state.ask = '';
                    hooks.pick(id);
                } else {
                    state.ask = id;
                }
                return true;
            }
            const go = near('[data-sbgo]');
            if (go !== null) {
                state.ask = '';
                hooks.pick(String(go.dataset['sbgo'] ?? ''));
                return true;
            }
            if (near('[data-sbcancel]') !== null) {
                state.ask = '';
                return true;
            }
            if (near('[data-sbunpick]') !== null) {
                hooks.unpick();
                return true;
            }
            if (near('[data-sbreq]') !== null) {
                hooks.requireOptions();
                return true;
            }
            if (near('[data-sbfocus]') !== null) {
                document.getElementById('sb-fb')?.focus();
                return true;
            }
            return false;
        },
    };
}
