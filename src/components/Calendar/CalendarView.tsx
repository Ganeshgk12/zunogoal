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
    <div className="space-y-4 sm:space-y-6">
      {/* Top Row: Today's Goals + Habit Tracker (half-half on lg) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <div className="max-h-[420px] overflow-y-auto rounded-2xl">
          <DailyGoalsWidget />
        </div>
        <div className="max-h-[420px] overflow-y-auto rounded-2xl">
          <HabitTracker />
        </div>
      </div>

      {/* Middle: Clock/Timer centered */}
      {showClockWidget && (
        <div className="flex justify-center">
          <div className="w-full max-w-md">
            <ClockWidget onClose={() => setShowClockWidget(false)} showSettings />
          </div>
        </div>
      )}

      {/* Calendar full width */}
      <div className="ios-card p-4 sm:p-6 animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl sm:text-2xl font-bold text-foreground">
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
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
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
                  'calendar-day min-h-[70px] sm:min-h-[90px] lg:min-h-[110px]',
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

      {/* Task Popup */}
      {popupDate && (
        <TaskPopup date={popupDate} onClose={closePopup} />
      )}
    </div>
  );
}
