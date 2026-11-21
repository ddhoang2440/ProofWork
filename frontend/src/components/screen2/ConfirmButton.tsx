import React from 'react';

export interface ConfirmButtonProps {
  onClick: () => void;
  disabled?: boolean;
  busy?: boolean;
  label?: string;
}

export const ConfirmButton: React.FC<ConfirmButtonProps> = ({
  onClick,
  disabled,
  busy,
  label = 'Confirm',
}) => (
  <button
    type="button"
    className="btn btn-success"
    onClick={onClick}
    disabled={disabled || busy}
  >
    {busy ? 'Đang xử lý…' : label}
  </button>
);