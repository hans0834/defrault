import { useEffect, useCallback } from 'react';

const SHORTCUTS = {
  's': 'start-stop',      // Start/Stop timer
  'n': 'new-entry',       // New manual entry
  'p': 'projects',        // Go to projects
  't': 'tasks',           // Go to tasks
  'r': 'reports',         // Go to reports
  'd': 'dashboard',       // Go to dashboard
  '?': 'help',            // Show shortcuts
  'Escape': 'close',      // Close modal/cancel
};

export function useKeyboardShortcuts(handlers) {
  const handleKeyDown = useCallback((event) => {
    // Don't trigger shortcuts when typing in inputs
    if (
      event.target.tagName === 'INPUT' ||
      event.target.tagName === 'TEXTAREA' ||
      event.target.isContentEditable
    ) {
      // Allow Escape in inputs
      if (event.key !== 'Escape') return;
    }

    // Don't trigger when modifiers are pressed (except for shortcuts that need them)
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }

    const action = SHORTCUTS[event.key];
    if (action && handlers[action]) {
      event.preventDefault();
      handlers[action]();
    }
  }, [handlers]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
}

export { SHORTCUTS };
