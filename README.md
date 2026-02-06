# Chay

Chay is a desktop Git assistant with a premium custom UI and VS Code–style top bar.

## Features
- Git repo selection + recent repos + persistence
- Deterministic command palette (`chay ...`)
- AI planner via OpenRouter (plan review + safety gating)
- OAuth device flow for GitHub/GitLab
- Diff viewer (Monaco), history, status
- Custom title bar with window controls

## Run
```
npm install
npm run dev
```

## Packaging
```
npm run build
npm run pack
```

## Environment
- `OPENROUTER_API_KEY` (optional; can be set in Settings)

## Shortcuts
- `Ctrl/Cmd+K`: command palette
- `Ctrl/Cmd+B`: toggle nav rail
- `Ctrl/Cmd+J`: toggle bottom drawer

