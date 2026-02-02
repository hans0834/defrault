import { useState, useEffect } from 'react';
import { getTasks, getProjects, createTask, updateTask, deleteTask } from '../api';
import { formatDurationHuman, formatHours, secondsToHours } from '../utils';
import { BudgetProgress } from '../components/ProgressBar';

export default function Tasks({ refreshKey, onTimerStart }) {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [filter, setFilter] = useState({ project_id: '', showCompleted: false });

  useEffect(() => {
    loadData();
  }, [refreshKey, filter]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [tasksData, projectsData] = await Promise.all([
        getTasks({
          project_id: filter.project_id || undefined,
          includeCompleted: filter.showCompleted,
        }),
        getProjects(),
      ]);
      setTasks(tasksData);
      setProjects(projectsData);
    } catch (error) {
      console.error('Failed to load tasks:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async (formData) => {
    try {
      if (editingTask) {
        await updateTask(editingTask.id, formData);
      } else {
        await createTask(formData);
      }
      setShowForm(false);
      setEditingTask(null);
      loadData();
    } catch (error) {
      console.error('Failed to save task:', error);
    }
  };

  const handleToggleComplete = async (task) => {
    try {
      await updateTask(task.id, { is_completed: task.is_completed ? 0 : 1 });
      loadData();
    } catch (error) {
      console.error('Failed to update task:', error);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
      await deleteTask(id);
      loadData();
    } catch (error) {
      console.error('Failed to delete task:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const activeTasks = tasks.filter(t => !t.is_completed);
  const completedTasks = tasks.filter(t => t.is_completed);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Tasks</h1>
        <button
          onClick={() => { setEditingTask(null); setShowForm(true); }}
          className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center gap-2"
        >
          <PlusIcon className="w-5 h-5" />
          New Task
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4 bg-white rounded-lg border p-4">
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

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={filter.showCompleted}
            onChange={e => setFilter({ ...filter, showCompleted: e.target.checked })}
            className="rounded border-gray-300"
          />
          Show completed
        </label>
      </div>

      {/* Task List */}
      <div className="space-y-3">
        {activeTasks.map(task => (
          <TaskCard
            key={task.id}
            task={task}
            onToggleComplete={() => handleToggleComplete(task)}
            onEdit={() => { setEditingTask(task); setShowForm(true); }}
            onDelete={() => handleDelete(task.id)}
            onStartTimer={() => onTimerStart({ task_id: task.id, project_id: task.project_id })}
          />
        ))}
      </div>

      {activeTasks.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl border">
          <TaskIcon className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">No active tasks.</p>
          <button
            onClick={() => setShowForm(true)}
            className="mt-4 text-blue-500 hover:text-blue-600"
          >
            Create a task
          </button>
        </div>
      )}

      {/* Completed Tasks */}
      {filter.showCompleted && completedTasks.length > 0 && (
        <div className="mt-8">
          <h2 className="text-lg font-medium text-gray-700 mb-3">Completed</h2>
          <div className="space-y-3 opacity-60">
            {completedTasks.map(task => (
              <TaskCard
                key={task.id}
                task={task}
                onToggleComplete={() => handleToggleComplete(task)}
                onEdit={() => { setEditingTask(task); setShowForm(true); }}
                onDelete={() => handleDelete(task.id)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Task Form Modal */}
      {showForm && (
        <TaskForm
          task={editingTask}
          projects={projects}
          onSave={handleSave}
          onClose={() => { setShowForm(false); setEditingTask(null); }}
        />
      )}
    </div>
  );
}

function TaskCard({ task, onToggleComplete, onEdit, onDelete, onStartTimer }) {
  const usedHours = secondsToHours(task.total_seconds || 0);
  const hasEstimate = task.estimate_hours > 0;
  const hasBudget = task.budget_hours > 0;
  const estimateAccuracy = hasEstimate ? (usedHours / task.estimate_hours) * 100 : null;

  return (
    <div className={`bg-white rounded-xl border p-4 ${task.is_completed ? 'opacity-60' : ''}`}>
      <div className="flex items-start gap-4">
        {/* Checkbox */}
        <button
          onClick={onToggleComplete}
          className={`mt-1 w-5 h-5 rounded border-2 flex-shrink-0 flex items-center justify-center transition-colors ${
            task.is_completed
              ? 'bg-green-500 border-green-500 text-white'
              : 'border-gray-300 hover:border-green-500'
          }`}
        >
          {task.is_completed && <CheckIcon className="w-3 h-3" />}
        </button>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className={`font-medium ${task.is_completed ? 'line-through text-gray-500' : 'text-gray-900'}`}>
              {task.name}
            </h3>
            {task.project_name && (
              <span
                className="px-2 py-0.5 text-xs rounded-full text-white"
                style={{ backgroundColor: task.project_color || '#6B7280' }}
              >
                {task.project_name}
              </span>
            )}
          </div>

          {task.description && (
            <p className="text-sm text-gray-500 mb-2">{task.description}</p>
          )}

          {/* Time info */}
          <div className="flex items-center gap-4 text-sm">
            <span className="text-gray-600">
              <strong>{formatDurationHuman(task.total_seconds || 0)}</strong> tracked
            </span>

            {hasEstimate && (
              <span className={`${estimateAccuracy > 100 ? 'text-red-500' : 'text-gray-500'}`}>
                Est: {formatHours(task.estimate_hours)}
                {estimateAccuracy !== null && (
                  <span className="ml-1">
                    ({Math.round(estimateAccuracy)}%)
                  </span>
                )}
              </span>
            )}

            {hasBudget && (
              <span className="text-gray-500">
                Budget: {formatHours(task.budget_hours)}
              </span>
            )}
          </div>

          {/* Progress bars */}
          {(hasBudget || hasEstimate) && (
            <div className="mt-3 space-y-2">
              {hasBudget && (
                <div>
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>Budget</span>
                    <span>{usedHours.toFixed(1)}h / {task.budget_hours}h</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-1.5">
                    <div
                      className={`h-1.5 rounded-full ${usedHours > task.budget_hours ? 'bg-red-500' : 'bg-blue-500'}`}
                      style={{ width: `${Math.min(100, (usedHours / task.budget_hours) * 100)}%` }}
                    />
                  </div>
                </div>
              )}

              {hasEstimate && (
                <div>
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>Estimate</span>
                    <span>{usedHours.toFixed(1)}h / {task.estimate_hours}h est</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-1.5">
                    <div
                      className={`h-1.5 rounded-full ${estimateAccuracy > 100 ? 'bg-yellow-500' : 'bg-green-500'}`}
                      style={{ width: `${Math.min(100, estimateAccuracy)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-1">
          {!task.is_completed && onStartTimer && (
            <button
              onClick={onStartTimer}
              className="p-2 text-gray-400 hover:text-green-500 transition-colors"
              title="Start timer"
            >
              <PlayIcon className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onEdit}
            className="p-2 text-gray-400 hover:text-blue-500 transition-colors"
            title="Edit"
          >
            <EditIcon className="w-4 h-4" />
          </button>
          <button
            onClick={onDelete}
            className="p-2 text-gray-400 hover:text-red-500 transition-colors"
            title="Delete"
          >
            <TrashIcon className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function TaskForm({ task, projects, onSave, onClose }) {
  const [formData, setFormData] = useState({
    name: task?.name || '',
    description: task?.description || '',
    project_id: task?.project_id?.toString() || '',
    estimate_hours: task?.estimate_hours || '',
    budget_hours: task?.budget_hours || '',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...formData,
      project_id: formData.project_id ? parseInt(formData.project_id) : null,
      estimate_hours: formData.estimate_hours ? parseFloat(formData.estimate_hours) : 0,
      budget_hours: formData.budget_hours ? parseFloat(formData.budget_hours) : 0,
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">{task ? 'Edit Task' : 'New Task'}</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg">
            <XIcon className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={2}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Project</label>
            <select
              value={formData.project_id}
              onChange={e => setFormData({ ...formData, project_id: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
            >
              <option value="">No Project</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Estimate (hours)
              </label>
              <input
                type="number"
                value={formData.estimate_hours}
                onChange={e => setFormData({ ...formData, estimate_hours: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                placeholder="0"
                min="0"
                step="0.5"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Budget (hours)
              </label>
              <input
                type="number"
                value={formData.budget_hours}
                onChange={e => setFormData({ ...formData, budget_hours: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                placeholder="0"
                min="0"
                step="0.5"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
            >
              {task ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Icons
function PlusIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
    </svg>
  );
}

function TaskIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
    </svg>
  );
}

function CheckIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
    </svg>
  );
}

function PlayIcon({ className }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 20 20">
      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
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

function XIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}
