import { Alert, Box, Button, CircularProgress, Container, Typography } from '@mui/material';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/app-shell';
import { useSession } from './lib/session';
import { ApprovalsPage } from './screens/approvals-page';
import { AttendancePage } from './screens/attendance-page';
import { DashboardPage } from './screens/dashboard-page';
import { LoginPage } from './screens/login-page';
import { OrganizationPage } from './screens/organization-page';
import { ReportsPage } from './screens/reports-page';
import { RequestsPage } from './screens/requests-page';

class AppErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unexpected application error', error, info);
  }
  render(): ReactNode {
    if (this.state.failed)
      return (
        <Container sx={{ py: 8 }}>
          <Alert severity="error">画面の表示中に問題が発生しました。</Alert>
        </Container>
      );
    return this.props.children;
  }
}

function ProtectedLayout(): ReactNode {
  const { isLoading, session, user } = useSession();
  if (isLoading)
    return (
      <Box sx={{ p: 8, textAlign: 'center' }}>
        <CircularProgress aria-label="認証状態を確認中" />
      </Box>
    );
  if (!session || !user) return <Navigate to="/login" replace />;
  return <AppShell />;
}

function NotFoundPage(): ReactNode {
  return (
    <Container sx={{ py: 8 }}>
      <Typography variant="h1" component="h1" gutterBottom>
        404
      </Typography>
      <Typography paragraph>ページが見つかりません。</Typography>
      <Button component={Link} to="/dashboard">
        ダッシュボードへ戻る
      </Button>
    </Container>
  );
}

function ForbiddenPage(): ReactNode {
  return (
    <Box sx={{ p: 4 }}>
      <Alert severity="warning">この操作を行う権限がありません。</Alert>
    </Box>
  );
}

function LoginRoute(): ReactNode {
  const { session } = useSession();
  if (session) return <Navigate to="/dashboard" replace />;
  return <LoginPage />;
}

export function AppRouter(): ReactNode {
  return (
    <AppErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginRoute />} />
          <Route element={<ProtectedLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/attendance" element={<AttendancePage />} />
            <Route path="/requests" element={<RequestsPage />} />
            <Route path="/approvals" element={<ApprovalsPage />} />
            <Route path="/organization" element={<OrganizationPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/forbidden" element={<ForbiddenPage />} />
          </Route>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AppErrorBoundary>
  );
}
