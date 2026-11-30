import {
  DEFAULT_APP_PIN,
  evaluatePinEntry,
  PIN_LENGTH,
} from '@features/auth/domain/entities/AppPin';

describe('evaluatePinEntry', () => {
  it('default PIN has the configured length', () => {
    expect(DEFAULT_APP_PIN).toHaveLength(PIN_LENGTH);
  });

  it('is incomplete until every digit is entered', () => {
    expect(evaluatePinEntry('12', '1234')).toBe('incomplete');
  });

  it('matches the expected PIN', () => {
    expect(evaluatePinEntry('1234', '1234')).toBe('match');
  });

  it('rejects a wrong PIN', () => {
    expect(evaluatePinEntry('4321', '1234')).toBe('mismatch');
  });
});
