/** 把一条「请某类会话做一件事」的请求放进会话请求队列（旧平台的 `reqAdd`＋「交给 AI」那一步的落盘面）。
 *  使用时机：页面上需要请剧情总监／负责人发起的事（请落骨架候选、按选定骨架填拍）但没有直接写盘口的场合。
 *  限制：队列是**整份替换**语义（旧 `POST /api/studio/sessreq` 同口径）→ 先取当前队列再追加，
 *        并带上队列指纹（`rev`）防撞车；这一条链还没接上右栏「交给 AI」那条投递出口（`shell/aiRailAsk.ts`），
 *        所以状态写 `manual`（转人工）、不谎称已送出。 */
import type { SessReqKind } from '@contracts';
import { ApiError, requestApi } from '@ui/common/requestApi';
import type { UiContext } from '@ui/common/panelSlot';

export interface QueueRequest {
    kind: SessReqKind;
    name: string;
    title: string;
    ask: string;
    expect: string;
}

/** 追加一条请求（成功回 true·失败只报不静默）。 */
export async function queueSessionRequest(ctx: UiContext, item: QueueRequest): Promise<boolean> {
    try {
        const slice = await ctx.store.loadAs('sessreq');
        const dup = slice.rows.find((row) => row.kind === item.kind && row.name === item.name && row.ask === item.ask);
        if (dup !== undefined) {
            // 同一条请求不重复排队（实测时连点两下就会落两条一模一样的·队列不该涨垃圾）
            ctx.notify(`这条请求已经在队列里（${item.title}）·不再重复排队`);
            return false;
        }
        const rest = slice.rows.map((row) => ({
            id: row.id,
            kind: row.kind,
            name: row.name,
            title: row.title,
            at: row.at,
            state: row.state,
            base: row.base,
            expect: row.expect,
            expectId: row.expectId,
            sid: row.sid,
            note: row.note,
            ask: row.ask,
            reason: row.reason,
            who: row.who,
        }));
        const items = [
            ...rest,
            {
                kind: item.kind,
                name: item.name,
                title: item.title,
                at: Math.floor(Date.now() / 1000),
                state: 'manual',
                expect: item.expect,
                ask: item.ask,
            },
        ];
        await requestApi('POST /api/sessreq', { items, rev: slice.rev });
        ctx.store.invalidate(['sessreq']);
        ctx.notify(`这条请求已进会话请求队列（${item.title}）·投递出口在插件侧半没接，先记「转人工」`);
        return true;
    } catch (error) {
        ctx.notify(
            `请求没进队列：${error instanceof ApiError || error instanceof Error ? error.message : String(error)}`,
            'warn'
        );
        return false;
    }
}
