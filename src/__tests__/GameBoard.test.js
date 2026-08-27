import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import GameBoard from '../components/GameBoard';

const mockPuzzle = {
  categories: [
    {
      id: 1,
      color: 'indigo',
      title: 'Fruits',
      words: ['apple', 'banana', 'orange', 'grape'],
    },
    {
      id: 2,
      color: 'green',
      title: 'Vegetables',
      words: ['carrot', 'broccoli', 'lettuce', 'celery'],
    },
    {
      id: 3,
      color: 'yellow',
      title: 'Colors',
      words: ['red', 'blue', 'green', 'yellow'],
    },
    {
      id: 4,
      color: 'pink',
      title: 'Animals',
      words: ['dog', 'cat', 'bird', 'fish'],
    },
    {
      id: 5,
      color: 'orange',
      title: 'Countries',
      words: ['usa', 'canada', 'mexico', 'brazil'],
    },
  ],
};

describe('GameBoard', () => {
  const mockOnNewGame = jest.fn();

  beforeEach(() => {
    mockOnNewGame.mockClear();
  });

  it('should render the game board', () => {
    render(<GameBoard puzzle={mockPuzzle} onNewGame={mockOnNewGame} />);
    expect(screen.getByText(/Group the words into five matching sets/i)).toBeInTheDocument();
  });

  it('should display all tiles initially', () => {
    render(<GameBoard puzzle={mockPuzzle} onNewGame={mockOnNewGame} />);
    
    // Should show all 20 words (5 categories × 4 words)
    const tiles = screen.getAllByRole('button').filter(btn => 
      mockPuzzle.categories.some(cat => 
        cat.words.some(word => btn.textContent.toUpperCase() === word.toUpperCase())
      )
    );
    expect(tiles.length).toBe(20);
  });

  it('should allow selecting up to 4 tiles', () => {
    render(<GameBoard puzzle={mockPuzzle} onNewGame={mockOnNewGame} />);
    
    const appleTile = screen.getByText('APPLE');
    const bananaTile = screen.getByText('BANANA');
    const orangeTile = screen.getByText('ORANGE');
    const grapeTile = screen.getByText('GRAPE');

    fireEvent.click(appleTile);
    fireEvent.click(bananaTile);
    fireEvent.click(orangeTile);
    fireEvent.click(grapeTile);

    // All four should be selected (visual check via style)
    expect(appleTile).toHaveStyle({ color: 'var(--accent)' });
  });

  it('should deselect a tile when clicked again', () => {
    render(<GameBoard puzzle={mockPuzzle} onNewGame={mockOnNewGame} />);
    
    const appleTile = screen.getByText('APPLE');
    
    fireEvent.click(appleTile);
    expect(appleTile).toHaveStyle({ color: 'var(--accent)' });
    
    fireEvent.click(appleTile);
    // Should be deselected
  });

  it('should show mode toggle with normal and hard options', () => {
    render(<GameBoard puzzle={mockPuzzle} onNewGame={mockOnNewGame} />);
    
    expect(screen.getByText('Difficulty')).toBeInTheDocument();
    expect(screen.getByText('Normal')).toBeInTheDocument();
    expect(screen.getByText('Hard')).toBeInTheDocument();
  });

  it('should display lives based on mode', () => {
    render(<GameBoard puzzle={mockPuzzle} onNewGame={mockOnNewGame} />);
    
    // Normal mode starts with 5 lives
    expect(screen.getByText('5 lives remaining')).toBeInTheDocument();
  });

  it('should have shuffle button', () => {
    render(<GameBoard puzzle={mockPuzzle} onNewGame={mockOnNewGame} />);
    
    const shuffleButton = screen.getByText('Shuffle');
    expect(shuffleButton).toBeInTheDocument();
  });

  it('should have deselect button', () => {
    render(<GameBoard puzzle={mockPuzzle} onNewGame={mockOnNewGame} />);
    
    const deselectButton = screen.getByText('Deselect');
    expect(deselectButton).toBeInTheDocument();
  });

  it('should have submit button', () => {
    render(<GameBoard puzzle={mockPuzzle} onNewGame={mockOnNewGame} />);
    
    const submitButton = screen.getByText('Submit');
    expect(submitButton).toBeInTheDocument();
  });

  it('should disable submit button when less than 4 tiles selected', () => {
    render(<GameBoard puzzle={mockPuzzle} onNewGame={mockOnNewGame} />);
    
    const submitButton = screen.getByText('Submit');
    expect(submitButton).toBeDisabled();
  });

  it('should enable submit button when 4 tiles are selected', () => {
    render(<GameBoard puzzle={mockPuzzle} onNewGame={mockOnNewGame} />);
    
    const appleTile = screen.getByText('APPLE');
    const bananaTile = screen.getByText('BANANA');
    const orangeTile = screen.getByText('ORANGE');
    const grapeTile = screen.getByText('GRAPE');

    fireEvent.click(appleTile);
    fireEvent.click(bananaTile);
    fireEvent.click(orangeTile);
    fireEvent.click(grapeTile);

    const submitButton = screen.getByText('Submit');
    expect(submitButton).not.toBeDisabled();
  });

  it('should clear selection when deselect is clicked', () => {
    render(<GameBoard puzzle={mockPuzzle} onNewGame={mockOnNewGame} />);
    
    const appleTile = screen.getByText('APPLE');
    fireEvent.click(appleTile);
    
    const deselectButton = screen.getByText('Deselect');
    fireEvent.click(deselectButton);
    
    // Tile should be deselected
    expect(appleTile).not.toHaveStyle({ color: 'var(--accent)' });
  });

  it('should show guess count', () => {
    render(<GameBoard puzzle={mockPuzzle} onNewGame={mockOnNewGame} />);
    
    expect(screen.getByText('0 guesses')).toBeInTheDocument();
  });

  it('should handle correct guess and reveal category', async () => {
    render(<GameBoard puzzle={mockPuzzle} onNewGame={mockOnNewGame} />);
    
    // Select all fruits
    fireEvent.click(screen.getByText('APPLE'));
    fireEvent.click(screen.getByText('BANANA'));
    fireEvent.click(screen.getByText('ORANGE'));
    fireEvent.click(screen.getByText('GRAPE'));
    
    const submitButton = screen.getByText('Submit');
    fireEvent.click(submitButton);
    
    // Should reveal the category
    await waitFor(() => {
      expect(screen.getByText('Fruits')).toBeInTheDocument();
    });
  });

  it('should handle incorrect guess and reduce lives', async () => {
    render(<GameBoard puzzle={mockPuzzle} onNewGame={mockOnNewGame} />);
    
    // Select incorrect combination
    fireEvent.click(screen.getByText('APPLE'));
    fireEvent.click(screen.getByText('CARROT'));
    fireEvent.click(screen.getByText('RED'));
    fireEvent.click(screen.getByText('DOG'));
    
    const submitButton = screen.getByText('Submit');
    fireEvent.click(submitButton);
    
    // Lives should decrease
    await waitFor(() => {
      expect(screen.getByText('4 lives remaining')).toBeInTheDocument();
    });
  });

  it('should shuffle tiles when shuffle button clicked', () => {
    render(<GameBoard puzzle={mockPuzzle} onNewGame={mockOnNewGame} />);
    
    const shuffleButton = screen.getByText('Shuffle');
    fireEvent.click(shuffleButton);
    
    // Tiles should still be present after shuffle
    expect(screen.getByText('APPLE')).toBeInTheDocument();
  });

  it('should disable mode toggle after first guess', async () => {
    render(<GameBoard puzzle={mockPuzzle} onNewGame={mockOnNewGame} />);
    
    // Select and submit
    fireEvent.click(screen.getByText('APPLE'));
    fireEvent.click(screen.getByText('BANANA'));
    fireEvent.click(screen.getByText('ORANGE'));
    fireEvent.click(screen.getByText('GRAPE'));
    
    const submitButton = screen.getByText('Submit');
    fireEvent.click(submitButton);
    
    // Mode toggle should show locked badge
    await waitFor(() => {
      expect(screen.getByText('Locked')).toBeInTheDocument();
    });
  });
});
