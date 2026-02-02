import { useState, useEffect } from 'react';
import { formatDuration } from '../utils';
import { getProjects, getTasks, updateTimeEntry } from '../api';

export default function Timer({ timer, onStop, onQuickEntry }) {
  const { currentEntry, elapsedSeconds, isRunning, startTimer, stopTimer, updateCurrentEntry } = timer;
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [description, setDescription] = useState('');
  const [selectedProject, setSelectedProject] = useState('');
  const [selectedTask, setSelectedTask] = useState('');

  // Load projects and tasks
  useEffect(() => {
    Promise.all([getProjects(), getTasks({ includeCompleted: true })])
      .then(([projectsData, tasksData]) => {
        setProjects(projectsData);
        setTasks(tasksData);
      })
      .catch(console.error);
  }, []);

  // Sync form with current entry
  useEffect(() => {
    if (currentEntry) {
      setDescription(currentEntry.description || '');
      setSelectedProject(currentEntry.project_id?.toString() || '');
      setSelectedTask(currentEntry.task_id?.toString() || '');
    } else {
      setDescription('');
      setSelectedProject('');
      setSelectedTask('');
    }
  }, [currentEntry]);

  const handleStart = async () => {
    try {
      await startTimer({
        description,
        project_id: selectedProject ? parseInt(selectedProject) : null,
        task_id: selectedTask ? parseInt(selectedTask) : null,
      });
    } catch (error) {
      console.error('Failed to start timer:', error);
    }
  };

  const handleStop = async () => {
    try {
      await stopTimer();
      onStop?.();
    } catch (error) {
      console.error('Failed to stop timer:', error);
    }
  };

  const handleUpdate = async (field, value) => {
    if (!currentEntry) return;

    try {
      await updateTimeEntry(currentEntry.id, { [field]: value || null });
      updateCurrentEntry({ [field]: value });
    } catch (error) {
      console.error('Failed to update entry:', error);
    }
  };

  const filteredTasks = selectedProject
    ? tasks.filter(t => t.project_id?.toString() === selectedProject)
    : tasks;

  return (
    <div className={`border-b ${isRunning ? 'bg-green-50 border-green-200' : 'bg-white border-gray-200'}`}>
      <div className="flex items-center gap-4 p-4">
        {/* Description Input */}
        <input
          type="text"
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            if (isRunning) handleUpdate('description', e.target.value);
          }}
          placeholder="What are you working on?"
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />

        {/* Project Select */}
        <select
          value={selectedProject}
          onChange={(e) => {
            setSelectedProject(e.target.value);
            setSelectedTask('');
            if (isRunning) handleUpdate('project_id', e.target.value ? parseInt(e.target.value) : null);
          }}
          className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white min-w-[150px]"
        >
          <option value="">No Project</option>
          {projects.map(project => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>

        {/* Task Select */}
        <select
          value={selectedTask}
          onChange={(e) => {
            setSelectedTask(e.target.value);
            if (isRunning) handleUpdate('task_id', e.target.value ? parseInt(e.target.value) : null);
          }}
          className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white min-w-[150px]"
        >
          <option value="">No Task</option>
          {filteredTasks.map(task => (
            <option key={task.id} value={task.id}>
              {task.name}
            </option>
          ))}
        </select>

        {/* Timer Display */}
        <div className={`font-mono text-2xl font-bold min-w-[120px] text-center timer-display ${isRunning ? 'text-green-600' : 'text-gray-400'}`}>
          {formatDuration(elapsedSeconds)}
        </div>

        {/* Start/Stop Button */}
        <button
          onClick={isRunning ? handleStop : handleStart}
          className={`px-6 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 ${
            isRunning
              ? 'bg-red-500 hover:bg-red-600 text-white'
              : 'bg-green-500 hover:bg-green-600 text-white'
          }`}
        >
          {isRunning ? (
            <>
              <StopIcon className="w-5 h-5" />
              Stop
            </>
          ) : (
            <>
              <PlayIcon className="w-5 h-5" />
              Start
            </>
          )}
          <span className="text-xs opacity-75 ml-1">(s)</span>
        </button>

        {/* Quick Entry Button */}
        <button
          onClick={onQuickEntry}
          className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          title="Add manual entry (n)"
        >
          <PlusIcon className="w-5 h-5" />
        </button>
      </div>

      {/* Running indicator */}
      {isRunning && (
        <div className="h-1 bg-green-500 progress-animate" />
      )}
    </div>
  );
}

function PlayIcon({ className }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 20 20">
      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
    </svg>
  );
}

function StopIcon({ className }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 20 20">
      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-1 1v4a1 1 0 001 1h4a1 1 0 001-1V8a1 1 0 00-1-1H8z" clipRule="evenodd" />
    </svg>
  );
}

function PlusIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
    </svg>
  );
}
