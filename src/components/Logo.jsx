import React from 'react';

export default function Logo({ className }) {
  return (
    <div className={`font-black tracking-tighter text-gray-900 ${className}`}>
      <span className="text-primary-magenta">M</span>OTHER
      <span className="text-primary-teal">.</span>UP
    </div>
  );
}