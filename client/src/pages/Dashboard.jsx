import { useState, useEffect } from 'react';
import { getDailyReport, getWeeklyReport, getProjects } from '../api';
import { formatDurationHuman, formatDate, formatTime, toDateString, percentage, secondsToHours } from '../utils';
import { BudgetProgress } from '../components/ProgressBar';

export default function Dashboard({ timer, refreshKey }) {
  const [dailyReport, setDailyReport] = useState(null);
  const [weeklyReport, setWeeklyReport] = useState(null);
  const [projects, setProjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [refreshKey]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const today = toDateString(new Date());
      const [daily, weekly, projectsData] = await Promise.all([
        getDailyReport(today),
        getWeeklyReport(),
        getProjects(),
      ]);
      setDailyReport(daily);
      setWeeklyReport(weekly);
      setProjects(projectsData);
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const todayHours = secondsToHours(dailyReport?.total_seconds || 0);
  const weekHours = secondsToHours(weeklyReport?.total_seconds || 0);
  const dailyGoal = dailyReport?.goal?.target_hours || 8;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Today's Progress */}
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h3 className="text-sm font-medium text-gray-500 mb-2">Today</h3>
          <div className="flex items-end gap-2 mb-4">
            <span className="text-3xl font-bold text-gray-900">
              {formatDurationHuman(dailyReport?.total_seconds || 0)}
            </span>
            <span className="text-gray-400 mb-1">/ {dailyGoal}h goal</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-500 h-2 rounded-full transition-all"
              style={{ width: `${Math.min(100, percentage(todayHours, dailyGoal))}%` }}
            />
          </div>
          <p className="text-sm text-gray-500 mt-2">
            {todayHours >= dailyGoal
              ? 'Goal reached!'
              : `${(dailyGoal - todayHours).toFixed(1)}h remaining`}
          </p>
        </div>

        {/* This Week */}
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h3 className="text-sm font-medium text-gray-500 mb-2">This Week</h3>
          <div className="flex items-end gap-2 mb-4">
            <span className="text-3xl font-bold text-gray-900">
              {formatDurationHuman(weeklyReport?.total_seconds || 0)}
            </span>
            <span className="text-gray-400 mb-1">/ 40h</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-green-500 h-2 rounded-full transition-all"
              style={{ width: `${Math.min(100, percentage(weekHours, 40))}%` }}
            />
          </div>
          <p className="text-sm text-gray-500 mt-2">
            {weekHours >= 40 ? 'Full week!' : `${(40 - weekHours).toFixed(1)}h remaining`}
          </p>
        </div>

        {/* Active Projects */}
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h3 className="text-sm font-medium text-gray-500 mb-2">Active Projects</h3>
          <div className="text-3xl font-bold text-gray-900 mb-4">
            {projects.filter(p => !p.is_archived).length}
          </div>
          <p className="text-sm text-gray-500">
            {projects.filter(p => p.budget_hours > 0).length} with budgets set
          </p>
        </div>
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Entries */}
        <div className="bg-white rounded-xl shadow-sm border">
          <div className="p-4 border-b">
            <h2 className="font-semibold text-gray-900">Today's Activity</h2>
          </div>
          <div className="divide-y max-h-96 overflow-auto">
            {dailyReport?.entries?.length > 0 ? (
              dailyReport.entries.map(entry => (
                <div key={entry.id} className="p-4 flex items-center gap-4">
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
                  <div className="text-right flex-shrink-0">
                    <p className="font-medium text-gray-900">
                      {formatDurationHuman(entry.duration_seconds)}
                    </p>
                    <p className="text-sm text-gray-500">
                      {formatTime(entry.start_time)}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-gray-500">
                <p>No time entries yet today.</p>
                <p className="text-sm mt-1">Press <kbd className="kbd">s</kbd> to start tracking!</p>
              </div>
            )}
          </div>
        </div>

        {/* Project Budgets */}
        <div className="bg-white rounded-xl shadow-sm border">
          <div className="p-4 border-b">
            <h2 className="font-semibold text-gray-900">Project Budgets</h2>
          </div>
          <div className="p-4 space-y-6 max-h-96 overflow-auto">
            {projects.filter(p => p.budget_hours > 0).length > 0 ? (
              projects
                .filter(p => p.budget_hours > 0)
                .map(project => (
                  <BudgetProgress
                    key={project.id}
                    label={project.name}
                    used={secondsToHours(project.total_seconds || 0)}
                    budget={project.budget_hours}
                    color={project.color}
                  />
                ))
            ) : (
              <div className="text-center text-gray-500 py-4">
                <p>No project budgets set.</p>
                <p className="text-sm mt-1">Add budgets in Projects to track progress.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Weekly Chart */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <h2 className="font-semibold text-gray-900 mb-4">Weekly Overview</h2>
        <div className="flex items-end gap-2 h-40">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, index) => {
            const dayData = weeklyReport?.daily_totals?.find(d => {
              const dayOfWeek = new Date(d.date).getDay();
              // Convert Sunday (0) to 6, Monday (1) to 0, etc.
              const adjustedDay = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
              return adjustedDay === index;
            });
            const hours = secondsToHours(dayData?.total_seconds || 0);
            const maxHours = 12;
            const height = Math.min(100, (hours / maxHours) * 100);
            const isToday = index === ((new Date().getDay() + 6) % 7);

            return (
              <div key={day} className="flex-1 flex flex-col items-center gap-2">
                <div className="w-full h-32 flex items-end">
                  <div
                    className={`w-full rounded-t transition-all ${
                      isToday ? 'bg-blue-500' : 'bg-gray-300'
                    }`}
                    style={{ height: `${Math.max(4, height)}%` }}
                  />
                </div>
                <span className={`text-xs ${isToday ? 'font-bold text-blue-600' : 'text-gray-500'}`}>
                  {day}
                </span>
                <span className="text-xs text-gray-400">
                  {hours > 0 ? `${hours.toFixed(1)}h` : '-'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
