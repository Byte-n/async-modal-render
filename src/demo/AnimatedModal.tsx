import { AsyncModalProps } from 'async-modal-render';
import React from 'react';
import {
  bodyStyle,
  buttonStyle,
  closeStyle,
  footerStyle,
  headerStyle,
  maskStyle,
  modalBaseStyle,
  primaryButtonStyle,
} from './modalStyles';

export interface AnimatedModalProps extends AsyncModalProps {
  open?: boolean;
  title?: React.ReactNode;
  children?: React.ReactNode;
}

const ANIMATION_DURATION = '0.6s';

/**
 * 与示例 Modal 不同：关闭时保留 DOM，只通过 CSS 过渡隐藏，
 * 这样 animation 生命周期才能完整播放退场动画。
 */
const AnimatedModal: React.FC<AnimatedModalProps> = ({ open = true, title = '动画弹窗', children, onOk, onCancel }) => {
  return (
    <div
      aria-hidden={!open}
      style={{
        ...maskStyle,
        opacity: open ? 1 : 0,
        visibility: open ? 'visible' : 'hidden',
        pointerEvents: open ? 'auto' : 'none',
        transition: `opacity ${ANIMATION_DURATION} ease, visibility ${ANIMATION_DURATION} ease`,
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onCancel?.();
        }
      }}
    >
      <div
        style={{
          ...modalBaseStyle,
          width: 'min(420px, calc(100vw - 32px))',
          opacity: open ? 1 : 0,
          transform: open ? 'translateY(0) scale(1)' : 'translateY(-16px) scale(0.96)',
          transition: `opacity ${ANIMATION_DURATION} ease, transform ${ANIMATION_DURATION} cubic-bezier(0.2, 0, 0, 1)`,
        }}
        onClick={(event) => event.stopPropagation()}
      >
        <button style={closeStyle} onClick={() => onCancel?.()} aria-label="关闭">
          ✕
        </button>
        <div style={headerStyle}>{title}</div>
        <div style={bodyStyle}>{children}</div>
        <div style={footerStyle}>
          <button style={buttonStyle} onClick={() => onCancel?.()}>
            取消
          </button>
          <button style={{ ...primaryButtonStyle, marginLeft: 8 }} onClick={() => onOk?.('confirmed')}>
            确定
          </button>
        </div>
      </div>
    </div>
  );
};

export default AnimatedModal;
