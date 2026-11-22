/** 数据件扫盘 watcher（判 8·计划 §11.2）：AI 会话或编辑器在平台外改了登记里的数据件，页面要自己刷新。
 *  不做这一条，计划 §11.2、`events.ts` 的注释与 `registry.watchedDirs()` 三处都在承诺一件没发生的事——
 *  文档承诺与实现脱节比不做更贵。
 *  使用时机：`server.ts` 起服务后 `start()`、优雅关闭时 `stop()`；事件仍走同一个 `ChangeRing.publish` 出口，
 *  `seq` 由环颁发（不新开通道·页面照常按切片失效）。
 *  限制：只扫 `registry.watchedDirs()` 登记过的目录（不钻仓库根）；同一文件 150 ms 内的连续事件合并成一笔；
 *        指纹表有界（`BoundedLru`·上限＝登记条目数×2·给「刚删又建」留余量·不用无界 Map）；
 *        自写吞掉＝比 `atomicWriteLf` 落盘那一刻记下的内容指纹（`lastSelfWrite`·同一处算、这一处比），
 *        不在这里另算一份指纹——两侧不同尺就是 D-32 的翻版。
 *        自写那一笔**不再发事件**（写回管道已经发过，再发就是刷第二遍）；外部改动发 `origin: 'external'`。 */
import { existsSync, readFileSync, statSync, watch, type FSWatcher } from 'node:fs';
import path from 'node:path';
import { slicesOfDataFile, type DataFileKind } from '@contracts';
import { BoundedLru, sha1Hex12, type ChangeRing, type Logger } from '@runtime/core';
import { lastSelfWrite } from '@runtime/infra';
import type { DataRegistry } from '@runtime/data/registry';

/** 去抖窗口：编辑器保存常常连写两下（写临时件＋rename），150 ms 内合并成一笔。 */
const defaultDebounceMs = 150;

/** 单件超过这个体积就不算内容指纹（只按 mtime/size 判改动）——避免把大文件读进堆。 */
const maxHashedBytes = 4 * 1024 * 1024;

/** 待处理队列的硬上限：超了就立即结算，不让定时器无限堆。 */
const maxPendingPaths = 512;

export interface DataWatcherOptions {
    readonly registry: DataRegistry;
    readonly ring: ChangeRing;
    readonly logger: Logger;
    readonly debounceMs?: number;
}

export interface WatcherStats {
    /** 实际挂上监听的登记目录数（`start()` 重进会重算·不翻倍）。 */
    dirs: number;
    /** 已结算过并记了指纹的路径数（不是「监听集合」的大小·启动时为 0·B-04）。 */
    settled: number;
    /** 广播出去的外部改动笔数。 */
    external: number;
    /** 认出来是自己写的、已吞掉的笔数。 */
    self: number;
    /** 不在登记名单里、直接忽略的事件数（登记外的改动不该刷页面）。 */
    ignored: number;
}

export interface DataWatcher {
    start(): void;
    stop(): void;
    stats(): WatcherStats;
}

/** 起一个扫盘 watcher（不 start 就不监听·`start()` 可重复调＝幂等）。 */
export function createDataWatcher(options: DataWatcherOptions): DataWatcher {
    const debounceMs = options.debounceMs ?? defaultDebounceMs;
    const tracked = new BoundedLru<string>({
        // 上限＝登记条目数×2（判 8 约束 2）：给「刚删又建」留一格余量，不拿无界 Map。
        maxEntries: Math.max(32, options.registry.entries.length * 2),
        maxBytes: 128 * 1024,
        bytesOf: (stamp: string): number => stamp.length * 2,
    });
    const watchers: FSWatcher[] = [];
    const timers = new Map<string, ReturnType<typeof setTimeout>>();
    const counters: WatcherStats = { dirs: 0, settled: 0, external: 0, self: 0, ignored: 0 };
    let running = false;

    /** 结算一个路径：比对指纹，决定吞掉、忽略、还是广播外部改动。 */
    const settle = (absPath: string): void => {
        timers.delete(absPath);
        // 目录不是数据件：Windows 在子档新建/改名时会连报一条「父目录 change」，
        // 跟着计入 `ignored` 会把读数弄成看不出真对不上的那些，这里直接不收。
        if (isDirectory(absPath)) {
            return;
        }
        const kind: DataFileKind | null = options.registry.kindOf(absPath);
        if (kind === null) {
            counters.ignored += 1;
            // 登记目录里出现认不出的路径 = 登记与扫描口径对不上，留一行可查（不静默）。
            options.logger.info('登记外，忽略', { path: absPath });
            return;
        }
        const stamp = stampOf(absPath);
        const previous = tracked.get(absPath);
        if (stamp === null) {
            // 文件没了（删除或改名走人）：跟着丢指纹并广播——页面要重取才知道这一章没了。
            if (previous !== undefined) {
                tracked.delete(absPath);
                publish(kind, 'external');
                counters.external += 1;
            }
            return;
        }
        if (previous === stamp) {
            return;
        }
        tracked.set(absPath, stamp);
        // 自写认账不看「先前有没有跟过」：落盘那一刻的指纹表才是准的（`atomicWriteLf` 一处记·这一处比）。
        // 先比再判 previous，否则本进程第一次写某件会被当成外部改动刷第二遍。
        if (sameContentAsOurWrite(absPath)) {
            counters.self += 1;
            options.logger.debug('扫盘看到自写，已吞', { path: absPath, kind });
            return;
        }
        publish(kind, 'external');
        counters.external += 1;
        options.logger.info('扫盘认到外部改动', { path: absPath, kind });
    };

    /** 内容指纹与落盘那一刻记下的那一份比（同一处算·这一处比）。 */
    const sameContentAsOurWrite = (absPath: string): boolean => {
        const mine = lastSelfWrite(absPath);
        if (mine === null) {
            return false;
        }
        try {
            const stat = statSync(absPath);
            if (stat.size > maxHashedBytes) {
                return false;
            }
            return sha1Hex12(readFileSync(absPath, 'utf8')) === mine;
        } catch {
            return false;
        }
    };

    const publish = (kind: DataFileKind, origin: 'external'): void => {
        const slices = slicesOfDataFile(kind);
        for (const slice of slices) {
            options.ring.publish({ slice, ids: [], kind, origin, at: Date.now() });
        }
    };

    /** 排队结算（去抖）：同一文件的连续事件只结算一次；队列过长就立即结算。 */
    const schedule = (absPath: string): void => {
        const pending = timers.get(absPath);
        if (pending !== undefined) {
            clearTimeout(pending);
        }
        if (timers.size >= maxPendingPaths) {
            settle(absPath);
            return;
        }
        timers.set(
            absPath,
            setTimeout(() => {
                settle(absPath);
            }, debounceMs)
        );
    };

    const onEvent = (_type: string, filename: string | null, dirAbs: string): void => {
        if (filename === null || filename.length === 0) {
            return;
        }
        schedule(path.join(dirAbs, filename));
    };

    /** 目录事件不算数据件改动（Windows 报子档变动时会带一条父目录 change）。 */
    const isDirectory = (absPath: string): boolean => {
        try {
            return statSync(absPath).isDirectory();
        } catch {
            return false;
        }
    };

    const stampOf = (absPath: string): string | null => {
        try {
            const stat = statSync(absPath);
            if (!stat.isFile()) {
                return null;
            }
            return `${Math.round(stat.mtimeMs)}:${stat.size}`;
        } catch {
            return null;
        }
    };

    return {
        start(): void {
            if (running) {
                return;
            }
            running = true;
            // 重进 `start()` 不翻倍（B-04）：目录数每次重算，其余三个累加计数保留。
            counters.dirs = 0;
            for (const dir of options.registry.watchedDirs()) {
                if (!existsSync(dir.dirAbs)) {
                    continue;
                }
                const listener = (type: string, filename: string | null): void => onEvent(type, filename, dir.dirAbs);
                try {
                    // 只有登记成 `tree` 的那一类才递归（B-03）：`dir: '.'` 这类要是递归，就把项目根几千份档与 `.git` 全挂上了。
                    const handle = watch(dir.dirAbs, { recursive: dir.recursive }, listener);
                    watchers.push(handle);
                    counters.dirs += 1;
                    options.logger.info('挂上监听', { dir: dir.dirAbs, recursive: dir.recursive });
                } catch {
                    // 递归监听起不来（平台或权限差异）：退回单层并显性记一笔，别静默少挂（§0.2 ②）。
                    try {
                        const handle = watch(dir.dirAbs, listener);
                        watchers.push(handle);
                        counters.dirs += 1;
                        options.logger.warn('递归监听没起来，退回单层监听', { dir: dir.dirAbs });
                    } catch {
                        options.logger.warn('这一登记目录没挂上监听', { dir: dir.dirAbs });
                    }
                }
            }
            counters.settled = tracked.stats().entries;
            options.logger.info('扫盘 watcher 已挂上', {
                dirs: counters.dirs,
                debounceMs,
                trackedCap: Math.max(32, options.registry.entries.length * 2),
            });
        },
        stop(): void {
            for (const handle of watchers) {
                handle.close();
            }
            watchers.length = 0;
            for (const pending of timers.values()) {
                clearTimeout(pending);
            }
            timers.clear();
            running = false;
        },
        stats(): WatcherStats {
            counters.settled = tracked.stats().entries;
            return {
                dirs: counters.dirs,
                settled: counters.settled,
                external: counters.external,
                self: counters.self,
                ignored: counters.ignored,
            };
        },
    };
}
