# Agent Skills

本项目在 `skills/` 目录下提供了一个可复用的 Skill，用于指导 AI Agent 在实现 async-modal-render 相关需求时，优先采用一致的决策路径和代码模式。

## 目录结构

```text
skills/
└── async-modal-render/
    ├── SKILL.md              # 入口：按任务类型指向 references
    └── references/
        ├── calling.md        # 调用弹窗
        └── authoring.md      # 编写弹窗组件
```

## 已提供 Skill

### async-modal-render

- 目标：指导业务代码如何调用 async-modal-render，以及如何编写符合规范的弹窗组件。
- 适用场景：
  - 需要以 Promise 方式调用弹窗、弹层、抽屉、对话框等浮层组件
  - 需要编写、改造弹窗组件，或适配非标准组件的 props
  - 需要选择持久化、animation 显隐生命周期等能力
- 主要内容：
  - 模式选型优先级：`Context > Hook > Static`
  - 渲染方法选型：`render` / `renderQuiet` / `renderPersistent` / `renderFactory`
  - 非标准弹窗适配：`withAsyncModalPropsMapper`
  - 持久化弹窗与销毁管理：`persistent`、`openField`、`destroy`
  - animation 模式：`openField` 接管、组件引用稳定性、清理时机与销毁方式
  - 弹窗组件规范：`onOk` / `onCancel`、`open` 显隐设计、动画与资源清理

## 推荐使用方式

1. 先读取 `SKILL.md` 入口，按任务类型进入 `references/calling.md`（调用弹窗）或 `references/authoring.md`（编写弹窗组件）。
2. 调用弹窗时，按 `calling.md` 的决策流程选择模式与渲染方法。
3. 编写弹窗组件时，按 `authoring.md` 确认 `AsyncModalProps` 规范与显隐字段设计。
4. 涉及持久化、animation 或嵌套弹窗时，两份 reference 都需要参考。
