import React from "react";
import { Clock, Zap } from "lucide-react";
import { format } from "date-fns";

export default function ExerciseLogItem({ session, exercise }) {
  return (
    <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
      <div className="flex justify-between items-start">
        <p className="font-bold text-gray-800 flex-1 pr-4">{exercise?.name || 'Workout'}</p>
        <p className="text-sm text-gray-500">{format(new Date(session.created_date), 'HH:mm')}</p>
      </div>
      <div className="flex items-center gap-4 mt-2">
        <div className="flex items-center gap-1 text-sm font-bold">
          <Zap className="w-4 h-4 text-green-500" />
          <span>{session.calories_burned} cal burned</span>
        </div>
        <div className="flex items-center gap-1 text-xs text-gray-600">
          <Clock className="w-3 h-3 text-blue-500" />
          <span>{session.duration_minutes} min</span>
        </div>
      </div>
    </div>
  );
}