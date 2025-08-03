
"use client";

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
import { MoreHorizontal, PlusCircle, Pencil, Trash2, Ban, CheckCircle, X, Gauge, Palette, Cog, Calendar, Users, Fuel, Car, Wrench, MapPin, Sparkles, Wind, Thermometer, Speaker, type LucideIcon, icons as lucideIcons, GaugeCircle, Paintbrush, Settings, UsersRound, CarFront, CarTaxiFront, Truck, Bike, Ship, Plane, AirVent, Sun, Moon, Snowflake, Battery, BatteryCharging, Bluetooth, Usb, Siren, Key, Lock, Unlock, Shield, ShieldCheck, Camera, Video, Volume2, Mic, Radio } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { FeatureFieldPreview } from "@/components/dashboard/feature-field-preview";


// Types and Schemas
interface VehicleType {
  id: string;
  name: string;
  disabled?: boolean;
}

const optionSchema = z.object({ value: z.string().min(1, "Option cannot be empty.") });

const featureFormSchema = z.object({
  name: z.string().min(1, "Feature name is required."),
  description: z.string().optional(),
  group: z.string().optional(),
  fieldType: z.enum(['TEXT', 'SELECT', 'CHECKBOX', 'RADIO']),
  icon: z.string().optional(),
  options: z.array(optionSchema).optional(),
  useInputMask: z.boolean().default(false).optional(),
  applicableVehicleTypeIds: z.array(z.string()).refine(value => value.length > 0, {
    message: "You must select at least one vehicle type.",
  }),
}).refine(data => {
    if ((data.fieldType === 'SELECT' || data.fieldType === 'RADIO') && (!data.options || data.options.length < 2)) {
        return false;
    }
    return true;
}, {
    message: "Select and Radio field types must have at least two options.",
    path: ["options"],
});


type FeatureFormValues = z.infer<typeof featureFormSchema>;

interface VehicleFeature extends FeatureFormValues {
    id: string;
    disabled?: boolean;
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
    { name: 'Unlock', icon: Unlock },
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
                <SelectValue placeholder="Select an icon">
                    <div className="flex items-center gap-2">
                        {SelectedIcon && <SelectedIcon className="h-4 w-4" />}
                        {value || 'Select an icon'}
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
    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "options"
    });

    const watchedValues = useWatch({
      control: form.control,
    });
    
    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 max-h-[75vh] overflow-y-auto pr-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <FormField control={form.control} name="fieldType" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Field Type</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl><SelectTrigger><SelectValue placeholder="Select a field type" /></SelectTrigger></FormControl>
                                <SelectContent>
                                    <SelectItem value="TEXT">Text Input</SelectItem>
                                    <SelectItem value="SELECT">Dropdown (Select)</SelectItem>
                                    <SelectItem value="CHECKBOX">Checkbox</SelectItem>
                                    <SelectItem value="RADIO">Radio Group</SelectItem>
                                </SelectContent>
                            </Select>
                            <FormDescription>The kind of input field this feature will use.</FormDescription>
                            <FormMessage />
                        </FormItem>
                    )} />
                    <FormField control={form.control} name="name" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Feature Name</FormLabel>
                            <FormControl><Input {...field} placeholder="e.g., Color, Transmission" /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )} />
                </div>
                 <FormField control={form.control} name="description" render={({ field }) => (
                    <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl><Textarea {...field} placeholder="A short explanation of the feature." /></FormControl>
                        <FormMessage />
                    </FormItem>
                )} />

                <FormField
                    control={form.control}
                    name="icon"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Icon (Optional)</FormLabel>
                            <FormControl>
                                <IconSelector value={field.value} onChange={field.onChange} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                {watchedValues.fieldType === 'TEXT' && (
                    <FormField
                        control={form.control}
                        name="useInputMask"
                        render={({ field }) => (
                            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                                <div className="space-y-0.5">
                                    <FormLabel>Mascara de entrada</FormLabel>
                                    <FormDescription>
                                        Separador de Miles y Decimales
                                    </FormDescription>
                                </div>
                                <FormControl>
                                    <Checkbox
                                        checked={field.value}
                                        onCheckedChange={field.onChange}
                                    />
                                </FormControl>
                            </FormItem>
                        )}
                    />
                )}
                
                {watchedValues.fieldType === 'RADIO' && (
                    <FormField control={form.control} name="group" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Group</FormLabel>
                            <FormControl><Input {...field} placeholder="e.g., Interior, Engine" /></FormControl>
                            <FormDescription>This field is only relevant for Radio Buttons, to group them.</FormDescription>
                            <FormMessage />
                        </FormItem>
                    )} />
                )}
                
                {(watchedValues.fieldType === 'SELECT' || watchedValues.fieldType === 'RADIO') && (
                    <div>
                         <Separator className="my-4"/>
                        <h3 className="text-lg font-medium mb-2">Options for {watchedValues.fieldType.toLowerCase()}</h3>
                        <div className="space-y-3">
                            {fields.map((field, index) => (
                                <div key={field.id} className="flex items-center gap-2">
                                    <FormField
                                        control={form.control}
                                        name={`options.${index}.value`}
                                        render={({ field }) => (
                                            <FormItem className="flex-grow">
                                                <FormControl><Input {...field} placeholder={`Option ${index + 1}`} /></FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                                        <X className="h-4 w-4 text-destructive" />
                                    </Button>
                                </div>
                            ))}
                             <Button type="button" variant="outline" size="sm" onClick={() => append({ value: '' })}>
                                <PlusCircle className="mr-2 h-4 w-4" /> Add Option
                            </Button>
                        </div>
                        <FormMessage>{form.formState.errors.options?.message}</FormMessage>
                    </div>
                )}
                 <Separator className="my-4"/>

                <div>
                    <h3 className="text-lg font-medium">Field Preview</h3>
                     <div className="mt-2 p-4 border rounded-md bg-muted/50 min-h-[100px] flex items-center justify-center">
                        <FeatureFieldPreview
                            name={watchedValues.name || "Field Name"}
                            fieldType={watchedValues.fieldType}
                            options={watchedValues.options}
                            icon={watchedValues.icon}
                        />
                    </div>
                </div>

                 <Separator className="my-4"/>
                 <div>
                    <h3 className="text-lg font-medium">Applicable Vehicle Types</h3>
                     <FormField
                        control={form.control}
                        name="applicableVehicleTypeIds"
                        render={() => (
                            <FormItem>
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
                    <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
                    <Button type="submit">{submitButtonText}</Button>
                </DialogFooter>
            </form>
        </Form>
    );
};


export default function GeneralFeaturesPage() {
  const [features, setFeatures] = useState<VehicleFeature[]>([]);
  const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
  const [selectedFeature, setSelectedFeature] = useState<VehicleFeature | null>(null);
  const { toast } = useToast();

  const form = useForm<FeatureFormValues>({
    resolver: zodResolver(featureFormSchema),
    defaultValues: {
      name: "",
      description: "",
      group: "",
      fieldType: 'TEXT',
      options: [],
      icon: undefined,
      useInputMask: false,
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
        console.error("Error fetching features:", error);
        toast({ variant: "destructive", title: "Fetch Failed", description: "Could not fetch features data." });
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
            form.reset({
                ...selectedFeature,
                description: selectedFeature.description || "",
                group: selectedFeature.group || "",
                icon: selectedFeature.icon || "",
                useInputMask: selectedFeature.useInputMask || false,
            });
        } else {
            form.reset({
                name: "", description: "", group: "", fieldType: "TEXT",
                options: [], applicableVehicleTypeIds: [], icon: "", useInputMask: false,
            });
        }
    }
  }, [isFormDialogOpen, selectedFeature, form]);

  const vehicleTypesMap = useMemo(() => new Map(vehicleTypes.map(t => [t.id, t.name])), [vehicleTypes]);

  async function onSubmit(data: FeatureFormValues) {
    const isEditing = !!selectedFeature;
    const featureData: Omit<VehicleFeature, 'id'> = {
      ...data,
      group: data.fieldType === 'RADIO' ? data.group : '',
      options: (data.fieldType === 'SELECT' || data.fieldType === 'RADIO') ? data.options : [],
      useInputMask: data.fieldType === 'TEXT' ? data.useInputMask : false,
      disabled: isEditing ? selectedFeature.disabled : false,
    };

    try {
      if (isEditing) {
        const featureDocRef = doc(db, "vehicleFeatures", selectedFeature.id);
        await updateDoc(featureDocRef, featureData as any);
        toast({ title: "Feature Updated", description: `${data.name} has been updated.` });
      } else {
        await addDoc(collection(db, "vehicleFeatures"), featureData);
        toast({ title: "Feature Added", description: `${data.name} has been added.` });
      }
      setIsFormDialogOpen(false);
      setSelectedFeature(null);
    } catch (error) {
      console.error("Error saving feature:", error);
      toast({ variant: "destructive", title: "Save Failed", description: "Could not save the feature." });
    }
  }

  async function handleDeleteFeature(featureId: string) {
    try {
      await deleteDoc(doc(db, "vehicleFeatures", featureId));
      toast({ title: "Feature Deleted", description: "The feature has been removed." });
    } catch (error) {
      console.error("Error deleting feature:", error);
      toast({ variant: "destructive", title: "Delete Failed", description: "Could not delete the feature." });
    }
  }

  async function handleToggleActive(feature: VehicleFeature) {
    const featureDocRef = doc(db, "vehicleFeatures", feature.id);
    const newDisabledState = !feature.disabled;
    try {
      await updateDoc(featureDocRef, { disabled: newDisabledState });
      toast({
        title: "Success",
        description: `Feature has been ${newDisabledState ? 'deactivated' : 'activated'}.`
      });
    } catch (error) {
      console.error("Error updating status:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not update feature status."
      });
    }
  }
  
  return (
    <div id="general-features-page" className="space-y-8">
      <div id="features-header" className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Manage General Features</h1>
          <p className="text-muted-foreground">Define custom features for different vehicle types.</p>
        </div>
        <Dialog open={isFormDialogOpen} onOpenChange={(isOpen) => { setIsFormDialogOpen(isOpen); if(!isOpen) setSelectedFeature(null); }}>
            <DialogTrigger asChild>
                <Button id="add-feature-button" onClick={() => setSelectedFeature(null)}>
                  <PlusCircle /> Add Feature
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>{selectedFeature ? 'Edit Feature' : 'Add New Feature'}</DialogTitle>
                    <DialogDescription>
                       {selectedFeature ? 'Update the details for this feature.' : 'Enter the details for the new feature.'}
                    </DialogDescription>
                </DialogHeader>
                <FeatureForm 
                    form={form} 
                    onSubmit={onSubmit} 
                    onCancel={() => setIsFormDialogOpen(false)}
                    vehicleTypes={vehicleTypes}
                    submitButtonText={selectedFeature ? 'Save Changes' : 'Add Feature'}
                />
            </DialogContent>
        </Dialog>
      </div>

      <Card id="feature-list-card" className="w-full">
        <CardHeader>
          <CardTitle>Feature List</CardTitle>
          <CardDescription>A list of all defined vehicle features.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table id="features-table">
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Group</TableHead>
                <TableHead>Field Type</TableHead>
                <TableHead>Applies To</TableHead>
                <TableHead>Status</TableHead>
                <TableHead><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[200px]" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-6 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                  </TableRow>
                ))
              ) : features.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">No features found.</TableCell>
                </TableRow>
              ) : (
                features.map(feature => (
                  <TableRow key={feature.id} id={`feature-row-${feature.id}`}>
                    <TableCell className="font-medium">{feature.name}</TableCell>
                    <TableCell>{feature.group || 'N/A'}</TableCell>
                    <TableCell><Badge variant="secondary">{feature.fieldType}</Badge></TableCell>
                    <TableCell className="max-w-xs truncate">
                        {feature.applicableVehicleTypeIds.map(id => vehicleTypesMap.get(id)).join(', ')}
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
                          <TooltipContent><p>{feature.disabled ? 'Inactive' : 'Active'}</p></TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </TableCell>
                    <TableCell>
                      <AlertDialog>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button id={`feature-actions-button-${feature.id}`} aria-haspopup="true" size="icon" variant="ghost">
                              <MoreHorizontal />
                              <span className="sr-only">Toggle menu</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => { setSelectedFeature(feature); setIsFormDialogOpen(true); }}>
                              <Pencil className="mr-2 h-4 w-4" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleToggleActive(feature)}>
                              {feature.disabled ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                              {feature.disabled ? 'Activate' : 'Deactivate'}
                            </DropdownMenuItem>
                            <AlertDialogTrigger asChild>
                              <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}>
                                <Trash2 className="mr-2 h-4 w-4" /> Delete
                              </DropdownMenuItem>
                            </AlertDialogTrigger>
                          </DropdownMenuContent>
                        </DropdownMenu>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This action cannot be undone. This will permanently delete the feature <span className="font-bold">{feature.name}</span>.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteFeature(feature.id)}>Continue</AlertDialogAction>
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
    </div>
  );
}
