import { describe, it, expect } from 'vitest';
import { isBlockedCommand, isAllowlistedCommand, riskForCommand } from '../src/shared/risk';

describe('risk helpers', () => {
  it('blocks rm', () => {
    expect(isBlockedCommand('rm -rf /')).toBe(true);
  });

  it('allowlists git status', () => {
    expect(isAllowlistedCommand('git status')).toBe(true);
  });

  it('detects high risk', () => {
    expect(riskForCommand('git reset --hard')).toBe('high');
  });
});
