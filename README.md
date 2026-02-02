# TimeTracker

A personal time tracking application with budgets, estimates, and reporting. Runs locally with zero external dependencies.

## Features

- **Timer**: Start/stop time tracking with one click or keyboard shortcut
- **Projects**: Organize time entries by project with color coding
- **Tasks**: Break down projects into tasks with estimates and budgets
- **Budgets**: Set time budgets for projects and tasks, track progress
- **Estimates**: Set time estimates and compare actual vs estimated time
- **Reports**: Weekly overview and detailed project reports
- **Quick Entry**: Add manual time entries for past work
- **Keyboard Shortcuts**: Fast navigation and timer control

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `s` | Start/Stop timer |
| `n` | New manual time entry |
| `d` | Go to Dashboard |
| `p` | Go to Projects |
| `t` | Go to Tasks |
| `r` | Go to Reports |
| `?` | Show shortcuts help |
| `Esc` | Close modal |

## Installation

```bash
# Install all dependencies
npm run install:all
```

## Usage

### Development Mode

```bash
# Start both server and client with hot reload
npm run dev
```

Then open http://localhost:5173 in your browser.

### Production Mode

```bash
# Build the client
npm run build

# Start the server (serves built client)
npm start
```

Then open http://localhost:3001 in your browser.

## Tech Stack

- **Backend**: Node.js, Express, better-sqlite3
- **Frontend**: React, Vite, Tailwind CSS
- **Database**: SQLite (stored in `timetracker.db`)

## Data Storage

All data is stored locally in a SQLite database file (`timetracker.db`) in the project root. This file is created automatically on first run.

To backup your data, simply copy the `timetracker.db` file.

## Project Structure

```
├── server/
│   ├── index.js      # Express API server
│   └── database.js   # SQLite database setup
├── client/
│   ├── src/
│   │   ├── components/  # Reusable UI components
│   │   ├── pages/       # Page components
│   │   ├── hooks/       # Custom React hooks
│   │   ├── api.js       # API client functions
│   │   └── utils.js     # Utility functions
│   └── ...
└── timetracker.db    # SQLite database (created on first run)
```
