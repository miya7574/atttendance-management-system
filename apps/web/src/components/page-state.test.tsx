import { render, screen } from '@testing-library/react';
import { PageState } from './page-state';

describe('PageState', () => {
  it('renders loading and error states', () => {
    const { rerender } = render(
      <PageState isLoading isError={false}>
        content
      </PageState>,
    );
    expect(screen.getByLabelText('読み込み中')).toBeInTheDocument();
    rerender(
      <PageState isLoading={false} isError>
        content
      </PageState>,
    );
    expect(screen.getByText(/データの取得に失敗/)).toBeInTheDocument();
  });
});
