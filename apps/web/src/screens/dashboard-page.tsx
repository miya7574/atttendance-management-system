import { Alert, Button, Card, CardContent, Grid, Stack, Typography } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { attendanceAction, getMonthlyReport, getTodayAttendance } from '../lib/api';
import { useSession } from '../lib/session';
import { PageState } from '../components/page-state';

function actionLabel(
  status: string | undefined,
): { action: 'check-in' | 'check-out' | 'breaks/start' | 'breaks/end'; label: string } | null {
  if (!status) return { action: 'check-in', label: '出勤打刻' };
  if (status === 'WORKING') return { action: 'breaks/start', label: '休憩開始' };
  if (status === 'ON_BREAK') return { action: 'breaks/end', label: '休憩終了' };
  return null;
}

export function DashboardPage(): ReactNode {
  const { user } = useSession();
  const queryClient = useQueryClient();
  const month = new Date().toISOString().slice(0, 7);
  const today = useQuery({ queryKey: ['attendance', 'today'], queryFn: getTodayAttendance });
  const report = useQuery({ queryKey: ['report', month], queryFn: () => getMonthlyReport(month) });
  const action = useMutation({
    mutationFn: attendanceAction,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['attendance'] });
      void queryClient.invalidateQueries({ queryKey: ['report'] });
    },
  });
  const next = actionLabel(today.data?.status);

  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1">
        ダッシュボード
      </Typography>
      <Typography color="text.secondary">
        {user?.email}（{user?.role}）
      </Typography>
      <PageState
        isLoading={today.isPending || report.isPending}
        isError={today.isError || report.isError}
      >
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Card>
              <CardContent>
                <Typography variant="h6">今日の勤怠</Typography>
                <Typography sx={{ my: 2 }}>
                  {today.data ? `${today.data.workDate} / ${today.data.status}` : '未出勤'}
                </Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap">
                  {next && (
                    <Button
                      variant="contained"
                      onClick={() => action.mutate(next.action)}
                      disabled={action.isPending}
                    >
                      {next.label}
                    </Button>
                  )}
                  {today.data?.status === 'WORKING' && (
                    <Button
                      variant="outlined"
                      onClick={() => action.mutate('check-out')}
                      disabled={action.isPending}
                    >
                      退勤打刻
                    </Button>
                  )}
                  {today.data?.status === 'ON_BREAK' && (
                    <Button variant="outlined" onClick={() => action.mutate('check-out')} disabled>
                      休憩中は退勤不可
                    </Button>
                  )}
                </Stack>
                {action.isError && (
                  <Alert severity="error" sx={{ mt: 2 }}>
                    打刻に失敗しました。状態を確認してください。
                  </Alert>
                )}
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Card>
              <CardContent>
                <Typography variant="h6">今月の集計</Typography>
                <Typography sx={{ mt: 2 }}>
                  出勤日数: {report.data?.attendanceDays ?? 0} 日
                </Typography>
                <Typography>実働: {report.data?.workingMinutes ?? 0} 分</Typography>
                <Typography>残業: {report.data?.overtimeMinutes ?? 0} 分</Typography>
                <Button component={Link} to="/reports" sx={{ mt: 1 }}>
                  詳細を見る
                </Button>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </PageState>
    </Stack>
  );
}
