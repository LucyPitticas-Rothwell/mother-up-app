
import React from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { FileText, Camera, Activity, MessageCircle, User } from "lucide-react";

const navigationItems = [
  {
    title: "Home",
    url: createPageUrl("FoodLogging"),
    icon: Camera,
  },
  {
    title: "Move",
    url: createPageUrl("Workouts"),
    icon: Activity,
  },
  {
    title: "Plan",
    url: createPageUrl("Plan"),
    icon: FileText,
  },
  {
    title: "Coach",
    url: createPageUrl("Chat"),
    icon: MessageCircle,
  },
  {
    title: "Me",
    url: createPageUrl("Profile"),
    icon: User,
  },
];

export default function Layout({ children, currentPageName }) {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <style>
        {`
          :root {
            --primary-magenta: #eb2f96;
            --primary-teal: #13c2c2;
            --background-light: #fafafa;
            --text-dark: #262626;
            --text-light: #8c8c8c;
          }
        `}
      </style>
      
      <div className="pb-24">
        {children}
      </div>

      <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-lg border-t border-gray-100 z-50">
        <div className="max-w-screen-sm mx-auto px-2">
          <div className="flex justify-around items-center h-16">
            {navigationItems.map((item) => {
              const isActive = location.pathname === item.url;
              return (
                <Link
                  key={item.title}
                  to={item.url}
                  className={`flex flex-col items-center justify-center h-full w-16 transition-colors duration-200 rounded-lg mx-1 relative ${
                    isActive
                      ? "text-[var(--primary-magenta)]"
                      : "text-gray-500 hover:text-gray-800 hover:bg-gray-100"
                  }`}
                >
                  <div className="relative w-8 h-8 flex items-center justify-center">
                    <item.icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold tracking-wide uppercase mt-1">
                    {item.title}
                  </span>
                  {isActive && (
                    <div className="absolute bottom-2 h-1 w-1 rounded-full bg-[var(--primary-magenta)]"></div>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      </nav>
    </div>
  );
}
