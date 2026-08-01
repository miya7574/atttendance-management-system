import { render, screen } from '@testing-library/react';
import { RouteLoading } from './router';

describe('route loading state', () => {
  it('announces lazy route loading accessibly', () => {
    render(<RouteLoading />);

    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByText('画面を読み込み中…')).toBeInTheDocument();
  });
});
