import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginPage } from './login-page';

describe('LoginPage', () => {
  it('requires an email address', async () => {
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.click(screen.getByRole('button', { name: 'ログインリンクを送る' }));

    expect(await screen.findByText('メールアドレスは必須です。')).toBeInTheDocument();
  });
});
