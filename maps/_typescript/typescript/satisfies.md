# TypeScript satisfies

> satisfies 运算符：兼容性检查与推导类型解耦，含字面量保留策略、as const 边界与函数场景陷阱

## 运算符基础

#### satisfies 只做兼容性检查，不把结果类型压成 T

`const x: T = v` 会把 v 压进 T 的模具，表达式自己的精确推导被抹平；`v as T` 是断言，只要求两边存在可重叠的余地，
基本不做检查；`v satisfies T` 只对 v 做一次兼容性检查，检查完不改变 v 自己的推导类型。用字面量对象最能看出差别：
`{ home: "/", about: "/about" } satisfies Record<string, string>` 之后，`keyof typeof` 仍是精确的
`"home" | "about"`；换成注解 `: Record<string, string>`，`keyof typeof` 退化为 string。所以 satisfies 的典型用法是
「值必须符合某个宽松契约，但精确推导留给后面的代码」。

见：[TypeScript 4.9 Release Notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-9.html)

#### 字面量能否保留，由目标类型的对应位置决定

satisfies 的结果是表达式自己的推导类型，不压成 T；但这个推导会被目标类型引导，它并非无条件保留字面量。
目标位置是宽类型时，字面量照常宽化：`{ red: "#f00", green: "#0f0", blue: "#00f" } satisfies Record<Color, string>`
（Color 为三色字面量联合）中红槽位得到 string，赋给字面量类型 `"#f00"` 会报错。目标位置本身是字面量联合时，
字面量被保留：`{ mood: "happy" } satisfies { mood: "happy" | "sad" }` 中 mood 精确为 `"happy"`。
嵌套结构同样逐槽位检查：目标槽位为 `string | RGB`（RGB 是 <span>

number, number, number

</span>

）时 green 得到 string；
目标槽位是元组时 red 得到 <span>

number, number, number

</span>

，length 精确为 3，但元素只是 number。
另一个方向是完整性校验的用法：目标要求全部键时（如 Record<Color, string>），少任何一个键都会直接报错，
适合做配置对象的完整性校验。

见：[The satisfies Operator - Learning TypeScript](https://www.learningtypescript.com/articles/the-satisfies-operator)

## 版本边界与使用陷阱

#### as const satisfies 的只读豁免与版本边界

想把字面量整体留住，写法是 `{...} as const satisfies T`；只想保某个属性，就单给那个属性加 `as const`，
其余属性照常宽化。as const 会把嵌套数组变成只读元组，但两个运算符直连时有一条版本边界：
TS 5.2 及以前，`["a", "b"] as const satisfies string[]` 报 ts1360（只读数组不能赋给可变数组）；
TS 5.3 起上下文感知放行，readonly 静默不生成，得到可变数组（push 存在，元素仍是 `"a" | "b"` 字面量）。
豁免仅限直连形态：先 `const ro = ["a", "b"] as const` 存成变量，下一行 `ro satisfies string[]` 依然报错。
想要只读结果就写 `satisfies readonly string[]`，此时 readonly 保留（push 不存在）。方向上别记反：
`satisfies string[]` 是比 `satisfies readonly string[]` 更强的约束，可变的能去只读处，只读的来不了可变处。

对象场景同理：整体 as const satisfies 后每个属性都保留字面量，且目标槽位是可变的元组时，
得到元素为字面量的可变元组（red 为 <span>

255, 0, 0

</span>

，元素 255 可赋给字面量类型，push 可用）；
只给单个属性加 as const 时，仅该属性保留字面量（green 精确 `"#00ff00"`），其余属性元素宽化为 number。

见：[Issue #64274: as const + satisfies 的 readonly 豁免行为](https://github.com/microsoft/TypeScript/issues/64274)

#### 函数后接 satisfies 的绑定规则与括号要求

函数声明不能直接接 satisfies（对应官方提案至今开放），块体箭头函数直连也会解析失败。
表达式体箭头函数最隐蔽：`(x) => ({ ok: true }) satisfies F` 中 satisfies 绑定的是返回值对象而不是函数，
检查落在那个对象上（报错提示 `ok` 不存在于函数类型 F）。要校验函数整体，必须把整个函数用括号包起来再 satisfies，
`((x: number) => ({ ok: true })) satisfies F` 与块体版 `((x: number) => { return { ok: true }; }) satisfies F`
都能通过。对象字面量直连 satisfies 是常态，函数场景记得默认加括号。

见：[Support satisfies operator on functions（TypeScript Issue #51556）](https://github.com/microsoft/TypeScript/issues/51556)
