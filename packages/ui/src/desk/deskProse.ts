/** 台面的「正文」面（旧 `paintProseList()`＋`layerOf()` 逐块照搬·真源 `tools/web/99b-layer.js:4911-5037`）。
 *  使用时机：台面 `.dtbar` 选到「正文」时把行拼进 `#d-list`。
 *  口径：生效验收态一律读服务端投影（`reviewState`／`reviewSource`／`reviewStale`），这里不重算（§十七 3）；
 *        段上那一枚动作按「生效态＋是不是自己判的」给（归档与批注派生的「已验收」不能靠再点一下撤销）；
 *        「重算」钮旧版走 `POST /api/studio/prose`（重算段指纹与章级统计）·新平台未迁→摆 disabled 并写明原因，不留假钮。 */
import type { DialogueScan, ProseRowView, ProseSlice } from '@contracts';

/** 正文面要的是整片（含章级统计）：取到过就用取到的，没取到就用手上的行拼一份占位（不多打一次请求）。 */
export function proseFaceOf(paras: readonly ProseRowView[], last: ProseSlice | null, chapter: string): ProseSlice {
    return (
        last ?? {
            chapter,
            title: '',
            rows: [...paras],
            stats: { chars: 0, paras: paras.length, dlg: 0, inner: 0 },
            rev: '',
        }
    );
}

/** 旧 `PARA_STATE`／`pv-st` 的四态词（`''`＝待验收）。 */
export function deskStateWord(row: ProseRowView): string {
    const st = deskStateKey(row);
    return st === 'ok' ? '☑ 已验收' : st === 'no' ? '✗ 驳回' : st === 'proc' ? '◇ 处理中' : '☐ 待验收';
}

/** 旧 `p.bst` 的四态键（''／ok／no／proc）·归档继承在旧版就是「已验收」，来源另在 title 里说。 */
export function deskStateKey(row: ProseRowView): '' | 'ok' | 'no' | 'proc' {
    if (row.reviewState === 'ok' || row.reviewState === 'legacy') {
        return 'ok';
    }
    if (row.reviewState === 'rejected') {
        return 'no';
    }
    if (row.reviewState === 'processing') {
        return 'proc';
    }
    return '';
}

/** 旧 `paraTip()`（`:4960`）：态＋来源＋作废说明。 */
export function deskStateTip(row: ProseRowView, beatIdByPid: Map<string, string>): string {
    const st = deskStateKey(row);
    if (st === '') {
        return '这一段还没判：点 ✓ 验收（再点撤销）·或选中后按 Space 翻 待判→已验收→驳回';
    }
    const from =
        row.reviewSource === 'explicit'
            ? '这一段你判过'
            : row.reviewSource === 'beatInherit'
              ? `继承自锚拍 ${beatIdByPid.get(row.paraId) ?? ''}`
              : row.reviewSource === 'legacyArchived'
                ? '设计件里归档过 accepted'
                : row.reviewSource === 'noteDerived'
                  ? '由这一段身上的批注派生'
                  : '';
    return `${deskStateWord(row)}${from ? `（${from}）` : ''}${row.reviewStale ? '·点 ✓ 改判这一段' : ''}`;
}

/** 旧 `paraAct()`（`:4984`）：段上那一枚动作＝根据生效态给的动作。 */
export function deskParaAction(row: ProseRowView): { s: 'ok' | 'no' | ''; lab: string; tip: string } {
    const st = deskStateKey(row);
    const own = row.ownState !== null;
    if (st === 'ok') {
        return own
            ? { s: '', lab: '↺ 撤销', tip: '撤销你在这一段的判定（回到所属拍/归档/批注的生效态）' }
            : { s: 'no', lab: '✗ 驳回', tip: '这一段不认：写显式驳回·盖过所属拍与批注的生效态' };
    }
    if (st === 'no') {
        return { s: '', lab: '↺ 撤销', tip: '撤销这一段的驳回' };
    }
    return { s: 'ok', lab: '✓ 验收', tip: '验收这一段正文（Space 同这一钮·再翻＝驳回）' };
}

export interface ProseFaceArgs {
    slice: ProseSlice;
    beatIdByPid: Map<string, string>;
    selIndex: number;
    /** 旧 `curChapter().prose`：这一章有没有正文件（没有＝递引导·不画空表）。 */
    hasBody: boolean;
}

/** 台词标记的色（旧 `20-prose.js:190`：`d.cast[].color`·缺省 `#5bbcd6`）。
 *  限制：新平台还没把 cast 配色投进切片（`剧情.json` 的 `cast[].color` 只在契约里解析、没有投影口·
 *  `ProseRowView.dialogues` 现在恒为空），所以一律走缺省色；说话人色靠 `markTextHtml()` 里的 `--spk` 接口等那条投影。 */
const spkDefault = '#5bbcd6';

/** 属性值转义（引号要吃掩·`data-spk`／`data-v` 里是作者的原文）。 */
function attrEsc(value: string): string {
    return escText(value).replace(/"/g, '&quot;');
}

/** 台词与心理话的标记（旧 `20-prose.js:187 markText()`）：把正文里每句「…」包成
 *  `.mk.dlg`／`.mk.inner`（样式在逐字节件 `shell-legacy-1.css:198-199`·下划线取 `--spk`）。
 *  口径：说话人与 kind 取这一段的 `dialogues` 里 `text` 对上的那一句；对不上就按普通台词给（`dlg`），
 *        `kind === 'inner'` 的那几句改走虚线。 */
export function markTextHtml(row: ProseRowView): string {
    const known = new Map<string, DialogueScan>();
    for (const line of row.dialogues) {
        if (line.text !== '') {
            known.set(line.text, line);
        }
    }
    return row.text.replace(/「[^「」]*」/g, (quote) => {
        const inner = quote.slice(1, -1);
        if (inner.trim() === '') {
            return escText(quote);
        }
        const hit = known.get(inner);
        const kind = hit?.kind === 'inner' ? 'inner' : 'dlg';
        const speaker = hit?.speaker ?? '';
        return (
            `<span class="mk ${kind}" style="--spk:${spkDefault}" data-mk="${kind}"` +
            (speaker === '' ? '' : ` data-spk="${attrEsc(speaker)}"`) +
            ` data-v="${attrEsc(inner)}">${escText(quote)}</span>`
        );
    });
}

function layerStripHtml(slice: ProseSlice, done: number, stale: number): string {
    const tip =
        `正文真源＝章节创作/${slice.chapter}正文.json（段 ${slice.stats.paras} · 字 ${slice.stats.chars} · 台词 ${slice.stats.dlg}）` +
        '\n重算只重算每段的内容指纹与章级统计，不改正文一个字';
    return (
        '<div class="pv-layer" title="' +
        tip.replace(/"/g, '&quot;') +
        '">' +
        '<span class="pv-layer-k">正文</span><b>段 ' +
        slice.stats.paras +
        '</b>' +
        '<span class="pv-layer-m">字 ' +
        slice.stats.chars +
        ' · 台词 ' +
        slice.stats.dlg +
        '</span>' +
        '<span class="pv-layer-v" title="这一屏里生效验收态为 ☑ 的段数（含你自己判的、继承自锚拍的、归档与批注派生的）·在段上点 ✓ 判那一段">验收 ' +
        done +
        '/' +
        slice.rows.length +
        '</span>' +
        (stale ? `<span class="pv-layer-v stale">${stale} 段已改动需复核</span>` : '') +
        '<button class="act" data-pscan="1" type="button" disabled title="这一版还没接旧的重算口（POST /api/studio/prose·重算段指纹与章级统计）·要用的请先在台账 §6.3 那条上点头">重算</button></div>'
    );
}

/** 「正文」面的整块 markup（含头部条与末尾「＋ 新段」）。 */
export function proseFaceHtml(args: ProseFaceArgs): string {
    const { slice, beatIdByPid, selIndex } = args;
    if (!args.hasBody) {
        return (
            '<div class="dempty dguide"><b>本章暂未生成正文。</b><span>先确认剧本是否生成？后续可以根据剧本创建正文。</span>' +
            '<button class="act pri" data-goto-mode="beat" type="button">去剧情 · 逐拍创建正文</button></div>'
        );
    }
    let done = 0;
    let stale = 0;
    for (const row of slice.rows) {
        if (deskStateKey(row) === 'ok') {
            done++;
        }
        if (row.reviewStale) {
            stale++;
        }
    }
    const rows = slice.rows
        .map((row, i) => {
            const st = deskStateKey(row);
            const act = deskParaAction(row);
            const cls = st === 'ok' ? 'ok' : st === 'proc' ? 'proc' : st === 'no' ? 'no' : 'todo';
            const anchor = beatIdByPid.get(row.paraId);
            const cur = i === selIndex;
            return (
                `<div class="pv-row ${cls}${row.reviewStale ? ' stale' : ''}${cur ? ' sel' : ''}" ` +
                `data-pi="${i}" data-pid="${row.paraId}" tabindex="0"${cur ? ' aria-current="true"' : ''}>` +
                '<div class="pv-gut">' +
                `<span class="pv-no">¶${row.paraIndex}</span>` +
                `<span class="pv-st ${cls}${row.reviewStale ? ' stale' : ''}" title="${deskStateTip(row, beatIdByPid)}">${deskStateWord(row)}${row.reviewStale ? '·已改动' : ''}</span>` +
                (anchor !== undefined && anchor !== ''
                    ? `<button class="pv-bt" data-jb="${anchor}" type="button" title="这一段的锚拍 ${anchor}：点去剧情面">${anchor}</button>`
                    : '') +
                (row.openNoteCount
                    ? `<span class="pv-nt" title="${row.openNoteCount} 条批注">${row.openNoteCount}</span>`
                    : '') +
                '</div>' +
                `<p class="pv-tx">${markTextHtml(row)}</p>` +
                `<div class="pv-acts"><button class="pv-acc${st === 'ok' || st === 'no' ? ' on' : ''}${st === 'no' ? ' no' : ''}" data-pacc="${i}" type="button" title="${act.tip}">${act.lab}</button>` +
                '<div class="pv-act">' +
                `<button class="act" data-pnote="${i}" type="button" title="给这一段写批注">＋</button>` +
                `<button class="act" data-pedit="${i}" type="button" title="改这一段正文">✎</button>` +
                '</div></div></div>'
            );
        })
        .join('');
    return (
        layerStripHtml(slice, done, stale) +
        (rows
            ? `${rows}<button class="d-addrow" data-newpara="1" type="button" title="在「${escText(slice.chapter)}」继续落笔">＋ 新段<span>这一章接着写</span></button>`
            : '<div class="dempty">这一筛下没有段落。</div>')
    );
}

function escText(value: string): string {
    return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
