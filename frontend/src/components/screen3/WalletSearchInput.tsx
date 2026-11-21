import React from 'react';

export interface WalletSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  loading?: boolean;
}

export const WalletSearchInput: React.FC<WalletSearchInputProps> = ({
  value,
  onChange,
  onSubmit,
  disabled,
  loading,
}) => (
  <form
    className="mb-5 flex gap-2.5"
    onSubmit={(event) => {
      event.preventDefault();
      onSubmit();
    }}
  >
    <input
      type="text"
      className="form-input flex-1"
      placeholder="Search wallet address..."
      value={value}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled || loading}
      spellCheck={false}
    />
    <button type="submit" className="btn btn-primary" disabled={disabled || loading}>
      {loading ? 'Đang tìm…' : 'Tìm'}
    </button>
  </form>
);