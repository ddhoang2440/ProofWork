export function getErrorMessage(error: unknown): string {
  if (!error) return 'Đã xảy ra lỗi không xác định.';
  if (typeof error === 'string') return error;

  const err = error as {
    code?: string | number;
    reason?: string;
    message?: string;
    shortMessage?: string;
    info?: { error?: { message?: string } };
    data?: { message?: string };
  };

  if (err.code === 4001 || err.code === 'ACTION_REJECTED') {
    return 'Bạn đã từ chối giao dịch trong ví.';
  }
  if (err.code === 'INSUFFICIENT_FUNDS') {
    return 'Ví không đủ AVAX để trả phí gas. Hãy dùng Fuji faucet.';
  }
  if (err.code === 'CALL_EXCEPTION') {
    return err.reason || 'Giao dịch sẽ revert. Kiểm tra lại dữ liệu nhập.';
  }
  if (err.code === 'NETWORK_ERROR') {
    return 'Không kết nối được tới mạng. Kiểm tra lại ví và RPC.';
  }

  const message =
    err.shortMessage ||
    err.reason ||
    err.info?.error?.message ||
    err.data?.message ||
    err.message ||
    'Đã xảy ra lỗi không xác định.';

  return String(message).replace(/^execution reverted:?\s*/i, '') ||
    'Đã xảy ra lỗi không xác định.';
}