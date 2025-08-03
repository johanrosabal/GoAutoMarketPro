
"use client"

import * as React from "react";
import { cn } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const tailwindColors = {
  bg: [
    { name: 'Slate', class: 'bg-slate-500' },
    { name: 'Gray', class: 'bg-gray-500' },
    { name: 'Zinc', class: 'bg-zinc-500' },
    { name: 'Neutral', class: 'bg-neutral-500' },
    { name: 'Stone', class: 'bg-stone-500' },
    { name: 'Red', class: 'bg-red-500' },
    { name: 'Orange', class: 'bg-orange-500' },
    { name: 'Amber', class: 'bg-amber-500' },
    { name: 'Yellow', class: 'bg-yellow-500' },
    { name: 'Lime', class: 'bg-lime-500' },
    { name: 'Green', class: 'bg-green-500' },
    { name: 'Emerald', class: 'bg-emerald-500' },
    { name: 'Teal', class: 'bg-teal-500' },
    { name: 'Cyan', class: 'bg-cyan-500' },
    { name: 'Sky', class: 'bg-sky-500' },
    { name: 'Blue', class: 'bg-blue-500' },
    { name: 'Indigo', class: 'bg-indigo-500' },
    { name: 'Violet', class: 'bg-violet-500' },
    { name: 'Purple', class: 'bg-purple-500' },
    { name: 'Fuchsia', class: 'bg-fuchsia-500' },
    { name: 'Pink', class: 'bg-pink-500' },
    { name: 'Rose', class: 'bg-rose-500' },
    { name: 'Primary', class: 'bg-primary' },
    { name: 'Secondary', class: 'bg-secondary' },
    { name: 'Destructive', class: 'bg-destructive' },
  ],
  text: [
    { name: 'Slate', class: 'text-slate-50' },
    { name: 'Gray', class: 'text-gray-50' },
    { name: 'Zinc', class: 'text-zinc-50' },
    { name: 'Neutral', class: 'text-neutral-50' },
    { name: 'Stone', class: 'text-stone-50' },
    { name: 'Red', class: 'text-red-50' },
    { name: 'Orange', class: 'text-orange-50' },
    { name: 'Amber', class: 'text-amber-50' },
    { name: 'Yellow', class: 'text-yellow-50' },
    { name: 'Lime', class: 'text-lime-50' },
    { name: 'Green', class: 'text-green-50' },
    { name: 'Emerald', class: 'text-emerald-50' },
    { name: 'Teal', class: 'text-teal-50' },
    { name: 'Cyan', class: 'text-cyan-50' },
    { name: 'Sky', class: 'text-sky-50' },
    { name: 'Blue', class: 'text-blue-50' },
    { name: 'Indigo', class: 'text-indigo-50' },
    { name: 'Violet', class: 'text-violet-50' },
    { name: 'Purple', class: 'text-purple-50' },
    { name: 'Fuchsia', class: 'text-fuchsia-50' },
    { name: 'Pink', class: 'text-pink-50' },
    { name: 'Rose', class: 'text-rose-50' },
    { name: 'White', class: 'text-white' },
    { name: 'Black', class: 'text-black' },
    { name: 'Primary Foreground', class: 'text-primary-foreground' },
    { name: 'Secondary Foreground', class: 'text-secondary-foreground' },
    { name: 'Destructive Foreground', class: 'text-destructive-foreground' },
  ],
};


interface ColorSelectorProps {
    value: string;
    onChange: (value: string) => void;
    colorType: 'bg' | 'text';
}

const ColorSwatch = ({ className }: { className: string }) => (
    <div className={cn("w-4 h-4 rounded-full", className)} />
);

const TextColorSwatch = ({ className }: { className: string }) => (
    <div className="w-4 h-4 rounded-full bg-gray-300 flex items-center justify-center">
        <span className={cn("font-bold", className)}>A</span>
    </div>
)


export function ColorSelector({ value, onChange, colorType }: ColorSelectorProps) {
  const colors = tailwindColors[colorType];
  const selectedColor = colors.find(c => c.class === value);

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger>
        <SelectValue asChild>
            <div className="flex items-center gap-2">
                {selectedColor && (
                    colorType === 'bg' 
                        ? <ColorSwatch className={selectedColor.class} />
                        : <TextColorSwatch className={selectedColor.class} />
                )}
                <span>{selectedColor ? selectedColor.name : 'Select a color'}</span>
            </div>
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {colors.map((color) => (
          <SelectItem key={color.class} value={color.class}>
            <div className="flex items-center gap-2">
              {colorType === 'bg' 
                ? <ColorSwatch className={color.class} />
                : <TextColorSwatch className={color.class} />
              }
              {color.name}
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
