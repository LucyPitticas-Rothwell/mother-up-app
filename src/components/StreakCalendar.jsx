import React, { useState, useEffect } from "react";
import { FoodEntry, User } from "@/entities/all";
import { ChevronLeft, ChevronRight, Flame } from "lucide-react";
import { format, startOfWeek, endOfWeek, eachDayOfInterval, addWeeks, subWeeks, isSameDay } from "date-fns";

export default function StreakCalendar() {
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [loggedDays, setLoggedDays] = useState([]);
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    loadLoggedDays();
  }, []);

  const loadLoggedDays = async () => {
    try {
      const user = await User.me();
      const entries = await FoodEntry.filter({ created_by: user.email });
      
      const daysWithEntries = [...new Set(entries.map(entry => entry.logged_date))];
      setLoggedDays(daysWithEntries.map(date => new Date(date)));
      
      let streakCount = 0;
      const today = new Date();
      for (let i = 0; i >= -30; i--) {
        const checkDate = new Date(today);
        checkDate.setDate(today.getDate() + i);
        const hasEntries = daysWithEntries.some(dateStr => 
          isSameDay(new Date(dateStr), checkDate)
        );
        if (i === 0 || i === -1) {
          if (hasEntries) streakCount++;
          else if (i === 0) break;
        } else if (hasEntries) {
          streakCount++;
        } else {
          break;
        }
      }
      setStreak(streakCount);
    } catch (error) {
      console.error("Error loading logged days:", error);
    }
  };

  const weekDays = eachDayOfInterval({
    start: startOfWeek(currentWeek, { weekStartsOn: 1 }),
    end: endOfWeek(currentWeek, { weekStartsOn: 1 })
  });

  const hasLoggedFood = (day) => {
    return loggedDays.some(loggedDay => isSameDay(loggedDay, day));
  };

  const isToday = (day) => {
    return isSameDay(day, new Date());
  };

  return (
    <div className="bg-white rounded-2xl p-4 mb-6 shadow-sm border border-gray-200">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Flame className="w-5 h-5 text-orange-500" />
          <span className="text-lg font-bold text-gray-900">{streak}</span>
          <span className="text-sm text-gray-600">day streak</span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setCurrentWeek(subWeeks(currentWeek, 1))}
            className="p-1 hover:bg-gray-100 rounded-full"
          >
            <ChevronLeft className="w-4 h-4 text-gray-600" />
          </button>
          <span className="text-sm font-medium text-gray-700">
            {format(weekDays[0], 'MMM d')} - {format(weekDays[6], 'MMM d')}
          </span>
          <button
            onClick={() => setCurrentWeek(addWeeks(currentWeek, 1))}
            className="p-1 hover:bg-gray-100 rounded-full"
          >
            <ChevronRight className="w-4 h-4 text-gray-600" />
          </button>
        </div>
      </div>
      
      <div className="grid grid-cols-7 gap-1">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((dayName, index) => (
          <div key={index} className="text-center">
            <div className="text-xs text-gray-500 mb-2 font-medium">{dayName}</div>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium mx-auto ${
              hasLoggedFood(weekDays[index])
                ? 'bg-green-500 text-white'
                : isToday(weekDays[index])
                ? 'bg-gray-200 text-gray-700 border-2 border-gray-400'
                : 'bg-gray-100 text-gray-500'
            }`}>
              {format(weekDays[index], 'd')}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}