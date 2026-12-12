import { paiseToRupeesText, parseRupees } from '../../utils/money';

describe('parseRupees', () => {
  it.each([
    ['0', 0],
    ['5', 500],
    ['499', 49_900],
    ['499.5', 49_950],
    ['499.50', 49_950],
    ['0.05', 5],
    ['0.07', 7],
    ['19.99', 1_999],
    ['1.1', 110],
    [' 12 ', 1_200],
    ['100000', 10_000_000],
  ])('converts "%s" rupees to %i paise exactly', (text, paise) => {
    expect(parseRupees(text)).toBe(paise);
  });

  it.each(['', '   ', 'abc', '-5', '1e3', '12.345', '1,000', '.5', '5.', '₹5', '1 000'])(
    'returns null for "%s"',
    (text) => {
      expect(parseRupees(text)).toBeNull();
    },
  );
});

describe('paiseToRupeesText', () => {
  it.each([
    [0, '0'],
    [5, '0.05'],
    [49_900, '499'],
    [49_950, '499.50'],
    [10_000_000, '100000'],
  ])('shows %i paise as "%s"', (paise, text) => {
    expect(paiseToRupeesText(paise)).toBe(text);
  });
});
