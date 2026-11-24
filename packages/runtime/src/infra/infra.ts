/** `runtime/infra` 的具名入口：Node 侧底层能力（项目句柄·原子写 LF＋退避·写回留痕）。
 *  限制：这里放环境与 I/O 的底座，不放业务步骤的状态与规则（§六）；只有服务端与 CLI 能引（`ci:arch` 判）。 */
export * from './projectHandle';
export * from './atomicWriteLf';
export * from './writeJournal';
export * from './pickFolder';
