const shortcuts = [
  { key: 's', description: 'Start/Stop timer' },
  { key: 'n', description: 'New manual time entry' },
  { key: 'd', description: 'Go to Dashboard' },
  { key: 'p', description: 'Go to Projects' },
  { key: 't', description: 'Go to Tasks' },
  { key: 'r', description: 'Go to Reports' },
  { key: 'Esc', description: 'Close modal / Cancel' },
  { key: '?', description: 'Show this help' },
];

export default function ShortcutsHelp({ onClose }) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm mx-4" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">Keyboard Shortcuts</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <XIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4">
          <ul className="space-y-2">
            {shortcuts.map(({ key, description }) => (
              <li key={key} className="flex items-center justify-between">
                <span className="text-gray-600">{description}</span>
                <kbd className="kbd">{key}</kbd>
              </li>
            ))}
          </ul>
        </div>

        <div className="p-4 border-t bg-gray-50 rounded-b-xl">
          <p className="text-sm text-gray-500 text-center">
            Press <kbd className="kbd">Esc</kbd> to close
          </p>
        </div>
      </div>
    </div>
  );
}

function XIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}
