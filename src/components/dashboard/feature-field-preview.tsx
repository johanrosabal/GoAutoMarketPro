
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
import { Combobox } from "../ui/combobox";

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
  maskType?: 'none' | 'numeric' | 'alphanumeric_8';
  isRequired?: boolean;
  form_field?: ControllerRenderProps<any, any>;
}

const formatNumericInput = (value: string): string => {
    if (!value) return "";
    let num = value.replace(/[^\d.]/g, '');
    const parts = num.split('.');
    let integerPart = parts[0];
    let decimalPart = parts.length > 1 ? '.' + parts[1] : '';

    if (integerPart.length > 12) {
      integerPart = integerPart.slice(0, 12);
    }

    integerPart = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    
    return integerPart + decimalPart;
};

const renderField = (
    name: string, 
    fieldType: FeatureFieldPreviewProps['fieldType'], 
    optionGroups: FeatureFieldPreviewProps['optionGroups'], 
    maskType: FeatureFieldPreviewProps['maskType'],
    isRequired: FeatureFieldPreviewProps['isRequired'],
    field?: ControllerRenderProps<any, any>
) => {
    const fieldId = `preview-${name.replace(/\s+/g, '-').toLowerCase()}`;
    const isDisabled = !field; // Disable if no form field is passed (for pure preview)
    const labelText = isRequired ? `${name} *` : name;

    switch (fieldType) {
        case 'TEXT':
            return (
                <div className="space-y-2 text-left w-full">
                    <Label htmlFor={fieldId}>{labelText}</Label>
                    <Input
                        id={fieldId}
                        type="text"
                        placeholder={`Ej: Valor para ${name}`}
                        disabled={isDisabled}
                        {...field}
                        value={field?.value || ''}
                        onChange={(e) => {
                            if (maskType === 'numeric' && field) {
                                field.onChange(formatNumericInput(e.target.value));
                            } else if (field) {
                                field.onChange(e.target.value);
                            }
                        }}
                        inputMode={maskType === 'numeric' ? 'decimal' : 'text'}
                    />
                </div>
            );
        case 'SELECT_SIMPLE':
        case 'SELECT_GROUPED':
            const comboboxOptions = (optionGroups ?? [])
              .flatMap(group => {
                  if (group.label) {
                      // Intentionally return something that can be filtered out
                      // if you don't want to show grouped items in a simple combobox
                  }
                  return group.options;
              })
              .filter(opt => opt && opt.value)
              .map(opt => ({ value: opt.value, label: opt.value }));

            return (
                <div className="space-y-2 text-left w-full">
                    <Label htmlFor={fieldId}>{labelText}</Label>
                    <Combobox
                        options={comboboxOptions}
                        value={field?.value}
                        onChange={field?.onChange}
                        placeholder={`Selecciona ${name}`}
                        searchPlaceholder={`Buscar ${name}...`}
                        emptyMessage="No se encontró la opción."
                        disabled={isDisabled}
                    />
                </div>
            );
        case 'CHECKBOX':
             return (
                <div className="flex items-center space-x-2 pt-4">
                    <Checkbox id={fieldId} disabled={isDisabled} checked={field?.value} onCheckedChange={field?.onChange} />
                    <Label htmlFor={fieldId} className="w-full">{labelText}</Label>
                </div>
            );
        case 'RADIO':
            return (
                <div className="space-y-2 text-left w-full">
                    <Label>{labelText}</Label>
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

export function FeatureFieldPreview({ name, fieldType, optionGroups = [], icon, maskType, isRequired = false, form_field }: FeatureFieldPreviewProps) {
  const Icon = icon ? (lucideIcons[icon as keyof typeof lucideIcons] as LucideIcon) : null;
  
  return (
    <div className={cn("flex w-full items-center gap-4")}>
      {Icon && (
        <div className="flex-shrink-0">
            {React.createElement(Icon, { className: "h-10 w-10 text-muted-foreground" })}
        </div>
      )}
      <div className="flex-grow">
        {renderField(name, fieldType, optionGroups, maskType, isRequired, form_field)}
      </div>
    </div>
  );
}
