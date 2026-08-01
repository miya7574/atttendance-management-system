import {
  Button,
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
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { createDepartment, listDepartments, listEmployees } from '../lib/api';
import { PageState } from '../components/page-state';

interface DepartmentForm {
  code: string;
  name: string;
}

export function OrganizationPage(): ReactNode {
  const queryClient = useQueryClient();
  const employees = useQuery({
    queryKey: ['organization', 'employees'],
    queryFn: () => listEmployees(),
  });
  const departments = useQuery({
    queryKey: ['organization', 'departments'],
    queryFn: listDepartments,
  });
  const form = useForm<DepartmentForm>();
  const mutation = useMutation({
    mutationFn: createDepartment,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['organization', 'departments'] });
      form.reset();
    },
  });
  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1">
        組織・従業員
      </Typography>
      <PageState
        isLoading={employees.isPending || departments.isPending}
        isError={employees.isError || departments.isError}
      >
        <Paper sx={{ p: 2 }}>
          <Typography variant="h6">部門を追加</Typography>
          <form onSubmit={form.handleSubmit((values) => mutation.mutate(values))}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mt: 2 }}>
              <TextField label="コード" {...form.register('code', { required: true })} />
              <TextField label="部門名" {...form.register('name', { required: true })} />
              <Button type="submit" variant="contained" disabled={mutation.isPending}>
                追加
              </Button>
            </Stack>
          </form>
        </Paper>
        <Paper sx={{ overflowX: 'auto' }}>
          <Typography variant="h6" sx={{ p: 2 }}>
            従業員
          </Typography>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>番号</TableCell>
                <TableCell>氏名</TableCell>
                <TableCell>状態</TableCell>
                <TableCell>所属</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {employees.data?.items.map((employee) => (
                <TableRow key={employee.id}>
                  <TableCell>{employee.employeeNumber}</TableCell>
                  <TableCell>
                    {employee.familyName} {employee.givenName}
                  </TableCell>
                  <TableCell>{employee.isActive ? '有効' : '無効'}</TableCell>
                  <TableCell>
                    {employee.departmentMemberships
                      .map((membership) => membership.department.name)
                      .join(', ') || '-'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
        <Paper sx={{ p: 2 }}>
          <Typography variant="h6">部門一覧</Typography>
          {departments.data?.map((department) => (
            <Typography key={department.id}>
              {department.code}：{department.name}（{department._count.memberships} 名）
            </Typography>
          ))}
        </Paper>
      </PageState>
    </Stack>
  );
}
