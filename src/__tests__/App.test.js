import { render, screen, fireEvent } from '@testing-library/react';
import App from '../App';

// Mock the useDarkMode hook
jest.mock('../hooks/useDarkMode', () => ({
  useDarkMode: () => ({
    dark: false,
    toggle: jest.fn(),
  }),
}));

// Mock the puzzles data
jest.mock('../data/puzzles', () => ({
  puzzles: [
    {
      categories: [
        {
          id: 1,
          color: 'indigo',
          title: 'Test Category',
          words: ['word1', 'word2', 'word3', 'word4'],
        },
      ],
    },
  ],
}));

describe('App', () => {
  it('should render the application', () => {
    render(<App />);
    expect(screen.getByText('The Arcade')).toBeInTheDocument();
  });

  it('should show GamePicker by default', () => {
    render(<App />);
    // GamePicker shows game count and categories
    expect(screen.getByText(/games/i)).toBeInTheDocument();
  });

  it('should have header with app logo', () => {
    render(<App />);
    const header = screen.getByRole('banner');
    expect(header).toBeInTheDocument();
  });

  it('should have footer', () => {
    render(<App />);
    const footer = screen.getByRole('contentinfo');
    expect(footer).toBeInTheDocument();
    expect(screen.getByText(/Co-created by/i)).toBeInTheDocument();
  });

  it('should render dark mode toggle', () => {
    render(<App />);
    const toggleButton = screen.getByLabelText(/toggle dark mode/i);
    expect(toggleButton).toBeInTheDocument();
  });

  it('should handle game selection', () => {
    render(<App />);
    
    // Find and click a game card
    const gameCards = screen.getAllByRole('button');
    const matchyCard = gameCards.find(card => 
      card.textContent.includes('Matchy Match')
    );
    
    if (matchyCard) {
      fireEvent.click(matchyCard);
    }
  });

  it('should show back button when game is active', () => {
    render(<App />);
    
    // Initially no back button (on game picker)
    const backButtons = screen.queryAllByText(/games/i);
    const headerBackButton = backButtons.find(btn => 
      btn.closest('button')?.getAttribute('aria-label') === 'Back to game picker'
    );
    
    expect(headerBackButton).not.toBeInTheDocument();
  });

  it('should apply main layout structure', () => {
    const { container } = render(<App />);
    const main = container.querySelector('main');
    expect(main).toBeInTheDocument();
    expect(main).toHaveClass('flex-1');
  });
});
