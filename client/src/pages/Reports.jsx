import { useState, useEffect } from 'react';
import { getWeeklyReport, getProjectReport, getProjects } from '../api';
import { formatDurationHuman, formatHours, secondsToHours, toDateString, getWeekStart, getWeekEnd, getWeekDays } from '../utils';
import { format, addWeeks, subWeeks } from 'date-fns';
import { BudgetProgress } from '../components/ProgressBar';

export default function Reports({ refreshKey }) {
  const [activeTab, setActiveTab] = useState('weekly');
  const [weekOffset, setWeekOffset] = useState(0);
  const [weeklyData, setWeeklyData] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [projectReport, setProjectReport] = useState(null);
  const [projects, setProjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadProjects();
  }, [refreshKey]);

  useEffect(() => {
    if (activeTab === 'weekly') {
      loadWeeklyReport();
    }
  }, [activeTab, weekOffset, refreshKey]);

  useEffect(() => {
    if (activeTab === 'project' && selectedProject) {
      loadProjectReport();
    }
  }, [activeTab, selectedProject, refreshKey]);

  const loadProjects = async () => {
    try {
      const data = await getProjects();
      setProjects(data);
    } catch (error) {
      console.error('Failed to load projects:', error);
    }
  };

  const loadWeeklyReport = async () => {
    try {
      setIsLoading(true);
      const baseDate = weekOffset === 0 ? new Date() : addWeeks(new Date(), weekOffset);
      const startDate = toDateString(getWeekStart(baseDate));
      const data = await getWeeklyReport(startDate);
      setWeeklyData(data);
    } catch (error) {
      console.error('Failed to load weekly report:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadProjectReport = async () => {
    try {
      setIsLoading(true);
      const data = await getProjectReport(selectedProject);
      setProjectReport(data);
    } catch (error) {
      console.error('Failed to load project report:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Reports</h1>

      {/* Tabs */}
      <div className="flex gap-2 border-b">
        <button
          onClick={() => setActiveTab('weekly')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'weekly'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Weekly Report
        </button>
        <button
          onClick={() => setActiveTab('project')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'project'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Project Report
        </button>
      </div>

      {activeTab === 'weekly' && (
        <WeeklyReport
          data={weeklyData}
          weekOffset={weekOffset}
          onPrevWeek={() => setWeekOffset(w => w - 1)}
          onNextWeek={() => setWeekOffset(w => w + 1)}
          onCurrentWeek={() => setWeekOffset(0)}
          isLoading={isLoading}
        />
      )}

      {activeTab === 'project' && (
        <ProjectReportView
          projects={projects}
          selectedProject={selectedProject}
          onSelectProject={setSelectedProject}
          report={projectReport}
          isLoading={isLoading}
        />
      )}
    </div>
  );
}

function WeeklyReport({ data, weekOffset, onPrevWeek, onNextWeek, onCurrentWeek, isLoading }) {
  if (isLoading || !data) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const totalHours = secondsToHours(data.total_seconds);
  const weekDays = getWeekDays(new Date(data.start_date));
  const dailyMap = Object.fromEntries(data.daily_totals.map(d => [d.date, d.total_seconds]));

  return (
    <div className="space-y-6">
      {/* Week Navigation */}
      <div className="flex items-center justify-between bg-white rounded-lg border p-4">
        <button
          onClick={onPrevWeek}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ChevronLeftIcon className="w-5 h-5" />
        </button>

        <div className="text-center">
          <h2 className="font-semibold text-gray-900">
            {format(new Date(data.start_date), 'MMM d')} - {format(new Date(data.end_date), 'MMM d, yyyy')}
          </h2>
          {weekOffset !== 0 && (
            <button
              onClick={onCurrentWeek}
              className="text-sm text-blue-500 hover:text-blue-600"
            >
              Go to current week
            </button>
          )}
        </div>

        <button
          onClick={onNextWeek}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          disabled={weekOffset >= 0}
        >
          <ChevronRightIcon className="w-5 h-5" />
        </button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border p-6">
          <h3 className="text-sm text-gray-500 mb-1">Total Time</h3>
          <p className="text-3xl font-bold text-gray-900">{formatDurationHuman(data.total_seconds)}</p>
        </div>
        <div className="bg-white rounded-xl border p-6">
          <h3 className="text-sm text-gray-500 mb-1">Daily Average</h3>
          <p className="text-3xl font-bold text-gray-900">
            {formatDurationHuman(Math.round(data.total_seconds / 7))}
          </p>
        </div>
        <div className="bg-white rounded-xl border p-6">
          <h3 className="text-sm text-gray-500 mb-1">Projects Worked</h3>
          <p className="text-3xl font-bold text-gray-900">{data.by_project.length}</p>
        </div>
      </div>

      {/* Daily Breakdown Chart */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Daily Breakdown</h3>
        <div className="flex items-end gap-4 h-48">
          {weekDays.map((day, index) => {
            const dateStr = toDateString(day);
            const seconds = dailyMap[dateStr] || 0;
            const hours = secondsToHours(seconds);
            const maxHours = 12;
            const height = Math.min(100, (hours / maxHours) * 100);
            const isToday = toDateString(new Date()) === dateStr;

            return (
              <div key={dateStr} className="flex-1 flex flex-col items-center gap-2">
                <div className="w-full h-40 flex items-end">
                  <div
                    className={`w-full rounded-t-lg transition-all ${
                      isToday ? 'bg-blue-500' : 'bg-gray-300 hover:bg-gray-400'
                    }`}
                    style={{ height: `${Math.max(4, height)}%` }}
                    title={`${hours.toFixed(1)}h`}
                  />
                </div>
                <span className={`text-sm ${isToday ? 'font-bold text-blue-600' : 'text-gray-500'}`}>
                  {format(day, 'EEE')}
                </span>
                <span className="text-xs text-gray-400">
                  {hours > 0 ? `${hours.toFixed(1)}h` : '-'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Time by Project */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Time by Project</h3>
        {data.by_project.length > 0 ? (
          <div className="space-y-4">
            {data.by_project.map(project => {
              const hours = secondsToHours(project.total_seconds);
              const percentage = (project.total_seconds / data.total_seconds) * 100;

              return (
                <div key={project.id || 'none'} className="flex items-center gap-4">
                  <div
                    className="w-4 h-4 rounded-full flex-shrink-0"
                    style={{ backgroundColor: project.color || '#6B7280' }}
                  />
                  <div className="flex-1">
                    <div className="flex justify-between mb-1">
                      <span className="font-medium text-gray-900">
                        {project.name || 'No Project'}
                      </span>
                      <span className="text-gray-500">
                        {formatDurationHuman(project.total_seconds)} ({percentage.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="h-2 rounded-full"
                        style={{
                          width: `${percentage}%`,
                          backgroundColor: project.color || '#6B7280'
                        }}
                      />
                    </div>
                    {project.budget_hours > 0 && (
                      <p className="text-xs text-gray-500 mt-1">
                        Budget: {hours.toFixed(1)}h / {project.budget_hours}h
                        ({((hours / project.budget_hours) * 100).toFixed(0)}%)
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-gray-500 text-center py-4">No time tracked this week.</p>
        )}
      </div>
    </div>
  );
}

function ProjectReportView({ projects, selectedProject, onSelectProject, report, isLoading }) {
  return (
    <div className="space-y-6">
      {/* Project Selector */}
      <div className="bg-white rounded-lg border p-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Select Project
        </label>
        <select
          value={selectedProject || ''}
          onChange={e => onSelectProject(e.target.value || null)}
          className="w-full md:w-64 px-3 py-2 border border-gray-300 rounded-lg bg-white"
        >
          <option value="">Choose a project...</option>
          {projects.map(p => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>

      {!selectedProject && (
        <div className="bg-white rounded-xl border p-12 text-center">
          <ChartIcon className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">Select a project to view its report.</p>
        </div>
      )}

      {selectedProject && isLoading && (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        </div>
      )}

      {selectedProject && !isLoading && report && (
        <div className="space-y-6">
          {/* Project Header */}
          <div className="bg-white rounded-xl border overflow-hidden">
            <div className="h-2" style={{ backgroundColor: report.project.color }} />
            <div className="p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-2">{report.project.name}</h2>
              {report.project.description && (
                <p className="text-gray-500 mb-4">{report.project.description}</p>
              )}

              {/* Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Total Time</p>
                  <p className="text-xl font-bold text-gray-900">
                    {formatDurationHuman(report.total_seconds)}
                  </p>
                </div>
                {report.budget_hours > 0 && (
                  <>
                    <div>
                      <p className="text-sm text-gray-500">Budget</p>
                      <p className="text-xl font-bold text-gray-900">
                        {formatHours(report.budget_hours)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Remaining</p>
                      <p className={`text-xl font-bold ${report.remaining_hours <= 0 ? 'text-red-600' : 'text-green-600'}`}>
                        {formatHours(report.remaining_hours)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Used</p>
                      <p className={`text-xl font-bold ${report.percent_used > 100 ? 'text-red-600' : 'text-gray-900'}`}>
                        {report.percent_used.toFixed(1)}%
                      </p>
                    </div>
                  </>
                )}
              </div>

              {/* Budget Progress */}
              {report.budget_hours > 0 && (
                <div className="mt-4">
                  <BudgetProgress
                    used={secondsToHours(report.total_seconds)}
                    budget={report.budget_hours}
                    color={report.project.color}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Tasks Breakdown */}
          <div className="bg-white rounded-xl border p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Tasks</h3>
            {report.by_task.length > 0 ? (
              <div className="space-y-4">
                {report.by_task.map(task => {
                  const hours = secondsToHours(task.total_seconds || 0);
                  const hasEstimate = task.estimate_hours > 0;
                  const estimatePercent = hasEstimate ? (hours / task.estimate_hours) * 100 : null;

                  return (
                    <div key={task.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className={`font-medium ${task.is_completed ? 'line-through text-gray-400' : 'text-gray-900'}`}>
                            {task.name}
                          </span>
                          {task.is_completed && (
                            <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full">
                              Completed
                            </span>
                          )}
                        </div>
                        <span className="font-medium text-gray-900">
                          {formatDurationHuman(task.total_seconds || 0)}
                        </span>
                      </div>

                      {hasEstimate && (
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                          <span>Estimate: {formatHours(task.estimate_hours)}</span>
                          <span>•</span>
                          <span className={estimatePercent > 100 ? 'text-red-500' : ''}>
                            {estimatePercent.toFixed(0)}% of estimate
                          </span>
                        </div>
                      )}

                      {task.budget_hours > 0 && (
                        <div className="mt-2">
                          <div className="w-full bg-gray-200 rounded-full h-1.5">
                            <div
                              className={`h-1.5 rounded-full ${hours > task.budget_hours ? 'bg-red-500' : 'bg-blue-500'}`}
                              style={{ width: `${Math.min(100, (hours / task.budget_hours) * 100)}%` }}
                            />
                          </div>
                          <p className="text-xs text-gray-400 mt-1">
                            Budget: {formatHours(task.budget_hours)}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No tasks for this project.</p>
            )}
          </div>

          {/* Recent Entries */}
          <div className="bg-white rounded-xl border p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Recent Entries</h3>
            {report.recent_entries.length > 0 ? (
              <div className="space-y-2">
                {report.recent_entries.map(entry => (
                  <div key={entry.id} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div>
                      <p className="font-medium text-gray-900">
                        {entry.description || entry.task_name || 'Untitled'}
                      </p>
                      <p className="text-sm text-gray-500">
                        {format(new Date(entry.start_time), 'MMM d, h:mm a')}
                      </p>
                    </div>
                    <span className="font-medium text-gray-700">
                      {formatDurationHuman(entry.duration_seconds)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No time entries yet.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Icons
function ChevronLeftIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
    </svg>
  );
}

function ChevronRightIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
    </svg>
  );
}

function ChartIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  );
}
