
import React, { useState, useRef, useEffect } from "react";
import { FoodEntry, User, Exercise, WorkoutSession } from "@/entities/all";
import { InvokeLLM, UploadFile } from "@/integrations/Core";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Camera, Loader2, Flame, Beef, Wheat, Droplets, Plus, Search, ChevronDown, ChevronUp, Activity, Clock, Play } from "lucide-react";
import { format } from "date-fns";
import { ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import Logo from "../components/Logo";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import StreakCalendar from "../components/StreakCalendar";
import ExerciseLogItem from "../components/ExerciseLogItem";
import FoodSearchModal from "../components/FoodSearchModal";
import ExerciseQuickLog from "../components/ExerciseQuickLog";

const MacroCard = ({ name, value, goal, color, icon }) => {
  const Icon = icon;
  const remaining = Math.max(0, goal - value);
  const progress = goal > 0 ? value / goal * 100 : 0;

  return (
    <div className="bg-gray-100/50 p-3 rounded-xl text-center">
      <div className="flex justify-center mb-2">
        <div className="relative w-14 h-14 flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={[{ value: progress }, { value: 100 - progress }]}
                dataKey="value"
                cx="50%"
                cy="50%"
                innerRadius="70%"
                outerRadius="100%"
                startAngle={90}
                endAngle={-270}
                paddingAngle={0}
                cornerRadius={10}>
                <Cell fill={color} className="stroke-none" />
                <Cell fill="transparent" className="stroke-none" />
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex items-center justify-center">
            <Icon className="w-4 h-4" style={{ color: color }} />
          </div>
        </div>
      </div>
      <p className="text-lg font-bold text-gray-800">{Math.round(remaining)}g</p>
      <p className="text-xs text-gray-500">{name} left</p>
    </div>);
};

const FoodLogItem = ({ entry }) =>
<div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
    <div className="flex justify-between items-start">
      <p className="font-bold text-gray-800 flex-1 pr-4">{entry.food_description}</p>
      <p className="text-sm text-gray-500">{format(new Date(entry.created_date), 'HH:mm')}</p>
    </div>
    <div className="flex items-center gap-4 mt-2">
      <div className="flex items-center gap-1 text-sm font-bold">
        <Flame className="w-4 h-4 text-orange-500" />
        <span>{entry.calories} cal</span>
      </div>
      <div className="flex items-center gap-1 text-xs text-gray-600">
        <Beef className="w-3 h-3 text-red-500" />
        <span>{entry.protein || 0}g</span>
      </div>
      <div className="flex items-center gap-1 text-xs text-gray-600">
        <Wheat className="w-3 h-3 text-yellow-600" />
        <span>{entry.carbs || 0}g</span>
      </div>
      <div className="flex items-center gap-1 text-xs text-gray-600">
        <Droplets className="w-3 h-3 text-blue-500" />
        <span>{entry.fat || 0}g</span>
      </div>
    </div>
    {entry.photo_url &&
  <img src={entry.photo_url} alt={entry.food_description} className="mt-3 rounded-lg w-full h-auto max-h-48 object-cover" />
  }
  </div>;

const OptionButton = ({ icon: Icon, title, onPress }) =>
<Button
  onClick={onPress} className="bg-zinc-200 text-gray-900 px-2 py-2 text-sm font-medium whitespace-nowrap ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 h-24 hover:bg-gray-50 border border-gray-200 flex flex-col items-center justify-center gap-2 rounded-2xl shadow-sm">

    <Icon className="w-8 h-8 text-gray-700" />
    <span className="text-sm font-medium text-center leading-tight">{title}</span>
  </Button>;

export default function FoodLogging() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [todayEntries, setTodayEntries] = useState([]);
  const [todayWorkouts, setTodayWorkouts] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [showAddOptions, setShowAddOptions] = useState(false);
  const [user, setUser] = useState(null);
  const [showCalorieBreakdown, setShowCalorieBreakdown] = useState(false);
  const [showTodayLog, setShowTodayLog] = useState(false);
  const [nextWorkout, setNextWorkout] = useState(null);
  const [showFoodSearch, setShowFoodSearch] = useState(false);
  const [showExerciseLog, setShowExerciseLog] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [loadingError, setLoadingError] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const loadAllData = async () => {
      try {
        setLoadingError(null);
        console.log("Starting data load...");
        
        // Step 1: Load user data first with better error handling
        let currentUser;
        try {
          currentUser = await User.me();
          console.log("User loaded:", currentUser);
          setUser(currentUser);
        } catch (userError) {
          console.error("Failed to load user:", userError);
          setLoadingError("Failed to load user data. Please try logging in again.");
          setDataLoaded(true);
          return;
        }

        if (!currentUser) {
          setLoadingError("No user data found. Please log in.");
          setDataLoaded(true);
          return;
        }

        // Step 2: Load today's data with individual error handling
        const today = format(new Date(), 'yyyy-MM-dd');
        console.log("Loading data for date:", today);
        
        let entries = [];
        let workouts = [];
        let allExercises = [];

        try {
          entries = await FoodEntry.filter({ logged_date: today, created_by: currentUser.email }, '-created_date');
          console.log("Food entries loaded:", entries.length);
        } catch (entriesError) {
          console.error("Failed to load food entries:", entriesError);
          // Continue with empty entries rather than failing completely
        }

        try {
          workouts = await WorkoutSession.filter({ workout_date: today, created_by: currentUser.email }, '-created_date');
          console.log("Workouts loaded:", workouts.length);
        } catch (workoutsError) {
          console.error("Failed to load workouts:", workoutsError);
          // Continue with empty workouts rather than failing completely
        }

        try {
          allExercises = await Exercise.list();
          console.log("Exercises loaded:", allExercises.length);
        } catch (exercisesError) {
          console.error("Failed to load exercises:", exercisesError);
          // Continue with empty exercises rather than failing completely
        }
        
        setTodayEntries(entries);
        setTodayWorkouts(workouts);
        setExercises(allExercises);

        // Step 3: Calculate next workout with safety checks
        if (currentUser.onboarding_completed && allExercises.length > 0) {
          try {
            const completedExerciseIds = workouts.map((w) => w.exercise_id);
            let suitableExercises = allExercises;
            
            // Ensure health_goals is a string before checking it
            const goals = typeof currentUser.health_goals === 'string' ? currentUser.health_goals.toLowerCase() : '';

            if (currentUser.delivery_type === 'c_section') {
              suitableExercises = allExercises.filter((ex) => ex.category === 'c_section_recovery' || ex.category === 'postnatal_recovery');
            } else if (goals.includes('pelvic') || goals.includes('core')) {
              suitableExercises = allExercises.filter((ex) => ex.category === 'pelvic_floor' || ex.category === 'postnatal_recovery');
            }

            const availableExercises = suitableExercises.filter((ex) => !completedExerciseIds.includes(ex.id));
            
            if (availableExercises.length > 0) {
              setNextWorkout(availableExercises[0]);
              console.log("Next workout set:", availableExercises[0].name);
            } else if (suitableExercises.length > 0) {
              setNextWorkout(suitableExercises[0]);
              console.log("Fallback workout set:", suitableExercises[0].name);
            }
          } catch (workoutError) {
            console.error("Error calculating next workout:", workoutError);
            // Continue without setting next workout
          }
        }

        // Step 4: Mark as loaded
        setDataLoaded(true);
        console.log("All data loading complete");
        
      } catch (error) {
        console.error("Error loading page data:", error);
        setLoadingError(`Failed to load data: ${error.message}`);
        setDataLoaded(true); // Still set to true to show error state
      }
    };

    loadAllData();
  }, []);

  const loadTodayEntries = async () => {
    try {
      if(user){
        const today = format(new Date(), 'yyyy-MM-dd');
        const entries = await FoodEntry.filter({ logged_date: today, created_by: user.email }, '-created_date');
        setTodayEntries(entries);
      }
    } catch (error) {
      console.error("Error reloading food entries:", error);
    }
  };

  const reloadDataAfterWorkout = async () => {
    try {
      if(user) {
        const today = format(new Date(), 'yyyy-MM-dd');
        const workouts = await WorkoutSession.filter({ workout_date: today, created_by: user.email }, '-created_date');
        setTodayWorkouts(workouts);
        
        // Recalculate next workout
        const completedExerciseIds = workouts.map((w) => w.exercise_id);
        let suitableExercises = exercises;

        // Ensure health_goals is a string before checking it
        const goals = typeof user.health_goals === 'string' ? user.health_goals.toLowerCase() : '';
        
        if (user.delivery_type === 'c_section') {
          suitableExercises = exercises.filter((ex) => ex.category === 'c_section_recovery' || ex.category === 'postnatal_recovery');
        } else if (goals.includes('pelvic') || goals.includes('core')) {
          suitableExercises = exercises.filter((ex) => ex.category === 'pelvic_floor' || ex.category === 'postnatal_recovery');
        }

        const availableExercises = suitableExercises.filter((ex) => !completedExerciseIds.includes(ex.id));

        if (availableExercises.length > 0) {
          setNextWorkout(availableExercises[0]);
        } else if (suitableExercises.length > 0) {
          setNextWorkout(suitableExercises[0]);
        } else {
          setNextWorkout(null);
        }
      }
    } catch (error) {
      console.error("Error reloading data after workout:", error);
    }
  };

  const processAndSaveEntry = async (data, photo_url = null) => {
    setIsProcessing(true);
    try {
      const fullData = {
        food_description: data.food_description || 'Unknown food',
        calories: data.calories || 0,
        protein: data.protein || 0,
        carbs: data.carbs || 0,
        fat: data.fat || 0
      };
      await FoodEntry.create({
        meal_type: "meal",
        ...fullData,
        photo_url,
        logged_date: format(new Date(), 'yyyy-MM-dd')
      });
      setShowAddOptions(false);
      setShowFoodSearch(false);
      await loadTodayEntries();
    } catch (error) {
      console.error("Error saving food entry:", error);
      alert("Sorry, we couldn't save your food entry. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleScanFood = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    try {
      const { file_url } = await UploadFile({ file });
      const analysis = await InvokeLLM({
        prompt: `Analyze this food image and provide detailed nutritional information.`,
        file_urls: [file_url],
        response_json_schema: { type: "object", properties: { food_description: { type: "string" }, calories: { type: "number" }, protein: { type: "number" }, carbs: { type: "number" }, fat: { type: "number" } } }
      });
      await processAndSaveEntry(analysis, file_url);
    } catch (error) {
      console.error("Error processing food image:", error);
      alert("Sorry, we couldn't analyze your food photo. Please try again.");
    }
  };

  const handleLogExercise = () => {
    setShowAddOptions(false);
    setShowExerciseLog(true);
  };

  const handleFoodDatabase = () => {
    setShowAddOptions(false);
    setShowFoodSearch(true);
  };

  const handleExerciseComplete = () => {
    reloadDataAfterWorkout();
  };

  const calculateBreastfeedingCalories = (user) => {
    if (!user?.is_breastfeeding) return 0;

    const percentage = user.breastfeeding_percentage || 0;
    if (percentage >= 67) return 600;
    if (percentage >= 34) return 500;
    if (percentage >= 1) return 400;
    return 0;
  };

  // Show loading screen until all data is loaded
  if (!dataLoaded) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 animate-spin text-primary-magenta mb-4" />
        <p className="text-gray-600">Loading your data...</p>
      </div>
    );
  }

  // Show error state if loading failed
  if (loadingError) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center bg-gray-50 p-6">
        <div className="text-center">
          <p className="text-red-600 mb-4">{loadingError}</p>
          <div className="space-y-2">
            <Button onClick={() => window.location.reload()}>Try Again</Button>
            <Button variant="outline" onClick={() => User.login()}>Re-login</Button>
          </div>
        </div>
      </div>
    );
  }

  const totalCalories = todayEntries.reduce((total, entry) => total + (entry.calories || 0), 0);
  const totalProtein = todayEntries.reduce((total, entry) => total + (entry.protein || 0), 0);
  const totalCarbs = todayEntries.reduce((total, entry) => total + (entry.carbs || 0), 0);
  const totalFat = todayEntries.reduce((total, entry) => total + (entry.fat || 0), 0);
  const totalCaloriesBurned = todayWorkouts.reduce((total, workout) => total + (workout.calories_burned || 0), 0);

  const calorieGoal = user?.daily_calorie_target || 2000;
  const adjustedCalorieGoal = calorieGoal + totalCaloriesBurned;
  const proteinGoal = Math.round(adjustedCalorieGoal * 0.25 / 4);
  const carbGoal = Math.round(adjustedCalorieGoal * 0.45 / 4);
  const fatGoal = Math.round(adjustedCalorieGoal * 0.30 / 9);

  const remainingCalories = adjustedCalorieGoal - totalCalories;
  const breastfeedingCalories = calculateBreastfeedingCalories(user);
  const baseAllowance = calorieGoal - breastfeedingCalories;
  const calorieProgress = totalCalories / adjustedCalorieGoal * 100;

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-screen-sm mx-auto space-y-6 pb-24">
        <header className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">Home</h1>
          <Logo className="text-2xl" />
        </header>

        <StreakCalendar />

        <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            Nutrition
          </h2>
          
          <Card
            className="border-gray-200 shadow-sm bg-gray-50 cursor-pointer hover:shadow-md transition-shadow mb-6"
            onClick={() => setShowCalorieBreakdown(true)}>
            <CardContent className="p-4 text-center">
              <p className="text-gray-500 uppercase font-bold tracking-wider text-sm">Calories Left</p>
              <p className="text-4xl font-bold text-gray-900">{remainingCalories}</p>
              <div className="w-3/4 mx-auto mt-2">
                <Progress value={calorieProgress} className="h-2" />
              </div>
            </CardContent>
          </Card>

          <Dialog open={showCalorieBreakdown} onOpenChange={setShowCalorieBreakdown}>
            <DialogContent className="max-w-sm">
              <DialogHeader>
                <DialogTitle className="text-center">Today's Calorie Goal</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="text-center">
                  <p className="text-3xl font-bold text-gray-900">{adjustedCalorieGoal} calories</p>
                </div>
                <div className="space-y-3">
                  <div className="flex justify-between items-center py-2 border-b border-gray-100">
                    <span className="text-gray-600">Daily allowance</span>
                    <span className="font-semibold">{baseAllowance}</span>
                  </div>
                  {breastfeedingCalories > 0 &&
                  <div className="flex justify-between items-center py-2 border-b border-gray-100">
                      <span className="text-gray-600">Breastfeeding</span>
                      <span className="font-semibold">+{breastfeedingCalories}</span>
                    </div>
                  }
                  <div className="flex justify-between items-center py-2 border-b border-gray-100 text-gray-400">
                    <span className="text-gray-500">Steps (unavailable)</span>
                    <span className="text-sm">Web app limitation</span>
                  </div>
                  {todayWorkouts.map((workout, index) => {
                    const exercise = exercises.find((ex) => ex.id === workout.exercise_id);
                    return (
                      <div key={index} className="flex justify-between items-center py-2 border-b border-gray-100">
                        <span className="text-gray-600">{exercise?.name || 'Workout'}</span>
                        <span className="font-semibold">+{workout.calories_burned}</span>
                      </div>);

                  })}
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <div className="grid grid-cols-3 gap-4 mb-6">
            <MacroCard name="Protein" value={totalProtein} goal={proteinGoal} color="#ef4444" icon={Beef} />
            <MacroCard name="Carbs" value={totalCarbs} goal={carbGoal} color="#f59e0b" icon={Wheat} />
            <MacroCard name="Fat" value={totalFat} goal={fatGoal} color="#3b82f6" icon={Droplets} />
          </div>

          {isProcessing &&
          <div className="flex justify-center items-center gap-2 text-gray-600 mb-4">
              <Loader2 className="animate-spin w-5 h-5" />
              <span>Analyzing your food...</span>
            </div>
          }

          {(todayEntries.length > 0 || todayWorkouts.length > 0) &&
          <div>
              <button
              onClick={() => setShowTodayLog(!showTodayLog)}
              className="flex items-center justify-between w-full mb-3 text-left">

                <h3 className="text-lg font-bold text-gray-800">Today's Log</h3>
                {showTodayLog ? <ChevronUp className="w-5 h-5 text-gray-600" /> : <ChevronDown className="w-5 h-5 text-gray-600" />}
              </button>
              {showTodayLog &&
            <div className="space-y-3">
                  {todayWorkouts.map((workout) => {
                const exercise = exercises.find((ex) => ex.id === workout.exercise_id);
                return <ExerciseLogItem key={workout.id} session={workout} exercise={exercise} />;
              })}
                  {todayEntries.map((entry) =>
              <FoodLogItem key={entry.id} entry={entry} />
              )}
                </div>
            }
            </div>
          }
        </div>

        {nextWorkout &&
        <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Exercise
            </h2>
            
            <div>
              <h3 className="text-lg font-bold text-gray-800 mb-3">Your Next Workout</h3>
              <Card className="border-gray-200 shadow-sm overflow-hidden">
                <div className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <Badge className="bg-green-100 text-green-800 mb-2">
                        {nextWorkout.difficulty_level}
                      </Badge>
                      <CardTitle className="text-xl font-bold">{nextWorkout.name}</CardTitle>
                    </div>
                    <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                      <Activity className="w-6 h-6 text-gray-700" />
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 mt-2">
                    {nextWorkout.instructions}
                  </p>
                </div>
                <div className="bg-gray-100 px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-bold text-gray-700">
                    <Clock className="w-4 h-4" />
                    <span>{nextWorkout.duration_minutes} MIN</span>
                  </div>
                  <Button
                  onClick={() => setShowExerciseLog(true)}
                  className="bg-primary-magenta">

                    <Play className="w-4 h-4 mr-2" />
                    Start
                  </Button>
                </div>
              </Card>
            </div>
          </div>
        }
      </div>

      <FoodSearchModal
        open={showFoodSearch}
        onClose={() => setShowFoodSearch(false)}
        onSubmit={processAndSaveEntry} />

      <ExerciseQuickLog
        open={showExerciseLog}
        onClose={() => setShowExerciseLog(false)}
        onComplete={handleExerciseComplete} />

      <div className="fixed bottom-16 right-0 left-0 max-w-screen-sm mx-auto flex flex-col items-center z-10 px-6">
        {showAddOptions &&
        <div className="w-full mb-4 p-4 bg-white rounded-2xl shadow-xl border border-gray-200">
            <input ref={fileInputRef} type="file" accept="image/*" capture="environment" onChange={handleScanFood} className="hidden" />

            <div className="flex flex-col gap-3">
              <OptionButton icon={Camera} title="Scan food" onPress={() => fileInputRef.current?.click()} />
              <OptionButton icon={Search} title="Search food" onPress={handleFoodDatabase} />
              <OptionButton icon={Activity} title="Log exercise" onPress={handleLogExercise} />
            </div>
          </div>
        }

        <Button onClick={() => setShowAddOptions(!showAddOptions)} className="rounded-full w-16 h-16 bg-gray-900 text-white shadow-2xl hover:bg-gray-800 scale-110">
          <Plus className={`w-8 h-8 transition-transform duration-300 ${showAddOptions ? 'rotate-45' : ''}`} />
        </Button>
      </div>
    </div>);
}
