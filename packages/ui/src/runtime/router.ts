/** 路由＝地址栏与「哪一屏·哪一章」之间的换算与写入（`runtime` 层：与导航框架无关的纯换算）。
 *  使用时机：壳开局按地址栏定屏与章（`panelIdFromUrl()`／`chapterFromUrl()`）；换屏与换章把当前位写回
 *            地址栏（`writeUrl()`）；右栏「定位」与会话侧插件的 `flow:locate` 都落进这里那一条 `goto()`。
 *  口径：屏＝`?w=` 优先（旧写法）→ 路径 `/desk` → hash `#desk`；章＝`?c=` 也认旧的 `?chapter=`·
 *        `18`／`第18章` 都收（`toChapterRef` 归一·认不出回空串＝不抢当前章）；
 *        写地址栏只 `history.replaceState`（不留历史条目·后退键不会一屏一屏退）；
 *        `?face=`／`?beat=` 由台面自己认（`desk/deskBar.ts` 的开局判序与 `desk/deskLocate.ts` 的落点）·
 *        这里只负责把它们写进栏里并叫台面重挂或在原地接。
 *  限制：这一件不持状态、不挂监听——当前屏与当前章由调用侧给，落点能不能在原地接住也由调用侧回答。
 *        它只认地址栏（`window.location` 与 `history`），不认业务切片。 */
import { toChapterRef } from '@contracts';
import type { PanelModule } from '@ui/common/panelSlot';
import type { EmbedTarget } from '@ui/shell/embed';

/** 面板定位写在查询里（`?w=prose`）·旧写法优先；也认路径（`/prose`）与 hash（`#prose`）。 */
export function panelIdFromUrl(): string {
    const fromQuery = new URLSearchParams(window.location.search).get('w') ?? '';
    if (fromQuery !== '') {
        return fromQuery;
    }
    const fromPath = window.location.pathname.replace(/^\/+|\/+$/g, '');
    if (fromPath !== '' && fromPath !== 'index.html' && !fromPath.includes('.')) {
        return fromPath;
    }
    return window.location.hash.replace(/^#/, '');
}

/** 章号写在查询里（`?c=第16章`·也认 `16` 与旧的 `?chapter=`）：链接能直达「某一章的某一屏」。 */
export function chapterFromUrl(): string {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('c') ?? params.get('chapter') ?? '';
    return raw === '' ? '' : (toChapterRef(raw) ?? '');
}

/** 把当前位写回地址栏（换屏与换章都走这一条·只 `replaceState`）。 */
export function writeUrl(activeId: string, chapter: string): void {
    const url = new URL(window.location.href);
    url.searchParams.set('w', activeId);
    if (chapter !== '') {
        url.searchParams.set('c', chapter);
    }
    window.history.replaceState(null, '', url);
}

export interface DeepLinkDeps {
    /** 当前章（空串＝还没定下来）。 */
    currentChapter(): string;
    /** 换章＝走壳那一条 `ChapterChoice.set`（订阅者与地址栏都跟着走）。 */
    setChapter(next: string): void;
    /** 当前挂着的屏（没挂＝null）：它能在原地接住落点就不重挂。 */
    currentPanel(): PanelModule | null;
    /** 重挂那一屏。 */
    mount(panel: string): void;
}

export interface DeepLink {
    goto(target: EmbedTarget): void;
}

export function createDeepLink(deps: DeepLinkDeps): DeepLink {
    return {
        /** 深链落点＝换屏＋换面＋换章＋落那一拍（右栏「定位」与会话侧插件的 `flow:locate` 共用这一条）。
         *  已经挂着的屏先让它在原地接（`PanelModule.locate`）：重挂会把屏头那一行（章轨＋四面页签）拆了重建＝点一下闪一下。 */
        goto(target: EmbedTarget): void {
            const url = new URL(window.location.href);
            url.searchParams.set('w', target.panel);
            if (target.face !== '') {
                url.searchParams.set('face', target.face);
            }
            if (target.beat === '') url.searchParams.delete('beat');
            else url.searchParams.set('beat', target.beat);
            window.history.replaceState(null, '', url);
            const chapterMoved = target.chapter !== '' && target.chapter !== deps.currentChapter();
            if (chapterMoved) {
                deps.setChapter(target.chapter);
            }
            // 换章之后再看当前屏：`setChapter` 可能已经把这一屏换掉了（不认章的屏会被重挂）。
            const current = deps.currentPanel();
            const taken = current !== null && current.id === target.panel && current.locate?.(target) === true;
            // 这一屏没接住（或不是当前屏）才重挂：认章的屏换章只重取不重挂。
            if (!taken && (!chapterMoved || current?.chapterLocal === true)) {
                deps.mount(target.panel);
            }
        },
    };
}
