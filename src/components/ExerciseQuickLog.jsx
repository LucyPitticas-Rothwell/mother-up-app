
import React, { useState, useEffect } from "react";
import { Exercise, WorkoutSession } from "@/entities/all";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Clock, Loader2, Plus, X } from "lucide-react"; // X added here
import { format } from "date-fns";

export default function ExerciseQuickLog({ open, onClose, onComplete }) {
  const [exercises, setExercises] = useState([]);
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [duration, setDuration] = useState("");
  const [isLogging, setIsLogging] = useState(false);

  useEffect(() => {
    if (open) {
      loadExercises();
    }
  }, [open]);

  const loadExercises = async () => {
    try {
      const allExercises = await Exercise.list();
      setExercises(allExercises);
    } catch (error) {
      console.error("Error loading exercises:", error);
    }
  };

  const handleSelectExercise = (exercise) => {
    setSelectedExercise(exercise);
    setDuration(exercise.duration_minutes.toString());
  };

  const handleLogExercise = async () => {
    if (!selectedExercise || !duration) return;
    
    setIsLogging(true);
    try {
      await WorkoutSession.create({
        exercise_id: selectedExercise.id,
        duration_minutes: parseInt(duration),
        calories_burned: Math.round(parseInt(duration) * 3.5),
        workout_date: format(new Date(), 'yyyy-MM-dd')
      });
      
      onComplete();
      onClose();
      setSelectedExercise(null);
      setDuration("");
    } catch (error) {
      console.error("Error logging workout:", error);
    } finally {
      setIsLogging(false);
    }
  };

  const resetSelection = () => {
    setSelectedExercise(null);
    setDuration("");
  };

  const difficultyColors = {
    beginner: "bg-green-100 text-green-800",
    intermediate: "bg-yellow-100 text-yellow-800",
    advanced: "bg-red-100 text-red-800"
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Quick Exercise Log</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {!selectedExercise ? (
            <>
              <p className="text-sm text-gray-600">Select an exercise you just completed:</p>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {exercises.map((exercise) => (
                  <Card 
                    key={exercise.id} 
                    className="cursor-pointer hover:shadow-md transition-shadow" 
                    onClick={() => handleSelectExercise(exercise)}
                  >
                    <CardContent className="p-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <Badge className={`${difficultyColors[exercise.difficulty_level]} mb-1`}>
                            {exercise.difficulty_level}
                          </Badge>
                          <p className="font-medium text-gray-900">{exercise.name}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <Clock className="w-3 h-3 text-gray-500" />
                            <span className="text-xs text-gray-600">{exercise.duration_minutes} min</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium">{selectedExercise.name}</h3>
                <Button variant="ghost" size="icon" onClick={resetSelection}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
              
              <div className="bg-gray-50 p-3 rounded-lg">
                <Badge className={difficultyColors[selectedExercise.difficulty_level]}>
                  {selectedExercise.difficulty_level}
                </Badge>
                <p className="text-sm text-gray-600 mt-2">{selectedExercise.instructions}</p>
              </div>

              <div className="space-y-3">
                <div>
                  <Label htmlFor="duration">Duration (minutes)</Label>
                  <Input
                    id="duration"
                    type="number"
                    placeholder="How long did you exercise?"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="mt-1"
                  />
                </div>

                <Button 
                  onClick={handleLogExercise} 
                  disabled={!duration || isLogging}
                  className="w-full bg-gray-900 hover:bg-gray-800"
                >
                  {isLogging ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                  Log Exercise
                </Button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
