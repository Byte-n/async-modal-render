import React, { useCallback, useMemo } from 'react';
import ElementsHolder, { ElementsHolderRef, PatchElementHandle } from './components/ElementsHolder';
import {
  AsyncModalDestroyOptions,
  AsyncModalRender,
  AsyncModalRenderConfig,
  AsyncModalRenderFactory,
  AsyncModalRenderPersistent,
  AsyncModalRenderPersistentFactory,
  AsyncModalRenderQuiet,
  AsyncModalRenderQuietFactory,
} from './types';
import { asyncModalRenderImp } from './utils/asyncModalRenderImp';
import { PersistentComponentConflictError } from './utils/PersistentComponentConflictError';

/**
 * useAsyncModalRender Hook
 * 提供在组件中渲染异步弹窗的能力
 *
 * @param config 渲染配置
 * @returns {UseAsyncModalRenderReturn} 返回包含 render, destroy 等方法的对象
 */
export function useAsyncModalRender(config?: AsyncModalRenderConfig) {
  const animation = config?.animation === true;

  // hook 的挂载方式，依靠 ElementsHolder
  const holderRef = React.useRef<ElementsHolderRef>(null);
  const holder = useMemo(() => <ElementsHolder key="component-holder" ref={holderRef} />, []);

  // render 链接统一的实现 asyncModalImp
  const render = useCallback<AsyncModalRender>(
    (Comp, props, options) => {
      const { persistent, openField, quiet } = options ?? {};

      const realProps = props ?? ({} as any);
      const manageOpen = animation && openField !== undefined;

      const isPersistent = persistent && openField;
      if (isPersistent) {
        if (!manageOpen) {
          // @ts-ignore
          realProps[openField] = true;
        }
        const old = holderRef.current!.getElement(persistent);
        if (old) {
          if (old.component !== Comp) {
            // 组件构造器不同会导致 React 状态丢失，抛出错误
            const error = new PersistentComponentConflictError(persistent);
            const rejectedPromise = Promise.reject(error);
            return Object.assign(rejectedPromise, { destroyModal: () => {} });
          }
        }
      }

      let handle: PatchElementHandle | null = null;
      const [dom, promise] = asyncModalRenderImp(Comp, realProps, {
        onClose: () => {
          if (manageOpen) {
            // 动画模式：关闭仅隐藏，保留实例播放退场动画，下次打开同组件或宿主卸载时再销毁
            handle?.hide();
          } else if (isPersistent) {
            // 如果是持久化模式，关闭时不移除元素，而是将 openField 设置为 false
            const closedDom = React.cloneElement(dom, { [openField as any]: false });
            holderRef.current!.patchElement(closedDom, Comp, persistent, openField);
          } else {
            // 非动画模式保持原有行为：关闭即卸载
            handle?.destroy();
          }
        },
        quiet,
      });
      handle = holderRef.current!.patchElement(dom, Comp, persistent, openField, {
        manageOpen,
        initialOpen: false,
        autoOpen: true,
      });
      return Object.assign(promise, { destroyModal: handle.destroy });
    },
    [animation],
  );

  /**
   * 销毁指定的持久化弹窗 或 全部 的持久化弹窗
   */
  const destroy = useCallback((options: AsyncModalDestroyOptions) => {
    holderRef.current!.removeElement(options);
  }, []);

  const renderQuiet = useCallback<AsyncModalRenderQuiet>(
    (Comp, props, options) => {
      return render(Comp, props, { ...options, quiet: true });
    },
    [render],
  );

  const renderPersistent = useCallback<AsyncModalRenderPersistent>(
    (Comp, props, options) => {
      return render(Comp, props, options);
    },
    [render],
  );

  // 创建 render 的工厂函数
  const renderFactory = useCallback<AsyncModalRenderFactory>(
    (Comp, props, options) => {
      const unmounts: VoidFunction[] = [];
      const func = () => {
        const promise = render(Comp, props, options);
        unmounts.push(promise.destroyModal);
        return promise;
      };
      return Object.assign(func, { destroyModal: () => unmounts.forEach((v) => v()) });
    },
    [render],
  );

  const renderQuietFactory = useCallback<AsyncModalRenderQuietFactory>(
    (Comp, props, options) => renderFactory(Comp, props, { ...options, quiet: true }),
    [render],
  );

  const renderPersistentFactory = useCallback<AsyncModalRenderPersistentFactory>(
    (Comp, props, options) => renderFactory(Comp, props, options),
    [render],
  );

  return {
    render,
    holder,
    renderFactory,
    destroy,
    renderQuiet,
    renderPersistent,
    renderQuietFactory,
    renderPersistentFactory,
  };
}
