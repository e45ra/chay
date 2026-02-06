import { describe, it, expect } from 'vitest';
import { isValidAiPlan } from '../src/shared/aiPrompt';

describe('isValidAiPlan', () => {
  it('accepts valid plan', () => {
    const plan = {
      goal: 'Test',
      explanation: 'Do something',
      commands: [{ cmd: 'git status', risk: 'low', why: 'safe' }],
      questions: [],
      warnings: [],
      suggested_commit_messages: []
    };
    expect(isValidAiPlan(plan)).toBe(true);
  });

  it('rejects invalid plan', () => {
    const plan = { goal: 'Test' };
    expect(isValidAiPlan(plan)).toBe(false);
  });
});
