import React, { useState } from 'react';
import { useAppStore } from '../state/appStore';

export function SettingsView() {
  const { settings, setSettings } = useAppStore();
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState(settings?.openRouterModel || 'deepseek/deepseek-chat');
  const [pullRebase, setPullRebase] = useState(settings?.defaultPullRebase ?? true);
  const [confirmLevel, setConfirmLevel] = useState(settings?.confirmLevel || 'normal');
  const [dangerMode, setDangerMode] = useState(settings?.dangerMode || false);
  const [githubClientId, setGithubClientId] = useState(settings?.githubClientId || '');
  const [gitlabClientId, setGitlabClientId] = useState(settings?.gitlabClientId || '');
  const [oauthInfo, setOauthInfo] = useState<{ provider: 'github' | 'gitlab'; userCode: string; verificationUri: string } | null>(null);
  const [oauthError, setOauthError] = useState<string | undefined>();

  const saveSettings = async () => {
    const next = await window.chay.setSettings({
      openRouterModel: model,
      defaultPullRebase: pullRebase,
      confirmLevel: confirmLevel as 'normal' | 'strict',
      dangerMode,
      githubClientId,
      gitlabClientId
    });
    setSettings(next);
    if (apiKey) {
      await window.chay.setSecret('openrouter', apiKey);
    }
  };

  const startOAuth = async (provider: 'github' | 'gitlab') => {
    const result = await window.chay.startOAuth(provider);
    if (!result.ok) {
      setOauthError(result.error);
      return;
    }
    setOauthInfo({ provider, userCode: result.userCode, verificationUri: result.verificationUri });
    setOauthError(undefined);
  };

  const pollOAuth = async () => {
    if (!oauthInfo) return;
    const result = await window.chay.pollOAuth(oauthInfo.provider);
    if (result.ok) {
      setOauthInfo(null);
      setOauthError(undefined);
      return;
    }
    setOauthError(result.error);
  };

  return (
    <div className="h-full p-4 overflow-auto">
      <div className="text-sm text-slate-300 mb-3">Settings</div>
      <div className="grid gap-4 max-w-xl">
        <label className="text-xs text-slate-400">
          OpenRouter API Key
          <input
            className="mt-1 w-full bg-slate-900 border border-slate-700 rounded px-2 py-2 text-sm"
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Paste API key"
          />
        </label>

        <label className="text-xs text-slate-400">
          OpenRouter Model
          <input
            className="mt-1 w-full bg-slate-900 border border-slate-700 rounded px-2 py-2 text-sm"
            value={model}
            onChange={(e) => setModel(e.target.value)}
          />
        </label>

        <label className="text-xs text-slate-400">
          Default Pull Behavior
          <select
            className="mt-1 w-full bg-slate-900 border border-slate-700 rounded px-2 py-2 text-sm"
            value={pullRebase ? 'rebase' : 'merge'}
            onChange={(e) => setPullRebase(e.target.value === 'rebase')}
          >
            <option value="rebase">Rebase</option>
            <option value="merge">Merge</option>
          </select>
        </label>

        <label className="text-xs text-slate-400">
          Confirmation Level
          <select
            className="mt-1 w-full bg-slate-900 border border-slate-700 rounded px-2 py-2 text-sm"
            value={confirmLevel}
            onChange={(e) => setConfirmLevel(e.target.value)}
          >
            <option value="normal">Normal</option>
            <option value="strict">Strict</option>
          </select>
        </label>

        <label className="text-xs text-slate-400 flex items-center gap-2">
          <input type="checkbox" checked={dangerMode} onChange={(e) => setDangerMode(e.target.checked)} />
          Enable Danger Mode (required for high-risk commands)
        </label>

        <div className="border-t border-slate-800 pt-3 text-xs text-slate-400">OAuth Configuration</div>
        <label className="text-xs text-slate-400">
          GitHub Client ID
          <input
            className="mt-1 w-full bg-slate-900 border border-slate-700 rounded px-2 py-2 text-sm"
            value={githubClientId}
            onChange={(e) => setGithubClientId(e.target.value)}
          />
        </label>
        <label className="text-xs text-slate-400">
          GitLab Client ID
          <input
            className="mt-1 w-full bg-slate-900 border border-slate-700 rounded px-2 py-2 text-sm"
            value={gitlabClientId}
            onChange={(e) => setGitlabClientId(e.target.value)}
          />
        </label>

        <div className="flex gap-2">
          <button className="px-3 py-2 border border-slate-700 rounded text-xs transition hover:bg-slate-800 active:scale-[0.98]" onClick={() => startOAuth('github')}>
            Login GitHub
          </button>
          <button className="px-3 py-2 border border-slate-700 rounded text-xs transition hover:bg-slate-800 active:scale-[0.98]" onClick={() => startOAuth('gitlab')}>
            Login GitLab
          </button>
          <button className="px-3 py-2 border border-slate-700 rounded text-xs transition hover:bg-slate-800 active:scale-[0.98]" onClick={pollOAuth}>
            Poll OAuth
          </button>
        </div>

        {oauthInfo && (
          <div className="text-xs text-slate-300 border border-slate-800 rounded p-2">
            <div>Provider: {oauthInfo.provider}</div>
            <div>User code: {oauthInfo.userCode}</div>
            <button
              className="mt-2 px-2 py-1 border border-slate-700 rounded"
              onClick={() => window.chay.openExternal(oauthInfo.verificationUri)}
            >
              Open Verification URL
            </button>
          </div>
        )}
        {oauthError && <div className="text-xs text-red-400">{oauthError}</div>}

        <button className="px-3 py-2 bg-accent text-slate-950 rounded text-sm transition active:scale-[0.98] hover:brightness-110" onClick={saveSettings}>
          Save Settings
        </button>
      </div>
    </div>
  );
}
