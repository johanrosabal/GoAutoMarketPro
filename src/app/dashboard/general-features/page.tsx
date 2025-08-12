
"use client";

import * as React from "react";
import { useEffect, useState, memo, useMemo } from "react";
import { useForm, useFieldArray, type UseFormReturn, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { MoreHorizontal, PlusCircle, Pencil, Trash2, Ban, CheckCircle, X, Gauge, Palette, Cog, Calendar, Users, Fuel, Car, Wrench, MapPin, Sparkles, Wind, Thermometer, Speaker, type LucideIcon, icons as lucideIcons, GaugeCircle, Paintbrush, Settings, UsersRound, CarFront, CarTaxiFront, Truck, Bike, Ship, Plane, AirVent, Sun, Moon, Snowflake, Battery, BatteryCharging, Bluetooth, Usb, Siren, Key, Lock, Shield, ShieldCheck, Camera, Video, Volume2, Mic, Radio, Eye, Star } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { FeatureFieldPreview } from "@/components/dashboard/feature-field-preview";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";

// Types and Schemas
interface VehicleType {
  id: string;
  name: string;
  disabled?: boolean;
}

const optionSchema = z.object({ 
    value: z.string().min(1, "La opción no puede estar vacía."),
    isDefault: z.boolean().optional(),
});
const optionGroupSchema = z.object({
    label: z.string().optional(),
    options: z.array(optionSchema),
});


const featureFormSchema = z.object({
  name: z.string().min(1, "El nombre de la característica es requerido."),
  description: z.string().optional(),
  isRequired: z.boolean().default(false),
  order: z.coerce.number().int().min(0, "El orden debe ser un número positivo.").optional(),
  group: z.string().optional(),
  fieldType: z.enum(['TEXT', 'SELECT_SIMPLE', 'SELECT_GROUPED', 'CHECKBOX', 'RADIO']),
  icon: z.string().optional(),
  optionGroups: z.array(optionGroupSchema).optional(),
  maskType: z.enum(['none', 'numeric', 'alphanumeric_8']).default('none').optional(),
  applicableVehicleTypeIds: z.array(z.string()).refine(value => value.length > 0, {
    message: "Debes seleccionar al menos un tipo de vehículo.",
  }),
}).refine(data => {
    if ((data.fieldType.startsWith('SELECT') || data.fieldType === 'RADIO') && data.optionGroups) {
        const allOptions = data.optionGroups.flatMap(g => g.options.map(o => o.value.trim().toLowerCase())).filter(Boolean);
        const uniqueOptions = new Set(allOptions);
        if (allOptions.length !== uniqueOptions.size) {
            return false;
        }
    }
    return true;
}, {
    message: "No puede haber valores de opción duplicados.",
    path: ["optionGroups"],
}).refine(data => {
    if (!data.optionGroups) return true;
    const defaultCount = data.optionGroups.flatMap(g => g.options).filter(o => o.isDefault).length;
    return defaultCount <= 1;
}, {
    message: "Solo una opción puede ser marcada como predeterminada.",
    path: ["optionGroups"],
});


type FeatureFormValues = z.infer<typeof featureFormSchema>;

interface VehicleFeature extends FeatureFormValues {
    id: string;
    disabled?: boolean;
    // legacy field
    useInputMask?: boolean;
}


const iconList: { name: keyof typeof lucideIcons, icon: LucideIcon }[] = [
    { name: 'Car', icon: Car },
    { name: 'CarFront', icon: CarFront },
    { name: 'CarTaxiFront', icon: CarTaxiFront },
    { name: 'Truck', icon: Truck },
    { name: 'Bike', icon: Bike },
    { name: 'Ship', icon: Ship },
    { name: 'Plane', icon: Plane },
    { name: 'Cog', icon: Cog },
    { name: 'Settings', icon: Settings },
    { name: 'Wrench', icon: Wrench },
    { name: 'Gauge', icon: Gauge },
    { name: 'GaugeCircle', icon: GaugeCircle },
    { name: 'Palette', icon: Palette },
    { name: 'Paintbrush', icon: Paintbrush },
    { name: 'Fuel', icon: Fuel },
    { name: 'Battery', icon: Battery },
    { name: 'BatteryCharging', icon: BatteryCharging },
    { name: 'Wind', icon: Wind },
    { name: 'AirVent', icon: AirVent },
    { name: 'Thermometer', icon: Thermometer },
    { name: 'Sun', icon: Sun },
    { name: 'Moon', icon: Moon },
    { name: 'Snowflake', icon: Snowflake },
    { name: 'Calendar', icon: Calendar },
    { name: 'Users', icon: Users },
    { name: 'UsersRound', icon: UsersRound },
    { name: 'MapPin', icon: MapPin },
    { name: 'Sparkles', icon: Sparkles },
    { name: 'Speaker', icon: Speaker },
    { name: 'Volume2', icon: Volume2 },
    { name: 'Mic', icon: Mic },
    { name: 'Radio', icon: Radio },
    { name: 'Bluetooth', icon: Bluetooth },
    { name: 'Usb', icon: Usb },
    { name: 'Siren', icon: Siren },
    { name: 'Key', icon: Key },
    { name: 'Lock', icon: Lock },
    { name: 'Shield', icon: Shield },
    { name: 'ShieldCheck', icon: ShieldCheck },
    { name: 'Camera', icon: Camera },
    { name: 'Video', icon: Video },
];

const IconSelector = ({ value, onChange }: { value?: string, onChange: (value: string) => void }) => {
    const SelectedIcon = value ? (lucideIcons[value as keyof typeof lucideIcons] || null) : null;
    return (
        <Select onValueChange={onChange} defaultValue={value} value={value}>
            <SelectTrigger>
                <SelectValue placeholder="Selecciona un icono">
                    <div className="flex items-center gap-2">
                        {SelectedIcon && <SelectedIcon className="h-4 w-4" />}
                        {value || 'Selecciona un icono'}
                    </div>
                </SelectValue>
            </SelectTrigger>
            <SelectContent>
                {iconList.map(({ name, icon: Icon }) => (
                    <SelectItem key={name} value={name}>
                        <div className="flex items-center gap-2">
                            <Icon className="h-4 w-4" />
                            <span>{name}</span>
                        </div>
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
};


interface FeatureFormProps {
    form: UseFormReturn<FeatureFormValues>;
    onSubmit: (data: FeatureFormValues) => void;
    onCancel: () => void;
    vehicleTypes: VehicleType[];
    submitButtonText: string;
}

const FeatureForm = ({ form, onSubmit, onCancel, vehicleTypes, submitButtonText }: FeatureFormProps) => {
    const { fields, append, remove, replace } = useFieldArray({
        control: form.control,
        name: "optionGroups"
    });

    const watchedValues = useWatch({
      control: form.control,
    });
    
    useEffect(() => {
        if (watchedValues.fieldType === 'SELECT_SIMPLE') {
             // Ensure there's only one group, and it has no label
            if (fields.length > 1 || (fields.length === 1 && fields[0].label)) {
                const allOptions = fields.flatMap(g => g.options);
                replace([{ label: '', options: allOptions.length > 0 ? allOptions : [{value: ''}]}]);
            } else if (fields.length === 0) {
                replace([{ label: '', options: [{value: ''}]}]);
            }
        }
    }, [watchedValues.fieldType, fields, replace]);

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 max-h-[75vh] overflow-y-auto pr-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <FormField control={form.control} name="fieldType" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Tipo de Campo</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl><SelectTrigger><SelectValue placeholder="Selecciona un tipo de campo" /></SelectTrigger></FormControl>
                                <SelectContent>
                                    <SelectItem value="TEXT">Entrada de Texto</SelectItem>
                                    <SelectItem value="SELECT_SIMPLE">Select (Sencillo)</SelectItem>
                                    <SelectItem value="SELECT_GROUPED">Select (con Grupos)</SelectItem>
                                    <SelectItem value="CHECKBOX">Casilla de Verificación</SelectItem>
                                    <SelectItem value="RADIO">Grupo de Opciones (Radio)</SelectItem>
                                </SelectContent>
                            </Select>
                            <FormDescription>El tipo de campo que esta característica usará.</FormDescription>
                            <FormMessage />
                        </FormItem>
                    )} />
                    <FormField control={form.control} name="name" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Nombre de la Característica</FormLabel>
                            <FormControl><Input {...field} placeholder="Ej: Color, Transmisión" /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )} />
                </div>
                 <FormField control={form.control} name="description" render={({ field }) => (
                    <FormItem>
                        <FormLabel>Descripción</FormLabel>
                        <FormControl><Textarea {...field} placeholder="Una breve explicación de la característica." /></FormControl>
                        <FormMessage />
                    </FormItem>
                )} />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="icon" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Icono (Opcional)</FormLabel>
                            <FormControl>
                                <IconSelector value={field.value} onChange={field.onChange} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                    />
                     <FormField control={form.control} name="order" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Orden</FormLabel>
                            <FormControl>
                                <Input
                                    type="number"
                                    min="0"
                                    {...field}
                                    value={field.value ?? ''}
                                    onChange={(e) => field.onChange(e.target.value === '' ? undefined : e.target.value)}
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )} />
                </div>

                <FormField
                    control={form.control}
                    name="isRequired"
                    render={({ field }) => (
                        <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-lg border p-3 shadow-sm">
                            <FormControl>
                                <Checkbox
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                />
                            </FormControl>
                            <div className="space-y-0.5">
                                <FormLabel>Campo Obligatorio</FormLabel>
                                <FormDescription>
                                    Si se marca, el usuario deberá rellenar este campo al publicar un vehículo.
                                </FormDescription>
                            </div>
                        </FormItem>
                    )}
                />

                {watchedValues.fieldType === 'TEXT' && (
                  <FormField
                    control={form.control}
                    name="maskType"
                    render={({ field }) => (
                      <FormItem className="space-y-3">
                        <FormLabel>Tipo de Máscara de Entrada</FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            className="flex flex-col space-y-1"
                          >
                            <FormItem className="flex items-center space-x-3 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="none" />
                              </FormControl>
                              <FormLabel className="font-normal">
                                Ninguna
                              </FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-3 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="numeric" />
                              </FormControl>
                              <FormLabel className="font-normal">
                                Numérica (separador de miles y decimales)
                              </FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-3 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="alphanumeric_8" />
                              </FormControl>
                              <FormLabel className="font-normal">
                                Alfanumérica (hasta 8 caracteres)
                              </FormLabel>
                            </FormItem>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
                
                {watchedValues.fieldType === 'RADIO' && (
                    <FormField control={form.control} name="group" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Grupo</FormLabel>
                            <FormControl><Input {...field} placeholder="Ej: Interior, Motor" /></FormControl>
                            <FormDescription>
                                Se usa para agrupar visualmente varias características que son mutuamente excluyentes en la página donde se añade o edita un vehículo. Por ejemplo, podrías crear un grupo llamado "Transmisión" y dentro de él tener las opciones (características) "Automática", "Manual" y "CVT". Como todas pertenecen al mismo grupo "Transmisión", el usuario solo podrá seleccionar una de ellas.
                            </FormDescription>
                            <FormMessage />
                        </FormItem>
                    )} />
                )}
                
                {(watchedValues.fieldType === 'SELECT_GROUPED' || watchedValues.fieldType === 'RADIO') && (
                    <div>
                         <Separator className="my-4"/>
                        <h3 className="text-lg font-medium mb-2">Grupos de Opciones</h3>
                        <div className="space-y-4">
                            {fields.map((groupField, groupIndex) => (
                                <div key={groupField.id} className="p-4 border rounded-lg space-y-3">
                                    <div className="flex items-center justify-between">
                                        <FormField
                                            control={form.control}
                                            name={`optionGroups.${groupIndex}.label`}
                                            render={({ field }) => (
                                                <FormItem className="flex-grow">
                                                    <FormLabel>Etiqueta de Grupo</FormLabel>
                                                    <FormControl><Input {...field} placeholder={`Ej: Colores Oscuros`} /></FormControl>
                                                </FormItem>
                                            )}
                                        />
                                        <Button type="button" variant="ghost" size="icon" onClick={() => remove(groupIndex)} className="mt-8 ml-2">
                                            <X className="h-4 w-4 text-destructive" />
                                        </Button>
                                    </div>
                                    <OptionsArray
                                        form={form}
                                        groupIndex={groupIndex}
                                    />
                                </div>
                            ))}
                             <Button type="button" variant="outline" size="sm" onClick={() => append({ label: '', options: [{value: ''}] })}>
                                <PlusCircle className="mr-2 h-4 w-4" /> Añadir Grupo de Opciones
                            </Button>
                        </div>
                        <FormMessage>{form.formState.errors.optionGroups?.message || form.formState.errors.optionGroups?.root?.message}</FormMessage>
                    </div>
                )}

                {watchedValues.fieldType === 'SELECT_SIMPLE' && (
                    <div>
                        <Separator className="my-4" />
                        <h3 className="text-lg font-medium mb-2">Opciones</h3>
                        {fields.length > 0 && 
                            <OptionsArray form={form} groupIndex={0} />
                        }
                        <FormMessage>{form.formState.errors.optionGroups?.message || form.formState.errors.optionGroups?.root?.message}</FormMessage>
                    </div>
                )}

                 <Separator className="my-4"/>

                <div>
                    <h3 className="text-lg font-medium">Vista Previa del Campo</h3>
                     <div className="mt-2 p-4 border rounded-md bg-muted/50 min-h-[100px] flex items-center justify-center">
                        <FeatureFieldPreview
                            name={watchedValues.name || "Nombre del Campo"}
                            fieldType={watchedValues.fieldType}
                            optionGroups={watchedValues.optionGroups}
                            icon={watchedValues.icon}
                            maskType={watchedValues.maskType}
                            isRequired={watchedValues.isRequired}
                        />
                    </div>
                </div>

                 <Separator className="my-4"/>
                 <div>
                    <h3 className="text-lg font-medium">Tipos de Vehículo Aplicables</h3>
                     <FormField
                        control={form.control}
                        name="applicableVehicleTypeIds"
                        render={({ field }) => (
                            <FormItem>
                                <div className="flex items-center space-x-3 py-2">
                                    <Checkbox
                                        id="select-all-vehicle-types"
                                        checked={field.value?.length === vehicleTypes.length}
                                        onCheckedChange={(checked) => {
                                            field.onChange(
                                                checked ? vehicleTypes.map((type) => type.id) : []
                                            );
                                        }}
                                    />
                                    <FormLabel htmlFor="select-all-vehicle-types" className="font-bold">
                                        Seleccionar Todos
                                    </FormLabel>
                                </div>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 py-2">
                                    {vehicleTypes.map((item) => (
                                    <FormField
                                        key={item.id}
                                        control={form.control}
                                        name="applicableVehicleTypeIds"
                                        render={({ field }) => {
                                        return (
                                            <FormItem key={item.id} className="flex flex-row items-start space-x-3 space-y-0">
                                                <FormControl>
                                                    <Checkbox
                                                        checked={field.value?.includes(item.id)}
                                                        onCheckedChange={(checked) => {
                                                            return checked
                                                            ? field.onChange([...(field.value || []), item.id])
                                                            : field.onChange(field.value?.filter((value) => value !== item.id))
                                                        }}
                                                    />
                                                </FormControl>
                                                <FormLabel className="font-normal">{item.name}</FormLabel>
                                            </FormItem>
                                        )
                                        }}
                                    />
                                    ))}
                                </div>
                                <FormMessage />
                            </FormItem>
                        )}
                        />
                </div>

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
                    <Button type="submit">{submitButtonText}</Button>
                </DialogFooter>
            </form>
        </Form>
    );
};

const OptionsArray = ({ form, groupIndex }: { form: UseFormReturn<FeatureFormValues>, groupIndex: number }) => {
    const { control } = form;
    const { fields, append, remove } = useFieldArray({
        control,
        name: `optionGroups.${groupIndex}.options`,
    });
    
    // Watch for changes in the specific array field to trigger re-renders
    const watchedOptions = useWatch({
        control,
        name: `optionGroups.${groupIndex}.options`,
    });

    const handleSetDefault = (optionIndex: number) => {
        const currentGroups = form.getValues('optionGroups') || [];
        const newGroups = currentGroups.map((group, gIdx) => ({
            ...group,
            options: group.options.map((opt, oIdx) => ({
                ...opt,
                isDefault: gIdx === groupIndex && oIdx === optionIndex
            }))
        }));
        form.setValue('optionGroups', newGroups, { shouldDirty: true, shouldValidate: true });
    };

    return (
        <div className="space-y-2 pl-4 border-l-2">
            <FormLabel className="text-sm">Opciones</FormLabel>
            {fields.map((field, index) => {
                const isDefault = watchedOptions && watchedOptions[index]?.isDefault;
                return (
                 <div key={field.id} className="flex items-center gap-2">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button type="button" variant="ghost" size="icon" onClick={() => handleSetDefault(index)}>
                            <Star className={cn("h-4 w-4 text-muted-foreground", isDefault && "fill-yellow-400 text-yellow-500")} />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                           <p>Marcar como opción por defecto</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <FormField
                        control={control}
                        name={`optionGroups.${groupIndex}.options.${index}.value`}
                        render={({ field }) => (
                            <FormItem className="flex-grow">
                                <FormControl><Input {...field} placeholder={`Opción ${index + 1}`} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                        <X className="h-4 w-4 text-destructive" />
                    </Button>
                </div>
            )})}
            <Button type="button" variant="outline" size="sm" onClick={() => append({ value: '', isDefault: false })}>
                <PlusCircle className="mr-2 h-4 w-4" /> Añadir Opción
            </Button>
        </div>
    );
};


export default function GeneralFeaturesPage() {
  const [features, setFeatures] = useState<VehicleFeature[]>([]);
  const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [selectedFeature, setSelectedFeature] = useState<VehicleFeature | null>(null);
  const [nameFilter, setNameFilter] = useState("");
  const { toast } = useToast();

  const form = useForm<FeatureFormValues>({
    resolver: zodResolver(featureFormSchema),
    mode: "onChange",
    defaultValues: {
      name: "",
      description: "",
      isRequired: false,
      order: 0,
      group: "",
      fieldType: 'TEXT',
      optionGroups: [],
      icon: undefined,
      maskType: 'none',
      applicableVehicleTypeIds: [],
    },
  });

  useEffect(() => {
    const typesUnsub = onSnapshot(collection(db, "vehicleTypes"), (snapshot) => {
      const typesList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as VehicleType));
      setVehicleTypes(typesList.filter(t => !t.disabled));
    });

    const featuresUnsub = onSnapshot(collection(db, "vehicleFeatures"), (snapshot) => {
        const featuresList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as VehicleFeature));
        setFeatures(featuresList);
        setLoading(false);
    }, (error) => {
        console.error("Error al obtener características:", error);
        toast({ variant: "destructive", title: "Error de Carga", description: "No se pudieron obtener los datos de las características." });
        setLoading(false);
    });

    return () => {
      typesUnsub();
      featuresUnsub();
    };
  }, [toast]);
  
  useEffect(() => {
    if (isFormDialogOpen) {
        if (selectedFeature) {
            // Data migration from legacy `useInputMask` to `maskType`
            let maskType: FeatureFormValues['maskType'] = 'none';
            if (selectedFeature.maskType) {
                maskType = selectedFeature.maskType;
            } else if (selectedFeature.useInputMask) {
                maskType = 'numeric';
            }

            form.reset({
                ...selectedFeature,
                description: selectedFeature.description || "",
                group: selectedFeature.group || "",
                icon: selectedFeature.icon || "",
                isRequired: selectedFeature.isRequired || false,
                order: selectedFeature.order ?? 0,
                maskType: maskType,
                optionGroups: selectedFeature.optionGroups || [],
            });
        } else {
            const nextOrder = features.length > 0 ? Math.max(...features.map(f => f.order || 0)) + 1 : 1;
            form.reset({
                name: "", description: "", group: "", fieldType: "TEXT",
                optionGroups: [], applicableVehicleTypeIds: [], icon: "",
                isRequired: false,
                order: nextOrder, maskType: 'none',
            });
        }
    }
  }, [isFormDialogOpen, selectedFeature, form, features]);

  const sortedAndFilteredFeatures = useMemo(() => {
    return features
      .filter(feature => !nameFilter || feature.name.toLowerCase().includes(nameFilter.toLowerCase()))
      .sort((a, b) => (a.order || 999) - (b.order || 999));
  }, [features, nameFilter]);


  const getFieldTypeLabel = (fieldType: VehicleFeature['fieldType']) => {
    switch (fieldType) {
        case 'TEXT': return 'Texto';
        case 'SELECT_SIMPLE': return 'Select (Sencillo)';
        case 'SELECT_GROUPED': return 'Select (con Grupos)';
        case 'CHECKBOX': return 'Checkbox';
        case 'RADIO': return 'Radio';
        default: return fieldType;
    }
  }

  const getMaskTypeLabel = (maskType: VehicleFeature['maskType']) => {
    switch (maskType) {
      case 'numeric': return 'Numérica';
      case 'alphanumeric_8': return 'Alfanumérica (8 caracteres)';
      case 'none':
      default:
        return 'Ninguna';
    }
  };


  async function onSubmit(data: FeatureFormValues) {
    const isEditing = !!selectedFeature;
    const featureData: Omit<VehicleFeature, 'id' | 'useInputMask'> = {
      ...data,
      group: data.fieldType === 'RADIO' ? data.group : '',
      optionGroups: (data.fieldType.startsWith('SELECT') || data.fieldType === 'RADIO') ? data.optionGroups : [],
      maskType: data.fieldType === 'TEXT' ? data.maskType : 'none',
      disabled: isEditing ? selectedFeature.disabled : false,
    };

    try {
      if (isEditing) {
        const featureDocRef = doc(db, "vehicleFeatures", selectedFeature.id);
        await updateDoc(featureDocRef, featureData as any);
        toast({ title: "Característica Actualizada", description: `${data.name} ha sido actualizada.` });
      } else {
        await addDoc(collection(db, "vehicleFeatures"), featureData);
        toast({ title: "Característica Añadida", description: `${data.name} ha sido añadida.` });
      }
      setIsFormDialogOpen(false);
      setSelectedFeature(null);
    } catch (error) {
      console.error("Error al guardar la característica:", error);
      toast({ variant: "destructive", title: "Error al Guardar", description: "No se pudo guardar la característica." });
    }
  }

  async function handleDeleteFeature(featureId: string) {
    try {
      await deleteDoc(doc(db, "vehicleFeatures", featureId));
      toast({ title: "Característica Eliminada", description: "La característica ha sido eliminada." });
    } catch (error) {
      console.error("Error al eliminar la característica:", error);
      toast({ variant: "destructive", title: "Error al Eliminar", description: "No se pudo eliminar la característica." });
    }
  }

  async function handleToggleActive(feature: VehicleFeature) {
    const featureDocRef = doc(db, "vehicleFeatures", feature.id);
    const newDisabledState = !feature.disabled;
    try {
      await updateDoc(featureDocRef, { disabled: newDisabledState });
      toast({
        title: "Éxito",
        description: `La característica ha sido ${newDisabledState ? 'desactivada' : 'activada'}.`
      });
    } catch (error) {
      console.error("Error al actualizar el estado:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo actualizar el estado de la característica."
      });
    }
  }
  
  return (
    <div id="general-features-page" className="space-y-8">
      <div id="features-header" className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Gestionar Características Generales</h1>
          <p className="text-muted-foreground">Define características personalizadas para los diferentes tipos de vehículo.</p>
        </div>
        <Dialog open={isFormDialogOpen} onOpenChange={(isOpen) => { setIsFormDialogOpen(isOpen); if(!isOpen) setSelectedFeature(null); }}>
            <DialogTrigger asChild>
                <Button id="add-feature-button" onClick={() => setSelectedFeature(null)}>
                  <PlusCircle /> Añadir Característica
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>{selectedFeature ? 'Editar Característica' : 'Añadir Nueva Característica'}</DialogTitle>
                    <DialogDescription>
                       {selectedFeature ? 'Actualiza los detalles de esta característica.' : 'Introduce los detalles para la nueva característica.'}
                    </DialogDescription>
                </DialogHeader>
                <FeatureForm 
                    form={form} 
                    onSubmit={onSubmit} 
                    onCancel={() => setIsFormDialogOpen(false)}
                    vehicleTypes={vehicleTypes}
                    submitButtonText={selectedFeature ? 'Guardar Cambios' : 'Añadir Característica'}
                />
            </DialogContent>
        </Dialog>
      </div>

      <Card id="feature-list-card" className="w-full">
        <CardHeader>
           <div className="flex justify-between items-center">
            <div>
                <CardTitle>Lista de Características</CardTitle>
                <CardDescription>Una lista de todas las características de vehículo definidas.</CardDescription>
            </div>
             <div className="flex items-center gap-2">
                 <Input
                    placeholder="Filtrar por nombre..."
                    value={nameFilter}
                    onChange={(e) => setNameFilter(e.target.value)}
                    className="max-w-sm"
                />
                {nameFilter && <Button variant="ghost" size="icon" onClick={() => setNameFilter("")}><X className="h-4 w-4"/></Button>}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table id="features-table">
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px]">Orden</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>Grupo</TableHead>
                <TableHead>Tipo de Campo</TableHead>
                <TableHead>Obligatorio</TableHead>
                <TableHead>Aplica A</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-[50px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-6 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[200px]" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-6 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                  </TableRow>
                ))
              ) : sortedAndFilteredFeatures.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-24 text-center">No se encontraron características.</TableCell>
                </TableRow>
              ) : (
                sortedAndFilteredFeatures.map((feature) => (
                  <TableRow key={feature.id} id={`feature-row-${feature.id}`}>
                    <TableCell className="font-medium">{feature.order}</TableCell>
                    <TableCell className="font-medium">{feature.name}</TableCell>
                    <TableCell>{feature.group || 'N/A'}</TableCell>
                    <TableCell><Badge variant="secondary">{getFieldTypeLabel(feature.fieldType)}</Badge></TableCell>
                    <TableCell>
                      <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              {feature.isRequired ? (
                                <CheckCircle className="h-5 w-5 text-primary" />
                              ) : (
                                <X className="h-5 w-5 text-muted-foreground" />
                              )}
                            </TooltipTrigger>
                            <TooltipContent><p>{feature.isRequired ? 'Sí' : 'No'}</p></TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                    </TableCell>
                    <TableCell className="max-w-xs truncate">
                        {feature.applicableVehicleTypeIds.map(id => vehicleTypes.find(vt => vt.id === id)?.name || 'Desconocido').join(', ')}
                    </TableCell>
                    <TableCell>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            {feature.disabled ? (
                              <Ban className="h-5 w-5 text-destructive" />
                            ) : (
                              <CheckCircle className="h-5 w-5 text-green-500" />
                            )}
                          </TooltipTrigger>
                          <TooltipContent><p>{feature.disabled ? 'Inactiva' : 'Activa'}</p></TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </TableCell>
                    <TableCell>
                      <AlertDialog>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button id={`feature-actions-button-${feature.id}`} aria-haspopup="true" size="icon" variant="ghost">
                              <MoreHorizontal />
                              <span className="sr-only">Menú</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                             <DropdownMenuItem onClick={() => { setSelectedFeature(feature); setIsDetailsDialogOpen(true); }}>
                              <Eye className="mr-2 h-4 w-4" /> Ver Detalles
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => { setSelectedFeature(feature); setIsFormDialogOpen(true); }}>
                              <Pencil className="mr-2 h-4 w-4" /> Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleToggleActive(feature)}>
                              {feature.disabled ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                              {feature.disabled ? 'Activar' : 'Desactivar'}
                            </DropdownMenuItem>
                            <AlertDialogTrigger asChild>
                              <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}>
                                <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                              </DropdownMenuItem>
                            </AlertDialogTrigger>
                          </DropdownMenuContent>
                        </DropdownMenu>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Esta acción no se puede deshacer. Esto eliminará permanentemente la característica <span className="font-bold">{feature.name}</span>.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteFeature(feature.id)}>Continuar</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
          <DialogContent className="sm:max-w-2xl">
              <DialogHeader>
                  <DialogTitle>Detalles de la Característica</DialogTitle>
                  <DialogDescription>Viendo detalles para <span className="font-bold">{selectedFeature?.name}</span>.</DialogDescription>
              </DialogHeader>
               {selectedFeature && (
                <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-4">
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                      <p className="font-medium text-muted-foreground">Nombre</p>
                      <p>{selectedFeature.name}</p>
                       <p className="font-medium text-muted-foreground">Orden</p>
                      <p>{selectedFeature.order}</p>
                      <p className="font-medium text-muted-foreground">Descripción</p>
                      <p>{selectedFeature.description || 'N/A'}</p>
                      <p className="font-medium text-muted-foreground">Icono</p>
                      <p>{selectedFeature.icon || 'N/A'}</p>
                      <p className="font-medium text-muted-foreground">Tipo de Campo</p>
                      <p>{getFieldTypeLabel(selectedFeature.fieldType)}</p>
                       {selectedFeature.fieldType === 'RADIO' && (
                         <>
                           <p className="font-medium text-muted-foreground">Grupo de Radio</p>
                           <p>{selectedFeature.group || 'N/A'}</p>
                         </>
                       )}
                       {selectedFeature.fieldType === 'TEXT' && (
                         <>
                           <p className="font-medium text-muted-foreground">Tipo de Máscara</p>
                           <p>{getMaskTypeLabel(selectedFeature.maskType)}</p>
                         </>
                       )}
                      <p className="font-medium text-muted-foreground">Estado</p>
                      <p>{selectedFeature.disabled ? 'Inactiva' : 'Activa'}</p>
                      <p className="font-medium text-muted-foreground">Obligatorio</p>
                      <p>{selectedFeature.isRequired ? 'Sí' : 'No'}</p>
                  </div>

                  {(selectedFeature.fieldType.startsWith('SELECT') || selectedFeature.fieldType === 'RADIO') && selectedFeature.optionGroups && selectedFeature.optionGroups.length > 0 && (
                    <div>
                      <Separator className="my-2"/>
                      <h4 className="font-medium text-sm mb-2">Opciones</h4>
                      <ul className="list-disc pl-5 text-sm space-y-1">
                        {selectedFeature.optionGroups.map((group, groupIndex) => (
                           <React.Fragment key={groupIndex}>
                              {group.label && <li className="font-semibold list-none -ml-5 mt-2">{group.label}</li>}
                               {group.options.map((option, optionIndex) => (
                                 <li key={optionIndex} className={cn("flex items-center gap-2", group.label && "ml-4")}>
                                     {option.isDefault && <Star className="h-4 w-4 text-yellow-500 fill-yellow-400" />}
                                     <span>{option.value}</span>
                                 </li>
                               ))}
                           </React.Fragment>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div>
                    <Separator className="my-2"/>
                    <h4 className="font-medium text-sm mb-2">Aplicable a Tipos de Vehículo</h4>
                    <div className="flex flex-wrap gap-1">
                      {selectedFeature.applicableVehicleTypeIds.length > 0 ? (
                        selectedFeature.applicableVehicleTypeIds.map(id => (
                          <Badge key={id} variant="secondary">{vehicleTypes.find(vt => vt.id === id)?.name || id}</Badge>
                        ))
                      ) : (
                        <p className="text-sm text-muted-foreground">No asignado a ningún tipo de vehículo.</p>
                      )}
                    </div>
                  </div>
                </div>
              )}
              <DialogFooter>
                  <Button variant="outline" onClick={() => setIsDetailsDialogOpen(false)}>Cerrar</Button>
              </DialogFooter>
          </DialogContent>
      </Dialog>
    </div>
  );
}
