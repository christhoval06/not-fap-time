import {
  DAILY_QUOTE_IDS,
  pickDailyQuote,
} from '@features/streak/domain/entities/DailyQuote';
import en from '../../src/core/l10n/locales/en.json';
import es from '../../src/core/l10n/locales/es.json';

describe('pickDailyQuote', () => {
  it('keeps the same quote all day', () => {
    const morning = new Date(2026, 10, 28, 0, 5);
    const night = new Date(2026, 10, 28, 23, 55);
    expect(pickDailyQuote(morning)).toBe(pickDailyQuote(night));
  });

  it('changes the quote on the next day', () => {
    const today = new Date(2026, 10, 28, 12);
    const tomorrow = new Date(2026, 10, 29, 12);
    expect(pickDailyQuote(today)).not.toBe(pickDailyQuote(tomorrow));
  });

  it('cycles through every quote once a week', () => {
    const seen = new Set(
      DAILY_QUOTE_IDS.map((_, i) => pickDailyQuote(new Date(2026, 0, 1 + i, 12))),
    );
    expect(seen.size).toBe(DAILY_QUOTE_IDS.length);
  });

  it('has text and a tag for every quote in each locale', () => {
    for (const locale of [en, es]) {
      const quotes = locale.streak.quotes as Record<
        string,
        { text: string; tag: string }
      >;
      for (const id of DAILY_QUOTE_IDS) {
        expect(quotes[id].text.length).toBeGreaterThan(0);
        expect(quotes[id].tag.length).toBeGreaterThan(0);
      }
    }
  });
});
