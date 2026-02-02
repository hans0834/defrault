import { useState, useEffect } from 'react';
import { getTimeEntries, getProjects, getTasks, updateTimeEntry, deleteTimeEntry } from '../api';
import { formatDurationHuman, formatDate, formatTime, groupEntriesByDate, toDateString, parseISO } from '../utils';

export default function TimeEntries({ refreshKey }) {
  const [entries, setEntries] = useState([]);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState({
    project_id: '',
    start_date: '',
    end_date: '',
  });
  const [editingEntry, setEditingEntry] = useState(null);

  useEffect(() => {
    loadData();
  }, [refreshKey, filter]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [entriesData, projectsData, tasksData] = await Promise.all([
        getTimeEntries({
          project_id: filter.project_id || undefined,
          start_date: filter.start_date || undefined,
          end_date: filter.end_date || undefined,
          limit: 200,
        }),
        getProjects(),
        getTasks({ includeCompleted: true }),
      ]);
      setEntries(entriesData);
      setProjects(projectsData);
      setTasks(tasksData);
    } catch (error) {
      console.error('Failed to load time entries:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdate = async (id, data) => {
    try {
      await updateTimeEntry(id, data);
      loadData();
      setEditingEntry(null);
    } catch (error) {
      console.error('Failed to update entry:', error);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this time entry?')) return;
    try {
      await deleteTimeEntry(id);
      loadData();
    } catch (error) {
      console.error('Failed to delete entry:', error);
    }
  };

  const groupedEntries = groupEntriesByDate(entries);
  const sortedDates = Object.keys(groupedEntries).sort((a, b) => b.localeCompare(a));

  // Calculate total for current filter
  const totalSeconds = entries.reduce((sum, e) => sum + (e.duration_seconds || 0), 0);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Time Entries</h1>
        <div className="text-gray-500">
          Total: <strong>{formatDurationHuman(totalSeconds)}</strong>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4 bg-white rounded-lg border p-4 flex-wrap">
        <select
          value={filter.project_id}
          onChange={e => setFilter({ ...filter, project_id: e.target.value })}
          className="px-3 py-2 border border-gray-300 rounded-lg bg-white"
        >
          <option value="">All Projects</option>
          {projects.map(p => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={filter.start_date}
            onChange={e => setFilter({ ...filter, start_date: e.target.value })}
            className="px-3 py-2 border border-gray-300 rounded-lg"
            placeholder="Start date"
          />
          <span className="text-gray-400">to</span>
          <input
            type="date"
            value={filter.end_date}
            onChange={e => setFilter({ ...filter, end_date: e.target.value })}
            className="px-3 py-2 border border-gray-300 rounded-lg"
            placeholder="End date"
          />
        </div>

        {(filter.project_id || filter.start_date || filter.end_date) && (
          <button
            onClick={() => setFilter({ project_id: '', start_date: '', end_date: '' })}
            className="text-blue-500 hover:text-blue-600 text-sm"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Entries by Date */}
      <div className="space-y-6">
        {sortedDates.map(date => {
          const dayEntries = groupedEntries[date];
          const dayTotal = dayEntries.reduce((sum, e) => sum + (e.duration_seconds || 0), 0);

          return (
            <div key={date} className="bg-white rounded-xl border overflow-hidden">
              <div className="flex items-center justify-between p-4 bg-gray-50 border-b">
                <h2 className="font-medium text-gray-900">{formatDate(date)}</h2>
                <span className="text-gray-500">{formatDurationHuman(dayTotal)}</span>
              </div>

              <div className="divide-y">
                {dayEntries.map(entry => (
                  <EntryRow
                    key={entry.id}
                    entry={entry}
                    projects={projects}
                    tasks={tasks}
                    isEditing={editingEntry === entry.id}
                    onEdit={() => setEditingEntry(entry.id)}
                    onCancelEdit={() => setEditingEntry(null)}
                    onUpdate={(data) => handleUpdate(entry.id, data)}
                    onDelete={() => handleDelete(entry.id)}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {entries.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl border">
          <ClockIcon className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">No time entries found.</p>
          <p className="text-sm text-gray-400 mt-1">Start tracking time to see entries here.</p>
        </div>
      )}
    </div>
  );
}

function EntryRow({ entry, projects, tasks, isEditing, onEdit, onCancelEdit, onUpdate, onDelete }) {
  const [formData, setFormData] = useState({
    description: entry.description || '',
    project_id: entry.project_id?.toString() || '',
    task_id: entry.task_id?.toString() || '',
    start_time: entry.start_time ? formatTimeInput(entry.start_time) : '',
    end_time: entry.end_time ? formatTimeInput(entry.end_time) : '',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const startDate = toDateString(parseISO(entry.start_time));

    onUpdate({
      description: formData.description,
      project_id: formData.project_id ? parseInt(formData.project_id) : null,
      task_id: formData.task_id ? parseInt(formData.task_id) : null,
      start_time: new Date(`${startDate}T${formData.start_time}:00`).toISOString(),
      end_time: formData.end_time ? new Date(`${startDate}T${formData.end_time}:00`).toISOString() : null,
    });
  };

  const filteredTasks = formData.project_id
    ? tasks.filter(t => t.project_id?.toString() === formData.project_id)
    : tasks;

  if (isEditing) {
    return (
      <form onSubmit={handleSubmit} className="p-4 bg-blue-50">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            value={formData.description}
            onChange={e => setFormData({ ...formData, description: e.target.value })}
            className="px-3 py-2 border border-gray-300 rounded-lg"
            placeholder="Description"
          />
          <select
            value={formData.project_id}
            onChange={e => setFormData({ ...formData, project_id: e.target.value, task_id: '' })}
            className="px-3 py-2 border border-gray-300 rounded-lg bg-white"
          >
            <option value="">No Project</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <select
            value={formData.task_id}
            onChange={e => setFormData({ ...formData, task_id: e.target.value })}
            className="px-3 py-2 border border-gray-300 rounded-lg bg-white"
          >
            <option value="">No Task</option>
            {filteredTasks.map(t => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
          <div className="flex gap-2">
            <input
              type="time"
              value={formData.start_time}
              onChange={e => setFormData({ ...formData, start_time: e.target.value })}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg"
            />
            <input
              type="time"
              value={formData.end_time}
              onChange={e => setFormData({ ...formData, end_time: e.target.value })}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg"
            />
          </div>
        </div>
        <div className="flex gap-2 mt-3">
          <button
            type="submit"
            className="px-3 py-1.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600 text-sm"
          >
            Save
          </button>
          <button
            type="button"
            onClick={onCancelEdit}
            className="px-3 py-1.5 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm"
          >
            Cancel
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="p-4 flex items-center gap-4 hover:bg-gray-50 transition-colors group">
      <div
        className="w-3 h-3 rounded-full flex-shrink-0"
        style={{ backgroundColor: entry.project_color || '#6B7280' }}
      />

      <div className="flex-1 min-w-0">
        <p className="font-medium text-gray-900 truncate">
          {entry.description || entry.task_name || 'Untitled'}
        </p>
        <p className="text-sm text-gray-500">
          {entry.project_name || 'No project'}
          {entry.task_name && ` • ${entry.task_name}`}
        </p>
      </div>

      <div className="text-right text-sm text-gray-500">
        {formatTime(entry.start_time)}
        {entry.end_time && ` - ${formatTime(entry.end_time)}`}
      </div>

      <div className="font-medium text-gray-900 min-w-[80px] text-right">
        {formatDurationHuman(entry.duration_seconds)}
      </div>

      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={onEdit}
          className="p-1.5 text-gray-400 hover:text-blue-500 transition-colors"
          title="Edit"
        >
          <EditIcon className="w-4 h-4" />
        </button>
        <button
          onClick={onDelete}
          className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"
          title="Delete"
        >
          <TrashIcon className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function formatTimeInput(isoString) {
  const date = new Date(isoString);
  return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
}

// Icons
function ClockIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function EditIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
    </svg>
  );
}

function TrashIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </svg>
  );
}
