import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SearchBar } from '../../components/SearchBar';
import { emptyFilters } from '../../events/filters';

function renderBar() {
  const onSearch = vi.fn();
  render(<SearchBar onSearch={onSearch} />);
  return { onSearch, user: userEvent.setup() };
}

const search = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: 'Search' }));

describe('SearchBar - controls', () => {
  it('has a field for every filter plus Search and Reset', () => {
    renderBar();

    expect(screen.getByRole('search')).toBeInTheDocument();
    for (const label of ['Name', 'Venue', 'Category', 'From date', 'To date', 'Min price (₹)', 'Max price (₹)']) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
    expect(screen.getByRole('button', { name: 'Search' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Reset' })).toBeEnabled();
  });

  it('offers the four event categories and an "all" option', () => {
    renderBar();

    const options = within(screen.getByLabelText('Category')).getAllByRole('option');

    expect(options.map((option) => option.textContent)).toEqual([
      'All categories',
      'Concert',
      'Conference',
      'Sports',
      'Theatre',
    ]);
  });
});

describe('SearchBar - searching', () => {
  it('passes everything that was entered to onSearch', async () => {
    const { onSearch, user } = renderBar();
    await user.type(screen.getByLabelText('Name'), 'rock');
    await user.type(screen.getByLabelText('Venue'), 'phoenix');
    await user.selectOptions(screen.getByLabelText('Category'), 'concert');
    fireEvent.change(screen.getByLabelText('From date'), { target: { value: '2027-01-15' } });
    fireEvent.change(screen.getByLabelText('To date'), { target: { value: '2027-01-20' } });
    await user.type(screen.getByLabelText('Min price (₹)'), '100');
    await user.type(screen.getByLabelText('Max price (₹)'), '2000.50');

    await search(user);

    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenCalledWith({
      name: 'rock',
      venue: 'phoenix',
      category: 'concert',
      fromDate: '2027-01-15',
      toDate: '2027-01-20',
      minPrice: '100',
      maxPrice: '2000.50',
    });
  });

  it('searches when Enter is pressed in a field', async () => {
    const { onSearch, user } = renderBar();

    await user.type(screen.getByLabelText('Name'), 'rock{Enter}');

    expect(onSearch).toHaveBeenCalledWith({ ...emptyFilters, name: 'rock' });
  });

  it('allows an empty search, which means "show everything"', async () => {
    const { onSearch, user } = renderBar();

    await search(user);

    expect(onSearch).toHaveBeenCalledWith(emptyFilters);
  });
});

describe('SearchBar - validation', () => {
  it.each([
    ['Min price (₹)', 'abc'],
    ['Max price (₹)', '-5'],
    ['Min price (₹)', '12.345'],
  ])('rejects "%s" = "%s" without searching', async (label, value) => {
    const { onSearch, user } = renderBar();
    await user.type(screen.getByLabelText(label), value);

    await search(user);

    expect(screen.getByText('Enter an amount in rupees, like 499 or 499.50')).toBeInTheDocument();
    expect(screen.getByLabelText(label)).toBeInvalid();
    expect(onSearch).not.toHaveBeenCalled();
  });

  it('rejects a minimum price above the maximum', async () => {
    const { onSearch, user } = renderBar();
    await user.type(screen.getByLabelText('Min price (₹)'), '500');
    await user.type(screen.getByLabelText('Max price (₹)'), '100');

    await search(user);

    expect(screen.getByText('Minimum price must not exceed maximum price')).toBeInTheDocument();
    expect(onSearch).not.toHaveBeenCalled();
  });

  it('rejects an end date before the start date', async () => {
    const { onSearch, user } = renderBar();
    fireEvent.change(screen.getByLabelText('From date'), { target: { value: '2027-01-20' } });
    fireEvent.change(screen.getByLabelText('To date'), { target: { value: '2027-01-15' } });

    await search(user);

    expect(screen.getByText('End date must not be before start date')).toBeInTheDocument();
    expect(onSearch).not.toHaveBeenCalled();
  });

  it('clears the messages once the input is fixed and searched again', async () => {
    const { onSearch, user } = renderBar();
    await user.type(screen.getByLabelText('Max price (₹)'), 'abc');
    await search(user);
    expect(screen.getByLabelText('Max price (₹)')).toBeInvalid();

    await user.clear(screen.getByLabelText('Max price (₹)'));
    await user.type(screen.getByLabelText('Max price (₹)'), '500');
    await search(user);

    expect(screen.queryByText(/enter an amount in rupees/i)).not.toBeInTheDocument();
    expect(onSearch).toHaveBeenCalledWith({ ...emptyFilters, maxPrice: '500' });
  });
});

describe('SearchBar - reset', () => {
  it('clears every field and error and searches for everything again', async () => {
    const { onSearch, user } = renderBar();
    await user.type(screen.getByLabelText('Name'), 'rock');
    await user.type(screen.getByLabelText('Max price (₹)'), 'abc');
    await search(user);
    onSearch.mockClear();

    await user.click(screen.getByRole('button', { name: 'Reset' }));

    expect(screen.getByLabelText('Name')).toHaveValue('');
    expect(screen.getByLabelText('Max price (₹)')).toHaveValue('');
    expect(screen.getByLabelText('Max price (₹)')).toBeValid();
    expect(screen.queryByText(/enter an amount in rupees/i)).not.toBeInTheDocument();
    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenCalledWith(emptyFilters);
  });
});
