/** 写回口的客户端错误：请求本身不成立（实体不在件里、入参不合业务口径）＝400，不与 500 混。
 *  使用时机：功能域处理器抛出本类，`router` 统一折成状态码＋错误信封并留痕。
 *  限制：只用于「客户端能改对」的失败；系统故障仍走 500（不得拿 400 掩盖）。 */
export class ClientRequestError extends Error {
    public readonly status: number;

    public constructor(status: number, message: string) {
        super(message);
        this.status = status;
        this.name = 'ClientRequestError';
    }
}
