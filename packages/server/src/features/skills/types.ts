/** 技能功能域内部形状：frontmatter 字段表（键与值都是原样文本·不猜类型）。
 *  使用时机：`frontmatter.ts` 产出、`register.ts` 取 `name`／`description` 两样。
 *  限制：只在这一域内用；对外形状是契约层的 `SkillRowView`／`SkillsSlice`（不在调用方另写一份）。 */
export interface FrontmatterFields {
    [key: string]: string;
}
