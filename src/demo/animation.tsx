import { AsyncModalRenderProvider, useAsyncModalRender, useAsyncModalRenderContext } from 'async-modal-render';
import React, { useState } from 'react';
import AnimatedModal from './AnimatedModal';

const resultStyle: React.CSSProperties = {
  marginTop: 16,
  padding: 12,
  background: '#f0f0f0',
  borderRadius: 4,
};

const ProviderSection = () => {
  const { render } = useAsyncModalRenderContext();
  const [result, setResult] = useState('');

  const handleOpen = async () => {
    try {
      const value = await render(AnimatedModal, { title: 'Provider 动画弹窗' }, { openField: 'open' });
      setResult(`Provider 模式：用户确认，返回值 ${value}`);
    } catch {
      setResult('Provider 模式：用户取消');
    }
  };

  return (
    <div style={{ marginBottom: 16 }}>
      <strong>Context 模式（Provider 级别开关）：</strong>
      <button onClick={handleOpen} style={{ marginLeft: 8 }}>
        打开动画弹窗
      </button>
      {result && <div style={resultStyle}>{result}</div>}
    </div>
  );
};

export default () => {
  const { render, holder } = useAsyncModalRender({ animation: true });
  const [result, setResult] = useState('');

  const handleOpen = async () => {
    try {
      const value = await render(AnimatedModal, { title: 'Hook 动画弹窗' }, { openField: 'open' });
      setResult(`Hook 模式：用户确认，返回值 ${value}`);
    } catch {
      setResult('Hook 模式：用户取消');
    }
  };

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <strong>Hook 模式（Hook 级别开关）：</strong>
        <button onClick={handleOpen} style={{ marginLeft: 8 }}>
          打开动画弹窗
        </button>
        {result && <div style={resultStyle}>{result}</div>}
      </div>

      <AsyncModalRenderProvider animation>
        <ProviderSection />
      </AsyncModalRenderProvider>

      <div style={{ marginBottom: 16, color: 'rgba(0, 0, 0, 0.45)' }}>
        关闭后弹窗会先播放淡出 / 上移动画；隐藏实例会在下一次打开同一组件或页面卸载时销毁。
      </div>

      {holder}
    </div>
  );
};
