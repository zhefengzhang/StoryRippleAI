/** 正文面的章节名＝看与改（作者 2026-12-03 提：这一面原本没地方查看和更改章节名称）。
 *  使用时机：正文条上那枚「命名」（`deskProse.ts` 画的 `data-pv-title`）与 `T` 键（`deskKeys`）都调 `open()`；
 *            台面挂载时建一份（`deskPanel`），卸载不需要特别收尾——就地框由 `common/inlineEdit` 统一收。
 *  口径：章节名存在正文件 `title` 那一格（导出 txt 的章标题行、阅读屏都读它）；章号 `第N章` 是文件身份，不在这里改；
 *        就地框走共用那一族（`common/inlineEdit`：Enter 保存、Esc 与点框外退回、与原文一样＝不提交）；
 *        写回走 `POST /api/prose/title`（锁＝正文切片的整件 `rev`·409 走共用冲突条·写前服务端自动备份）。
 *  限制：一次只开一个框（共用件自己保证）；没落正文的章这一面本来就不画正文条（`hasBody` 那一道），
 *        所以这里不处理「件还没有」的情形——真没有时写回会回 404 并显性报错。 */
import { handleWriteFailure } from '@ui/common/conflictBar';
import { startInlineEdit } from '@ui/common/inlineEdit';
import type { UiContext } from '@ui/common/panelSlot';
import { requestApi } from '@ui/common/requestApi';
import { layerStrip, titleText } from '@ui/desk/deskProse.css';

export interface DeskTitleEditDeps {
    ctx(): UiContext | null;
    chapter(): string;
    /** 写成之后台面重取（标题与导出、章轨都跟着走）。 */
    reload(): void;
    /** 冲突条上「先重取」。 */
    refresh(): void;
}

export interface DeskTitleEdit {
    /** 开就地框（`pencil`＝点到的那枚「命名」；没给就按页面上那一枚找）。 */
    open(pencil?: HTMLElement | null): void;
}

export function createDeskTitleEdit(deps: DeskTitleEditDeps): DeskTitleEdit {
    async function save(title: string, rev: string, force: boolean): Promise<void> {
        const ctx = deps.ctx();
        if (ctx === null) {
            return;
        }
        try {
            const out = await requestApi('POST /api/prose/title', {
                chapter: deps.chapter(),
                title,
                rev,
                ...(force ? { force: true } : {}),
            });
            ctx.notify(
                `本章章节名已写成「${out.title}」（写前已备份 ${out.backupRel === '' ? '无' : out.backupRel}）`,
                'info'
            );
            deps.reload();
        } catch (error) {
            const conflicted = handleWriteFailure(error, {
                notify: (message, level) => deps.ctx()?.notify(message, level),
                forceRetry: () => void save(title, rev, true),
                reload: () => deps.refresh(),
                anchor: () => document.querySelector(`.${layerStrip}`),
            });
            if (!conflicted) {
                ctx.notify(error instanceof Error ? error.message : String(error), 'error');
            }
        }
    }

    return {
        open(pencil?: HTMLElement | null): void {
            const ctx = deps.ctx();
            const btn = pencil ?? document.querySelector<HTMLElement>('[data-pv-title]');
            const label = document.querySelector<HTMLElement>(`.${titleText}`);
            if (ctx === null) {
                return;
            }
            if (btn === null || label === null) {
                // 只有正文面才有正文条：在别的面按 T 就说一句去哪一面，不静默。
                ctx.notify('这一屏没有正文条：先在台面切到「正文」面（或按 4）再改章节名', 'warn');
                return;
            }
            // 初值与锁都从切片取（缓存里那份·不为此多打一次请求）：标题＝正文件 title·rev＝整件指纹。
            void ctx.store.loadAs('prose', { chapter: deps.chapter() }).then((slice) => {
                const rev = slice.rev ?? '';
                const initial = (slice.title ?? '').trim();
                startInlineEdit({
                    original: label,
                    value: initial,
                    multiline: false,
                    button: btn,
                    title: '就地改章节名：Enter 保存、Esc 取消·点框外丢弃改动（写回前自动备份）',
                    onCommit(value: string): void {
                        const next = value.trim();
                        if (next === '') {
                            ctx.notify('章标题不得清空（这一章要有个名字）', 'warn');
                            return;
                        }
                        void save(next, rev, false);
                    },
                });
            });
        },
    };
}
