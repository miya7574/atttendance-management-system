import { Alert, Button, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import {
  createLeaveRequest,
  createOvertimeRequest,
  listMyRequests,
  type RequestRecord,
} from '../lib/api';
import { PageState } from '../components/page-state';

interface OvertimeForm {
  workDate: string;
  requestedMinutes: number;
  reason: string;
}
interface LeaveForm {
  leaveType: string;
  startsOn: string;
  endsOn: string;
  reason: string;
}

function RequestList({ values }: { values: RequestRecord[] }): ReactNode {
  return (
    <Stack spacing={1}>
      {values.map((item) => (
        <Paper key={item.id} sx={{ p: 2 }}>
          <Typography>
            {item.status} / {new Date(item.createdAt).toLocaleString()}
          </Typography>
          <Typography color="text.secondary">{item.reason ?? '理由なし'}</Typography>
        </Paper>
      ))}
    </Stack>
  );
}

export function RequestsPage(): ReactNode {
  const queryClient = useQueryClient();
  const result = useQuery({ queryKey: ['requests', 'me'], queryFn: listMyRequests });
  const overtime = useForm<OvertimeForm>();
  const leave = useForm<LeaveForm>();
  const mutation = useMutation({
    mutationFn: (input: OvertimeForm | LeaveForm) =>
      'requestedMinutes' in input
        ? createOvertimeRequest({ ...input, requestedMinutes: Number(input.requestedMinutes) })
        : createLeaveRequest(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['requests'] });
      overtime.reset();
      leave.reset();
    },
  });
  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1">
        各種申請
      </Typography>
      <PageState isLoading={result.isPending} isError={result.isError}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <Paper sx={{ p: 2, flex: 1 }}>
            <Typography variant="h6">残業申請</Typography>
            <form onSubmit={overtime.handleSubmit((values) => mutation.mutate(values))}>
              <Stack spacing={2} sx={{ mt: 2 }}>
                <TextField
                  label="勤務日"
                  type="date"
                  InputLabelProps={{ shrink: true }}
                  {...overtime.register('workDate', { required: true })}
                />
                <TextField
                  label="残業時間（分）"
                  type="number"
                  {...overtime.register('requestedMinutes', { required: true, min: 1 })}
                />
                <TextField
                  label="理由"
                  multiline
                  {...overtime.register('reason', { required: true })}
                />
                <Button type="submit" variant="contained" disabled={mutation.isPending}>
                  申請する
                </Button>
              </Stack>
            </form>
          </Paper>
          <Paper sx={{ p: 2, flex: 1 }}>
            <Typography variant="h6">休暇申請</Typography>
            <form onSubmit={leave.handleSubmit((values) => mutation.mutate(values))}>
              <Stack spacing={2} sx={{ mt: 2 }}>
                <TextField
                  select
                  label="休暇種別"
                  defaultValue="PAID"
                  {...leave.register('leaveType')}
                >
                  <MenuItem value="PAID">有給</MenuItem>
                  <MenuItem value="UNPAID">無給</MenuItem>
                  <MenuItem value="SPECIAL">特別休暇</MenuItem>
                </TextField>
                <TextField
                  label="開始日"
                  type="date"
                  InputLabelProps={{ shrink: true }}
                  {...leave.register('startsOn', { required: true })}
                />
                <TextField
                  label="終了日"
                  type="date"
                  InputLabelProps={{ shrink: true }}
                  {...leave.register('endsOn', { required: true })}
                />
                <TextField label="理由" multiline {...leave.register('reason')} />
                <Button type="submit" variant="contained" disabled={mutation.isPending}>
                  申請する
                </Button>
              </Stack>
            </form>
          </Paper>
        </Stack>
        {mutation.isError && (
          <Alert severity="error">申請に失敗しました。入力値を確認してください。</Alert>
        )}
        <Typography variant="h6">申請履歴</Typography>
        <RequestList
          values={result.data ? [...result.data[0], ...result.data[1], ...result.data[2]] : []}
        />
      </PageState>
    </Stack>
  );
}
