# 快速开始

本指南将帮助你在 3 分钟内上手 async-modal-render。

## 安装

使用你喜欢的包管理器安装 async-modal-render：

<InstallDependencies 
  npm='$ npm install async-modal-render' 
  yarn='$ yarn add async-modal-render' 
  pnpm='$ pnpm install async-modal-render' 
/>
</InstallDependencies>

## 基本使用

支持一下几种使用方式：
* 弹窗组件 `props` 符合 `AsyncModalProps` 规范，直接通过 `render` 函数渲染。
* 业务已有的组件 `props` 不符 `AsyncModalProps` 规范，直接通过 `withAsyncModalPropsMapper` + `render` 函数渲染。

`render` 函数分类有：
* `asyncModalRender`: 直接将组件渲染到指定容器元素下
* hook `useAsyncModalRender` / `useAsyncModalRenderContext`
  * `render`：基础渲染函数，支持 `renderQuiet`、`renderPersistent` 的全部功能。
  * `renderQuiet`：`render` 的套壳，静默渲染函数，`render` 在回调 `onCancel` 触发后会 reject，而 `renderQuiet` 会 resolve `undefined` 
  * `renderPersistent`：`render` 的套壳，状态持久化，即在 `onCancel` 触发后，不卸载实例，仅改变控制弹窗可见性的 prop 值

`factory` 工厂函数：`renderFactory` / `renderQuietFactory` / `renderPersistentFactory` 创建对应 `render` 函数的闭包函数

### 使用 asyncModalRender

创建一个符合 `AsyncModalProps` 接口的 Modal 组件。你的组件需要接收 `onOk` 和 `onCancel` 两个回调函数：

```tsx ｜ pure
import React from 'react';
import { AsyncModalProps } from 'async-modal-render';

interface ConfirmModalProps extends AsyncModalProps {
  onOk?: (v: string) => void;
  onCancel?: () => void
}

const ConfirmModal = ({ ..., onOk, onCancel }: ConfirmModalProps) => {
  return (
    <div className="modal-overlay">
      ...
      <div className="modal-footer">
        <button onClick={() => onCancel?.()}>取消</button>
        <button onClick={() => onOk?.('confirmed')}>确定</button>
      </div>
    </div>
  );
};

export default ConfirmModal;
```

使用


```tsx ｜ pure
import { asyncModalRender } from 'async-modal-render';
import ConfirmModal from './ConfirmModal';

async function handleDelete() {
  try {
    const result = await asyncModalRender(ConfirmModal, {
      title: '确认删除',
      content: '此操作不可恢复，确定要删除吗？'
    });
    console.log('用户确认:', result); // 'confirmed'
    ...
  } catch (error) {
    console.log('用户取消了操作');
  }
}
```

### 使用已有的组件

业务中已有的弹窗组件的props定义可能不一致。此时就需要使用 `withAsyncModalPropsMapper` 高阶组件处理 `props` 的映射。这样就可以在不改动原本组件的情况下使用。

```tsx ｜ pure
import { withAsyncModalPropsMapper } from 'async-modal-render';

// EditorModal 是已有的组件，这里映射：onFinished -> onOk, onClose -> onCancel
const EditorModalMapper = withAsyncModalPropsMapper(EditorModal, ['onFinished', 'onClose']);

async function publishArticle() {
  try {
    const content = await asyncModalRender(EditorModalMapper, { title: '编辑文章' })
    ...
  } catch (error) {
    console.log('取消');
  }
}
```

## 保留弹窗动画

默认情况下，关闭弹窗会立即卸载，组件自身的退场动画会被打断。开启 `animation` 后，库会接管 `openField` 的显隐：

```tsx ｜ pure
// Hook 模式
const { render, holder } = useAsyncModalRender({ animation: true });

await render(FormModal, { title: '编辑' }, { openField: 'open' });
```

```tsx ｜ pure
// Context 模式，对整个 Provider 生效
<AsyncModalRenderProvider animation>
  <App />
</AsyncModalRenderProvider>
```

工作方式：

1. 先以 `open: false` 挂载，下一帧再显示，让组件播放进场动画。
2. 关闭时只隐藏，不立即卸载，退场动画可以完整播放；Promise 仍会立即结算。
3. 下一次打开同一组件、或 holder / Provider 卸载时销毁隐藏实例，因此默认仍是每次全新状态；`persistent` 模式下则复用实例并保留状态。

**组件要求：** 显隐字段必须是 `boolean`，并且组件在 `open=false` 时保留自身 DOM（如 `display: none` 或由 motion 组件管理退场）。如果组件在 `open=false` 时直接 `return null`，库无法强行保留退场动画。

`asyncModalRender` 静态函数暂不支持该开关。

## 多步骤交互

利用 async/await 的特性，可以轻松实现多步骤交互：

```tsx ｜ pure
async function publishArticle() {
  try {
    // 第一步：编辑内容
    const content = await asyncModalRender(EditorModal, {
      title: '编辑文章'
    });

    // 第二步：选择分类
    const category = await asyncModalRender(CategorySelectModal, {
      title: '选择分类'
    });

    // 第三步：确认发布
    await asyncModalRender(ConfirmModal, {
      title: '确认发布',
      content: `确定将文章发布到「${category}」分类吗？`
    });

    // 执行发布
    await api.publish({ content, category });
    alert('发布成功！');
  } catch (error) {
    console.log('取消发布');
  }
}
```

## 错误区分

使用 `AsyncModalRenderCancelError` 区分用户取消和其他错误：

```tsx ｜ pure
import { asyncModalRender, AsyncModalRenderCancelError } from 'async-modal-render';

async function handleSubmit() {
  try {
    const data = await asyncModalRender(FormModal, { title: '提交表单' });
    await api.submit(data);
  } catch (error) {
    if (error instanceof AsyncModalRenderCancelError) {
      // 用户主动取消
      console.log('用户取消了操作');
    } else {
      // API 调用失败或其他错误
      alert('提交失败：' + error.message);
    }
  }
}
```


## 常见问题

### Q: 必须要调用 onOk 或 onCancel 吗？

是的。如果不调用这两个方法中的任何一个，Promise 将永远不会 resolve 或 reject，导致代码卡住。

### Q: 可以多次调用 onOk 或 onCancel 吗？

可以调用，但只有第一次调用会生效。后续调用会被忽略。

### Q: 使用 useAsyncModalRender 时忘记渲染 holder 会怎样？

弹窗将无法显示，因为 holder 是弹窗的容器。务必在组件中渲染 `{holder}`。

### Q: asyncModalRender 和 useAsyncModalRender、useAsyncModalRenderContext 有什么区别？

- `asyncModalRender()` 是函数式调用，可在任何地方使用，会自动创建 DOM 容器
- `useAsyncModalRender()` 是 Hook，只能在函数组件中使用，需要手动渲染 holder
- `useAsyncModalRenderContext` 是 Context Hook，搭配 `AsyncModalRenderProvider` 可以省去手动渲染 holder 的步骤


## 下一步

现在你已经掌握了 async-modal-render 的基本用法！接下来可以：

- 查看 [完整文档](/components) 了解更多 API 细节
- 查看 [Agent Skills 指南](/guide/agent-skills) 了解项目内置 Skill 的使用方式
- 结合 Ant Design、Material-UI 等 UI 库使用
- 根据项目需求定制你自己的 Modal 组件

祝你使用愉快！ 🎉
