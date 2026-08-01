import { Alert, Button, Container, TextField, Typography } from '@mui/material';
import { type ReactNode, useState } from 'react';
import { useForm } from 'react-hook-form';
import { supabase } from '../lib/supabase';

interface LoginForm {
  email: string;
}

export function LoginPage(): ReactNode {
  const { register, handleSubmit, formState } = useForm<LoginForm>();
  const [message, setMessage] = useState<string | null>(null);

  const submit = async ({ email }: LoginForm): Promise<void> => {
    if (!supabase) {
      setMessage('Supabase 環境変数が未設定です。`.env` を設定してからログインしてください。');
      return;
    }

    const { error } = await supabase.auth.signInWithOtp({ email });
    setMessage(
      error ? error.message : 'ログイン用リンクを送信しました。メールを確認してください。',
    );
  };

  return (
    <Container component="main" maxWidth="sm" sx={{ py: 8 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        ログイン
      </Typography>
      <form onSubmit={handleSubmit(submit)}>
        <TextField
          {...register('email', { required: 'メールアドレスは必須です。' })}
          label="メールアドレス"
          type="email"
          fullWidth
          margin="normal"
          error={Boolean(formState.errors.email)}
          helperText={formState.errors.email?.message}
        />
        <Button type="submit" variant="contained" disabled={formState.isSubmitting}>
          ログインリンクを送る
        </Button>
      </form>
      {message && (
        <Alert sx={{ mt: 2 }} severity="info">
          {message}
        </Alert>
      )}
    </Container>
  );
}
