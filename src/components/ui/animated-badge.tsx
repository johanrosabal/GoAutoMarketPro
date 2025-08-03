
"use client";

import { useState, useEffect } from 'react';
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface AnimatedBadgeProps {
  baseText: string;
  animatedMessages: (string | undefined | null)[];
  bgColor: string;
  textColor: string;
}

export function AnimatedBadge({ baseText, animatedMessages, bgColor, textColor }: AnimatedBadgeProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  
  const messages = [baseText, ...animatedMessages].filter(Boolean) as string[];

  useEffect(() => {
    if (messages.length <= 1) return;

    const interval = setInterval(() => {
      setIsAnimating(true);
      setTimeout(() => {
        setCurrentIndex((prevIndex) => (prevIndex + 1) % messages.length);
        setIsAnimating(false);
      }, 500); // Animation duration should match transition duration
    }, 3000); // Time each message is displayed

    return () => clearInterval(interval);
  }, [messages.length]);
  
  const currentText = messages[currentIndex];

  return (
    <Badge
      className={cn(
        bgColor,
        textColor,
        `hover:${bgColor}`,
        `hover:${textColor}`,
        'relative h-6 w-40 flex items-center justify-center overflow-hidden'
      )}
    >
        <span
          key={currentIndex}
          className={cn(
            "absolute transition-transform duration-500 ease-in-out",
            isAnimating ? "-translate-y-6" : "translate-y-0"
          )}
        >
          {currentText}
        </span>
        <span
          key={currentIndex + 1}
          className={cn(
            "absolute transition-transform duration-500 ease-in-out",
             isAnimating ? "translate-y-0" : "translate-y-6"
          )}
        >
          {messages[(currentIndex + 1) % messages.length]}
        </span>
    </Badge>
  );
}
