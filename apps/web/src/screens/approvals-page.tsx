import { Alert, Button, Paper, Stack, Typography } from '@mui/material';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { decideRequest, listPendingRequests, type PendingRequest } from '../lib/api';
import { PageState } from '../components/page-state';

function PendingCard({
  item,
  onDecision,
}: {
  item: PendingRequest;
  onDecision: (item: PendingRequest, decision: 'APPROVED' | 'REJECTED') => void;
}): ReactNode {
  const employee = item.request.employee;
  return (
    <Paper sx={{ p: 2 }}>
      <Typography variant="subtitle1">
        {item.type} /{' '}
        {employee
          ? `${employee.employeeNumber} ${employee.familyName} ${employee.givenName}`
          : '従業員'}
      </Typography>
      <Typography color="text.secondary">{item.request.reason ?? '理由なし'}</Typography>
      <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
        <Button variant="contained" onClick={() => onDecision(item, 'APPROVED')}>
          承認
        </Button>
        <Button color="error" variant="outlined" onClick={() => onDecision(item, 'REJECTED')}>
          却下
        </Button>
      </Stack>
    </Paper>
  );
}

export function ApprovalsPage(): ReactNode {
  const queryClient = useQueryClient();
  const result = useInfiniteQuery({
    queryKey: ['requests', 'pending'],
    queryFn: ({ pageParam }) => listPendingRequests(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
  });
  const mutation = useMutation({
    mutationFn: ({ item, decision }: { item: PendingRequest; decision: 'APPROVED' | 'REJECTED' }) =>
      decideRequest(item.type, item.request.id, decision),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['requests', 'pending'] });
      void queryClient.invalidateQueries({ queryKey: ['requests', 'mine'] });
    },
  });
  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1">
        承認待ち
      </Typography>
      <PageState isLoading={result.isPending} isError={result.isError}>
        {mutation.isError && <Alert severity="error">承認処理に失敗しました。</Alert>}
        <Stack spacing={2}>
          {result.data?.pages
            .flatMap((page) => page.items)
            .map((item) => (
              <PendingCard
                key={`${item.type}-${item.request.id}`}
                item={item}
                onDecision={(selected, decision) => mutation.mutate({ item: selected, decision })}
              />
            ))}
        </Stack>
        {result.data?.pages[0]?.items.length === 0 && (
          <Alert severity="info">承認待ちの申請はありません。</Alert>
        )}
        {result.hasNextPage && (
          <Button onClick={() => void result.fetchNextPage()} disabled={result.isFetchingNextPage}>
            {result.isFetchingNextPage ? '読み込み中…' : 'さらに読み込む'}
          </Button>
        )}
      </PageState>
    </Stack>
  );
}
