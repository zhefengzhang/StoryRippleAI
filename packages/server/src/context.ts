/** 服务端上下文＝一次启动的全部底座：项目句柄、登记索引、事件环、留痕、日志、版本与启动时刻。
 *  使用时机：`startServer()` 造一份注入每个功能域的 `register(router, ctx)`；用例与守卫只从这一处拿依赖。
 *  限制：字段只读、构造一次（对象形状稳定·§十七 6）；功能域不得自己 `openProject()`，否则路径白名单出现第二套。 */
import type { DataRegistry, DataWatcher, JsonDataStore, Logger, ProjectHandle, WriteJournal } from '@runtime';
import type { ChangeRing } from '@runtime';

export interface ServerContext {
    readonly handle: ProjectHandle;
    readonly registry: DataRegistry;
    readonly store: JsonDataStore;
    readonly ring: ChangeRing;
    readonly journal: WriteJournal;
    readonly logger: Logger;
    readonly platformVersion: string;
    /** 平台仓根（绝对）：契约表里的 `handler` 是仓内相对路径，现场核对存在性要用它（与 `ci:arch` 同一核对项）。 */
    readonly platformRootAbs: string;
    readonly startedAt: number;
    /** 页面可以嵌进哪些宿主（CSP `frame-ancestors`·默认只允许同源）。 */
    readonly frameAncestors: string;
    /** 允许写回的页面源（判 3）：启动时由 `--host`／`--port` 现算·不从请求头里推（`Host` 是客户端写的）。 */
    readonly allowedOrigins: readonly string[];
    /** 数据件扫盘 watcher（判 8）：登记目录里被平台外改过→按切片广播 `origin: 'external'`，页面自己刷新。 */
    readonly watcher: DataWatcher;
}
