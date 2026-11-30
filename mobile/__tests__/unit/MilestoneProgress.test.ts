import { buildMilestoneProgress } from '@features/profile/domain/entities/Milestone';

describe('buildMilestoneProgress', () => {
  it('starts at the first tier with no badges', () => {
    const p = buildMilestoneProgress(0, 0);
    expect(p.earned).toHaveLength(0);
    expect(p.next?.days).toBe(7);
    expect(p.progressToNext).toBe(0);
    expect(p.daysToNext).toBe(7);
    expect(p.total).toBe(5);
  });

  it('measures progress toward the next tier', () => {
    const p = buildMilestoneProgress(24, 24);
    expect(p.earned.map(t => t.days)).toEqual([7, 14, 21]);
    expect(p.next?.days).toBe(30);
    expect(p.daysToNext).toBe(6);
    expect(p.progressToNext).toBeCloseTo(0.8);
  });

  it('keeps badges earned by the best streak after a slip', () => {
    const p = buildMilestoneProgress(2, 42);
    expect(p.earned.map(t => t.days)).toEqual([7, 14, 21, 30]);
    expect(p.next?.days).toBe(7);
  });

  it('reports completion when every tier is passed', () => {
    const p = buildMilestoneProgress(120, 120);
    expect(p.next).toBeNull();
    expect(p.earned).toHaveLength(5);
    expect(p.progressToNext).toBe(1);
  });

  it('treats negative or fractional input safely', () => {
    const p = buildMilestoneProgress(-3, 6.9);
    expect(p.earned).toHaveLength(0);
    expect(p.daysToNext).toBe(7);
  });

  it('targets the 21-day tier after day 14, as the Home streak card shows', () => {
    const p = buildMilestoneProgress(15, 15);
    expect(p.next).toEqual({ id: 'severed', days: 21 });
    expect(p.daysToNext).toBe(6);
  });
});
