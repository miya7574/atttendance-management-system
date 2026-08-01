import { Alert, CircularProgress } from '@mui/material';
import type { ReactNode } from 'react';

export function PageState({
  isLoading,
  isError,
  children,
}: {
  isLoading: boolean;
  isError: boolean;
  children: ReactNode;
}): ReactNode {
  if (isLoading) return <CircularProgress aria-label="読み込み中" />;
  if (isError)
    return (
      <Alert severity="error">データの取得に失敗しました。API と権限を確認してください。</Alert>
    );
  return children;
}
