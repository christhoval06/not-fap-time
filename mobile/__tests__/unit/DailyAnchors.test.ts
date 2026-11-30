import { AppError, err, ok, Result } from '@core/errors/AppError';
import {
  ANCHOR_HISTORY_DAYS,
  DailyAnchorLog,
  emptyAnchorLog,
  toggleAnchor,
} from '@features/anchors/domain/entities/DailyAnchors';
import { DailyAnchorsRepository } from '@features/anchors/domain/repository/DailyAnchorsRepository';
import { GetTodayAnchorsUseCase } from '@features/anchors/domain/usecases/GetTodayAnchorsUseCase';
import { ToggleAnchorUseCase } from '@features/anchors/domain/usecases/ToggleAnchorUseCase';
import {
  anchorsModelFromJson,
  logFromModel,
  withLog,
} from '@features/anchors/data/models/DailyAnchorsModel';

class InMemoryDailyAnchorsRepository implements DailyAnchorsRepository {
  public logs = new Map<string, DailyAnchorLog>();
  public failSave = false;
  async getLog(dateKey: string): Promise<Result<DailyAnchorLog>> {
    return ok(this.logs.get(dateKey) ?? emptyAnchorLog(dateKey));
  }
  async saveLog(log: DailyAnchorLog): Promise<Result<DailyAnchorLog>> {
    if (this.failSave) {
      return err(new AppError('UNKNOWN_ERROR', 'save failed'));
    }
    this.logs.set(log.dateKey, log);
    return ok(log);
  }
}

const day = (d: number) => new Date(2026, 10, d, 9, 0, 0);

describe('toggleAnchor', () => {
  it('adds and removes an anchor, keeping display order', () => {
    let log = emptyAnchorLog('2026-11-28');
    log = toggleAnchor(log, 'noTriggers');
    log = toggleAnchor(log, 'coldShower');
    expect(log.completed).toEqual(['coldShower', 'noTriggers']);
    log = toggleAnchor(log, 'coldShower');
    expect(log.completed).toEqual(['noTriggers']);
  });
});

describe('anchor use cases', () => {
  it('persists toggles for today', async () => {
    const repo = new InMemoryDailyAnchorsRepository();
    const toggle = new ToggleAnchorUseCase(repo);
    const getToday = new GetTodayAnchorsUseCase(repo);

    await toggle.execute('mindfulness', day(28));
    const result = await getToday.execute(day(28));

    expect(result).toEqual(ok({ dateKey: '2026-11-28', completed: ['mindfulness'] }));
  });

  it('starts each new day empty', async () => {
    const repo = new InMemoryDailyAnchorsRepository();
    await new ToggleAnchorUseCase(repo).execute('coldShower', day(27));

    const result = await new GetTodayAnchorsUseCase(repo).execute(day(28));

    expect(result).toEqual(ok({ dateKey: '2026-11-28', completed: [] }));
  });

  it('passes save errors through', async () => {
    const repo = new InMemoryDailyAnchorsRepository();
    repo.failSave = true;
    const result = await new ToggleAnchorUseCase(repo).execute('coldShower', day(28));
    expect(result.ok).toBe(false);
  });
});

describe('DailyAnchorsModel', () => {
  it('round-trips a log', () => {
    const model = withLog(anchorsModelFromJson(null), {
      dateKey: '2026-11-28',
      completed: ['coldShower'],
    });
    const parsed = anchorsModelFromJson(JSON.stringify(model));
    expect(logFromModel(parsed, '2026-11-28').completed).toEqual(['coldShower']);
  });

  it('drops malformed data instead of failing', () => {
    expect(anchorsModelFromJson('not json').days).toEqual({});
    const parsed = anchorsModelFromJson(
      JSON.stringify({ v: 1, days: { '2026-11-28': ['coldShower', 'bogus'], nope: ['mindfulness'] } }),
    );
    expect(parsed.days).toEqual({ '2026-11-28': ['coldShower'] });
  });

  it('removes empty days and keeps only recent history', () => {
    let model = anchorsModelFromJson(null);
    for (let i = 0; i < ANCHOR_HISTORY_DAYS + 5; i++) {
      const d = new Date(2026, 0, 1 + i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      model = withLog(model, { dateKey: key, completed: ['mindfulness'] });
    }
    expect(Object.keys(model.days)).toHaveLength(ANCHOR_HISTORY_DAYS);
    expect(model.days['2026-01-01']).toBeUndefined();

    const lastKey = Object.keys(model.days).sort().pop()!;
    model = withLog(model, { dateKey: lastKey, completed: [] });
    expect(model.days[lastKey]).toBeUndefined();
  });
});
