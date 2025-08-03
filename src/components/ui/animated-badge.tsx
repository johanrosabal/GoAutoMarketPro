
"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface AnimatedBadgeProps {
  baseText: string;
  animatedMessages: (string | undefined | null)[];
  bgColor: string;
  textColor: string;
}

export function AnimatedBadge({ baseText, animatedMessages, bgColor, textColor }: AnimatedBadgeProps) {
  const messages = [baseText, ...animatedMessages].filter(Boolean) as string[];

  // If there's only one message (or none), don't animate.
  if (messages.length <= 1) {
    return (
      <Badge
        className={cn(
          bgColor,
          textColor,
          `hover:${bgColor}`,
          `hover:${textColor}`,
          'flex h-[30px] w-40 items-center justify-center rounded-none'
        )}
      >
        {baseText}
      </Badge>
    );
  }

  // Calculate animation duration based on the number of messages
  const animationDuration = `${messages.length * 3}s`;

  return (
    <Badge
      className={cn(
        bgColor,
        textColor,
        `hover:${bgColor}`,
        `hover:${textColor}`,
        'relative h-[30px] w-40 flex items-center justify-center overflow-hidden rounded-none'
      )}
    >
      <div 
        className="animate-text-slide"
        style={{ animationDuration: animationDuration }}
      >
        {messages.map((text, index) => (
          <div key={index} className="h-[30px] flex items-center justify-center">
            {text}
          </div>
        ))}
         {/* Duplicate the first item at the end for a seamless loop */}
        <div className="h-[30px] flex items-center justify-center">
            {messages[0]}
        </div>
      </div>
    </Badge>
  );
}
