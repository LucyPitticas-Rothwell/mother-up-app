
import React, { useState, useEffect } from "react";
import { Exercise, User, WorkoutSession } from "@/entities/all";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Play, Clock, Shield, Heart, Dumbbell } from "lucide-react"; // Barbell and FlagCheckered removed
import { format, differenceInWeeks } from "date-fns";

const categoryIcons = {
  postnatal_recovery: Shield,
  pelvic_floor: Heart,
  c_section_recovery: Shield,
  strength: Dumbbell,
  cardio: Heart,
  flexibility: Dumbbell // Replaced Barbell with Dumbbell
};

const difficultyColors = {
  beginner: "bg-green-100 text-green-800",
  intermediate: "bg-yellow-100 text-yellow-800",
  advanced: "bg-red-100 text-red-800"
};

export default function Workouts() {
  const [exercises, setExercises] = useState([]);
  const [user, setUser] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [weeksPostpartum, setWeeksPostpartum] = useState(0);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const userData = await User.me();
      setUser(userData);

      if (userData.baby_birth_date) {
        const weeks = differenceInWeeks(new Date(), new Date(userData.baby_birth_date));
        setWeeksPostpartum(Math.max(0, weeks));
      }

      const allExercises = await Exercise.list();
      setExercises(allExercises);
    } catch (error) {
      console.error("Error loading data:", error);
    }
  };

  const getRecommendedExercises = () => {
    return exercises.filter((exercise) => {
      const weeksOk = exercise.suitable_from_weeks <= weeksPostpartum;
      const categoryOk = selectedCategory === "all" || exercise.category === selectedCategory;
      return weeksOk && categoryOk;
    });
  };

  const startWorkout = async (exercise) => {
    try {
      await WorkoutSession.create({
        exercise_id: exercise.id,
        duration_minutes: exercise.duration_minutes,
        calories_burned: Math.round(exercise.duration_minutes * 3.5), // Rough estimate
        workout_date: format(new Date(), 'yyyy-MM-dd')
      });

      alert(`Workout logged: ${exercise.name}. You crushed it!`);
    } catch (error) {
      console.error("Error logging workout:", error);
    }
  };

  const categories = [
  { value: "all", label: "All", icon: Dumbbell },
  { value: "postnatal_recovery", label: "Recovery", icon: Shield },
  { value: "pelvic_floor", label: "Pelvic Floor", icon: Heart },
  { value: "strength", label: "Strength", icon: Dumbbell },
  { value: "cardio", label: "Cardio", icon: Heart }];


  return (
    <div className="p-6">
      <div className="max-w-screen-sm mx-auto space-y-6">
        <header>
          <h1 className="text-3xl font-bold text-gray-900">Move</h1>
          <p className="text-gray-600">
            {weeksPostpartum > 0 ?
            `${weeksPostpartum} weeks postpartum. Let's get it.` :
            "Safe, effective exercises for your journey."
            }
          </p>
        </header>

        <div className="flex gap-2 overflow-x-auto pb-2 -mx-6 px-6">
          {categories.map((category) => {
            const Icon = category.icon;
            return (
              <button
                key={category.value}
                onClick={() => setSelectedCategory(category.value)} className="bg-gray-200 text-gray-700 px-4 py-2 text-sm font-bold uppercase flex items-center gap-2 rounded-full whitespace-nowrap transition-all duration-200 tracking-wider hover:bg-gray-300">






                <Icon className="w-4 h-4" />
                <span>{category.label}</span>
              </button>);

          })}
        </div>

        <div className="space-y-4">
          {getRecommendedExercises().length === 0 ?
          <Card className="border-0 shadow-lg">
              <CardContent className="p-8 text-center">
                <Shield className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-800 mb-2">No exercises available yet</h3>
                <p className="text-gray-600">
                  {weeksPostpartum < 2 ?
                "Rest and recover - exercises will be available from 2 weeks postpartum" :
                "Check back soon for more workouts in this category"
                }
                </p>
              </CardContent>
            </Card> :

          getRecommendedExercises().map((exercise) => {
            const CategoryIcon = categoryIcons[exercise.category] || Dumbbell; // Fallback changed from Barbell to Dumbbell
            return (
              <Card key={exercise.id} className="border-gray-200 shadow-sm overflow-hidden">
                  <div className="p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <Badge className={`${difficultyColors[exercise.difficulty_level]} mb-2`}>
                          {exercise.difficulty_level}
                        </Badge>
                        <CardTitle className="text-xl font-bold">{exercise.name}</CardTitle>
                      </div>
                      <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                        <CategoryIcon className="w-6 h-6 text-gray-700" />
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 mt-2">
                      {exercise.instructions}
                    </p>
                  </div>
                  <div className="bg-gray-100 px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm font-bold text-gray-700">
                      <Clock className="w-4 h-4" />
                      <span>{exercise.duration_minutes} MIN</span>
                    </div>
                    <Button
                    onClick={() => startWorkout(exercise)} className="bg-zinc-600 text-primary-foreground px-4 py-2 text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:bg-primary/90 h-10">


                      <Play className="w-4 h-4 mr-2" />
                      Start
                    </Button>
                  </div>
                </Card>);

          })
          }
        </div>
      </div>
    </div>);

}