import { Paper, Stack, TextField, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { getDepartmentMonthlyReport, getStatusReport, listDepartments } from '../lib/api';
import { PageState } from '../components/page-state';
import { useSession } from '../lib/session';

export function ReportsPage(): ReactNode {
  const today = new Date().toISOString().slice(0, 10);
  const [from, setFrom] = useState(`${today.slice(0, 8)}01`);
  const [to, setTo] = useState(today);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [departmentId, setDepartmentId] = useState('');
  const { user } = useSession();
  const result = useQuery({
    queryKey: ['report', 'status', from, to],
    queryFn: () => getStatusReport(from, to),
  });
  const departments = useQuery({
    queryKey: ['organization', 'departments'],
    queryFn: listDepartments,
    enabled: user?.role === 'SYSTEM_ADMIN',
  });
  const departmentResult = useQuery({
    queryKey: ['report', 'department', departmentId, month],
    queryFn: () => getDepartmentMonthlyReport(departmentId, month),
    enabled: Boolean(departmentId),
  });

  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1">
        勤怠集計
      </Typography>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <TextField
          type="date"
          label="開始日"
          value={from}
          onChange={(event) => setFrom(event.target.value)}
          InputLabelProps={{ shrink: true }}
        />
        <TextField
          type="date"
          label="終了日"
          value={to}
          onChange={(event) => setTo(event.target.value)}
          InputLabelProps={{ shrink: true }}
        />
      </Stack>
      <PageState isLoading={result.isPending} isError={result.isError}>
        <Paper sx={{ p: 3 }}>
          <Typography>
            期間: {result.data?.from} ～ {result.data?.to}
          </Typography>
          <Typography>総打刻数: {result.data?.total}</Typography>
          {result.data?.byStatus.map((row) => (
            <Typography key={row.status}>
              {row.status}: {row.count}
            </Typography>
          ))}
        </Paper>
      </PageState>
      {user?.role === 'SYSTEM_ADMIN' && (
        <>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              select
              label="部門"
              value={departmentId}
              onChange={(event) => setDepartmentId(event.target.value)}
              SelectProps={{ native: true }}
              sx={{ minWidth: 240 }}
            >
              <option value="">選択してください</option>
              {departments.data?.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.code}：{department.name}
                </option>
              ))}
            </TextField>
            <TextField
              type="month"
              label="対象月"
              value={month}
              onChange={(event) => setMonth(event.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Stack>
          {departmentId && (
            <PageState isLoading={departmentResult.isPending} isError={departmentResult.isError}>
              <Paper sx={{ p: 3 }}>
                <Typography variant="h6">部門別月次</Typography>
                <Typography>出勤日数: {departmentResult.data?.attendanceDays}</Typography>
                <Typography>実働: {departmentResult.data?.workingMinutes} 分</Typography>
                <Typography>残業: {departmentResult.data?.overtimeMinutes} 分</Typography>
              </Paper>
            </PageState>
          )}
        </>
      )}
    </Stack>
  );
}
