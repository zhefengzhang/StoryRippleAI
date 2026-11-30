/** 服务端入口＝`node:http` ＋ 契约表派发 ＋ 功能域插槽 ＋ 静态托管 ＋ 优雅关闭（§十一·§十七 1）。
 *  使用时机：`apps/platform`（或插件侧半程）解析 `--project` 后调 `startServer()`；一个进程一个句柄。
 *  限制：路由、方法、守卫、入参只从契约表读（登记了没挂处理器＝启动即抛）；
 *        加功能域＝在 `featureSlots` 加一行（中心文件只长这张表·§十七 1）；
 *        关闭时销毁未结束的长连接（SSE 不留悬挂·§十七 5）。 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createServer } from 'node:http';
import type { AddressInfo, Socket } from 'node:net';
import {
    applyCurrentBook,
    buildDataRegistry,
    ChangeRing,
    createDataWatcher,
    createLogger,
    JsonDataStore,
    WriteJournal,
    type ProjectHandle,
} from '@runtime';
import type { ServerContext } from '@server/context';
import { register as registerBeats } from '@server/features/beats/register';
import { register as registerDesign } from '@server/features/design/register';
import { register as registerBook } from '@server/features/book/register';
import { writeBookCliTool } from '@server/features/book/cliTool';
import {
    ensureAssetScaffold,
    ensureBookPrefsTemplate,
    ensureBookProjectFile,
} from '@server/features/book/projectScaffold';
import { register as registerDelivLog } from '@server/features/delivlog/register';
import { register as registerAsset } from '@server/features/asset/register';
import { register as registerChapter } from '@server/features/chapter/register';
import { register as registerFeed } from '@server/features/feed/register';
import { register as registerGraph } from '@server/features/graph/register';
import { register as registerHistory } from '@server/features/history/register';
import { register as registerFlow } from '@server/features/flow/register';
import { register as registerForeshadow } from '@server/features/foreshadow/register';
import { register as registerNotes } from '@server/features/notes/register';
import { register as registerOverview } from '@server/features/overview/register';
import { register as registerPrefs } from '@server/features/prefs/register';
import { register as registerProject } from '@server/features/project/register';
import { register as registerProse } from '@server/features/prose/register';
import { register as registerState } from '@server/features/state/register';
import { register as registerReview } from '@server/features/review/register';
import { register as registerSessions } from '@server/features/sessions/register';
import { register as registerLibrary } from '@server/features/library/register';
import { register as registerSessReq } from '@server/features/sessreq/register';
import { register as registerSkeleton } from '@server/features/skeleton/register';
import { register as registerSkills } from '@server/features/skills/register';
import { register as registerSystem } from '@server/features/system/register';
import { errorEnvelope, sendJson } from '@server/http/respond';
import { Router } from '@server/http/router';
import { serveStatic } from '@server/http/staticFiles';

export interface StartOptions {
    readonly handle: ProjectHandle;
    readonly platformVersion: string;
    readonly port: number;
    readonly host: string;
    /** 出码目录（`dist/`）：页面壳与 vendor 从这里静态托管。 */
    readonly uiDistDirAbs: string;
    /** 平台仓根（绝对）：契约表里的 `handler` 相对它核对存在性。 */
    readonly platformRootAbs: string;
    /** CSP `frame-ancestors`（插件把页面嵌进宿主侧栏时要放开到宿主源）。 */
    readonly frameAncestors?: string;
    /** 允许写回的页面源（判 3）：不填＝由 `host`／`port` 现算；插件宿主要进来时在这里加一条。 */
    readonly allowedOrigins?: readonly string[];
}

/** 起好的服务实例：读地址、优雅关闭、拿上下文（watcher 与写回管道共用同一份底座）。 */
export interface ServerInstance {
    address(): AddressInfo | null;
    close(): Promise<void>;
    readonly ctx: ServerContext;
}

/** 功能域插槽表：一行一个功能域（§十七 1）。 */
const featureSlots: readonly { name: string; register: (router: Router, ctx: ServerContext) => void }[] = [
    { name: 'system', register: registerSystem },
    { name: 'project', register: registerProject },
    { name: 'chapter', register: registerChapter },
    { name: 'overview', register: registerOverview },
    { name: 'asset', register: registerAsset },
    { name: 'library', register: registerLibrary },
    { name: 'history', register: registerHistory },
    { name: 'book', register: registerBook },
    { name: 'prefs', register: registerPrefs },
    { name: 'foreshadow', register: registerForeshadow },
    { name: 'skeleton', register: registerSkeleton },
    { name: 'beats', register: registerBeats },
    { name: 'design', register: registerDesign },
    { name: 'notes', register: registerNotes },
    { name: 'prose', register: registerProse },
    { name: 'flow', register: registerFlow },
    { name: 'state', register: registerState },
    { name: 'sessions', register: registerSessions },
    { name: 'delivlog', register: registerDelivLog },
    { name: 'sessreq', register: registerSessReq },
    { name: 'review', register: registerReview },
    { name: 'skills', register: registerSkills },
    { name: 'feed', register: registerFeed },
    { name: 'graph', register: registerGraph },
];

/** 启动时算出允许源（判 3）：`--host`／`--port` 现算·`0.0.0.0` 这类监听面也给出本机常用回环名。 */
function defaultAllowedOrigins(host: string, port: number): string[] {
    const names = new Set<string>([host, 'localhost', '127.0.0.1', '[::1]']);
    return [...names].map((name) => `http://${name}:${port}`);
}

function buildContext(options: StartOptions): ServerContext {
    const logger = createLogger('server');
    const handle = options.handle;
    // P6 多书句柄：`书目.json` 的 `cur` 指到哪一本，章级数据件就从那一本的目录里读（没有这一份＝留在项目根·单书期口径）。
    const bookDir = applyCurrentBook(handle);
    if (bookDir !== '') {
        logger.info('当前书按书目登记的 cur 解析', { dir: bookDir });
    }
    const registry = buildDataRegistry(handle);
    const ring = new ChangeRing();
    return {
        handle,
        registry,
        store: new JsonDataStore(handle, logger.withScope('data')),
        ring,
        journal: new WriteJournal(handle.absOf(handle.file.events), '写回.jsonl', logger.withScope('journal')),
        logger,
        platformVersion: options.platformVersion,
        platformRootAbs: options.platformRootAbs,
        startedAt: Date.now(),
        frameAncestors: options.frameAncestors ?? "'self'",
        allowedOrigins: options.allowedOrigins ?? defaultAllowedOrigins(options.host, options.port),
        // 判 8：平台外改盘（AI 会话直接写章件）要能刷页面·事件仍走同一个环（不新开通道）。
        watcher: createDataWatcher({ registry, ring, logger: logger.withScope('watcher') }),
    };
}

async function handleRequest(
    req: IncomingMessage,
    res: ServerResponse,
    router: Router,
    ctx: ServerContext,
    uiDistDirAbs: string
): Promise<void> {
    const raw = req.url ?? '/';
    const pathname = decodeURIComponent(raw.split('?')[0] ?? '/');
    if (pathname.startsWith('/api/')) {
        const handled = await router.dispatch(req, res, pathname);
        if (!handled) {
            sendJson(
                res,
                404,
                errorEnvelope(404, `没有这个端点：${req.method ?? 'GET'} ${pathname}`),
                req.headers['accept-encoding']
            );
        }
        return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
        sendJson(
            res,
            405,
            errorEnvelope(405, `静态路径不接受 ${req.method ?? '未知方法'}`),
            req.headers['accept-encoding']
        );
        return;
    }
    void serveStatic(uiDistDirAbs, pathname, req, res, ctx);
}

/** 起服务：挂功能域 → 核对契约表完整 → 监听端口。任一步失败＝抛出（启动失败必须显性·禁静默）。 */
export async function startServer(options: StartOptions): Promise<ServerInstance> {
    const ctx = buildContext(options);
    const router = new Router(ctx);
    for (const slot of featureSlots) {
        slot.register(router, ctx);
    }
    router.assertComplete();
    ctx.logger.info('功能域已挂载', { slots: featureSlots.map((slot) => slot.name).join('、') });

    // 书级脚手架补齐（只补缺的）：资产库与偏好档每本书一份（负责人 2026-11-27 定）——旧书目录下没这两族，启动这一笔补上，
    // 补在挂监听之前（登记目录不在位就不挂监听）。
    await ensureBookPrefsTemplate(ctx, ctx.handle.bookDir());
    await ensureAssetScaffold(ctx, ctx.handle.bookDir());
    // 书级自述件同这一批（负责人 2026-11-28 定：每本书一份·平台只读目标书籍那一份认身份）：
    // 旧书（如建书时还没有这一族的）启动补一次，补好就把句柄换读到那一本的件（登记索引仍按宿主那份·不动）。
    if (await ensureBookProjectFile(ctx, ctx.handle.bookDir())) {
        ctx.handle.openBook(ctx.handle.bookDir());
    }
    // 书侧 StoryGraph CLI 同属「给这本书配齐跑得起来的一套」（负责人 2026-12 定）：旧书目录下没有 `tools/` 的启动补上；
    // 建书时也注一次（那一笔在 `features/book/register.ts` 的 `writeBook`）。件已一致就不写。
    await writeBookCliTool(ctx, ctx.handle.bookDir());

    const sockets = new Set<Socket>();
    const server = createServer((req, res) => {
        void handleRequest(req, res, router, ctx, options.uiDistDirAbs);
    });
    server.on('connection', (socket) => {
        sockets.add(socket);
        socket.on('close', () => {
            sockets.delete(socket);
        });
    });
    server.on('clientError', (error, socket) => {
        ctx.logger.warn('客户端请求解析失败', { error: error.message });
        socket.destroy();
    });

    await new Promise<void>((resolve, reject) => {
        server.once('error', reject);
        server.listen(options.port, options.host, () => {
            resolve();
        });
    });
    const listening = server.address();
    ctx.logger.info('平台已启动', {
        host: options.host,
        port: typeof listening === 'object' && listening !== null ? listening.port : options.port,
        project: ctx.handle.id,
        root: ctx.handle.rootAbs,
    });
    ctx.watcher.start();

    return {
        address: () => {
            const current = server.address();
            return typeof current === 'object' && current !== null ? current : null;
        },
        close: async () => {
            ctx.watcher.stop();
            for (const socket of sockets) {
                socket.destroy();
            }
            await new Promise<void>((resolve) => {
                server.close(() => {
                    resolve();
                });
            });
        },
        ctx,
    };
}
