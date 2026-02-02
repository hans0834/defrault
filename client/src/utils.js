import { format, formatDistance, startOfWeek, endOfWeek, eachDayOfInterval, parseISO as dateFnsParseISO, isToday, isYesterday } from 'date-fns';

// Re-export parseISO from date-fns
export const parseISO = dateFnsParseISO;

// Format seconds to HH:MM:SS
export function formatDuration(seconds) {
  if (!seconds || seconds < 0) return '0:00:00';
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// Format seconds to human-readable (e.g., "2h 30m")
export function formatDurationHuman(seconds) {
  if (!seconds || seconds < 0) return '0m';
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

// Format hours to human-readable
export function formatHours(hours) {
  if (!hours || hours < 0) return '0h';
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

// Convert seconds to hours
export function secondsToHours(seconds) {
  return seconds / 3600;
}

// Convert hours to seconds
export function hoursToSeconds(hours) {
  return hours * 3600;
}

// Format date for display
export function formatDate(dateStr) {
  const date = typeof dateStr === 'string' ? dateFnsParseISO(dateStr) : dateStr;
  if (isToday(date)) return 'Today';
  if (isYesterday(date)) return 'Yesterday';
  return format(date, 'EEE, MMM d');
}

// Format time for display
export function formatTime(dateStr) {
  const date = typeof dateStr === 'string' ? dateFnsParseISO(dateStr) : dateStr;
  return format(date, 'h:mm a');
}

// Format datetime for display
export function formatDateTime(dateStr) {
  const date = typeof dateStr === 'string' ? dateFnsParseISO(dateStr) : dateStr;
  return format(date, 'MMM d, h:mm a');
}

// Get start of current week
export function getWeekStart(date = new Date()) {
  return startOfWeek(date, { weekStartsOn: 1 }); // Monday
}

// Get end of current week
export function getWeekEnd(date = new Date()) {
  return endOfWeek(date, { weekStartsOn: 1 });
}

// Get all days of the week
export function getWeekDays(date = new Date()) {
  return eachDayOfInterval({
    start: getWeekStart(date),
    end: getWeekEnd(date)
  });
}

// Format date as ISO string (YYYY-MM-DD)
export function toDateString(date) {
  return format(date, 'yyyy-MM-dd');
}

// Parse time string to date
export function parseTimeString(timeStr, baseDate = new Date()) {
  const [hours, minutes] = timeStr.split(':').map(Number);
  const date = new Date(baseDate);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

// Calculate percentage with bounds
export function percentage(value, total, max = 100) {
  if (!total) return 0;
  return Math.min(max, (value / total) * 100);
}

// Color utilities
export function getContrastColor(hexColor) {
  if (!hexColor) return '#000000';
  const hex = hexColor.replace('#', '');
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5 ? '#000000' : '#ffffff';
}

// Preset colors for projects/tags
export const PRESET_COLORS = [
  '#EF4444', // red
  '#F97316', // orange
  '#F59E0B', // amber
  '#EAB308', // yellow
  '#84CC16', // lime
  '#22C55E', // green
  '#10B981', // emerald
  '#14B8A6', // teal
  '#06B6D4', // cyan
  '#0EA5E9', // sky
  '#3B82F6', // blue
  '#6366F1', // indigo
  '#8B5CF6', // violet
  '#A855F7', // purple
  '#D946EF', // fuchsia
  '#EC4899', // pink
  '#F43F5E', // rose
  '#6B7280', // gray
];

// Group entries by date
export function groupEntriesByDate(entries) {
  const groups = {};
  entries.forEach(entry => {
    const date = toDateString(dateFnsParseISO(entry.start_time));
    if (!groups[date]) groups[date] = [];
    groups[date].push(entry);
  });
  return groups;
}

// Debounce function
export function debounce(fn, delay) {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}
