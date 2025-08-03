
"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { icons as lucideIcons, type LucideIcon } from "lucide-react";

interface Option {
    value: string;
}

interface OptionGroup {
    label?: string;
    options: Option[];
}

interface FeatureFieldPreviewProps {
  name: string;
  fieldType: 'TEXT' | 'SELECT' | 'CHECKBOX' | 'RADIO';
  optionGroups?: OptionGroup[];
  icon?: string;
}

const renderField = (name: string, fieldType: FeatureFieldPreviewProps['fieldType'], optionGroups: FeatureFieldPreviewProps['optionGroups']) => {
    const fieldId = `preview-${name.replace(/\s+/g, '-').toLowerCase()}`;
    const hasGroups = optionGroups && optionGroups.length > 0 && optionGroups.some(g => g.label);
    const allOptions = optionGroups?.flatMap(g => g.options) || [];
    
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
                        <SelectValue placeholder={`Selecciona ${name}`} />
                        </SelectTrigger>
                        {(optionGroups && optionGroups.length > 0) && (
                            <SelectContent>
                                {optionGroups.map((group, groupIndex) => (
                                    <SelectGroup key={groupIndex}>
                                        {group.label && <SelectLabel>{group.label}</SelectLabel>}
                                        {group.options.map((option, optionIndex) => (
                                            <SelectItem key={optionIndex} value={option.value}>{option.value}</SelectItem>
                                        ))}
                                    </SelectGroup>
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
                    {(optionGroups && optionGroups.length > 0) ? (
                        <RadioGroup id={fieldId} disabled className="pl-2 pt-2 space-y-2">
                             {optionGroups.map((group, groupIndex) => (
                                <div key={groupIndex}>
                                    {group.label && <Label className="font-semibold">{group.label}</Label>}
                                    <div className="pl-2 space-y-1">
                                    {group.options.map((option, optionIndex) => (
                                        <div key={optionIndex} className="flex items-center space-x-2">
                                            <RadioGroupItem value={option.value} id={`${fieldId}-${groupIndex}-${optionIndex}`} />
                                            <Label htmlFor={`${fieldId}-${groupIndex}-${optionIndex}`}>{option.value}</Label>
                                        </div>
                                    ))}
                                    </div>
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

export function FeatureFieldPreview({ name, fieldType, optionGroups = [], icon }: FeatureFieldPreviewProps) {
  const Icon = icon ? (lucideIcons[icon as keyof typeof lucideIcons] as LucideIcon) : null;
  
  return (
    <div className="flex w-full max-w-md items-start gap-4">
      <div className="flex-shrink-0 pt-1">
        {Icon && React.createElement(Icon, { className: "h-10 w-10 text-muted-foreground" })}
      </div>
      <div className="flex-grow">
        {renderField(name, fieldType, optionGroups)}
      </div>
    </div>
  );
}
