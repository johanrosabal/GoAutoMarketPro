
"use client";

import * as React from "react";
import { ControllerRenderProps } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { icons as lucideIcons, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface Option {
    value: string;
}

interface OptionGroup {
    label?: string;
    options: Option[];
}

interface FeatureFieldPreviewProps {
  name: string;
  fieldType: 'TEXT' | 'SELECT_SIMPLE' | 'SELECT_GROUPED' | 'CHECKBOX' | 'RADIO';
  optionGroups?: OptionGroup[];
  icon?: string;
  form_field?: ControllerRenderProps<any, any>;
}

const renderField = (
    name: string, 
    fieldType: FeatureFieldPreviewProps['fieldType'], 
    optionGroups: FeatureFieldPreviewProps['optionGroups'], 
    field?: ControllerRenderProps<any, any>
) => {
    const fieldId = `preview-${name.replace(/\s+/g, '-').toLowerCase()}`;
    const isDisabled = !field; // Disable if no form field is passed (for pure preview)

    switch (fieldType) {
        case 'TEXT':
            return (
                <div className="space-y-2 text-left w-full">
                    <Label htmlFor={fieldId}>{name}</Label>
                    <Input id={fieldId} type="text" placeholder={`Ej: Valor para ${name}`} disabled={isDisabled} {...field} />
                </div>
            );
        case 'SELECT_SIMPLE':
        case 'SELECT_GROUPED':
            return (
                <div className="space-y-2 text-left w-full">
                    <Label htmlFor={fieldId}>{name}</Label>
                    <Select onValueChange={field?.onChange} defaultValue={field?.value} disabled={isDisabled}>
                        <SelectTrigger id={fieldId}>
                            <SelectValue placeholder={`Selecciona ${name}`} />
                        </SelectTrigger>
                        {(optionGroups && optionGroups.length > 0) && (
                            <SelectContent>
                                {optionGroups.map((group, groupIndex) => (
                                    <SelectGroup key={groupIndex}>
                                        {group.label && <SelectLabel>{group.label}</SelectLabel>}
                                        {group.options.filter(opt => opt.value).map((option, optionIndex) => (
                                            <SelectItem key={`${groupIndex}-${optionIndex}`} value={option.value}>{option.value}</SelectItem>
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
                    <Checkbox id={fieldId} disabled={isDisabled} checked={field?.value} onCheckedChange={field?.onChange} />
                    <Label htmlFor={fieldId} className="w-full">{name}</Label>
                </div>
            );
        case 'RADIO':
            return (
                <div className="space-y-2 text-left w-full">
                    <Label>{name}</Label>
                    {(optionGroups && optionGroups.length > 0) ? (
                        <RadioGroup id={fieldId} disabled={isDisabled} onValueChange={field?.onChange} defaultValue={field?.value} className="pl-2 pt-2 space-y-2">
                             {optionGroups.map((group, groupIndex) => (
                                <div key={groupIndex}>
                                    {group.label && <Label className="font-semibold">{group.label}</Label>}
                                    <div className="pl-2 space-y-1">
                                    {group.options.filter(opt => opt.value).map((option, optionIndex) => (
                                        <div key={`${groupIndex}-${optionIndex}`} className="flex items-center space-x-2">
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

export function FeatureFieldPreview({ name, fieldType, optionGroups = [], icon, form_field }: FeatureFieldPreviewProps) {
  const Icon = icon ? (lucideIcons[icon as keyof typeof lucideIcons] as LucideIcon) : null;
  
  return (
    <div className={cn("flex w-full items-start gap-4", fieldType === 'CHECKBOX' ? "items-center" : "items-start")}>
      {Icon && (
        <div className="flex-shrink-0 pt-1">
            {React.createElement(Icon, { className: "h-10 w-10 text-muted-foreground" })}
        </div>
      )}
      <div className="flex-grow">
        {renderField(name, fieldType, optionGroups, form_field)}
      </div>
    </div>
  );
}
