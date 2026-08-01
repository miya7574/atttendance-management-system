import { Alert, Box, Button, CircularProgress, Container, Typography } from '@mui/material';
import { Component, lazy, Suspense, type ErrorInfo, type ReactNode } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/app-shell';
import { useSession } from './lib/session';

const ApprovalsPage = lazy(() =>
  import('./screens/approvals-page').then(({ ApprovalsPage: page }) => ({ default: page })),
);
const AttendancePage = lazy(() =>
  import('./screens/attendance-page').then(({ AttendancePage: page }) => ({ default: page })),
);
const DashboardPage = lazy(() =>
  import('./screens/dashboard-page').then(({ DashboardPage: page }) => ({ default: page })),
);
const LoginPage = lazy(() =>
  import('./screens/login-page').then(({ LoginPage: page }) => ({ default: page })),
);
const OrganizationPage = lazy(() =>
  import('./screens/organization-page').then(({ OrganizationPage: page }) => ({ default: page })),
);
const ReportsPage = lazy(() =>
  import('./screens/reports-page').then(({ ReportsPage: page }) => ({ default: page })),
);
const RequestsPage = lazy(() =>
  import('./screens/requests-page').then(({ RequestsPage: page }) => ({ default: page })),
);

export function RouteLoading(): ReactNode {
  return (
    <Box role="status" aria-live="polite" sx={{ p: 8, textAlign: 'center' }}>
      <CircularProgress aria-label="画面を読み込み中" />
      <Typography sx={{ mt: 2 }}>画面を読み込み中…</Typography>
    </Box>
  );
}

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
        <Suspense fallback={<RouteLoading />}>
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
        </Suspense>
      </BrowserRouter>
    </AppErrorBoundary>
  );
}
