/** 契约表的「故事图谱」那一半（`GET /api/graph` 的查询口）。
 *  使用时机：`api.ts` 把这一半与另三半拼成唯一那张表；派生与推导只在那一头做。
 *  限制：一行一个端点·字段口径见 `apiViews.ts` 的 `EndpointContract`；
 *        `asOf` 是时间切片的唯一入口（不带＝全书）；`includeVisibility` 默认 `written`；
 *        世界观（ruleset）不在载荷里，切片只带 `worldview` 指针（`docs/storygraph-scope.md`）；
 *        本行的 `slices: ['graph']` 是这张切片唯一的取数源（`ci:arch-scope` 判「恰好一条」）。 */
import { type EndpointContract } from './apiViews';
import { graphRequestSchema, graphSliceSchema } from './storyGraph';

export const apiGraphRows = [
    {
        key: 'GET /api/graph',
        scope: 'project',
        route: '/api/graph',
        method: 'GET',
        guard: 'none',
        req: graphRequestSchema,
        res: graphSliceSchema,
        writes: [],
        slices: ['graph'],
        handler: 'packages/server/src/features/graph/register.ts',
        usecase: 'graphSlice',
        note: '故事图谱查询（entity／chapter／path／search／stats）·`asOf` 是时间切片的唯一入口·默认只给 written·世界观只给 worldview 指针',
    },
] as const satisfies readonly EndpointContract[];
