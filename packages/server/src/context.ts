/** 服务端上下文＝一次启动的全部底座：项目句柄、登记索引、事件环、留痕、日志、版本与启动时刻。
 *  使用时机：`startServer()` 造一份注入每个功能域的 `register(router, ctx)`；用例与守卫只从这一处拿依赖。
 *  限制：字段只读、构造一次（对象形状稳定·§十七 6）；功能域不得自己 `openProject()`，否则路径白名单出现第二套。 */
import type { DataRegistry, JsonDataStore, Logger, ProjectHandle, WriteJournal } from '@runtime';
import type { ChangeRing } from '@runtime';

export interface ServerContext {
    readonly handle: ProjectHandle;
    readonly registry: DataRegistry;
    readonly store: JsonDataStore;
    readonly ring: ChangeRing;
    readonly journal: WriteJournal;
    readonly logger: Logger;
    readonly platformVersion: string;
    readonly startedAt: number;
    /** 页面可以嵌进哪些宿主（CSP `frame-ancestors`·默认只允许同源）。 */
    readonly frameAncestors: string;
}
