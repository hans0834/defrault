export default function ProgressBar({ value, max, color = '#3B82F6', showLabel = true, size = 'md' }) {
  const percentage = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  const isOverBudget = percentage > 100;

  const heights = {
    sm: 'h-1.5',
    md: 'h-2.5',
    lg: 'h-4',
  };

  return (
    <div className="w-full">
      <div className={`w-full bg-gray-200 rounded-full overflow-hidden ${heights[size]}`}>
        <div
          className={`${heights[size]} rounded-full transition-all duration-300 ${
            isOverBudget ? 'bg-red-500' : ''
          }`}
          style={{
            width: `${Math.min(100, percentage)}%`,
            backgroundColor: isOverBudget ? undefined : color,
          }}
        />
      </div>
      {showLabel && (
        <div className="flex justify-between mt-1 text-xs text-gray-500">
          <span>{Math.round(percentage)}%</span>
          {isOverBudget && (
            <span className="text-red-500 font-medium">Over budget!</span>
          )}
        </div>
      )}
    </div>
  );
}

export function BudgetProgress({ used, budget, color, label }) {
  const percentage = budget > 0 ? (used / budget) * 100 : 0;
  const remaining = Math.max(0, budget - used);
  const isOverBudget = used > budget;

  return (
    <div className="space-y-2">
      {label && (
        <div className="flex justify-between items-center text-sm">
          <span className="font-medium text-gray-700">{label}</span>
          <span className={isOverBudget ? 'text-red-600 font-medium' : 'text-gray-500'}>
            {used.toFixed(1)}h / {budget.toFixed(1)}h
          </span>
        </div>
      )}
      <ProgressBar value={used} max={budget} color={color} showLabel={false} />
      <div className="flex justify-between text-xs">
        <span className={isOverBudget ? 'text-red-500' : 'text-gray-500'}>
          {isOverBudget ? `${(used - budget).toFixed(1)}h over` : `${remaining.toFixed(1)}h remaining`}
        </span>
        <span className="text-gray-400">{Math.round(percentage)}% used</span>
      </div>
    </div>
  );
}
