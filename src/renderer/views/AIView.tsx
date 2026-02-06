import React, { useState } from 'react';
import { riskForCommand, isAllowlistedCommand, isBlockedCommand } from '@shared/risk';
import type { AIPlan } from '@shared/types';
import { useAppStore } from '../state/appStore';

export function AIView() {
  const { repoPath, settings, aiPlan, setAiPlan, aiError, setAiError } = useAppStore();
  const [input, setInput] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [manualCommands, setManualCommands] = useState<string>('');
  const [confirmText, setConfirmText] = useState('');

  const requestPlan = async () => {
    if (!repoPath) {
      setAiError('Select a repository first.');
      return;
    }
    setAiError(undefined);
    const result = await window.chay.aiPlan(repoPath, input);
    if (!result.ok) {
      setAiError(result.error);
      return;
    }
    setAiPlan(result.plan as AIPlan);
    setManualCommands(result.plan?.commands.map((c) => c.cmd).join('\n') || '');
  };

  const runPlan = async () => {
    if (!repoPath || !aiPlan) return;
    const commands = editMode
      ? manualCommands.split('\n').map((line) => line.trim()).filter(Boolean)
      : aiPlan.commands.map((cmd) => cmd.cmd);

    const blocked = commands.find((cmd) => isBlockedCommand(cmd) || !isAllowlistedCommand(cmd));
    if (blocked) {
      setAiError(`Blocked or non-allowlisted command: ${blocked}`);
      return;
    }
    if (aiPlan.questions.length > 0) {
      setAiError('Answer the AI questions or edit the plan before running.');
      return;
    }

    const highRisk = commands.some((cmd) => riskForCommand(cmd) === 'high');
    if (highRisk && (!settings?.dangerMode || confirmText !== 'RUN')) {
      setAiError('High-risk commands require Danger Mode and typing RUN.');
      return;
    }

    const result = await window.chay.runGit({
      cwd: repoPath,
      commands,
      allowHighRisk: highRisk
    });
    if (!result.ok) setAiError(result.error);
  };

  return (
    <div className="h-full p-4 overflow-auto">
      <div className="text-sm text-slate-300 mb-2">AI Planner</div>
      <textarea
        className="w-full bg-slate-900 border border-slate-700 rounded p-3 text-sm"
        rows={3}
        placeholder="Describe what you want to do..."
        value={input}
        onChange={(e) => setInput(e.target.value)}
      />
      <button className="mt-2 px-3 py-2 bg-accent text-slate-950 rounded text-sm transition active:scale-[0.98] hover:brightness-110" onClick={requestPlan}>
        Generate Plan
      </button>
      {aiError && <div className="text-xs text-red-400 mt-2">{aiError}</div>}

      {aiPlan && (
        <div className="mt-4 border border-slate-800 rounded p-3">
          <div className="text-xs text-slate-400">Goal</div>
          <div className="text-sm text-slate-200">{aiPlan.goal}</div>
          <div className="text-xs text-slate-400 mt-2">Explanation</div>
          <div className="text-sm text-slate-300">{aiPlan.explanation}</div>

          <div className="mt-3 flex items-center gap-2">
            <button
              className={`px-2 py-1 text-xs rounded ${editMode ? 'bg-accent text-slate-900' : 'border border-slate-700'}`}
              onClick={() => setEditMode(!editMode)}
            >
              {editMode ? 'Editing' : 'Edit Plan'}
            </button>
          </div>

          {!editMode && (
            <div className="mt-3 space-y-2">
              {aiPlan.commands.map((cmd, index) => (
                <div key={`${cmd.cmd}-${index}`} className="border border-slate-800 rounded p-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>#{index + 1}</span>
                    <span className={`px-2 py-0.5 rounded ${cmd.risk === 'high' ? 'bg-red-600' : cmd.risk === 'medium' ? 'bg-yellow-600' : 'bg-emerald-600'}`}>
                      {cmd.risk}
                    </span>
                  </div>
                  <div className="font-mono text-xs mt-1">{cmd.cmd}</div>
                  <div className="text-xs text-slate-400 mt-1">{cmd.why}</div>
                </div>
              ))}
            </div>
          )}

          {editMode && (
            <textarea
              className="mt-3 w-full bg-slate-900 border border-slate-700 rounded p-3 text-xs font-mono"
              rows={6}
              value={manualCommands}
              onChange={(e) => setManualCommands(e.target.value)}
            />
          )}

          <div className="mt-3 text-xs text-slate-400">
            Suggested commit messages: {aiPlan.suggested_commit_messages.join(' | ') || 'None'}
          </div>

          {aiPlan.questions.length > 0 && (
            <div className="mt-3 border border-slate-800 rounded p-2 text-xs text-yellow-300">
              <div className="text-slate-400">Questions</div>
              {aiPlan.questions.map((q, i) => (
                <div key={`${q}-${i}`}>{q}</div>
              ))}
            </div>
          )}

          {aiPlan.warnings.length > 0 && (
            <div className="mt-3 border border-slate-800 rounded p-2 text-xs text-red-300">
              <div className="text-slate-400">Warnings</div>
              {aiPlan.warnings.map((w, i) => (
                <div key={`${w}-${i}`}>{w}</div>
              ))}
            </div>
          )}

          <div className="mt-3 border-t border-slate-800 pt-3">
            <div className="text-xs text-slate-400">High-risk confirmation</div>
            <input
              className="mt-1 w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs"
              placeholder="Type RUN to allow high-risk commands"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
            />
          </div>

          <div className="mt-3 flex gap-2">
            <button className="px-3 py-2 bg-accent text-slate-950 rounded text-sm transition active:scale-[0.98] hover:brightness-110" onClick={runPlan}>
              Confirm & Run
            </button>
            <button className="px-3 py-2 border border-slate-700 rounded text-sm transition hover:bg-slate-800 active:scale-[0.98]" onClick={() => setAiPlan(undefined)}>
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
