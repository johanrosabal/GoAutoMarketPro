
"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { icons as lucideIcons, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface FeatureFieldPreviewProps {
  name: string;
  fieldType: 'TEXT' | 'SELECT' | 'CHECKBOX' | 'RADIO';
  options?: { value: string }[];
  icon?: string;
}

const renderField = (name: string, fieldType: FeatureFieldPreviewProps['fieldType'], options: FeatureFieldPreviewProps['options']) => {
    const fieldId = `preview-${name.replace(/\s+/g, '-').toLowerCase()}`;
    const validOptions = options?.filter(opt => opt && opt.value && opt.value.trim() !== "") || [];
    
    switch (fieldType) {
        case 'TEXT':
            return (
                <div className="space-y-2 text-left w-full">
                    <Label htmlFor={fieldId}>{name}</Label>
                    <Input id={fieldId} type="text" placeholder={`Ej: 99,000`} disabled />
                </div>
            );
        case 'SELECT':
            return (
                <div className="space-y-2 text-left w-full">
                    <Label htmlFor={fieldId}>{name}</Label>
                    <Select disabled>
                        <SelectTrigger id={fieldId}>
                        <SelectValue placeholder={`Select ${name}`} />
                        </SelectTrigger>
                        {validOptions.length > 0 && (
                            <SelectContent>
                                {validOptions.map((option, index) => (
                                    <SelectItem key={index} value={option.value}>{option.value}</SelectItem>
                                ))}
                            </SelectContent>
                        )}
                    </Select>
                </div>
            );
        case 'CHECKBOX':
             return (
                <div className="flex items-center space-x-2 pt-4">
                    <Checkbox id={fieldId} disabled />
                    <Label htmlFor={fieldId} className="w-full">{name}</Label>
                </div>
            );
        case 'RADIO':
            return (
                <div className="space-y-2 text-left w-full">
                    <Label>{name}</Label>
                    {validOptions.length > 0 ? (
                        <RadioGroup id={fieldId} disabled className="pl-2 pt-2">
                            {validOptions.map((option, index) => (
                                <div key={index} className="flex items-center space-x-2">
                                    <RadioGroupItem value={option.value} id={`${fieldId}-${index}`} />
                                    <Label htmlFor={`${fieldId}-${index}`}>{option.value}</Label>
                                </div>
                            ))}
                        </RadioGroup>
                    ) : (
                        <p className="text-sm text-muted-foreground pt-2">Add options to see radio buttons</p>
                    )}
                </div>
            );
        default:
            return null;
    }
}

export function FeatureFieldPreview({ name, fieldType, options = [], icon }: FeatureFieldPreviewProps) {
  const IconComponent = icon ? (lucideIcons[icon as keyof typeof lucideIcons] as LucideIcon) : null;

  return (
    <div className="flex w-full max-w-md items-center gap-4">
      <div className="flex-shrink-0">
        {IconComponent && React.createElement(IconComponent, { className: "h-10 w-10 text-muted-foreground" })}
      </div>
      <div className="flex-grow">
        {renderField(name, fieldType, options)}
      </div>
    </div>
  );
}

