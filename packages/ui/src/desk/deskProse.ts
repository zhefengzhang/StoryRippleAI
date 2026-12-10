/** 台面的「正文」面（旧 `paintProseList()`＋`layerOf()` 逐块照搬·真源 `tools/web/99b-layer.js:4911-5037`）。
 *  使用时机：台面 `.dtbar` 选到「正文」时把行拼进 `#d-list`。
 *  口径：生效验收态一律读服务端投影（`reviewState`／`reviewSource`／`reviewStale`），这里不重算（§十七 3）；
 *        段上那一枚动作按「生效态＋是不是自己判的」给（归档与批注派生的「已验收」不能靠再点一下撤销）；
 *        正文条上那两枚「导出本章／导出本书」走 `POST /api/prose/export`：先弹系统文件夹窗让用户挑保存处，再把正文写成 UTF-8 的 txt（本章＝这一章·本书＝当前这本书按章号升序拼成一份）；
 *        正文条上的章节名（作者 2026-12-03 提：这一面原本没地方看与改章节名称）＝正文件 `title` 那一格：
 *        有名字直接显、没名字显「未命名」；点旁边那枚「命名」进就地框（Enter 保存／Esc 与点框外退回）·走 `POST /api/prose/title`；
 *        导出只往外写文件，不改正文数据件。 */
import type { ProseRowView, ProseSlice } from '@contracts';
import { guide as guideCls } from '@ui/desk/deskGuide.css';
import { addRow, addRowHint } from '@ui/design-system/addRow.css';
import {
    acts,
    accept,
    editBtn,
    gutter,
    layerKey,
    layerMeta,
    layerStrip,
    layerVerdict,
    line1,
    line2,
    noteBtn,
    paraNo,
    paraRow,
    status,
    tagBtn,
    text,
    titleBtn,
    titleKey,
    titleSep,
    titleText,
} from '@ui/desk/deskProse.css';

/** 正文面要的是整片（含章级统计）：取到过就用取到的，没取到就用手上的行拼一份占位（不多打一次请求）。 */
export function proseFaceOf(paras: readonly ProseRowView[], last: ProseSlice | null, chapter: string): ProseSlice {
    return (
        last ?? {
            chapter,
            title: '',
            rows: [...paras],
            stats: { chars: 0, paras: paras.length },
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

/** 正文一段的文字（HTML 转义后）：正文面只摆文字本体，不再把引号包成带下划线的台词标记
 *  （负责人 2026-11-28 定：正文里不画台词／心理下划线——那一族标记已从正文件与契约退出）。
 *  引号仍原样留在文字里，读者照样看得见是谁在说话。 */
export function paraTextHtml(row: ProseRowView): string {
    return escText(row.text);
}

function layerStripHtml(slice: ProseSlice, done: number, stale: number): string {
    const tip =
        `正文真源＝章节创作/${slice.chapter}正文.json（段 ${slice.stats.paras} · 字 ${slice.stats.chars}）` +
        '\n导出本章＝把这一章正文存成 UTF-8 的 txt·导出本书＝当前这本书的正文按章号升序拼成一份 txt（都是先选保存文件夹·一行一段·段间不空行）' +
        '\n章节名存在正文件的 title 那一格（导出 txt 的章标题行就认它）·点「命名」或按 T 就地改';
    const rawTitle = slice.title.trim();
    const hasTitle = rawTitle !== '';
    const title = hasTitle ? rawTitle : '未命名';
    const titleTip = hasTitle
        ? '这一章的章节名（写进正文件的 title·导出 txt 的章标题行就认它）·点旁边「命名」或按 T 就地改'
        : '这一章还没有章节名（导出 txt 里只出章号）·点旁边「命名」或按 T 起个名';
    const titleHtml =
        `<span class="${titleKey}">${escText(slice.chapter)}</span>` +
        `<span class="${titleText}${hasTitle ? '' : ' empty'}" title="${titleTip.replace(/"/g, '&quot;')}">${escText(title)}</span>` +
        `<button class="${titleBtn}" data-pv-title="1" type="button" title="就地改这一章的章节名（Enter 保存·Esc 或点框外退回·写回前自动备份·T 键同这一钮）">命名</button>` +
        `<span class="${titleSep}"></span>`;
    return (
        `<div class="${layerStrip}" title="` +
        tip.replace(/"/g, '&quot;') +
        '">' +
        `<span class="${layerKey}">正文</span><b>段 ` +
        slice.stats.paras +
        '</b>' +
        `<span class="${layerMeta}">字 ` +
        slice.stats.chars +
        '</span>' +
        `<span class="${layerVerdict}" title="这一屏里生效验收态为 ☑ 的段数（含你自己判的、继承自锚拍的、归档与批注派生的）·在段上点 ✓ 判那一段">验收 ` +
        done +
        '/' +
        slice.rows.length +
        '</span>' +
        (stale ? `<span class="${layerVerdict} stale">${stale} 段已改动需复核</span>` : '') +
        titleHtml +
        '<button class="act" data-pexport-book="1" type="button" title="把当前这本书的正文导出成一份 txt（按章号升序拼·没正文件的章跳过）：先选保存文件夹·UTF-8·一行一段·段间不空行">导出本书</button>' +
        '<button class="act" data-pexport="1" type="button" title="把这一章正文导出成 txt：先选保存文件夹·UTF-8·一行一段·段间不空行">导出本章</button></div>'
    );
}

/** 正文面整块落 DOM（台面只给节点与数据·排法与 markup 全在这一件）。 */
export function renderProseFace(
    host: HTMLElement,
    paras: readonly ProseRowView[],
    last: ProseSlice | null,
    chapter: string,
    beatIdByPid: Map<string, string>,
    selIndex: number,
    hasBody: boolean
): void {
    host.innerHTML = proseFaceHtml({
        slice: proseFaceOf(paras, last, chapter),
        beatIdByPid,
        selIndex,
        hasBody,
    });
}

/** 「正文」面的整块 markup（含头部条与末尾「＋ 新段」）。 */
export function proseFaceHtml(args: ProseFaceArgs): string {
    const { slice, beatIdByPid, selIndex } = args;
    if (!args.hasBody) {
        return (
            `<div class="dempty ${guideCls}"><b>本章暂未生成正文。</b><span>先确认剧本是否生成？后续可以根据剧本创建正文。</span>` +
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
                `<div class="${paraRow} ${cls}${row.reviewStale ? ' stale' : ''}${cur ? ' sel' : ''}" ` +
                `data-pi="${i}" data-pid="${row.paraId}" tabindex="0"${cur ? ' aria-current="true"' : ''}>` +
                `<div class="${gutter}">` +
                `<span class="${line1}">` +
                `<span class="${paraNo}">第${row.paraIndex}段</span>` +
                (anchor !== undefined && anchor !== ''
                    ? `<button class="${tagBtn}" data-jb="${anchor}" type="button" title="这一段的锚拍 ${anchor}：点去剧情面">${anchor}</button>`
                    : '') +
                '</span>' +
                `<span class="${line2}">` +
                `<span class="${status} ${cls}${row.reviewStale ? ' stale' : ''}" title="${deskStateTip(row, beatIdByPid)}">${deskStateWord(row)}${row.reviewStale ? '·已改动' : ''}</span>` +
                '</span>' +
                '</div>' +
                `<p class="${text}">${paraTextHtml(row)}</p>` +
                '<div class="' +
                acts +
                '">' +
                // 三枚竖向堆叠（负责人 2026-11-29 定：`＋` 删了·`✎` 改成文字钮「修改」）：验收／看批注／修改
                `<button class="${accept}${st === 'ok' || st === 'no' ? ' on' : ''}${st === 'no' ? ' no' : ''}" data-pacc="${i}" type="button" title="${act.tip}">${act.lab}</button>` +
                // 这一段挂着未收口批注才给这一枚：点开只看这一段的批注
                (row.openNoteCount
                    ? `<button class="${noteBtn}" data-pview="${i}" type="button" title="这一段挂着 ${row.openNoteCount} 条待处理批注：点这里看这一段的正文批注并就地管">看批注 ${row.openNoteCount}</button>`
                    : '') +
                `<button class="${accept} ${editBtn}" data-pedit="${i}" type="button" title="改这一段正文（开改稿抽屉·Ctrl+S 写回·Esc 收起）">修改</button>` +
                '</div></div>'
            );
        })
        .join('');
    return (
        layerStripHtml(slice, done, stale) +
        (rows
            ? `${rows}<button class="${addRow}" data-newpara="1" type="button" title="在「${escText(slice.chapter)}」继续落笔">＋ 新段<span class="${addRowHint}">这一章接着写</span></button>`
            : '<div class="dempty">这一筛下没有段落。</div>')
    );
}

function escText(value: string): string {
    return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
