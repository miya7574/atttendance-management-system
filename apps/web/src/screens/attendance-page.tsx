import {
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { listAttendance } from '../lib/api';
import { PageState } from '../components/page-state';

export function AttendancePage(): ReactNode {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const result = useQuery({
    queryKey: ['attendance', month],
    queryFn: () => listAttendance(month),
  });
  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1">
        勤怠履歴
      </Typography>
      <TextField
        type="month"
        label="対象月"
        value={month}
        onChange={(event) => setMonth(event.target.value)}
        sx={{ maxWidth: 240 }}
        InputLabelProps={{ shrink: true }}
      />
      <PageState isLoading={result.isPending} isError={result.isError}>
        <Paper sx={{ overflowX: 'auto' }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>日付</TableCell>
                <TableCell>状態</TableCell>
                <TableCell>出勤</TableCell>
                <TableCell>退勤</TableCell>
                <TableCell>実働（分）</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {result.data?.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.workDate}</TableCell>
                  <TableCell>{item.status}</TableCell>
                  <TableCell>{new Date(item.checkedInAt).toLocaleTimeString()}</TableCell>
                  <TableCell>
                    {item.checkedOutAt ? new Date(item.checkedOutAt).toLocaleTimeString() : '-'}
                  </TableCell>
                  <TableCell>{item.workingMinutes ?? '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      </PageState>
    </Stack>
  );
}
