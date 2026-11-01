import React, {
  cloneElement,
  ComponentType,
  forwardRef,
  memo,
  ReactElement,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { AsyncModalDestroyOptions } from '../types';

type Persistent = string | symbol | number;

export interface ElementsHolderRef {
  patchElement: PatchElement;
  removeElement: RemoveElement;
  getElement: GetElement;
}

export interface PatchElementOptions {
  /** 由 holder 接管 openField 的显隐控制 */
  manageOpen?: boolean;
  /** manageOpen 时新挂载元素的初始显隐状态，默认 false */
  initialOpen?: boolean;
  /** manageOpen 时是否在下一帧自动打开，默认 true */
  autoOpen?: boolean;
}

export interface PatchElementHandle {
  /** 立即销毁该实例 */
  destroy: VoidFunction;
  /** 隐藏该实例（仅 manageOpen 时生效），实例保留 */
  hide: VoidFunction;
}

interface Ele {
  id: number;
  persistent: Persistent | undefined;
  element: ReactElement;
  openField?: Persistent;
  component: ComponentType<any>;
  manageOpen: boolean;
  open: boolean;
}

interface PatchElement {
  (
    element: ReactElement,
    component: ComponentType<any>,
    persistent?: Persistent,
    openField?: Persistent,
    options?: PatchElementOptions,
  ): PatchElementHandle;
}

interface RemoveElement {
  (options: AsyncModalDestroyOptions): void;
}

interface GetElement {
  (persistent: Persistent): Ele | undefined;
}

export default memo(
  forwardRef<ElementsHolderRef>((_props, ref) => {
    const [elements, patchElement, removeElement, getElement] = usePatchElement();
    useImperativeHandle(ref, () => ({ patchElement, removeElement, getElement }), [patchElement, removeElement, getElement]);
    return (
      <>
        {elements.map((item) =>
          item.manageOpen && item.openField !== undefined
            ? cloneElement(item.element, { [item.openField]: item.open } as any)
            : item.element,
        )}
      </>
    );
  }),
);

const usePatchElement = (): [Ele[], PatchElement, RemoveElement, GetElement] => {
  const [elements, setElements] = useState<Ele[]>([]);
  const incrKeyRef = useRef(1);
  const elementsRef = useRef<Ele[]>([]);
  elementsRef.current = elements;
  const rafIdsRef = useRef<Set<number>>(new Set());
  const scheduledOpenRef = useRef<Map<number, Set<number>>>(new Map());

  const setOpen = useCallback((id: number, open: boolean) => {
    setElements((originElements) => {
      let changed = false;
      const nextElements = originElements.map((item) => {
        if (item.id === id && item.open !== open) {
          changed = true;
          return { ...item, open };
        }
        return item;
      });
      return changed ? nextElements : originElements;
    });
  }, []);

  // 先以隐藏状态提交一帧，再在下一帧打开，给组件留出进场动画的起点
  const scheduleOpen = useCallback(
    (id: number) => {
      if (typeof requestAnimationFrame !== 'function') {
        setOpen(id, true);
        return;
      }
      const rafIds = new Set<number>();
      const outerId = requestAnimationFrame(() => {
        rafIds.delete(outerId);
        rafIdsRef.current.delete(outerId);
        const innerId = requestAnimationFrame(() => {
          rafIds.delete(innerId);
          rafIdsRef.current.delete(innerId);
          scheduledOpenRef.current.delete(id);
          setOpen(id, true);
        });
        rafIds.add(innerId);
        rafIdsRef.current.add(innerId);
      });
      rafIds.add(outerId);
      rafIdsRef.current.add(outerId);
      scheduledOpenRef.current.set(id, rafIds);
    },
    [setOpen],
  );

  const cancelScheduledOpen = useCallback((id: number) => {
    const rafIds = scheduledOpenRef.current.get(id);
    if (!rafIds) {
      return;
    }
    rafIds.forEach((rafId) => {
      if (typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId);
      }
      rafIdsRef.current.delete(rafId);
    });
    scheduledOpenRef.current.delete(id);
  }, []);

  useEffect(() => {
    return () => {
      if (typeof cancelAnimationFrame === 'function') {
        rafIdsRef.current.forEach((id) => cancelAnimationFrame(id));
      }
      rafIdsRef.current.clear();
      scheduledOpenRef.current.clear();
    };
  }, []);

  const patchElement = useCallback<PatchElement>(
    (ele, component, persistent, openField, options) => {
      const manageOpen = options?.manageOpen === true && openField !== undefined;
      const autoOpen = options?.autoOpen !== false;
      const initialOpen = options?.initialOpen ?? false;
      // 生成唯一的 patch ID，用于清理
      const id = incrKeyRef.current++;
      const key = `async-modal-${Math.random().toString(36).slice(2)}-${id}`;

      setElements((originElements) => {
        // 下一次打开同一组件前，回收此前动画关闭后保留的非持久化实例
        const nextElements = originElements.filter(
          (item) =>
            !(item.manageOpen && item.persistent === undefined && item.component === component && item.open === false),
        );

        let element = ele;
        if (persistent !== undefined) {
          const index = nextElements.findIndex((item) => item.persistent === persistent);
          if (index > -1) {
            const patchedElements = nextElements.slice();
            // 维持原本的key不变
            element = cloneElement(element, { key: patchedElements[index].element.key });
            patchedElements[index] = {
              id,
              persistent,
              element,
              openField,
              component,
              manageOpen,
              open: manageOpen ? (autoOpen ? true : initialOpen) : true,
            };
            return patchedElements;
          }
        }

        // 新增元素，使用唯一 key
        element = cloneElement(element, { key });
        return nextElements.concat({
          id,
          persistent,
          element,
          openField,
          component,
          manageOpen,
          open: manageOpen ? initialOpen : true,
        });
      });

      if (manageOpen && autoOpen) {
        scheduleOpen(id);
      }

      let hidden = false;
      return {
        destroy: () => {
          // 持久化实例关闭后，旧的 destroyModal 不应误删后续实例
          if (persistent !== undefined && hidden) {
            return;
          }
          cancelScheduledOpen(id);
          setElements((originElements) => originElements.filter((item) => item.id !== id));
        },
        hide: () => {
          hidden = true;
          // 若实例还在等待进场，直接关闭时需要取消待执行的打开
          cancelScheduledOpen(id);
          if (manageOpen) {
            setOpen(id, false);
          }
        },
      };
    },
    [cancelScheduledOpen, scheduleOpen, setOpen],
  );

  const removeElement = useCallback<RemoveElement>((options) => {
    const { persistent, visibility } = options;
    setElements((originElements) =>
      originElements.filter((item) => {
        // 仅针对持久化弹窗
        if (item.persistent === undefined || item.persistent === null) {
          return true;
        }

        // 如果指定了 persistent persistent，则只处理匹配的
        if (persistent !== undefined && persistent !== null && item.persistent !== persistent) {
          return true;
        }

        // 检查可见性
        if (visibility) {
          if (item.openField === null || item.openField === undefined) {
            return true;
          }
          const isOpen =
            item.manageOpen && item.openField !== undefined ? item.open : item.element.props[item.openField];
          if (visibility === 'visible' && !isOpen) return true;
          if (visibility === 'hidden' && isOpen) return true;
        }

        return false;
      }),
    );
  }, []);

  const getElement = useCallback<GetElement>((persistent) => {
    return elementsRef.current.find((item) => item.persistent === persistent);
  }, []);

  return [elements, patchElement, removeElement, getElement];
};
