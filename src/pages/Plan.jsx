
import React, { useState, useEffect, useCallback } from "react";
import { User, DailyLog } from "@/entities/all";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine } from
"recharts";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { format, parseISO, differenceInWeeks } from "date-fns";

const PlanPhase = ({ phase, isCurrent, isCompleted, onClick, isExpanded, details }) =>
<div className="space-y-2">
    <div className="flex items-start gap-4 cursor-pointer hover:bg-gray-50/50 p-3 rounded-lg transition-all" onClick={onClick}>
      <div className="flex flex-col items-center mt-1">
        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all shadow-sm ${
      isCompleted ? 'bg-primary-teal border-primary-teal shadow-primary-teal/20' :
      isCurrent ? 'bg-primary-magenta border-primary-magenta shadow-primary-magenta/20' : 'border-gray-300 bg-white'}`
      }>
          {isCompleted && <Check className="w-3.5 h-3.5 text-white" />}
          {isCurrent && !isCompleted && <div className="w-2 h-2 bg-white rounded-full" />}
        </div>
        <div className={`w-0.5 flex-1 my-2 ${isCompleted || isCurrent ? 'bg-primary-teal' : 'bg-gray-300'}`}></div>
      </div>
      <div className={`pb-6 flex-1 ${isCurrent ? 'font-bold' : ''}`}>
        <div className="flex items-center justify-between">
          <div>
            <p className={`text-xs uppercase tracking-widest font-bold mb-1 ${isCompleted ? 'text-gray-400' : isCurrent ? 'text-primary-magenta' : 'text-gray-500'}`}>{phase.range}</p>
            <p className={`text-lg font-semibold ${isCompleted ? 'text-gray-500 line-through' : isCurrent ? 'text-gray-900' : 'text-gray-800'}`}>{phase.title}</p>
          </div>
          <div className={`p-2 rounded-full transition-all ${isExpanded ? 'bg-gray-100' : 'hover:bg-gray-50'}`}>
            {isExpanded ? <ChevronUp className="w-4 h-4 text-gray-600" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
          </div>
        </div>
      </div>
    </div>
    {isExpanded &&
  <div className="ml-10 pb-4">
        <div className="bg-gradient-to-r from-gray-50 to-gray-100/50 p-4 rounded-xl border border-gray-100">
          <p className="text-sm text-gray-700 leading-relaxed">{details}</p>
        </div>
      </div>
  }
  </div>;

export default function Plan() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [plan, setPlan] = useState([]);
  const [weeksPostpartum, setWeeksPostpartum] = useState(0);
  const [error, setError] = useState(null);
  const [expandedPhase, setExpandedPhase] = useState(null);
  const [weightHistory, setWeightHistory] = useState([]);
  const [newWeight, setNewWeight] = useState("");
  const [weightOptions, setWeightOptions] = useState([]);

  const calculateBreastfeedingCalories = (user) => {
    if (!user?.is_breastfeeding) return 0;

    const percentage = user.breastfeeding_percentage || 0;
    if (percentage >= 67) return 600;
    if (percentage >= 34) return 500;
    if (percentage >= 1) return 400;
    return 0;
  };

  const generatePlan = (goalsString, weeks, deliveryType, birthDate) => {
    let planTimeline = [];
    const goals = typeof goalsString === 'string' ? goalsString.toLowerCase() : '';
    const recoveryGoal = goals.includes('recovery') || goals.includes('core') || goals.includes('pelvic') || deliveryType === 'c_section';
    const weightLossGoal = goals.includes('weight') || goals.includes('kg') || goals.includes('lose');

    // Calculate dates from today instead of birth date
    const today = new Date();

    const getWeekRange = (startWeek, endWeek) => {
      const startDate = new Date(today);
      startDate.setDate(today.getDate() + (startWeek - 1) * 7);
      const endDate = new Date(today);
      endDate.setDate(today.getDate() + endWeek * 7 - 1);

      return {
        range: `${format(startDate, 'MMM d')} to ${format(endDate, 'MMM d')}`,
        startDate: startDate, // Added startDate to the returned object
        endDate: endDate
      };
    };

    if (recoveryGoal) {
      const weeks16 = getWeekRange(1, 6);
      const weeks712 = getWeekRange(7, 12);

      planTimeline.push({
        range: `Weeks 1-6 (${weeks16.range})`,
        title: "Core Recovery",
        startWeek: 1,
        endWeek: 6,
        startDate: weeks16.startDate, // Storing startDate
        endDate: weeks16.endDate,
        details: "Focus on gentle breathing exercises, basic pelvic floor strengthening, and light walking. Start with 5-10 minutes daily when you feel able."
      });
      planTimeline.push({
        range: `Weeks 7-12 (${weeks712.range})`,
        title: "Full Rehabilitation",
        startWeek: 7,
        endWeek: 12,
        startDate: weeks712.startDate, // Storing startDate
        endDate: weeks712.endDate,
        details: "Begin core stability exercises and increase walking duration. Add gentle postnatal yoga and targeted pelvic floor strengthening routines."
      });
    }

    if (weightLossGoal || goals.includes('strength') || goals.includes('fitness')) {
      const weeks1324 = getWeekRange(13, 24);
      const weeks25plus = getWeekRange(25, 30);

      planTimeline.push({
        range: `Weeks 13-24 (${weeks1324.range})`,
        title: "Strength & Fitness",
        startWeek: 13,
        endWeek: 24,
        startDate: weeks1324.startDate, // Storing startDate
        endDate: weeks1324.endDate,
        details: "Introduce resistance training, longer cardio sessions, and structured workout routines. Focus on building back functional strength and endurance."
      });
      planTimeline.push({
        range: `Weeks 25+ (${weeks25plus.range}+)`,
        title: "Maintain & Progress",
        startWeek: 25,
        endWeek: 99,
        startDate: weeks25plus.startDate, // Storing startDate
        endDate: weeks25plus.endDate,
        details: "Continue with advanced exercises, set new fitness goals, and maintain consistent workout routine. You're back to full activity levels."
      });
    }

    if (planTimeline.length === 0) {
      const weeks16 = getWeekRange(1, 6);
      const weeks7plus = getWeekRange(7, 10);

      planTimeline.push({
        range: `Weeks 1-6 (${weeks16.range})`,
        title: "Gentle Movement",
        startWeek: 1,
        endWeek: 6,
        startDate: weeks16.startDate, // Storing startDate
        endDate: weeks16.endDate,
        details: "Start with gentle walks and basic stretching. Listen to your body and rest when needed."
      });
      planTimeline.push({
        range: `Weeks 7+ (${weeks7plus.range}+)`,
        title: "Build Fitness",
        startWeek: 7,
        endWeek: 99,
        startDate: weeks7plus.startDate, // Storing startDate
        endDate: weeks7plus.endDate,
        details: "Gradually increase activity levels with walking, light exercises, and movement that feels good for your body."
      });
    }

    return planTimeline;
  };

  const loadPlanData = useCallback(async () => {
    try {
      setError(null);
      setLoading(true);
      const userData = await User.me();
      setUser(userData);

      if (!userData.onboarding_completed) {
        setLoading(false);
        return;
      }

      if (userData.current_weight) {
        const start = Math.floor(userData.current_weight - 20);
        const end = Math.floor(userData.current_weight + 20);
        const options = [];
        for (let i = start; i <= end; i += 0.5) {
          options.push(i.toFixed(1));
        }
        setWeightOptions(options);
      }

      const weeks = userData.baby_birth_date ? Math.max(0, differenceInWeeks(new Date(), new Date(userData.baby_birth_date))) : 0;
      setWeeksPostpartum(weeks);

      const generatedPlan = generatePlan(userData.health_goals || "", weeks, userData.delivery_type, userData.baby_birth_date);
      setPlan(generatedPlan);

      const logs = await DailyLog.filter({ created_by: userData.email }, 'log_date');

      // If no weight logs exist, create initial entry with user's current weight
      let history = logs.filter((log) => log.weight).map((log) => ({
        ...log,
        date: format(parseISO(log.log_date), 'MMM d')
      }));

      if (history.length === 0 && userData.current_weight) {
        // Add user's starting weight from today
        const today = format(new Date(), 'yyyy-MM-dd');
        history = [{
          weight: userData.current_weight,
          date: format(new Date(), 'MMM d'),
          log_date: today
        }];
      }

      setWeightHistory(history);

    } catch (error) {
      console.error("Error loading plan data:", error);
      if (error.response && error.response.status === 429) {
        setError("Too many requests. Please wait a moment and try again.");
      } else {
        setError("Unable to load your plan right now. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlanData();
  }, [loadPlanData]);

  const handleLogWeight = async () => {
    if (!newWeight || isNaN(parseFloat(newWeight))) {
      alert("Please enter a valid weight.");
      return;
    }

    const today = format(new Date(), 'yyyy-MM-dd');

    try {
      // Check if a log for today already exists
      const existingLogs = await DailyLog.filter({ log_date: today, created_by: user.email });

      if (existingLogs.length > 0) {
        // Update existing log
        await DailyLog.update(existingLogs[0].id, { weight: parseFloat(newWeight) });
      } else {
        // Create new log
        await DailyLog.create({ log_date: today, weight: parseFloat(newWeight) });
      }
      setNewWeight("");
      await loadPlanData(); // Reload all data to update graph
    } catch (error) {
      console.error("Failed to log weight:", error);
      alert("Could not save your weight. Please try again.");
    }
  };

  if (loading) {
    return <div className="flex justify-center items-center min-h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-magenta"></div></div>;
  }

  if (error) {
    return (
      <div className="flex justify-center items-center min-h-screen p-6">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <p className="text-red-600 mb-4">{error}</p>
            <Button onClick={() => window.location.reload()}>Try Again</Button>
          </CardContent>
        </Card>
      </div>);

  }

  if (!user?.onboarding_completed) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-gray-50">
        <Card className="w-full max-w-md border-0 shadow-xl bg-white">
          <CardHeader className="text-center">
            <h1 className="text-3xl mx-auto mb-4 font-black tracking-tighter text-gray-900"><span className="text-primary-magenta">M</span>OTHER<span className="text-primary-teal">.</span>UP</h1>
            <CardTitle className="text-2xl font-bold text-gray-900">Welcome to Mother Up</CardTitle>
            <p className="text-gray-600 mt-2">Let's build your personalized plan.</p>
          </CardHeader>
          <CardContent>
            <Link to={createPageUrl("Onboarding")}>
              <Button className="bg-gray-600 text-white px-4 py-6 text-lg font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:bg-primary/90 h-10 w-full hover:opacity-90 rounded-xl shadow-lg">
                Get Started
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>);

  }

  const formatGoalText = () => {
    if (!user?.health_goals) {
      return "Your primary goal is to improve your general fitness.";
    }

    const primaryGoal = user.health_goals;
    let personalizedText = `Your goal is to ${primaryGoal}`;

    // Add weight context if available
    if (user.current_weight && user.goal_weight) {
      if (primaryGoal.includes('weight') || primaryGoal.includes('kg')) {
        personalizedText = `Your goal is to reach ${user.goal_weight}kg from your starting weight of ${user.current_weight}kg`;
      } else {
        personalizedText += `. Starting from ${user.current_weight}kg, you're aiming to reach ${user.goal_weight}kg`;
      }
    }

    // Add delivery context
    if (user.delivery_type && primaryGoal.includes('recover')) {
      personalizedText += ` following your ${user.delivery_type === 'c_section' ? 'c-section' : 'vaginal'} delivery`;
    }

    return personalizedText + ".";
  };

  // Calculate breastfeeding calories using the ranges
  const breastfeedingCalories = calculateBreastfeedingCalories(user);
  const dailyCalorieTarget = user?.daily_calorie_target || 2000;

  return (
    <div className="p-6">
      <div className="max-w-screen-sm mx-auto space-y-6">
        <header className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Your Plan</h1>
            <p className="text-gray-600">{user.full_name?.split(' ')[0]}</p>
          </div>
        </header>

        <Card className="bg-white border-gray-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-bold">Your Goals</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-gray-700 text-center">{formatGoalText()}</p>

            <div style={{ width: '100%', height: 250 }}>
              <ResponsiveContainer>
                <LineChart
                  data={weightHistory}
                  margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" fontSize={12} />
                  <YAxis domain={['dataMin - 2', 'dataMax + 2']} fontSize={12} />
                  <Tooltip />
                  {user.goal_weight && <ReferenceLine y={user.goal_weight} label={{ value: `Goal: ${user.goal_weight}kg`, position: "right", fill: "green", fontSize: 12 }} stroke="green" strokeDasharray="3 3" />}
                  <Line type="monotone" dataKey="weight" stroke="#eb2f96" strokeWidth={2} name="Your Weight" />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2 pt-4 border-t">
              <Label htmlFor="weight-select" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">Next weigh-in: Sept 10th</Label>
              <div className="flex gap-2 items-center">
                <Select onValueChange={setNewWeight} value={newWeight}>
                  <SelectTrigger id="weight-select">
                    <SelectValue placeholder="Select weight (kg)" />
                  </SelectTrigger>
                  <SelectContent>
                    {weightOptions.map((option) =>
                    <SelectItem key={option} value={option}>{option} kg</SelectItem>
                    )}
                  </SelectContent>
                </Select>
                <Button onClick={handleLogWeight} className="bg-zinc-600 text-primary-foreground px-4 py-2 text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:bg-primary/90 h-10">Log</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-gray-200 shadow-sm overflow-hidden">
          <CardHeader className="bg-gradient-to-br from-primary-magenta/10 via-primary-teal/10 to-gray-50 border-b border-gray-100">
            <CardTitle className="tracking-tight text-xl font-bold text-gray-900 flex items-center gap-3">
              <div className="w-3 h-3 bg-gradient-to-r from-primary-magenta to-primary-teal rounded-full animate-pulse"></div>
              How You'll Get There
              <div className="w-2 h-2 bg-primary-teal rounded-full opacity-60"></div>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6 p-6">
            <div className="text-center bg-gradient-to-br from-primary-magenta/5 to-primary-teal/5 p-4 rounded-2xl border border-gray-100 shadow-sm">
              <div className="mb-2">🎯</div>
              <p className="text-gray-800 font-medium">
                Aim for <span className="font-bold text-primary-magenta text-lg">{dailyCalorieTarget}</span> calories per day
                {breastfeedingCalories > 0 &&
                <span className="text-sm text-gray-600 block mt-1">
                    (includes {breastfeedingCalories} calories for breastfeeding)
                  </span>
                }
              </p>
            </div>
            <div className="relative">
              <div className="absolute left-[12px] top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary-magenta via-primary-teal to-gray-200"></div>
              {plan.map((phase, index) => {
                const today = new Date();
                // Corrected logic for milestone highlighting
                const isCurrentPhase = today >= phase.startDate && today <= phase.endDate;
                const isCompletedPhase = today > phase.endDate;

                return (
                  <PlanPhase
                    key={index}
                    phase={phase}
                    isCurrent={isCurrentPhase}
                    isCompleted={isCompletedPhase}
                    onClick={() => setExpandedPhase(expandedPhase === index ? null : index)}
                    isExpanded={expandedPhase === index}
                    details={phase.details} />);


              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>);

}
