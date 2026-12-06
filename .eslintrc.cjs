/* eslint-disable no-undef */

// ============================================================
// ESLint 配置＝负责人 `init-eslint-prettier.command` 的基线（规则本体一字不改）
// 本仓只按《架构设计计划》§7.2 做三处 monorepo 适配，且只加不减：
//   ① 检查范围＝`packages/**`＋`apps/**`＋`scripts/**`（不再排 `**/packages/**`），生成物与依赖进 `ignorePatterns`；
//   ② 加一层类型感知 override（`no-unsafe-*`／`no-floating-promises`／`no-misused-promises`）；
//   ③ 加一层环境边界 override（`contracts`／`ui` 不得出现 Node 全局·§五 铁律），并在 `no-restricted-syntax`
//      与 `no-restricted-imports` 里加 §7.1 的导入路径口径（禁简写与向上跳目录·跨目录走包别名）。
// 依赖方向、单文件行数、源码里的豁免注释不在 ESLint 里判，归 `scripts/ci-arch.mts`（§7.3）。
// ============================================================

module.exports = {
    root: true,

    env: {
        browser: true,
        es2022: true,
        node: true,
    },
    extends: ['eslint:recommended', 'plugin:@typescript-eslint/recommended', 'prettier'],
    parser: '@typescript-eslint/parser',
    parserOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
    },
    plugins: ['@typescript-eslint', 'jsdoc', 'unused-imports'],
    ignorePatterns: ['node_modules/', 'dist/', 'schemas/', '*.tsbuildinfo'],

    rules: {
        // ================== ESLint 内置规则 ==================
        'no-eq-null': 'warn',
        'no-case-declarations': 'off',
        camelcase: 'off',
        'no-cond-assign': 'error',
        'no-const-assign': 'error',
        'no-constant-condition': ['error', { checkLoops: false }],
        'no-else-return': 'error',
        'no-empty': 'warn',
        'no-extra-bind': 'error',
        'no-floating-decimal': 'error',
        'no-implicit-coercion': 'warn',
        'no-lonely-if': 'error',
        'no-return-assign': 'warn',
        'no-shadow': 'off',
        'no-sparse-arrays': 'error',
        'no-this-before-super': 'error',
        'no-restricted-syntax': [
            'error',
            {
                selector: 'ImportDeclaration[source.value=/^\\.\\.$/]',
                message: '禁止使用简写的相对导入路径（跨目录走包别名·§7.1）',
            },
            {
                selector: 'ImportDeclaration[source.value=/^\\.$/]',
                message: '禁止使用简写的相对导入路径，请使用 "./文件名"（§7.1）',
            },
            {
                selector:
                    'TSAsExpression[expression.type="TSAsExpression"][expression.typeAnnotation.type="TSUnknownKeyword"]',
                message: '禁止使用 "as unknown as" 双重类型断言。请修正类型定义或使用类型守卫（type guard）。',
            },
        ],
        'no-unused-vars': 'off',
        'no-var': 'error',
        quotes: ['error', 'single', { avoidEscape: true }],
        complexity: 'off',
        curly: 'off',
        eqeqeq: 'warn',
        'max-depth': ['error', { max: 4 }],
        'prefer-const': 'off',
        'default-case': 'error',

        // ================== TypeScript 规则 ==================
        '@typescript-eslint/consistent-type-imports': 'off',
        '@typescript-eslint/no-inferrable-types': 'off',
        '@typescript-eslint/ban-types': 'off',
        '@typescript-eslint/no-unused-vars': 'off',
        'unused-imports/no-unused-imports': 'error',
        'unused-imports/no-unused-vars': [
            'error',
            {
                vars: 'all',
                varsIgnorePattern: '^_',
                args: 'none',
                argsIgnorePattern: '^_',
            },
        ],
        '@typescript-eslint/no-empty-function': 'off',
        '@typescript-eslint/no-explicit-any': 'error',
        'accessor-pairs': 'error',
        '@typescript-eslint/no-empty-interface': 'off',
        '@typescript-eslint/no-this-alias': 'off',
        'max-classes-per-file': 'off',
        '@typescript-eslint/dot-notation': 'off',
        '@typescript-eslint/no-unsafe-function-type': 'off',
        '@typescript-eslint/no-unused-expressions': 'warn',
        '@typescript-eslint/no-namespace': 'off',
        '@typescript-eslint/no-empty-object-type': 'off',

        // ================== JSDoc 规则 ==================
        'jsdoc/require-jsdoc': [
            'error',
            {
                require: {
                    ClassDeclaration: true,
                    MethodDefinition: false,
                    FunctionDeclaration: false,
                },
                checkConstructors: false,
                contexts: [],
                enableFixer: false,
            },
        ],
        'jsdoc/require-description': [
            'error',
            {
                contexts: ['ClassDeclaration'],
                checkConstructors: false,
                checkGetters: false,
                checkSetters: false,
                descriptionStyle: 'body',
            },
        ],
        'jsdoc/check-alignment': 'off',
        'jsdoc/check-indentation': 'off',
        'jsdoc/multiline-blocks': 'off',
        'jsdoc/check-tag-names': 'off',
        'jsdoc/no-undefined-types': 'off',
        'jsdoc/valid-types': 'off',
        'jsdoc/no-multi-line-blocks': 'off',
        'jsdoc/tag-lines': 'off',
        'jsdoc/require-description-tag': 'off',
        'jsdoc/check-line-alignment': 'off',

        // ================== 访问修饰符 & 空行 ==================
        '@typescript-eslint/explicit-member-accessibility': 'off',
        'lines-between-class-members': ['warn', 'always', { exceptAfterSingleLine: false }],
        'padding-line-between-statements': [
            'warn',
            { blankLine: 'always', prev: 'function', next: 'function' },
            { blankLine: 'always', prev: 'import', next: '*' },
            { blankLine: 'any', prev: 'import', next: 'import' },
            { blankLine: 'any', prev: 'export', next: 'export' },
        ],

        // ================== 命名规范 ==================
        '@typescript-eslint/naming-convention': [
            'error',
            {
                selector: 'default',
                format: ['camelCase'],
                leadingUnderscore: 'allow',
            },
            {
                selector: ['classProperty', 'classMethod'],
                modifiers: ['private'],
                format: ['camelCase'],
                leadingUnderscore: 'require',
            },
            {
                selector: 'class',
                format: ['PascalCase'],
            },
            {
                selector: ['interface', 'typeAlias', 'enum'],
                format: ['PascalCase'],
            },
            {
                selector: 'default',
                modifiers: ['exported'],
                format: ['camelCase', 'PascalCase'],
            },
            {
                selector: 'variable',
                modifiers: ['const'],
                format: ['camelCase', 'PascalCase'],
            },
            { selector: 'enumMember', format: ['PascalCase'] },
            {
                selector: 'typeParameter',
                format: ['PascalCase'],
            },
            {
                selector: 'property',
                modifiers: ['readonly'],
                format: ['PascalCase', 'camelCase'],
                leadingUnderscore: 'allow',
            },
            {
                selector: 'objectLiteralProperty',
                filter: { regex: '^[0-9]+$', match: true },
                format: null,
            },
            {
                /* HTML 属性名写在对象字面量里（`aria-*`／`data-*`）：这一类是数据不是标识符·与上面那条数字键同一手法 */
                selector: 'objectLiteralProperty',
                filter: { regex: '^[a-z][a-z0-9]*(?:-[a-z0-9]+)+$', match: true },
                format: null,
            },
            {
                /* 宿主注入的全局名（`__ModuleLoader__`、插件的现场读数 `__novelCreator*`）：名字是宿主的·不归本仓命名基线管 */
                selector: ['property', 'method'],
                filter: { regex: '^__[A-Za-z0-9_]+$', match: true },
                format: null,
            },
            {
                selector: 'objectLiteralProperty',
                format: ['camelCase', 'PascalCase', 'snake_case'],
            },
        ],

        // ================== 本仓加严（§7.1 导入路径口径） ==================
        'no-restricted-imports': [
            'error',
            {
                paths: ['.', '..', './', '../'],
                patterns: ['../*'],
            },
        ],
    },

    overrides: [
        {
            /* 业务源码：类型感知的严格档（禁 any 流入、禁未 await 的承诺）——本仓加严 */
            files: ['packages/**/*.ts', 'apps/**/*.ts', 'scripts/**/*.mts'],
            parserOptions: {
                project: ['./tsconfig.json'],
                tsconfigRootDir: __dirname,
            },
            extends: ['plugin:@typescript-eslint/recommended-requiring-type-checking'],
            rules: {
                '@typescript-eslint/no-unsafe-assignment': 'error',
                '@typescript-eslint/no-unsafe-member-access': 'error',
                '@typescript-eslint/no-unsafe-call': 'error',
                '@typescript-eslint/no-unsafe-return': 'error',
                '@typescript-eslint/no-floating-promises': 'error',
                '@typescript-eslint/require-await': 'error',
                '@typescript-eslint/no-misused-promises': 'error',
            },
        },
        {
            /* `vanilla-extract` 的样式对象：键名是 CSS 属性名（`@layer`）、CSS 变量名（`--fs-scale`）
               与选择器（`&:hover`·`&` 开头的嵌套写法）。它们是数据不是标识符，命名基线不管这一段
               （与本文件里 `aria-*`／`data-*` 同一条理由）。
               ESLint 的 override 是**整条规则替换**，所以这一条写成「只留这一个例外」——
               作用域限定在 `*.css.ts`（样式文件里没有业务标识符，其余命名规则在这里本就无对象）。 */
            files: ['packages/ui/src/**/*.css.ts'],
            rules: {
                '@typescript-eslint/naming-convention': [
                    'error',
                    {
                        selector: 'objectLiteralProperty',
                        filter: { regex: '^(?:@layer|--[a-z0-9-]+|&.*)$', match: true },
                        format: null,
                    },
                ],
            },
        },
        {
            /* 出码生成器读 UI 侧的声明（M6-1）：`scripts/buildHtml.mts` 要按 `packages/ui/src/shell/scaffold.ts`
               那份骨架声明生成 `index.html`·这是设计意图（声明只有一份·生成器与运行期共用）。
               这里只放开**一层**相对路径（`../packages/...`）·两层以上（`../../../*`）照旧禁·
               不在这一条上放全局口子。 */
            files: ['scripts/buildHtml.mts'],
            rules: {
                'no-restricted-imports': [
                    'error',
                    {
                        paths: ['.', '..', './', '../'],
                        patterns: ['../../../*'],
                    },
                ],
            },
        },
        {
            /* 两端共享的最内层与页面侧：不得出现 Node 全局（§五 铁律·与 ci:arch 的 `node:` import 扫描配对） */
            files: ['packages/contracts/**/*.ts', 'packages/ui/**/*.ts'],
            rules: {
                'no-restricted-globals': [
                    'error',
                    { name: 'process', message: 'contracts/ui 环境无关：Node 能力归 runtime/infra' },
                    { name: 'require', message: 'contracts/ui 不得用 CommonJS 载入' },
                    { name: '__dirname', message: '路径解析归 runtime/infra 的项目句柄' },
                    { name: '__filename', message: '路径解析归 runtime/infra 的项目句柄' },
                    { name: 'Buffer', message: '二进制处理归 runtime/infra' },
                    { name: 'global', message: 'contracts/ui 环境无关' },
                ],
            },
        },
    ],
};
