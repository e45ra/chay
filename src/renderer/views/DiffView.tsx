import React, { useEffect, useMemo, useState } from 'react';
import { DiffEditor } from '@monaco-editor/react';
import { useAppStore } from '../state/appStore';

interface Hunk {
  header: string;
  content: string;
}

function parseHunks(diffText: string): { headerLines: string[]; hunks: Hunk[] } {
  const lines = diffText.split('\n');
  const headerLines: string[] = [];
  const hunks: Hunk[] = [];
  let current: Hunk | null = null;
  let seenHunk = false;
  for (const line of lines) {
    if (line.startsWith('@@')) {
      seenHunk = true;
      if (current) hunks.push(current);
      current = { header: line, content: line + '\n' };
      continue;
    }
    if (!seenHunk) {
      headerLines.push(line);
    } else if (current) {
      current.content += line + '\n';
    }
  }
  if (current) hunks.push(current);
  return { headerLines, hunks };
}

function buildPatch(headerLines: string[], hunk: Hunk): string {
  return [...headerLines, hunk.content.trimEnd()].join('\n') + '\n';
}

export function DiffView() {
  const { repoPath, status } = useAppStore();
  const [type, setType] = useState<'unstaged' | 'staged'>('unstaged');
  const [selectedFile, setSelectedFile] = useState<string | undefined>();
  const [original, setOriginal] = useState('');
  const [modified, setModified] = useState('');
  const [diffText, setDiffText] = useState('');

  const files = useMemo(() => status?.files.map((f) => f.path) ?? [], [status]);

  useEffect(() => {
    if (!selectedFile && files.length > 0) setSelectedFile(files[0]);
  }, [files, selectedFile]);

  useEffect(() => {
    const load = async () => {
      if (!repoPath || !selectedFile) return;
      const diff = await window.chay.getDiffText(repoPath, selectedFile, type);
      const contents = await window.chay.getDiffContents(repoPath, selectedFile, type);
      setDiffText(diff);
      setOriginal(contents.original || '');
      setModified(contents.modified || '');
    };
    load();
  }, [repoPath, selectedFile, type]);

  const stageFile = async () => {
    if (!repoPath || !selectedFile) return;
    await window.chay.runGit({ cwd: repoPath, commands: [`git add -- ${selectedFile}`], allowHighRisk: false });
  };

  const unstageFile = async () => {
    if (!repoPath || !selectedFile) return;
    await window.chay.runGit({ cwd: repoPath, commands: [`git reset -- ${selectedFile}`], allowHighRisk: true });
  };

  const { headerLines, hunks } = useMemo(() => parseHunks(diffText), [diffText]);

  const stageHunk = async (hunk: Hunk) => {
    if (!repoPath) return;
    const patch = buildPatch(headerLines, hunk);
    await window.chay.applyPatch(repoPath, patch, true, false);
  };

  const unstageHunk = async (hunk: Hunk) => {
    if (!repoPath) return;
    const patch = buildPatch(headerLines, hunk);
    await window.chay.applyPatch(repoPath, patch, true, true);
  };

  return (
    <div className="h-full flex">
      <div className="w-64 border-r border-slate-800 p-3 overflow-auto">
        <div className="text-xs text-slate-400 mb-2">Files</div>
        {files.length === 0 && <div className="text-xs text-slate-500">No changes.</div>}
        {files.map((file) => (
          <button
            key={file}
            className={`w-full text-left text-xs px-2 py-1 rounded ${
              selectedFile === file ? 'bg-slate-800 text-slate-100' : 'text-slate-400'
            }`}
            onClick={() => setSelectedFile(file)}
          >
            {file}
          </button>
        ))}
      </div>
      <div className="flex-1 flex flex-col">
        <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-800">
          <button
            className={`px-2 py-1 text-xs rounded ${type === 'unstaged' ? 'bg-accent text-slate-900' : 'border border-slate-700'}`}
            onClick={() => setType('unstaged')}
          >
            Unstaged
          </button>
          <button
            className={`px-2 py-1 text-xs rounded ${type === 'staged' ? 'bg-accent text-slate-900' : 'border border-slate-700'}`}
            onClick={() => setType('staged')}
          >
            Staged
          </button>
          <div className="ml-auto flex gap-2">
            <button className="px-2 py-1 text-xs border border-slate-700 rounded" onClick={stageFile}>
              Stage File
            </button>
            <button className="px-2 py-1 text-xs border border-slate-700 rounded" onClick={unstageFile}>
              Unstage File
            </button>
          </div>
        </div>
        <div className="flex-1 grid grid-cols-[2fr_1fr]">
          <div className="border-r border-slate-800">
            <DiffEditor
              height="100%"
              language="plaintext"
              original={original}
              modified={modified}
              options={{
                readOnly: true,
                renderSideBySide: true,
                minimap: { enabled: false }
              }}
            />
          </div>
          <div className="p-3 overflow-auto">
            <div className="text-xs text-slate-400 mb-2">Hunks</div>
            {hunks.length === 0 && <div className="text-xs text-slate-500">No hunks available.</div>}
            {hunks.map((hunk) => (
              <div key={hunk.header} className="mb-3 border border-slate-800 rounded">
                <div className="bg-slate-900 px-2 py-1 text-xs font-mono">{hunk.header}</div>
                <div className="px-2 py-1 text-[11px] font-mono whitespace-pre-wrap text-slate-300">
                  {hunk.content}
                </div>
                <div className="flex gap-2 px-2 pb-2">
                  <button className="px-2 py-1 text-xs border border-slate-700 rounded" onClick={() => stageHunk(hunk)}>
                    Stage Hunk
                  </button>
                  <button className="px-2 py-1 text-xs border border-slate-700 rounded" onClick={() => unstageHunk(hunk)}>
                    Unstage Hunk
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
