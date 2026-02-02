import { useState, useEffect, useCallback } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { useTimer } from './hooks/useTimer';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import Sidebar from './components/Sidebar';
import Timer from './components/Timer';
import Dashboard from './pages/Dashboard';
import Projects from './pages/Projects';
import Tasks from './pages/Tasks';
import Reports from './pages/Reports';
import TimeEntries from './pages/TimeEntries';
import QuickEntry from './components/QuickEntry';
import ShortcutsHelp from './components/ShortcutsHelp';

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const timer = useTimer();
  const [showQuickEntry, setShowQuickEntry] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const triggerRefresh = useCallback(() => {
    setRefreshKey(k => k + 1);
  }, []);

  // Keyboard shortcuts
  useKeyboardShortcuts({
    'start-stop': () => {
      if (timer.isRunning) {
        timer.stopTimer().then(triggerRefresh);
      } else {
        timer.startTimer().then(triggerRefresh);
      }
    },
    'new-entry': () => setShowQuickEntry(true),
    'dashboard': () => navigate('/'),
    'projects': () => navigate('/projects'),
    'tasks': () => navigate('/tasks'),
    'reports': () => navigate('/reports'),
    'help': () => setShowShortcuts(true),
    'close': () => {
      setShowQuickEntry(false);
      setShowShortcuts(false);
    },
  });

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <Sidebar currentPath={location.pathname} />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Timer Bar */}
        <Timer
          timer={timer}
          onStop={triggerRefresh}
          onQuickEntry={() => setShowQuickEntry(true)}
        />

        {/* Page Content */}
        <main className="flex-1 overflow-auto p-6">
          <Routes>
            <Route path="/" element={<Dashboard timer={timer} refreshKey={refreshKey} />} />
            <Route path="/projects" element={<Projects refreshKey={refreshKey} onTimerStart={timer.startTimer} />} />
            <Route path="/tasks" element={<Tasks refreshKey={refreshKey} onTimerStart={timer.startTimer} />} />
            <Route path="/entries" element={<TimeEntries refreshKey={refreshKey} />} />
            <Route path="/reports" element={<Reports refreshKey={refreshKey} />} />
          </Routes>
        </main>
      </div>

      {/* Quick Entry Modal */}
      {showQuickEntry && (
        <QuickEntry
          onClose={() => setShowQuickEntry(false)}
          onSave={() => {
            setShowQuickEntry(false);
            triggerRefresh();
          }}
        />
      )}

      {/* Shortcuts Help Modal */}
      {showShortcuts && (
        <ShortcutsHelp onClose={() => setShowShortcuts(false)} />
      )}
    </div>
  );
}

export default App;
