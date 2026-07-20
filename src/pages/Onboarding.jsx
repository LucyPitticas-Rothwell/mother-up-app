import React, { useState, useEffect } from "react";
import { User } from "@/entities/all";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { ArrowRight, Loader2, Bot } from "lucide-react";
import Logo from "../components/Logo";
import { format } from 'date-fns'; // Import format from date-fns

const OnboardingChat = ({ isLoading, children }) =>
<div className="flex items-start gap-3">
    <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0">
      <Bot className="w-5 h-5 text-gray-600" />
    </div>
    <div className="bg-white p-4 rounded-xl border border-gray-200 text-gray-800">
      {isLoading ? <Loader2 className="animate-spin" /> : children}
    </div>
  </div>;


export default function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState('welcome'); // Start with welcome
  const [missingFields, setMissingFields] = useState([
  'baby_birth_date',
  'delivery_type',
  'is_breastfeeding',
  'health_goals',
  'current_weight',
  'goal_weight',
  'height',
  'activity_level']
  );
  const [currentMissingIndex, setCurrentMissingIndex] = useState(0);
  const [formData, setFormData] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [confirmationText, setConfirmationText] = useState("");

  useEffect(() => {
    const checkAuth = async () => {
      try {
        await User.me();
      } catch (error) {
        // If User.me() fails, the user is not authenticated.
        // Redirect to the platform's login flow to establish a valid session.
        User.login();
      }
    };
    checkAuth();
  }, []); // Run only once on component mount

  const handleNextMissingField = (field, value) => {
    // For health_goals, ensure value is an array of non-empty strings
    if (field === 'health_goals' && Array.isArray(value)) {
      if (value.length === 0 || value.some((item) => item.trim() === '')) {
        alert("Please provide an answer to continue building your plan!");
        return;
      }
    } else if (value === undefined || value === null || value === '' || Array.isArray(value) && (value.length === 0 || value[0] === '')) {
      alert("Please provide an answer to continue building your plan!");
      return;
    }

    const newFormData = { ...formData, [field]: value };
    setFormData(newFormData);

    let nextIndex = currentMissingIndex + 1;
    let currentFields = [...missingFields];

    if (field === 'is_breastfeeding') {
      currentFields = currentFields.filter((f) => f !== 'breastfeeding_percentage');
      if (value === true) {
        const index = currentFields.indexOf('is_breastfeeding');
        currentFields.splice(index + 1, 0, 'breastfeeding_percentage');
      }
      setMissingFields(currentFields);
    }

    if (nextIndex < currentFields.length) {
      setCurrentMissingIndex(nextIndex);
    } else {
      setStep('confirmation');
      generateConfirmation(newFormData);
    }
  };

  const calculateBreastfeedingCalories = (data) => {
    if (!data.is_breastfeeding) return 0;

    const percentage = data.breastfeeding_percentage || 0;
    if (percentage >= 67) return 600;
    if (percentage >= 34) return 500;
    if (percentage >= 1) return 400;
    return 0;
  };

  const calculateCalorieTarget = (finalData) => {
    const weight = parseFloat(finalData.current_weight);
    const height = parseFloat(finalData.height);
    const age = 30; // Assuming a standard age for calculation
    if (!weight || !height) return 2000;

    let bmr = 10 * weight + 6.25 * height - 5 * age - 161;
    const activityMultipliers = {
      sedentary: 1.2,
      lightly_active: 1.375,
      moderately_active: 1.55,
      very_active: 1.725
    };
    let dailyCalories = bmr * (activityMultipliers[finalData.activity_level] || 1.375);

    dailyCalories += calculateBreastfeedingCalories(finalData);

    return Math.round(dailyCalories);
  };

  const generateConfirmation = async (data) => {
    setIsLoading(true);
    try {
      const dailyCalorieTarget = calculateCalorieTarget(data);
      const breastfeedingCalories = calculateBreastfeedingCalories(data);

      // Generate plan timeline similar to Plan page format
      const today = new Date();
      const getWeekRange = (startWeek, endWeek) => {
        const startDate = new Date(today);
        startDate.setDate(today.getDate() + (startWeek - 1) * 7);
        const endDate = new Date(today);
        endDate.setDate(today.getDate() + endWeek * 7 - 1);
        return `${format(startDate, 'MMM d')} to ${format(endDate, 'MMM d')}`;
      };

      let planSteps = [];
      // Ensure health_goals is an array and check its first element
      const healthGoals = Array.isArray(data.health_goals) ? data.health_goals : [data.health_goals].filter(Boolean);

      const isRecovery = data.delivery_type === 'c_section' || healthGoals?.[0] && (healthGoals[0].includes('core') || healthGoals[0].includes('pelvic'));

      if (isRecovery) {
        planSteps.push(`• Weeks 1-6 (${getWeekRange(1, 6)}): Core Recovery - gentle breathing exercises and pelvic floor strengthening in Move section`);
        planSteps.push(`• Weeks 7-12 (${getWeekRange(7, 12)}): Full Rehabilitation - core stability exercises and walking routines`);
      }

      if (healthGoals?.[0]?.includes('weight') || healthGoals?.[0]?.includes('kg')) {
        planSteps.push(`• Weeks 13+ (${getWeekRange(13, 16)}+): Strength & Fitness - resistance training and structured workouts`);
      }

      if (planSteps.length === 0) {
        planSteps.push(`• Weeks 1-6 (${getWeekRange(1, 6)}): Gentle Movement - walking and basic exercises`);
        planSteps.push(`• Weeks 7+ (${getWeekRange(7, 10)}+): Build Fitness - increase activity with available workouts`);
      }

      setConfirmationText(`Perfect! I understand you want to ${healthGoals?.[0] || 'improve your fitness'}.

<strong>Your Plan:</strong>
${planSteps.join('\n')}

<strong>Nutrition:</strong> Target ${dailyCalorieTarget} calories daily${breastfeedingCalories > 0 ? ` (includes +${breastfeedingCalories} for breastfeeding)` : ''} using food logging in the app

Everything is built right into this app. Let's get started!`);
    } catch (error) {
      console.error("Error generating confirmation:", error);
      // Fallback confirmation in case of an error or if LLM integration was previously used here
      const breastfeedingCalories = calculateBreastfeedingCalories(data);
      const dailyCalorieTarget = calculateCalorieTarget(data);
      const healthGoals = Array.isArray(data.health_goals) ? data.health_goals : [data.health_goals].filter(Boolean);

      setConfirmationText(`Perfect! I understand you want to ${healthGoals?.[0] || 'improve your fitness'}.

<strong>Nutrition:</strong> Target ${dailyCalorieTarget} calories daily${breastfeedingCalories > 0 ? ` (including +${breastfeedingCalories} for breastfeeding)` : ''} using our food logging

<strong>Exercise:</strong> Start with ${data.delivery_type === 'c_section' ? 'c-section recovery' : 'postnatal'} workouts in the Move section

<strong>Progress:</strong> Track everything in your personalized Plan

Everything you need is built right into this app. Let's get started!`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleComplete = async (finalData) => {
    setIsLoading(true);
    try {
      const dailyCalorieTarget = calculateCalorieTarget(finalData);
      const cleanData = {
        baby_birth_date: finalData.baby_birth_date,
        delivery_type: finalData.delivery_type,
        is_breastfeeding: finalData.is_breastfeeding,
        current_weight: parseFloat(finalData.current_weight),
        height: parseFloat(finalData.height),
        health_goals: Array.isArray(finalData.health_goals) ? finalData.health_goals[0] : String(finalData.health_goals),
        daily_calorie_target: dailyCalorieTarget,
        onboarding_completed: true,
        activity_level: finalData.activity_level
      };
      
      if (finalData.goal_weight) {
        cleanData.goal_weight = parseFloat(finalData.goal_weight);
      }
      if (finalData.breastfeeding_percentage) {
        cleanData.breastfeeding_percentage = parseFloat(finalData.breastfeeding_percentage);
      }
      
      await User.updateMyUserData(cleanData);

      navigate(createPageUrl("FoodLogging"), { replace: true });
    } catch (error) {
      console.error("Error completing onboarding:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const renderMissingFieldInput = () => {
    const field = missingFields[currentMissingIndex];
    if (!field) return null;
    let value = formData[field] || '';

    switch (field) {
      case 'baby_birth_date':
        return (
          <OnboardingChat>
            <Label htmlFor="baby_birth_date" className="text-sm leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 font-bold">Okay! When was your baby born?</Label>
            <div className="flex gap-2 mt-2">
              <Input id="baby_birth_date" type="date" value={value} onChange={(e) => setFormData({ ...formData, baby_birth_date: e.target.value })} />
              <Button onClick={() => handleNextMissingField('baby_birth_date', formData.baby_birth_date)}><ArrowRight /></Button>
            </div>
          </OnboardingChat>);

      case 'delivery_type':
        return (
          <OnboardingChat>
            <Label className="font-bold">Got it. What was your delivery type?</Label>
            <div className="flex gap-2 mt-2">
              <Button variant="outline" onClick={() => handleNextMissingField('delivery_type', 'vaginal')}>Vaginal</Button>
              <Button variant="outline" onClick={() => handleNextMissingField('delivery_type', 'c_section')}>C-section</Button>
            </div>
          </OnboardingChat>);

      case 'is_breastfeeding':
        return (
          <OnboardingChat>
            <Label className="font-bold">Are you currently breastfeeding?</Label>
            <div className="flex gap-2 mt-2">
              <Button variant="outline" onClick={() => handleNextMissingField('is_breastfeeding', true)}>Yes</Button>
              <Button variant="outline" onClick={() => handleNextMissingField('is_breastfeeding', false)}>No</Button>
            </div>
          </OnboardingChat>);

      case 'breastfeeding_percentage':
        return (
          <OnboardingChat>
            <Label className="font-bold">Roughly what % of your baby's nutrition comes from breastfeeding?</Label>
            <div className="flex gap-2 mt-2">
              <Input type="number" value={value} onChange={(e) => setFormData({ ...formData, breastfeeding_percentage: e.target.value })} placeholder="e.g., 50" />
              <Button onClick={() => handleNextMissingField('breastfeeding_percentage', formData.breastfeeding_percentage)}><ArrowRight /></Button>
            </div>
          </OnboardingChat>);

      case 'health_goals':
        return (
          <OnboardingChat>
            <Label className="text-sm leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 font-bold">What's your primary goal? </Label>
            <form onSubmit={(e) => {e.preventDefault();handleNextMissingField('health_goals', formData.health_goals);}} className="flex gap-2 mt-2">
              <Input
                value={Array.isArray(value) ? value.join(', ') : value}
                onChange={(e) => setFormData({ ...formData, health_goals: [e.target.value] })}
                placeholder="e.g., lose weight, build strength"
                className="bg-background text-gray-800 px-3 py-2 text-base flex h-10 w-full rounded-md border border-input ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm" />

              <Button type="submit"><ArrowRight /></Button>
            </form>
          </OnboardingChat>);

      case 'current_weight':
        return (
          <OnboardingChat>
            <Label htmlFor="current_weight" className="font-bold">Great. What's your current weight in kg?</Label>
            <div className="flex gap-2 mt-2">
              <Input id="current_weight" type="number" value={value} onChange={(e) => setFormData({ ...formData, current_weight: e.target.value })} placeholder="e.g., 68" />
              <Button onClick={() => handleNextMissingField('current_weight', formData.current_weight)}><ArrowRight /></Button>
            </div>
          </OnboardingChat>);

      case 'goal_weight':
        return (
          <OnboardingChat>
            <Label htmlFor="goal_weight" className="font-bold">And what's your target weight in kg?</Label>
            <div className="flex gap-2 mt-2">
              <Input id="goal_weight" type="number" value={value} onChange={(e) => setFormData({ ...formData, goal_weight: e.target.value })} placeholder="e.g., 62" />
              <Button onClick={() => handleNextMissingField('goal_weight', formData.goal_weight)}><ArrowRight /></Button>
            </div>
          </OnboardingChat>);

      case 'height':
        return (
          <OnboardingChat>
            <Label htmlFor="height" className="font-bold">Almost there! What's your height in cm?</Label>
            <div className="flex gap-2 mt-2">
              <Input id="height" type="number" value={value} onChange={(e) => setFormData({ ...formData, height: e.target.value })} placeholder="e.g., 165" />
              <Button onClick={() => handleNextMissingField('height', formData.height)}><ArrowRight /></Button>
            </div>
          </OnboardingChat>);

      case 'activity_level':
        return (
          <OnboardingChat>
            <Label htmlFor="activity_level" className="font-bold">Last question: How active are you day-to-day?</Label>
            <Select onValueChange={(val) => handleNextMissingField('activity_level', val)}>
              <SelectTrigger className="mt-2"><SelectValue placeholder="Select activity level..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="sedentary">Sedentary (little or no exercise)</SelectItem>
                <SelectItem value="lightly_active">Lightly Active (light exercise/sports 1-3 days/week)</SelectItem>
                <SelectItem value="moderately_active">Moderately Active (moderate exercise/sports 3-5 days/week)</SelectItem>
                <SelectItem value="very_active">Very Active (hard exercise/sports 6-7 days/week)</SelectItem>
              </SelectContent>
            </Select>
          </OnboardingChat>);

      default:
        return <OnboardingChat>I need some more info, but I'm not sure what! Please contact support.</OnboardingChat>;
    }
  };

  return (
    <div className="bg-gray-100 px-6 py-10 min-h-screen flex flex-col justify-between">
      <Logo className="text-3xl text-center" />
      <div className="space-y-4 flex-1 flex flex-col justify-center">
        {step === 'welcome' &&
        <OnboardingChat>
            <div className="text-center">
              <p className="font-bold text-xl mb-3">Welcome to Mother.Up!</p>
              <p className="text-gray-700 mb-4">I'm your AI coach. Let's create a personalized plan for your postnatal health journey.</p>
              <Button
              onClick={() => setStep('collecting')} className="bg-zinc-500 text-white px-6 py-3 text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:bg-primary/90 h-10 rounded-xl">


                Get Started
              </Button>
            </div>
          </OnboardingChat>
        }
        {step === 'collecting' && renderMissingFieldInput()}
        {step === 'confirmation' &&
        <OnboardingChat isLoading={isLoading}>
            {confirmationText &&
          <div>
                <div className="whitespace-pre-line" dangerouslySetInnerHTML={{ __html: confirmationText }} />
                <Button
              onClick={() => handleComplete(formData)} className="bg-slate-600 text-white mt-4 px-4 py-2 text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:bg-primary/90 h-10 w-full hover:opacity-90">

                  Let's Go!
                </Button>
              </div>
          }
          </OnboardingChat>
        }
        {step === 'final' &&
        <OnboardingChat isLoading={true}>
            <p className="font-bold">Awesome! Creating your personalized plan...</p>
          </OnboardingChat>
        }
      </div>
      <div className="py-4 h-20" />
    </div>);

}