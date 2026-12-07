/** 资产卡抽屉的删除与改动史（旧行为真源 `tools/web/30-assets.js:160-204`）。
 *  口径：删除走 `POST /api/fileop`（二次确认在调用侧·端口把件归档进备份目录下的 删除/·引用未闭合会拦住）·
 *        改动史走 `GET /api/history`；409 一律走共用冲突提示条（先重取／已提醒过仍要写入两条出路·判 2）。
 *  限制：整卡文本写回（`POST /api/assetfile`）已从本屏移除（负责人 2026-11-25：json 事实档按条改，
 *        不需要再开一整份 textarea 整卡覆盖）；`assetfile` 端点与它的写回口径仍在，给未来的 md 卡用。 */
import type { AssetCardView, FactDoc, FactDocRowList } from '@contracts';
import { writeVia } from '@ui/common/writeButton';
import { factGridSpecs, gridRows, rowValues } from '@ui/common/docViewGrids';
import { openFactRowEdit } from '@ui/common/factRowEdit';
import type { UiContext } from '@ui/common/panelSlot';
import { requestApi } from '@ui/common/requestApi';

export interface CardWritesDeps {
    ctx: UiContext;
    /** 那张 `.sheet`（冲突提示条钉在底栏那一行）。 */
    sheet: HTMLElement;
    del: HTMLButtonElement;
    /** 当前打开的那张卡（没读到＝null）。 */
    card(): AssetCardView | null;
    /** 删成之后叫清单重取。 */
    onChanged(): void;
    /** 删成之后收抽屉。 */
    close(): void;
}

/** 三张结构化格（关系／账面／动线）的行级写入口：改、删、加一行都走 `POST /api/factdoc`（按条改·锁＝这张卡全文指纹）。
 *  口径（负责人 2026-11-27 定：四处同一把尺）：页面上要能改这些行，不能只让会话写文件；
 *  对方没建档的关系会被服务端拒（400 说清先建卡），报错就在框边上显出来（不静默）。 */
export interface RowWriteDeps {
    ctx: UiContext;
    /** 当前这张卡（没读到＝null）。 */
    cardOf(): AssetCardView | null;
    /** 写成之后重取这张卡（指纹变了才能接着改下一条·§8 第 5 条）。 */
    reload(path: string): Promise<void>;
}

/** 缺的节一键补上：加一条空条目（节名就是那一节），补完重取这张卡好接着填。 */
export async function addFactSection(deps: RowWriteDeps, key: string): Promise<void> {
    const card = deps.cardOf();
    if (card === null) {
        return;
    }
    try {
        await requestApi('POST /api/factdoc', {
            path: card.path,
            list: 'facts',
            index: -1,
            op: 'update',
            patch: { key, value: '' },
            rev: card.rev,
        });
        await deps.reload(card.path);
    } catch (error) {
        deps.ctx.notify(error instanceof Error ? error.message : String(error), 'error');
    }
}

export function createFactRowWrites(
    deps: RowWriteDeps
): (md: HTMLElement, doc: FactDoc, list: FactDocRowList, index: number, op: 'edit' | 'delete') => void {
    return (md, doc, list, index, op) => {
        const spec = factGridSpecs.find((one) => one.list === list);
        const card = deps.cardOf();
        if (spec === undefined || card === null) {
            return;
        }
        const rows = gridRows(doc, list);
        if (op === 'delete') {
            void (async () => {
                try {
                    await requestApi('POST /api/factdoc', {
                        path: card.path,
                        list,
                        index,
                        op: 'delete',
                        rev: card.rev,
                    });
                    deps.ctx.notify('这一行删了（写前有备份·要拿回就从备份目录）', 'info');
                    await deps.reload(card.path);
                } catch (error) {
                    deps.ctx.notify(error instanceof Error ? error.message : String(error), 'error');
                }
            })();
            return;
        }
        openFactRowEdit({
            host: md,
            title: index === -1 ? spec.addLabel : `改这一行${spec.title}`,
            columns: spec.columns,
            current: rowValues(spec, rows[index] ?? null),
            notify: (message, level) => deps.ctx.notify(message, level),
            onOk: async (values) => {
                try {
                    await requestApi('POST /api/factdoc', {
                        path: card.path,
                        list,
                        index,
                        op: 'update',
                        patch: values,
                        rev: card.rev,
                    });
                    await deps.reload(card.path);
                    return true;
                } catch (error) {
                    deps.ctx.notify(error instanceof Error ? error.message : String(error), 'error');
                    return false;
                }
            },
        });
    };
}

/** 卡名＝文件名去扩展（旧 `30-assets.js` 同一取法）。 */
export function cardName(path: string): string {
    return (path.split('/').pop() ?? path).replace(/\.(md|json)$/, '');
}

/** 旧 `assetDelete()`：归档不销毁（端口把件移进备份目录下的 删除/）。 */
export async function sendCardDelete(deps: CardWritesDeps, path: string, rev: string, force: boolean): Promise<void> {
    const out = await writeVia(
        deps.ctx,
        'fileop',
        () =>
            requestApi('POST /api/fileop', {
                op: 'delete',
                path,
                rev,
                ...(force ? { force: true } : {}),
            }),
        {
            notify: (message, level) => deps.ctx.notify(message, level),
            forceRetry: () => void sendCardDelete(deps, path, rev, true),
            reload: () => deps.onChanged(),
            anchor: () => deps.sheet.querySelector('.sf'),
        }
    );
    if (out === null) {
        return;
    }
    deps.ctx.notify(`本卡已归档（可撤销）：${out.archive}`);
    deps.close();
    deps.onChanged();
}

/** 接上删除那枚钮（旧 `#adel`·只二次确认·已入文区照删·负责人 2026-11-28 定）。 */
export function wireAssetCardWrites(deps: CardWritesDeps): void {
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
