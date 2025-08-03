
"use client";

import { useState, useEffect } from "react";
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
  
  const validMessages = [baseText, ...animatedMessages].filter(Boolean) as string[];

  useEffect(() => {
    if (validMessages.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % validMessages.length);
    }, 3000); // Change text every 3 seconds

    return () => clearInterval(interval);
  }, [validMessages.length]);

  return (
    <Badge
      className={cn(
        bgColor,
        textColor,
        `hover:${bgColor}`,
        `hover:${textColor}`,
        'relative h-[30px] w-40 flex items-center justify-center overflow-hidden rounded-none transition-all duration-300'
      )}
    >
        {validMessages.map((text, index) => (
            <span
                key={index}
                className={cn(
                    "absolute transition-opacity duration-500 ease-in-out",
                    index === currentIndex ? "opacity-100" : "opacity-0"
                )}
            >
                {text}
            </span>
        ))}
       {/* Fallback for when there are no messages */}
       {validMessages.length === 0 && <span>{baseText}</span>}
    </Badge>
  );
}
