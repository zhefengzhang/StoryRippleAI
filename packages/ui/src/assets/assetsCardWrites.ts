/** 资产卡抽屉的写回与改动史＝从 `assetsCard.ts` 拆出来的一件（旧行为真源 `tools/web/30-assets.js:160-204`）。
 *  口径：保存走 `POST /api/assetfile`（锁＝这张卡的全文指纹·一件一实体）·删除走 `POST /api/fileop`
 *        （二次确认在调用侧·端口把件归档进备份目录下的 删除/·引用未闭合会拦住）·改动史走 `GET /api/history`；
 *        409 一律走共用冲突提示条（先重取／已提醒过仍要写入两条出路·判 2）。 */
import type { AssetCardView } from '@contracts';
import { handleWriteFailure } from '@ui/common/conflictBar';
import type { UiContext } from '@ui/common/panelSlot';
import { requestApi } from '@ui/common/requestApi';

export interface CardWritesDeps {
    ctx: UiContext;
    /** 那张 `.sheet`（冲突提示条钉在底栏那一行）。 */
    sheet: HTMLElement;
    /** `.sb`：编辑页签里的 textarea 在这儿面。 */
    body: HTMLElement;
    save: HTMLButtonElement;
    del: HTMLButtonElement;
    /** 当前打开的那张卡（没读到＝null）。 */
    card(): AssetCardView | null;
    /** 重开这一张（写回成功后按新内容再读一遍）。 */
    reopen(path: string, name: string): void;
    /** 写成之后叫清单重取。 */
    onChanged(): void;
    /** 删成之后收抽屉。 */
    close(): void;
}

/** 卡名＝文件名去 `.md`（旧 `30-assets.js` 同一取法）。 */
export function cardName(path: string): string {
    return (path.split('/').pop() ?? path).replace(/\.md$/, '');
}

/** 旧 `assetDelete()`：归档不销毁（端口把件移进备份目录下的 删除/）。 */
export async function sendCardDelete(deps: CardWritesDeps, path: string, rev: string, force: boolean): Promise<void> {
    try {
        const out = await requestApi('POST /api/fileop', {
            op: 'delete',
            path,
            rev,
            ...(force ? { force: true } : {}),
        });
        deps.ctx.notify(`本卡已归档（可撤销）：${out.archive}`);
        deps.close();
        deps.onChanged();
    } catch (error) {
        handleWriteFailure(error, {
            notify: (message, level) => deps.ctx.notify(message, level),
            forceRetry: () => void sendCardDelete(deps, path, rev, true),
            reload: () => deps.onChanged(),
            anchor: () => deps.sheet.querySelector('.sf'),
        });
    }
}

/** 接上保存与删除两枚钮（旧 `#aiedit`／`#adel`）。 */
export function wireAssetCardWrites(deps: CardWritesDeps): void {
    async function sendAsset(force: boolean): Promise<void> {
        const area = deps.body.querySelector<HTMLTextAreaElement>('#ac-text');
        const target = deps.card();
        if (area === null || target === null) {
            deps.ctx.notify('先在「编辑」页签里改', 'warn');
            return;
        }
        deps.save.disabled = true;
        try {
            const out = await requestApi('POST /api/assetfile', {
                path: target.path,
                text: area.value,
                rev: target.rev,
                ...(force ? { force: true } : {}),
            });
            deps.ctx.notify(`这张卡已写回（改前已备份 ${out.backupRel === '' ? '无' : out.backupRel}）`);
            deps.onChanged();
            deps.reopen(out.path, cardName(out.path));
        } catch (error) {
            handleWriteFailure(error, {
                notify: (message, level) => deps.ctx.notify(message, level),
                forceRetry: () => void sendAsset(true),
                reload: () => {
                    deps.onChanged();
                    const again = deps.card();
                    if (again !== null) {
                        deps.reopen(again.path, cardName(again.path));
                    }
                },
                anchor: () => deps.sheet.querySelector('.sf'),
            });
        } finally {
            deps.save.disabled = false;
        }
    }

    deps.save.onclick = () => {
        void sendAsset(false);
    };
    let armed = false;
    deps.del.onclick = () => {
        const target = deps.card();
        if (target === null) {
            deps.ctx.notify('这一处没有可删的档', 'warn');
            return;
        }
        if (!armed) {
            armed = true;
            deps.del.textContent = '确认删除这张卡?';
            deps.ctx.notify('删除要二次确认：写前归档 tmp/备份/删除/·引用未闭合会拦住', 'warn');
            return;
        }
        armed = false;
        deps.del.textContent = '删除这张卡';
        void sendCardDelete(deps, target.path, target.rev, false);
    };
}

/** 旧 `30-assets.js:174`：这一张卡的 git 改动史（`.kv` 一行一次提交）。 */
export async function loadCardHistory(
    deps: Pick<CardWritesDeps, 'ctx'>,
    box: HTMLElement,
    path: string
): Promise<void> {
    if (path === '') {
        box.textContent = '这张卡还没有档路径（仅名单词），查不到改动史';
        return;
    }
    const div = (className: string): HTMLElement => {
        const node = document.createElement('div');
        if (className !== '') {
            node.className = className;
        }
        return node;
    };
    try {
        const out = await requestApi('GET /api/history', { path });
        box.replaceChildren();
        box.append(
            Object.assign(document.createElement('b'), { textContent: `git 改动史（最近 ${out.commits.length} 次）` })
        );
        if (out.commits.length === 0) {
            const empty = div('empty');
            empty.textContent = out.note === '' ? '这个文件还没有提交记录' : out.note;
            box.append(empty);
            return;
        }
        for (const commit of out.commits) {
            const line = div('kv');
            line.append(
                Object.assign(document.createElement('b'), { textContent: commit.hash }),
                Object.assign(document.createElement('span'), { textContent: `${commit.date}\u3000${commit.subject}` })
            );
            box.append(line);
        }
        const hint = div('q');
        hint.style.marginTop = '10px';
        hint.append(
            document.createTextNode('条目级改删事件另记 '),
            Object.assign(document.createElement('code'), { textContent: '可视化/事件/写回.jsonl' }),
            document.createTextNode('；git 管字节史，日志管语义史。')
        );
        box.append(hint);
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        deps.ctx.notify(`读不到改动史：${message}`, 'error');
        box.textContent = `读不到改动史：${message}`;
    }
}
