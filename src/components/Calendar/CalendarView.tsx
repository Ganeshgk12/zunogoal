import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, isSameDay, addMonths, subMonths, startOfWeek, endOfWeek } from 'date-fns';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TaskPopup } from './TaskPopup';
import { DailyGoalsWidget } from '../DailyGoalsWidget';

export function CalendarView() {
  const { selectedDate, setSelectedDate, getTasksForDate } = useApp();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [popupDate, setPopupDate] = useState<Date | null>(null);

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
    <div className="flex flex-col lg:flex-row gap-6 h-full">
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
                
                {/* Task indicators */}
                <div className="flex flex-wrap gap-0.5 justify-center w-full">
                  {tasks.slice(0, 3).map((task) => (
                    <div
                      key={task.id}
                      className={cn(
                        'w-1.5 h-1.5 rounded-full',
                        task.completed && 'opacity-50'
                      )}
                      style={{ backgroundColor: task.color }}
                    />
                  ))}
                  {tasks.length > 3 && (
                    <span className="text-[10px] text-muted-foreground">
                      +{tasks.length - 3}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Daily Goals Widget */}
      <div className="lg:w-80">
        <DailyGoalsWidget />
      </div>

      {/* Task Popup */}
      {popupDate && (
        <TaskPopup date={popupDate} onClose={closePopup} />
      )}
    </div>
  );
}
