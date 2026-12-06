/** 资产卡卡头那一段元信息（归属／类别／别名／首现／准入）＝与卡名、种类下拉同一行的一段。
 *  使用时机：`assets/assetsCard.ts` 每次取到新卡面时调一次（开卡／写完重取／切完种类都要换这一段）。
 *  口径：库与区从卡面路径认（`资产库/<库>/<区>/<档>`），没有这一前缀的（故事图谱试点那几棵）退到件里的
 *        `lib`／`area`；类别／别名／首现章读事实档的同名字段，没填就摆「未记」（不猜、不从别处凑）。
 *        准入状态是「区」的那句人话，四档跟 `assetAreas` 走：已入文＝进图·待入文＝已设计未出场·
 *        候选＝不得原样进稿·序章试点＝不参与准入；长句只放在悬停提示上。
 *        档的路径不上屏（负责人 2026-11-27 定）：路径只在悬停与改动史里用得到。
 *  限制：样式在 `styles/assetsCard.css` 的 `#acmeta` 那一段（颜色只吃已声明的令牌）；屏面不出英文与端点名。 */
import type { AssetCardView, FactDoc } from '@contracts';
import { docTypeOf, factDocSchema } from '@contracts';
import { amArea, amKv, amLib, amSlash, amState, amTag } from '@ui/assets/assetsView.css';

/** 区的一档：屏面上的短词、悬停那句口径。 */
interface AreaState {
    readonly word: string;
    readonly tip: string;
}

/** 四区的短词与色档（键＝`assetAreas` 那一套受控词）。圆点与短词的颜色在 `styles/assetsCard.css` 里按 `data-area` 挂。 */
const areaStates: Record<string, AreaState> = {
    已入文: { word: '进图', tip: '已入文：正文已在写，这一档进图（图谱读得到这张卡）' },
    待入文: { word: '已设计未出场', tip: '待入文：设计已登记、正文还没出场，这一档不进图' },
    候选: {
        word: '不得原样进稿',
        tip: '候选：外部素材与提案·未经负责人裁定不得原样进大纲与正文（先二创再转正）',
    },
    序章试点: { word: '不参与准入', tip: '序章试点：故事图谱的试点档，不参与五库三区的准入' },
};

/** 区认不出时那一格（路径既不在五库三区里、件里也没有 `area`）。 */
const unknownArea: AreaState = { word: '未记', tip: '这一份的区认不出（路径不在五库三区里）' };

/** 路径里的库与区（`资产库/<库>/<区>/…`）；不是这一形就回空串（调用方退到件里的字段）。 */
function pathAxes(rel: string): { lib: string; area: string } {
    const parts = rel.split('/');
    if (parts[0] !== '资产库' || parts.length < 4) {
        return { lib: '', area: '' };
    }
    return { lib: parts[1] ?? '', area: parts[2] ?? '' };
}

/** 件里那一份事实档（json 载体且形状认得出才是；旧五库形状与 md 载体回 null）。 */
function factOf(card: AssetCardView): FactDoc | null {
    if (card.carrier !== 'json' || card.fields === null || docTypeOf(card.fields) !== 'fact') {
        return null;
    }
    const parsed = factDocSchema.safeParse(card.fields);
    return parsed.success ? parsed.data : null;
}

/** 一枚弱键值（标签小一号退一档；没有值就摆一格淡色横线）。 */
function badge(label: string, value: string, tip: string): HTMLElement {
    const node = document.createElement('span');
    node.className = amKv;
    node.title = tip;
    const key = document.createElement('i');
    key.textContent = label;
    const val = document.createElement('b');
    val.className = value === '' ? 'none' : 'clip';
    val.textContent = value === '' ? '未记' : value;
    node.append(key, val);
    return node;
}

/** 入文状态那一枚（靠右的有色胶囊；整句口径走悬停提示）。 */
function stateMark(area: string): HTMLElement {
    const state = areaStates[area] ?? unknownArea;
    const node = document.createElement('span');
    node.className = amState;
    node.dataset.area = area;
    node.title = state.tip;
    const dot = document.createElement('b');
    const word = document.createElement('span');
    word.textContent = state.word;
    node.append(dot, word);
    return node;
}

/** 别名那一格的字（最多列三个，剩下的折成「等 N 个」——别名一多会把这一行挤断）。 */
function aliasText(doc: FactDoc | null): string {
    if (doc === null || doc.aliases.length === 0) {
        return '';
    }
    if (doc.aliases.length <= 3) {
        return doc.aliases.join('、');
    }
    return `${doc.aliases.slice(0, 3).join('、')} 等 ${doc.aliases.length} 个`;
}

/** 别名那一格的悬停提示（全名都在这·屏上摆不下不丢）。 */
function aliasTip(doc: FactDoc | null): string {
    if (doc === null || doc.aliases.length === 0) {
        return '正文里也叫得出的名字（这一张还没填）';
    }
    return `正文里也叫得出的名字：${doc.aliases.join('、')}`;
}

/** 重画这一行（`card === null` ＝清空并收起：开卡那一瞬上一张卡的信息不该留在屏上，也不该空着一条边）。 */
export function paintCardMeta(host: HTMLElement, card: AssetCardView | null): void {
    host.replaceChildren();
    host.hidden = card === null;
    if (card === null) {
        return;
    }
    const doc = factOf(card);
    const axes = pathAxes(card.path);
    const lib = axes.lib !== '' ? axes.lib : (doc?.lib ?? '');
    const area = axes.area !== '' ? axes.area : (doc?.area ?? '');
    /* 归属读成一枚面包屑：库／区（没有库就不摆斜线）。 */
    const origin = document.createElement('span');
    origin.title = '这张卡落在哪一库哪一区（路径上的两轴）';
    if (lib !== '') {
        const libNode = document.createElement('span');
        libNode.className = amLib;
        libNode.textContent = lib;
        origin.append(libNode);
    }
    if (lib !== '' && area !== '') {
        const slash = document.createElement('span');
        slash.className = amSlash;
        slash.textContent = '／';
        origin.append(slash);
    }
    if (area !== '') {
        const areaNode = document.createElement('span');
        areaNode.className = amArea;
        areaNode.textContent = area;
        origin.append(areaNode);
    }
    if (lib === '' && area === '') {
        origin.className = amArea;
        origin.textContent = '归属未记';
    }
    host.append(origin);
    const category = doc?.category ?? '';
    if (category !== '') {
        const tag = document.createElement('span');
        tag.className = amTag;
        tag.title = '库内细分（旧的「类别」轴）';
        tag.textContent = category;
        host.append(tag);
    }
    host.append(
        badge('别名', aliasText(doc), aliasTip(doc)),
        badge('首现', doc?.firstChapter ?? '', '第一次出场的那一章')
    );
    host.append(stateMark(area));
}

/** 卡头那一段（库／区、类别、别名、首现、准入状态）：与卡名、种类下拉同一行，不另占一条带子。 */
export function createCardMeta(): { element: HTMLElement; paint(card: AssetCardView | null): void } {
    const element = document.createElement('div');
    element.className = 'acmeta';
    element.id = 'acmeta';
    /* 还没取到卡面时整段收起：空着一段看着像没加载完。 */
    element.hidden = true;
    return {
        element,
        paint(card) {
            paintCardMeta(element, card);
        },
    };
}
