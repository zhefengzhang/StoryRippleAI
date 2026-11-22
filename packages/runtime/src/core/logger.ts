/** 日志口径（§7.1「日志必带模块·路径·关键入参」）：作用域＋字段一次带全，落哪儿由注入的 sink 决定。
 *  使用时机：任何一层只依赖 `Logger` 接口；服务端把 warn/error 落到 stderr 与留痕件，页面侧可换成收集器。
 *  限制：本文件环境无关——不碰 `node:console` 之外的东西；默认 sink 只写 warn／error（`no-console` 口径）。 */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

/** 日志字段：只收标量（可 JSON·可进留痕件·不塞对象）。 */
export interface LogFields {
    [key: string]: string | number | boolean | null;
}

/** 一条日志记录：级别＋作用域＋消息＋字段＋时刻。 */
export interface LogRecord {
    level: LogLevel;
    scope: string;
    message: string;
    fields: LogFields;
    at: number;
}

export type LogSink = (record: LogRecord) => void;

function formatScope(scope: string): string {
    return '[' + scope + '] ';
}

export const consoleSink: LogSink = (record) => {
    if (record.level === 'error') {
        console.error(formatScope(record.scope) + record.message, record.fields);
        return;
    }
    if (record.level === 'warn') {
        console.warn(formatScope(record.scope) + record.message, record.fields);
        return;
    }
    // info 也落日志：启动与生命周期读数（挂了几个监听·刷了哪一片）是现场诊断要看的（§0.2 ②）·debug 不落。
    if (record.level === 'info') {
        console.info(formatScope(record.scope) + record.message, record.fields);
    }
};

/** 带作用域的日志器：调用点只写「发生什么·关键入参」，落哪儿由注入的 sink 决定。 */
export class Logger {
    private readonly _scope: string;

    private readonly _sink: LogSink;

    public constructor(scope: string, sink: LogSink = consoleSink) {
        this._scope = scope;
        this._sink = sink;
    }

    /** 加一层作用域（`server.review`→`server.review.writeback`），不改调用点写法。 */
    public withScope(scope: string): Logger {
        return new Logger(this._scope + '.' + scope, this._sink);
    }

    public log(level: LogLevel, message: string, fields: LogFields = {}): void {
        this._sink({ level, scope: this._scope, message, fields, at: Date.now() });
    }

    public debug(message: string, fields: LogFields = {}): void {
        this.log('debug', message, fields);
    }

    public info(message: string, fields: LogFields = {}): void {
        this.log('info', message, fields);
    }

    public warn(message: string, fields: LogFields = {}): void {
        this.log('warn', message, fields);
    }

    public error(message: string, fields: LogFields = {}): void {
        this.log('error', message, fields);
    }
}

/** 造一个作用域日志器（默认 sink 只写 warn／error）。 */
export function createLogger(scope: string, sink: LogSink = consoleSink): Logger {
    return new Logger(scope, sink);
}
