---
name: async-modal-render
description: "async-modal-render 使用指南。在以下场景使用：调用、打开或管理弹窗、弹层、抽屉、对话框等浮层组件；在事件回调或工具函数中异步发起弹窗；选择 render / renderQuiet / renderPersistent / renderFactory 等渲染方法；适配非标准弹窗组件的 props；编写、改造弹窗组件，设计 onOk / onCancel、openField、animation 显隐生命周期或持久化。"
---

# async-modal-render 使用指南

以 Promise 方式调用弹窗组件，`onOk` resolve、`onCancel` reject。本 Skill 分为「调用弹窗」和「编写弹窗组件」两部分，详细规则放在 `references/`，入口只负责判断任务类型并指向对应文档。

**CRITICAL：开始编码前必须先判断任务类型并读取对应 reference，禁止只凭入口说明直接写代码。**

## 按任务读取 reference

| 任务类型 | 典型场景 | 必读 |
| --- | --- | --- |
| 调用弹窗 | 在组件、事件回调或工具函数中打开/关闭/管理弹窗、弹层、抽屉、对话框；选择 Context / Hook / Static；选择 `render` / `renderQuiet` / `renderPersistent` / `renderFactory`；适配非标准组件 props；处理用户取消 | [references/calling.md](references/calling.md) |
| 编写弹窗组件 | 新建或改造弹窗组件；设计 `onOk` / `onCancel`；需要 `openField`、`animation` 显隐生命周期或 `persistent` 状态保留 | [references/authoring.md](references/authoring.md) |

读取规则：

1. 只涉及调用弹窗 → 读 `references/calling.md`
2. 只涉及编写/改造弹窗组件 → 读 `references/authoring.md`
3. 同时涉及调用和组件（例如为 animation / persistent 场景设计组件并调用）→ 两篇都读，建议先读 `authoring.md` 再读 `calling.md`
4. 不要跳过 reference 凭记忆实现；方法选型、取消处理、animation 生命周期等强制规则都在对应文档中

## 共用基础约定

- `onOk` resolve、`onCancel` reject；`quiet` 模式下取消时 resolve `undefined`
- 模式优先级：Context > Hook > Static；Hook 模式必须把 `holder` 渲染到 JSX 中
- 组件引用和 `persistent` key 必须稳定：在模块顶层定义，不要在组件内部或每次调用时创建
- 开启 `animation` 时必须传 `openField`；组件在 `open=false` 时保留 DOM；资源清理绑定 `open` 变化，不要只依赖卸载 cleanup
- 以上只是入口摘要，具体决策流程、API 细节、边界和示例以 `references/` 为准