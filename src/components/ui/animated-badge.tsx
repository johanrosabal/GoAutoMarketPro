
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
  const [currentText, setCurrentText] = useState(baseText);
  const [isFading, setIsFading] = useState(false);

  const messages = [baseText, ...animatedMessages].filter(Boolean) as string[];

  useEffect(() => {
    if (messages.length <= 1) {
        setCurrentText(baseText);
        return;
    };

    const interval = setInterval(() => {
      setIsFading(true);
      setTimeout(() => {
        setCurrentIndex((prevIndex) => (prevIndex + 1) % messages.length);
        setIsFading(false);
      }, 500); // fade duration
    }, 3000); // display duration

    return () => clearInterval(interval);
  }, [messages, baseText]);

  useEffect(() => {
    if (messages.length > 0) {
      setCurrentText(messages[currentIndex]);
    }
  }, [currentIndex, messages]);

  return (
    <Badge
      className={cn(
        bgColor,
        textColor,
        `hover:${bgColor}`,
        `hover:${textColor}`,
        'transition-opacity',
        'duration-500',
        { 'opacity-0': isFading, 'opacity-100': !isFading }
      )}
    >
      <span style={{ display: 'inline-block', minWidth: '3rem', textAlign: 'center' }}>
        {currentText}
      </span>
    </Badge>
  );
}

