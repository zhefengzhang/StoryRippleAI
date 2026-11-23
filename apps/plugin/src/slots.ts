/** 会话侧三条槽注册（`conversation.view`／`conversation.input.dock`／`conversation.input.left`）＋台账现场读数。
 *  为什么单独一件：「注册上」与「渲染侧看得见」不是一回事——条目进得了台账，渲染侧那份 viewTabs 快照也可能没刷到，
 *  标签条里就是看不见（2026-11-23 那次「没有入口」正是这个）。所以这里除了注册还带一手补挂。
 *  限制：注册用的 slots 面在工厂被调的那一刻现取（`ctx.slots` 按当前作用域解析；插件必须在 `inject` 里声明 `'slots'`，
 *  否则只剩 mount 时 `ctx.get('slots')` 那一份，落进哪条台账就说不定了）；注入钩子挂在 mount 时那一份上；
 *  补挂＝拆掉钩子再挂一次（台账真变一次，订阅才会重画），那几拍不随这一行被拆而取消。 */
import { reg } from './state';
import { dockId, handleId, viewId } from './protocol';
import { diagnostics } from './types';
import type { HostContext, SlotEntry, SlotsService } from './types';

/** 三个槽的界面体（组件本体在别的件里·这里只管挂）。 */
export interface SlotBodies {
    view: (props: never) => unknown;
    dock: (props: never) => unknown;
    handle: (props: never) => unknown;
}

/** 补挂的三拍：1.2 s／3.2 s／7 s。发出去就不收回——宿主把这一行拆掉重挂时，靠的还是这几拍。 */
const rehookDelays = [1200, 3200, 7000];

export function registerSlots(ctx: HostContext, mountSlots: SlotsService, bodies: SlotBodies): () => void {
    /** 注册面现取：`ctx.slots` 是按当前作用域解析的那一份。 */
    const liveSlots = (): SlotsService => ctx.slots ?? mountSlots;
    const entryIds = (name: string): string[] => {
        try {
            return liveSlots()
                .entries(name)
                .map((e) => e.options?.id ?? e.id ?? '');
        } catch {
            return ['读数抛错'];
        }
    };

    const tally: Record<string, number> = { viewFactory: 0, dockFactory: 0, handleFactory: 0, hookPass: 0 };
    const regError: Record<string, string> = {};
    const bump = (key: 'viewFactory' | 'dockFactory' | 'handleFactory'): void => {
        tally[key] = (tally[key] ?? 0) + 1;
    };
    const publish = (): void => {
        const snap = (): Record<string, unknown> => ({
            tally: { ...tally },
            regError: { ...regError },
            ctxKeys: Object.keys(ctx).slice(0, 24),
            hasCtxInject: typeof ctx.inject === 'function',
            entriesNow: {
                view: entryIds('conversation.view'),
                dock: entryIds('conversation.input.dock'),
                handle: entryIds('conversation.input.left'),
            },
        });
        try {
            diagnostics().__novelCreatorReg = snap();
            if (typeof setTimeout === 'function') {
                setTimeout(() => {
                    try {
                        diagnostics().__novelCreatorReg = snap();
                    } catch {
                        /* 读数挂不上就算了 */
                    }
                }, 4000);
            }
        } catch {
            /* 没 window 就算了 */
        }
    };

    const tryRegister = (slotName: string, spec: SlotEntry, body: (props: never) => unknown): (() => void) | null => {
        try {
            return liveSlots().register(spec, body);
        } catch (error) {
            regError[slotName] = error instanceof Error ? error.message : String(error);
            return null;
        }
    };

    let currentOffs: Array<() => void> = [];
    const hookAll = (): void => {
        for (const off of currentOffs) {
            try {
                off();
            } catch {
                /* 拆不掉就算了·下一拍再试 */
            }
        }
        currentOffs = [];
        tally.hookPass = (tally.hookPass ?? 0) + 1;
        const offView = mountSlots.inject('conversation.view', () => {
            bump('viewFactory');
            return tryRegister(
                'conversation.view',
                {
                    name: 'conversation.view',
                    id: viewId,
                    order: 43,
                    label: () => '小说创作平台',
                    inject: (sessionId: string) => ({ sessionId }),
                },
                bodies.view
            );
        });
        const offDock = mountSlots.inject('conversation.input.dock', () => {
            bump('dockFactory');
            return tryRegister(
                'conversation.input.dock',
                { name: 'conversation.input.dock', id: dockId, order: 12, registrant: 'dsh-novel-creator' },
                bodies.dock
            );
        });
        const offHandle = mountSlots.inject('conversation.input.left', () => {
            bump('handleFactory');
            return tryRegister(
                'conversation.input.left',
                { name: 'conversation.input.left', id: handleId, order: 20, label: () => '批注' },
                bodies.handle
            );
        });
        reg.view = typeof offView === 'function';
        reg.dock = typeof offDock === 'function';
        reg.handle = typeof offHandle === 'function';
        for (const off of [offView, offDock, offHandle]) {
            if (typeof off === 'function') {
                currentOffs.push(off);
            }
        }
    };

    hookAll();
    publish();
    if (typeof setTimeout === 'function') {
        for (const delay of rehookDelays) {
            setTimeout(() => {
                try {
                    hookAll();
                } catch {
                    /* 补挂抛了就不补了·还有下一拍 */
                }
            }, delay);
        }
    }

    return () => {
        for (const off of currentOffs) {
            try {
                off();
            } catch {
                /* 注销失败不带走其余的 */
            }
        }
        currentOffs = [];
    };
}
