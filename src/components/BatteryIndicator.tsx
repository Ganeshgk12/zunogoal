import React from 'react';
import { Battery, BatteryCharging, BatteryFull, BatteryLow, BatteryMedium, BatteryWarning } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

export function BatteryIndicator() {
  const { tasks, user } = useApp();
  
  const today = format(new Date(), 'yyyy-MM-dd');
  const todaysTasks = tasks.filter(t => t.date === today && t.userId === user?.id);
  const completedTasks = todaysTasks.filter(t => t.completed);
  
  const totalTasks = todaysTasks.length;
  const completedCount = completedTasks.length;
  
  // Calculate percentage
  let percentage = 0;
  if (totalTasks > 0) {
    percentage = Math.round((completedCount / totalTasks) * 100);
  }
  
  // Determine battery color based on completion
  const getBatteryColor = () => {
    if (totalTasks === 0) return 'text-muted-foreground';
    if (percentage === 0) return 'text-ios-red';
    if (percentage < 50) return 'text-ios-orange';
    if (percentage < 100) return 'text-ios-yellow';
    return 'text-ios-green';
  };
  
  const getPercentageColor = () => {
    if (totalTasks === 0) return 'text-muted-foreground';
    if (percentage === 0) return 'text-ios-red';
    if (percentage < 50) return 'text-ios-orange';
    if (percentage < 100) return 'text-ios-yellow';
    return 'text-ios-green';
  };

  const getBatteryIcon = () => {
    const iconClass = cn('w-5 h-5', getBatteryColor());
    
    if (totalTasks === 0) {
      return <Battery className={iconClass} />;
    }
    
    if (percentage === 100) {
      return <BatteryFull className={iconClass} />;
    }
    
    if (percentage >= 50) {
      return <BatteryMedium className={iconClass} />;
    }
    
    if (percentage > 0) {
      return <BatteryLow className={iconClass} />;
    }
    
    return <BatteryWarning className={iconClass} />;
  };

  return (
    <div className="flex items-center gap-1.5" title={`${completedCount}/${totalTasks} tasks completed today`}>
      {percentage > 0 && percentage < 100 && (
        <BatteryCharging className={cn('w-3 h-3', getBatteryColor())} />
      )}
      {getBatteryIcon()}
      <span className={cn('text-xs font-medium tabular-nums', getPercentageColor())}>
        {totalTasks > 0 ? `${percentage}%` : '--'}
      </span>
    </div>
  );
}
