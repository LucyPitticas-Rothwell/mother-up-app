import React, { useState, useEffect } from "react";
import { User, WorkoutSession, FoodEntry } from "@/entities/all";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  User as UserIcon,
  Award,
  Zap,
  Settings } from
"lucide-react";
import { format, differenceInWeeks } from "date-fns";
import Logo from "../components/Logo";

export default function Profile() {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({
    totalWorkouts: 0,
    totalCaloriesLogged: 0,
    streakDays: 0,
    weeksPostpartum: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfileData();
  }, []);

  const loadProfileData = async () => {
    try {
      const userData = await User.me();
      setUser(userData);

      const workouts = await WorkoutSession.filter({ created_by: userData.email });
      const foodEntries = await FoodEntry.filter({ created_by: userData.email });

      const totalCalories = foodEntries.reduce((sum, entry) => sum + (entry.calories || 0), 0);

      let weeksPostpartum = 0;
      if (userData.baby_birth_date) {
        weeksPostpartum = Math.max(0, differenceInWeeks(new Date(), new Date(userData.baby_birth_date)));
      }

      setStats({
        totalWorkouts: workouts.length,
        totalCaloriesLogged: totalCalories,
        streakDays: 5,
        weeksPostpartum
      });

    } catch (error) {
      console.error("Error loading profile data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-magenta"></div>
      </div>);

  }

  return (
    <div className="p-6">
      <div className="max-w-screen-sm mx-auto space-y-6">
        <header>
            <h1 className="text-3xl font-bold text-gray-900">Your Profile</h1>
        </header>
        
        <Card className="border-gray-200 shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center">
                <UserIcon className="w-8 h-8 text-gray-800" />
              </div>
              <div className="flex-1">
                <h1 className="text-2xl font-bold text-gray-800">
                  {user?.full_name || "User"}
                </h1>
                <p className="text-gray-600">
                  {stats.weeksPostpartum > 0 ?
                  `${stats.weeksPostpartum} weeks postpartum` :
                  "Ready to go"
                  }
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <div className="grid grid-cols-2 gap-4">
          <Card className="border-gray-200 shadow-sm">
            <CardContent className="p-4 text-center">
              <Zap className="w-6 h-6 text-primary-teal mx-auto mb-1" />
              <p className="text-sm text-gray-500 uppercase font-bold tracking-wider">Workouts</p>
              <p className="text-2xl font-bold">{stats.totalWorkouts}</p>
            </CardContent>
          </Card>
          <Card className="border-gray-200 shadow-sm">
            <CardContent className="p-4 text-center">
              <Award className="w-6 h-6 text-primary-magenta mx-auto mb-1" />
              <p className="text-sm text-gray-500 uppercase font-bold tracking-wider">Streak</p>
              <p className="text-2xl font-bold">{stats.streakDays} Days</p>
            </CardContent>
          </Card>
        </div>
        
        <Card className="border-gray-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-bold">Health Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
             {user?.baby_birth_date &&
            <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Baby's Birthday</span>
                <span className="font-medium">
                  {format(new Date(user.baby_birth_date), 'MMM d, yyyy')}
                </span>
              </div>
            }
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">Delivery Type</span>
              <Badge variant="outline" className="bg-green-100 text-foreground px-2.5 py-0.5 text-xs font-semibold capitalize inline-flex items-center rounded-full border transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
                {user?.delivery_type?.replace('_', ' ') || 'N/A'}
              </Badge>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">Daily Calorie Target</span>
              <span className="font-medium">{user?.daily_calorie_target || 2000} cal</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-gray-200 shadow-sm">
          <CardContent className="p-4">
            <Button variant="ghost" className="w-full justify-start gap-3" onClick={() => alert("Settings coming soon!")}>
              <Settings className="w-5 h-5 text-gray-500" />
              Settings
            </Button>
          </CardContent>
        </Card>
        
        <div className="text-center mt-8">
            <Logo className="text-2xl" />
        </div>
      </div>
    </div>);

}