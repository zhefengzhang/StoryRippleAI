/** 右栏会话框的两套弹出层接线（§4 M-b）：`/` 引 skill、`@` 引内容。
 *  使用时机：`shell/aiRail.ts` 建好输入框与对话区之后调 `createRailPickers()`，拿到 `submit()`／`onInput()`／
 *            `onKey()`／`destroy()` 四个出口自己用。
 *  为什么单起一件：两套面板抢同一个输入框的 `keydown`、方向键、回车、Esc 与光标，接线必须一处写全
 *            （旧平台也是同一处判：`tools/web/99b-layer.js:1053`「skill 面板开着时先吃方向键／回车／Tab／Esc：
 *            这时的 ↵ 是『引用』不是『发送』」）。拆成两件各接一半就会互相抢。
 *  口径（五条抢占规则）：
 *    ① 面板开着时 `↑↓`／`↵`／`Tab`／`Esc` 先归面板（`↵` 是「选中」不是「发送」）；
 *    ② 面板开着时 `Ctrl+Enter` 仍发送（这一条不被抢）；
 *    ③ 裸 `Enter` 在面板开着时不发送——两套面板都把 `↵` 吃掉（`skillPicker`／`atPicker` 的 `onKey` 回 true）；
 *    ④ `Esc` 关面板并还原输入框原文（`@` 那套还原到触发前）；
 *    ⑤ 面板关掉之后键位全部回到原来的行为（`onKey` 一个都不认）。
 *  限制：`/` 选中的 skill 只进输入框上方那枚芯片，发出去时按旧口径拼成「引用 skill：/目录名（简名）· 原话」；
 *        六条快捷指令只把词写回输入框，不做页面动作（建书的写回口不在这一栏·建章走章轨的「＋ 新章」直建·不假装能办）。 */

import { createAtPicker, type AtPicker } from '@ui/shell/atPicker';
import { createSkillChip, type SkillChip } from '@ui/shell/skillChip';
import { createSkillPicker, type SkillPicker } from '@ui/shell/skillPicker';
import type { UiContext } from '@ui/common/panelSlot';

export interface RailPickersDeps {
    /** 弹出层挂哪儿＝`.ar-inwrap`（`.ar-sk` 靠这一格 `bottom:100%` 定位）。 */
    host: HTMLElement;
    /** 会话框本体（`#ar-in`）。 */
    input: HTMLTextAreaElement;
    /** 已引用 skill 的芯片挂哪儿（输入框上方那一行）。 */
    chipHost: HTMLElement;
    /** 对话区（面板一开，空态引导让位：`chat.node` 摘／挂 `dim`）。 */
    chatNode: HTMLElement;
    ctx: UiContext;
}

export interface RailPickers {
    /** 输入框任何改动之后调（两套面板各自决定弹不弹）。 */
    onInput(): void;
    /** 输入框 `keydown`：面板吃着这一下就回 true（调用侧别再做自己的键位）。 */
    onKey(event: KeyboardEvent): boolean;
    /** 发出去之前：把已引用的 skill 拼成话头（旧口径「引用 skill：/目录名（简名）· 原话」）。 */
    wrap(text: string): string;
    /** 发出去之后：清掉 skill 芯片（与引用芯片同一次清）。 */
    clear(): void;
    destroy(): void;
}

export function createRailPickers(deps: RailPickersDeps): RailPickers {
    const { host, input, ctx, chatNode } = deps;
    const dim = (open: boolean): void => {
        chatNode.classList.toggle('dim', open);
    };
    const skillChip: SkillChip = createSkillChip({
        host: deps.chipHost,
        onDrop: () => {
            skillPicker.clearRef();
        },
    });
    const skillPicker: SkillPicker = createSkillPicker({
        host,
        input,
        atOpen: () => atPicker.open(),
        closeAt: () => {
            atPicker.sync();
        },
        onDim: dim,
        onRef: (changed) => {
            skillChip.paint(changed ? skillPicker.ref() : null);
        },
    });
    const atPicker: AtPicker = createAtPicker({
        host,
        input,
        ctx,
        skillOpen: () => skillPicker.open(),
        closeSkill: () => {
            skillPicker.sync();
        },
        onDim: dim,
    });

    /** 技能取不到这件事要说一次就够（不多敲状态条）。 */
    let warned = '';

    return {
        onInput(): void {
            skillPicker.sync();
            atPicker.sync();
            const why = skillPicker.lastError();
            if (why !== '' && why !== warned) {
                warned = why;
                ctx.notify(why, 'warn');
            }
        },
        onKey(event: KeyboardEvent): boolean {
            return skillPicker.onKey(event) || atPicker.onKey(event);
        },
        wrap(text: string): string {
            const ref = skillPicker.ref();
            if (ref === null || text === '') {
                return text;
            }
            return `引用 skill：/${ref.name}（${ref.alias}）· ${text}`;
        },
        clear(): void {
            skillPicker.clearRef();
        },
        destroy(): void {
            skillPicker.destroy();
            atPicker.destroy();
            skillChip.destroy();
        },
    };
}
