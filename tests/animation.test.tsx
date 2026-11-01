import React, { useEffect, useRef, useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import type { AsyncModalProps } from '../src';
import { AsyncModalRenderProvider, useAsyncModalRender, useAsyncModalRenderContext } from '../src';
import ElementsHolder from '../src/core/components/ElementsHolder';

interface AnimatedModalProps extends AsyncModalProps {
  title: string;
  open?: boolean;
}

const AnimatedModal: React.FC<AnimatedModalProps> = ({ title, open = true, onOk, onCancel }) => {
  const [count, setCount] = useState(0);
  return (
    <div data-testid="animated-modal" style={{ display: open ? 'block' : 'none' }}>
      <h1 data-testid="animated-title">{title}</h1>
      <span data-testid="animated-count">{count}</span>
      <button data-testid="animated-inc" onClick={() => setCount((c) => c + 1)}>
        Inc
      </button>
      <button data-testid="animated-ok" onClick={() => onOk?.(count)}>
        OK
      </button>
      <button data-testid="animated-cancel" onClick={() => onCancel?.()}>
        Cancel
      </button>
    </div>
  );
};

describe('useAsyncModalRender animation', () => {
  it('关闭时保留实例并隐藏，下一次打开时回收旧实例并创建全新状态', async () => {
    const App = () => {
      const { render: renderModal, holder } = useAsyncModalRender({ animation: true });
      return (
        <div>
          <button
            data-testid="open-animated"
            onClick={() => renderModal(AnimatedModal, { title: 'Animated' }, { openField: 'open' })}
          >
            Open
          </button>
          {holder}
        </div>
      );
    };

    await render(<App />);

    await page.getByTestId('open-animated').click();
    await expect.element(page.getByTestId('animated-modal')).toBeVisible();

    await page.getByTestId('animated-inc').click();
    await expect.element(page.getByTestId('animated-count')).toHaveTextContent('1');

    await page.getByTestId('animated-ok').click();
    await expect.element(page.getByTestId('animated-modal')).toBeInTheDocument();
    await expect.element(page.getByTestId('animated-modal')).not.toBeVisible();

    await page.getByTestId('open-animated').click();
    await expect.element(page.getByTestId('animated-modal')).toBeVisible();
    await expect.element(page.getByTestId('animated-count')).toHaveTextContent('0');
    await expect.poll(() => document.querySelectorAll('[data-testid="animated-modal"]').length).toBe(1);
  });

  it('destroyModal 应能销毁关闭后保留下来的隐藏实例', async () => {
    let lastPromise: any = null;

    const App = () => {
      const { render: renderModal, holder } = useAsyncModalRender({ animation: true });
      return (
        <div>
          <button
            data-testid="open-animated"
            onClick={() => {
              lastPromise = renderModal(AnimatedModal, { title: 'Destroy Hidden' }, { openField: 'open' });
            }}
          >
            Open
          </button>
          {holder}
        </div>
      );
    };

    await render(<App />);
    await page.getByTestId('open-animated').click();
    await expect.element(page.getByTestId('animated-modal')).toBeVisible();

    await page.getByTestId('animated-ok').click();
    await expect.element(page.getByTestId('animated-modal')).toBeInTheDocument();
    await expect.element(page.getByTestId('animated-modal')).not.toBeVisible();

    lastPromise!.destroyModal();
    await expect.element(page.getByTestId('animated-modal')).not.toBeInTheDocument();
  });

  it('未传 openField 时保持关闭即卸载', async () => {
    const App = () => {
      const { render: renderModal, holder } = useAsyncModalRender({ animation: true });
      return (
        <div>
          <button data-testid="open-animated" onClick={() => renderModal(AnimatedModal, { title: 'No OpenField' })}>
            Open
          </button>
          {holder}
        </div>
      );
    };

    await render(<App />);
    await page.getByTestId('open-animated').click();
    await expect.element(page.getByTestId('animated-modal')).toBeInTheDocument();

    await page.getByTestId('animated-ok').click();
    await expect.element(page.getByTestId('animated-modal')).not.toBeInTheDocument();
  });

  it('persistent 模式开启 animation 后复用隐藏实例并保留状态', async () => {
    const App = () => {
      const { render: renderModal, holder, destroy } = useAsyncModalRender({ animation: true });
      return (
        <div>
          <button
            data-testid="open-persistent"
            onClick={() =>
              renderModal(AnimatedModal, { title: 'Persistent' }, { persistent: 'animated-p', openField: 'open' })
            }
          >
            Open
          </button>
          <button data-testid="destroy-persistent" onClick={() => destroy({ persistent: 'animated-p' })}>
            Destroy
          </button>
          {holder}
        </div>
      );
    };

    await render(<App />);

    await page.getByTestId('open-persistent').click();
    await expect.element(page.getByTestId('animated-modal')).toBeVisible();
    await page.getByTestId('animated-inc').click();
    await expect.element(page.getByTestId('animated-count')).toHaveTextContent('1');

    await page.getByTestId('animated-ok').click();
    await expect.element(page.getByTestId('animated-modal')).toBeInTheDocument();
    await expect.element(page.getByTestId('animated-modal')).not.toBeVisible();

    await page.getByTestId('open-persistent').click();
    await expect.element(page.getByTestId('animated-modal')).toBeVisible();
    await expect.element(page.getByTestId('animated-count')).toHaveTextContent('1');

    await page.getByTestId('destroy-persistent').click();
    await expect.element(page.getByTestId('animated-modal')).not.toBeInTheDocument();
  });
});

describe('AsyncModalRenderProvider animation', () => {
  const ContextConsumer = () => {
    const { render: renderModal } = useAsyncModalRenderContext();
    return (
      <button
        data-testid="open-context-animated"
        onClick={() => renderModal(AnimatedModal, { title: 'Context Animated' }, { openField: 'open' })}
      >
        Open
      </button>
    );
  };

  it('Provider 开启 animation 后，Context 调用同样保留关闭实例', async () => {
    await render(
      <AsyncModalRenderProvider animation>
        <ContextConsumer />
      </AsyncModalRenderProvider>,
    );

    await page.getByTestId('open-context-animated').click();
    await expect.element(page.getByTestId('animated-modal')).toBeVisible();

    await page.getByTestId('animated-ok').click();
    await expect.element(page.getByTestId('animated-modal')).toBeInTheDocument();
    await expect.element(page.getByTestId('animated-modal')).not.toBeVisible();
  });

  it('Provider 未开启 animation 时保持关闭即卸载', async () => {
    await render(
      <AsyncModalRenderProvider>
        <ContextConsumer />
      </AsyncModalRenderProvider>,
    );

    await page.getByTestId('open-context-animated').click();
    await expect.element(page.getByTestId('animated-modal')).toBeInTheDocument();

    await page.getByTestId('animated-ok').click();
    await expect.element(page.getByTestId('animated-modal')).not.toBeInTheDocument();
  });
});

describe('ElementsHolder manageOpen', () => {
  it('应先以隐藏状态挂载，再在下一帧显示；hide 保留，destroy 移除', async () => {
    const openHistory: boolean[] = [];
    const Tracked: React.FC<{ open?: boolean }> = ({ open }) => {
      useEffect(() => {
        openHistory.push(open === true);
      }, [open]);
      return (
        <div data-testid="tracked-modal" style={{ display: open ? 'block' : 'none' }}>
          Tracked
        </div>
      );
    };

    const App = () => {
      const ref = useRef<any>(null);
      const handleRef = useRef<any>(null);
      return (
        <div>
          <button
            data-testid="tracked-add"
            onClick={() => {
              handleRef.current = ref.current?.patchElement(<Tracked />, Tracked, undefined, 'open', {
                manageOpen: true,
                initialOpen: false,
                autoOpen: true,
              });
            }}
          >
            Add
          </button>
          <button data-testid="tracked-hide" onClick={() => handleRef.current?.hide()}>
            Hide
          </button>
          <button data-testid="tracked-destroy" onClick={() => handleRef.current?.destroy()}>
            Destroy
          </button>
          <ElementHolderForward ref={ref} />
        </div>
      );
    };

    await render(<App />);
    await page.getByTestId('tracked-add').click();
    await expect.element(page.getByTestId('tracked-modal')).toBeVisible();

    expect(openHistory[0]).toBe(false);
    expect(openHistory[openHistory.length - 1]).toBe(true);

    await page.getByTestId('tracked-hide').click();
    await expect.element(page.getByTestId('tracked-modal')).toBeInTheDocument();
    await expect.element(page.getByTestId('tracked-modal')).not.toBeVisible();

    await page.getByTestId('tracked-destroy').click();
    await expect.element(page.getByTestId('tracked-modal')).not.toBeInTheDocument();
  });

  it('进场 rAF 前关闭时不应再次自动打开', async () => {
    const openHistory: boolean[] = [];
    const Tracked: React.FC<{ open?: boolean }> = ({ open }) => {
      useEffect(() => {
        openHistory.push(open === true);
      }, [open]);
      return (
        <div data-testid="tracked-modal" style={{ display: open ? 'block' : 'none' }}>
          Tracked
        </div>
      );
    };

    const App = () => {
      const ref = useRef<any>(null);
      return (
        <div>
          <button
            data-testid="tracked-add-and-hide"
            onClick={() => {
              const handle = ref.current?.patchElement(<Tracked />, Tracked, undefined, 'open', {
                manageOpen: true,
                initialOpen: false,
                autoOpen: true,
              });
              handle?.hide();
            }}
          >
            Add And Hide
          </button>
          <ElementHolderForward ref={ref} />
        </div>
      );
    };

    await render(<App />);
    await page.getByTestId('tracked-add-and-hide').click();
    await new Promise((resolve) => {
      setTimeout(resolve, 100);
    });

    expect(openHistory).not.toContain(true);
    await expect.element(page.getByTestId('tracked-modal')).not.toBeVisible();
  });
});

const ElementHolderForward = React.forwardRef<any, any>((props, ref) => <ElementsHolder ref={ref} {...props} />);
