/** 世界观屏里那一份 JSON 档的就地渲染＝**逐条摊在屏上**（不开抽屉、不像资产卡那样弹一块）。
 *  使用时机：`libraryPanel.paint()` 遇到 `*.json` 那一行时调 `paintFactPanel()`。
 *  限制：写回走 `POST /api/factdoc`（只开给试点目录的事实档）；改完重取这一份再重画（锁是整份指纹）；
 *        渲染复用 A 段的 `renderFactDoc`；规则层（`ruleset`）**不渲染实体卡那几段**（未定／腔调／边界／知情）
 *        ——那是实体字段，世界观没有（在 `docView` 里按 `type === 'ruleset'` 挡掉了）。 */
import type { FactDoc } from '@contracts';
import { factDocSchema } from '@contracts';
import { renderFactDoc } from '@ui/common/docView';
import { openFactEditNear, type FactEditDeps } from '@ui/common/factEdits';
import type { UiContext } from '@ui/common/panelSlot';
import { requestApi } from '@ui/common/requestApi';
import { openNewEntryDialog } from '@ui/library/newEntryDialog';
import * as view from '@ui/library/libraryView.css';
import { docSheet } from '@ui/design-system/docSheet.css';

export interface FactPanelDeps {
    ctx: UiContext;
    /** 这一份的路径（`实验/storygraph-试点/facts/世界观.json`）。 */
    path: string;
    /** 读不到时把错显示在屏上（不静默留白）。 */
    onError(message: string): void;
}

/** 画一块：`host` 里就地铺开这一份事实档（每条右侧带改／删，顶上右侧一枚「新建世界观」）。 */
export async function paintFactPanel(host: HTMLElement, deps: FactPanelDeps): Promise<void> {
    let doc: FactDoc | null = null;
    let rev = '';
    try {
        const file = await requestApi('GET /api/libraryfile', { path: deps.path });
        rev = file.rev;
        const parsed = factDocSchema.safeParse(file.doc);
        doc = parsed.success ? parsed.data : null;
    } catch (error) {
        deps.onError(error instanceof Error ? error.message : String(error));
        return;
    }
    if (doc === null) {
        deps.onError('这一份还不是结构化档，逐条看不了');
        return;
    }
    const current = doc;

    /** 写完整份重取再重画（拿新 `rev`），不住在抽屉里。 */
    async function reload(): Promise<void> {
        try {
            const file = await requestApi('GET /api/libraryfile', { path: deps.path });
            rev = file.rev;
            const parsed = factDocSchema.safeParse(file.doc);
            if (parsed.success) {
                doc = parsed.data;
            }
        } catch (error) {
            deps.onError(error instanceof Error ? error.message : String(error));
            return;
        }
        paint();
    }

    const editDeps: FactEditDeps = {
        ctx: deps.ctx,
        target: () => ({ path: deps.path, rev }),
        reload: () => void reload(),
        anchor: () => host,
    };

    function paint(): void {
        host.replaceChildren();
        const bar = document.createElement('div');
        bar.className = view.bar;
        const add = document.createElement('button');
        add.type = 'button';
        add.className = 'act pri';
        add.textContent = '＋ 新建世界观';
        add.addEventListener('click', () => {
            openNewEntryDialog(deps.ctx, {
                onSubmit: async ({ key, value, visibility }) => {
                    await requestApi('POST /api/factdoc', {
                        path: deps.path,
                        list: 'facts',
                        index: -1,
                        op: 'update',
                        patch: { key, value, visibility },
                        rev,
                    });
                    deps.ctx.notify('已新建一条世界观');
                    await reload();
                },
            });
        });
        bar.append(add);
        host.append(bar);

        const md = document.createElement('div');
        md.className = `${docSheet} ${view.factDoc}`;
        renderFactDoc(md, doc ?? current, {
            onFactOp: (index, op) => openFactEditNear(md, doc ?? current, 'facts', index, op, editDeps, paint),
            onAdd: (list) => openFactEditNear(md, doc ?? current, list, -1, 'edit', editDeps, paint),
        });
        host.append(md);
    }

    paint();
}
