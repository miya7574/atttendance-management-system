import {
  AppBar,
  Box,
  Button,
  Container,
  Drawer,
  List,
  ListItemButton,
  ListItemText,
  Toolbar,
  Typography,
} from '@mui/material';
import { Link, Outlet, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useSession } from '../lib/session';

const width = 240;

export function AppShell(): ReactNode {
  const { user, signOut } = useSession();
  const location = useLocation();
  const canManage = user?.role === 'MANAGER' || user?.role === 'SYSTEM_ADMIN';
  const canAdmin = user?.role === 'SYSTEM_ADMIN';
  const links = [
    { to: '/dashboard', label: 'ダッシュボード', show: true },
    { to: '/attendance', label: '勤怠履歴', show: true },
    { to: '/requests', label: '申請', show: true },
    { to: '/approvals', label: '承認待ち', show: canManage },
    { to: '/organization', label: '組織・従業員', show: canAdmin },
    { to: '/reports', label: '集計レポート', show: canManage },
  ];

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppBar position="fixed" sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}>
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            勤怠学習システム
          </Typography>
          <Typography variant="body2" sx={{ mr: 2 }}>
            {user?.email ?? '未認証'}
          </Typography>
          <Button color="inherit" onClick={() => void signOut()}>
            ログアウト
          </Button>
        </Toolbar>
      </AppBar>
      <Drawer
        variant="permanent"
        sx={{ width, [`& .MuiDrawer-paper`]: { width, boxSizing: 'border-box' } }}
      >
        <Toolbar />
        <List>
          {links
            .filter((link) => link.show)
            .map((link) => (
              <ListItemButton
                key={link.to}
                component={Link}
                to={link.to}
                selected={location.pathname === link.to}
              >
                <ListItemText primary={link.label} />
              </ListItemButton>
            ))}
        </List>
      </Drawer>
      <Box component="main" sx={{ flexGrow: 1, ml: `${width}px`, pt: 10, pb: 4 }}>
        <Container maxWidth="lg">
          <Outlet />
        </Container>
      </Box>
    </Box>
  );
}
