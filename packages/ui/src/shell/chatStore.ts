/** AI 会话窗口对话流（右栏 `.ar-chat` 那一块）的本机存与复原。
 *  使用时机：`shell/aiRailChat.ts` 建栏时接回上一次那份流，之后每次流改动（投递／回执／回话／系统行／清空）落一份。
 *  为什么要有这一件：对话流原先只在页面内存里——发出去一笔紧接着刷新，自己那条就没了
 *           （插件重连时只补投最近一次 AI 回件，不补投自己发的那一笔），整栏看着像丢了记录。
 *           与引用芯片清单（`quoteStore.ts`）同一口径：存本机，刷新、关标签、重开浏览器都还在。
 *  口径：整条存（含 `askId` 与四态）——刷新后迟到的投递回执仍按 `askId` 对得上号、照常落定；
 *        存时还在 `sending` 的那一笔，接回来时改成「说不清」（旧页上的回执定时器随刷新没了·回执后到仍能覆盖落定）；
 *        AI 回件带原毫秒时刻 `atMs`——接回来时按它种去重表，插件补投的同一回件不重复落。
 *  限制：存不进去不抛（`uiState.localSet` 已吞）·接回来形状不对的条目当没有（不猜）。 */
import { localGet, localSet } from '@ui/common/uiState';
import type { AskState, ChatEntry, ChatRef } from '@ui/shell/aiRailChat';

const chatKey = 'novel-platform:chat';

/** 对话流最多留这么多条（旧 `CHAT.length > 200` 同尺）——内存流与本机存共用这一把尺。 */
export const keepMax = 200;

const stateValues: readonly AskState[] = ['sending', 'sent', 'failed', 'replied', 'noack', 'silent'];

function textOf(value: unknown): string {
    return typeof value === 'string' ? value : '';
}

/** 一条的引用清单（只认带 `path` 的·形状不对的条目丢掉）。 */
function refsOf(value: unknown): ChatRef[] {
    if (!Array.isArray(value)) {
        return [];
    }
    const refs: ChatRef[] = [];
    for (const item of value) {
        if (typeof item !== 'object' || item === null) {
            continue;
        }
        const row = item as Record<string, unknown>;
        const path = textOf(row['path']);
        if (path === '') {
            continue;
        }
        refs.push({ path, label: textOf(row['label']), kind: textOf(row['kind']) });
    }
    return refs;
}

/** 接回上一次那份对话流（没存过或整份存坏了回空数组·只留最近 `keepMax` 条）。 */
export function loadSavedChat(): ChatEntry[] {
    const raw = localGet(chatKey);
    if (raw === '') {
        return [];
    }
    try {
        const list: unknown = JSON.parse(raw);
        if (!Array.isArray(list)) {
            return [];
        }
        const entries: ChatEntry[] = [];
        for (const item of list.slice(-keepMax)) {
            if (typeof item !== 'object' || item === null) {
                continue;
            }
            const row = item as Record<string, unknown>;
            const by = textOf(row['by']);
            if (by !== 'me' && by !== 'ai' && by !== 'sys') {
                continue;
            }
            const text = textOf(row['text']);
            if (text === '') {
                continue;
            }
            const state = stateValues.find((value) => value === textOf(row['state']));
            if (state === undefined) {
                continue;
            }
            entries.push({
                by,
                who: textOf(row['who']),
                at: textOf(row['at']),
                text,
                refs: refsOf(row['refs']),
                askId: textOf(row['askId']),
                sid: textOf(row['sid']),
                to: textOf(row['to']),
                state,
                reason: textOf(row['reason']),
                atMs: Number(row['atMs']) || 0,
            });
        }
        return entries;
    } catch {
        return [];
    }
}

/** 落一份（存不进去只影响下一局的开局态·不拦这一屏）。 */
export function saveChat(entries: readonly ChatEntry[]): void {
    localSet(chatKey, JSON.stringify(entries.slice(-keepMax)));
}
