import { describe, it, expect } from 'vitest';
import { parseChayCommand } from '../src/shared/parser';

describe('parseChayCommand', () => {
  it('parses status', () => {
    const res = parseChayCommand('chay status');
    expect(res.ok).toBe(true);
    expect(res.commands).toEqual(['git status']);
  });

  it('parses commit', () => {
    const res = parseChayCommand('chay commit "hello"');
    expect(res.ok).toBe(true);
    expect(res.commands?.[0]).toContain('git commit -m');
  });

  it('rejects unknown', () => {
    const res = parseChayCommand('chay nope');
    expect(res.ok).toBe(false);
  });
});
