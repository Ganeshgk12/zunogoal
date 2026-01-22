import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, isSameDay, addMonths, subMonths, startOfWeek, endOfWeek } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TaskPopup } from './TaskPopup';
import { DailyGoalsWidget } from '../DailyGoalsWidget';
import { HabitTracker } from '../HabitTracker';
import { ClockWidget } from '../ClockWidget';

export function CalendarView() {
  const { selectedDate, setSelectedDate, getTasksForDate, user } = useApp();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [popupDate, setPopupDate] = useState<Date | null>(null);
  const [showClockWidget, setShowClockWidget] = useState(user?.clockWidget?.enabled ?? true);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
  
  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });
  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const handleDayClick = (day: Date) => {
    setSelectedDate(day);
    setPopupDate(day);
  };

  const closePopup = () => {
    setPopupDate(null);
  };

  return (
    <div className="space-y-4">
      {/* Clock Widget and Habit Tracker Row */}
      <div className="flex flex-col lg:flex-row gap-4">
        {showClockWidget && (
          <div className="flex-shrink-0 lg:w-80">
            <ClockWidget onClose={() => setShowClockWidget(false)} showSettings />
          </div>
        )}
        <div className="flex-1 lg:max-w-sm">
          <HabitTracker />
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Calendar */}
        <div className="flex-1 ios-card p-4 sm:p-6 animate-fade-in">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-foreground">
              {format(currentMonth, 'MMMM yyyy')}
            </h2>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                className="p-2 rounded-xl hover:bg-accent transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => setCurrentMonth(new Date())}
                className="px-3 py-1.5 text-sm font-medium rounded-xl hover:bg-accent transition-colors"
              >
                Today
              </button>
              <button
                onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                className="p-2 rounded-xl hover:bg-accent transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Week days header */}
          <div className="grid grid-cols-7 mb-2">
            {weekDays.map((day) => (
              <div key={day} className="text-center text-xs font-medium text-muted-foreground py-2">
                {day}
              </div>
            ))}
          </div>

          {/* Calendar grid */}
          <div className="grid grid-cols-7 gap-1">
            {days.map((day, index) => {
              const dateStr = format(day, 'yyyy-MM-dd');
              const tasks = getTasksForDate(dateStr);
              const isCurrentMonth = isSameMonth(day, currentMonth);
              const isSelected = isSameDay(day, selectedDate);
              const dayIsToday = isToday(day);

              return (
                <button
                  key={index}
                  onClick={() => handleDayClick(day)}
                  className={cn(
                    'calendar-day',
                    !isCurrentMonth && 'opacity-40',
                    isSelected && 'selected',
                    dayIsToday && 'today'
                  )}
                >
                  <span className={cn(
                    'text-sm font-medium mb-1',
                    dayIsToday && 'text-primary'
                  )}>
                    {format(day, 'd')}
                  </span>
                  
                  {/* Task content display */}
                  <div className="flex flex-col gap-0.5 w-full overflow-hidden">
                    {tasks.slice(0, 2).map((task) => (
                      <div
                        key={task.id}
                        className={cn(
                          'text-[9px] sm:text-[10px] px-1 py-0.5 rounded truncate text-primary-foreground font-medium',
                          task.completed && 'opacity-50 line-through'
                        )}
                        style={{ backgroundColor: task.color }}
                        title={task.title}
                      >
                        {task.title}
                      </div>
                    ))}
                    {tasks.length > 2 && (
                      <span className="text-[9px] text-muted-foreground font-medium">
                        +{tasks.length - 2} more
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sidebar widgets */}
        <div className="lg:w-80 space-y-4">
          <DailyGoalsWidget />
        </div>

        {/* Task Popup */}
        {popupDate && (
          <TaskPopup date={popupDate} onClose={closePopup} />
        )}
      </div>
    </div>
  );
}