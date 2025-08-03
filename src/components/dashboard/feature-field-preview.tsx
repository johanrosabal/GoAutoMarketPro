
"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { type LucideIcon, icons } from "lucide-react";

interface FeatureFieldPreviewProps {
  name: string;
  fieldType: 'TEXT' | 'SELECT' | 'CHECKBOX' | 'RADIO';
  options?: { value: string }[];
  icon?: string;
}

export function FeatureFieldPreview({ name, fieldType, options = [], icon }: FeatureFieldPreviewProps) {
  const fieldId = `preview-${name.replace(/\s+/g, '-').toLowerCase()}`;
  const validOptions = options.filter(opt => opt.value.trim() !== "");
  const Icon = icon ? (icons[icon as keyof typeof icons] as LucideIcon) : null;

  const renderLabelContent = () => (
    <>
        {Icon && <Icon className="h-4 w-4 text-muted-foreground" />}
        {name}
    </>
  );

  switch (fieldType) {
    case 'TEXT':
      return (
        <div className="w-full max-w-sm space-y-2 text-left">
          <Label htmlFor={fieldId} className="flex items-center gap-2">{renderLabelContent()}</Label>
          <Input id={fieldId} type="text" placeholder={`Ej: 99,000`} disabled />
        </div>
      );
    case 'SELECT':
      return (
        <div className="w-full max-w-sm space-y-2 text-left">
          <Label htmlFor={fieldId} className="flex items-center gap-2">{renderLabelContent()}</Label>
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
        <div className="flex items-center space-x-2">
          <Checkbox id={fieldId} disabled />
          <Label htmlFor={fieldId} className="flex items-center gap-2">{renderLabelContent()}</Label>
        </div>
      );
    case 'RADIO':
      return (
        <div className="w-full max-w-sm space-y-2 text-left">
            <Label className="flex items-center gap-2 mb-2">{renderLabelContent()}</Label>
            {validOptions.length > 0 ? (
                <RadioGroup id={fieldId} disabled>
                    {validOptions.map((option, index) => (
                         <div key={index} className="flex items-center space-x-2">
                            <RadioGroupItem value={option.value} id={`${fieldId}-${index}`} />
                            <Label htmlFor={`${fieldId}-${index}`}>{option.value}</Label>
                        </div>
                    ))}
                </RadioGroup>
            ) : (
                <p className="text-sm text-muted-foreground">Add options to see radio buttons</p>
            )}
        </div>
      );
    default:
      return null;
  }
}
