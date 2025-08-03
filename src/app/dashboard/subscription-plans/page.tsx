
"use client";

import { useEffect, useState, memo } from "react";
import { useForm, useFieldArray, type UseFormReturn } from "react-hook-form";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { MoreHorizontal, PlusCircle, Pencil, Trash2, Ban, CheckCircle, X } from "lucide-react";
import { Separator } from "@/components/ui/separator";

// Types and Schemas
interface VehicleType {
  id: string;
  name: string;
}

interface PlanFeature {
  name: string;
  price: number;
}

interface SubscriptionPlan {
  id: string;
  name: string;
  price: number;
  period: 'DIA' | 'SEMANA' | 'MES';
  duration: number;
  isDefault: boolean;
  description: string;
  features: PlanFeature[];
  applicableVehicleTypeIds: string[];
  disabled?: boolean;
}

const featureSchema = z.object({
    name: z.string().min(1, "Feature name is required."),
    price: z.preprocess(
      (val) => String(val).replace(/,/g, ''),
      z.coerce.number({invalid_type_error: "Price must be a number."}).nonnegative("Price cannot be negative.")
    ),
});

const planFormSchema = z.object({
  name: z.string().min(1, "Plan name is required."),
  price: z.preprocess(
    (val) => String(val).replace(/,/g, ''),
    z.coerce.number({invalid_type_error: "Price must be a number."}).nonnegative("Price cannot be negative.")
  ),
  period: z.enum(['DIA', 'SEMANA', 'MES'], { required_error: "Period is required." }),
  duration: z.coerce.number().int().min(1, "Duration must be at least 1."),
  isDefault: z.boolean().default(false),
  description: z.string().min(1, "Description is required."),
  features: z.array(featureSchema).min(1, "At least one feature is required."),
  applicableVehicleTypeIds: z.array(z.string()).refine(value => value.some(item => item), {
    message: "You have to select at least one vehicle type.",
  }),
});

type PlanFormValues = z.infer<typeof planFormSchema>;

const formatCurrencyInput = (value: string): string => {
    if (!value) return "0";
    let num = value.replace(/[^\d.]/g, '');
    const parts = num.split('.');
    let integerPart = parts[0];
    let decimalPart = parts.length > 1 ? '.' + parts[1].slice(0, 2) : '';
    if (integerPart.length > 12) integerPart = integerPart.slice(0, 12);
    integerPart = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return integerPart + decimalPart;
};

interface PlanFormProps {
    form: UseFormReturn<PlanFormValues>;
    onSubmit: (data: PlanFormValues) => void;
    onCancel: () => void;
    vehicleTypes: VehicleType[];
    submitButtonText: string;
}

const PlanForm = memo(({ form, onSubmit, onCancel, vehicleTypes, submitButtonText }: PlanFormProps) => {
    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "features"
    });

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 max-h-[75vh] overflow-y-auto pr-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <FormField control={form.control} name="name" render={({ field }) => (
                        <FormItem className="lg:col-span-3">
                            <FormLabel>Plan Name</FormLabel>
                            <FormControl><Input {...field} /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )} />
                    <FormField control={form.control} name="price" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Base Price</FormLabel>
                             <FormControl><Input {...field} type="text" className="text-right" onChange={(e) => field.onChange(formatCurrencyInput(e.target.value))} /></FormControl>
                            <FormDescription>Base price in USD.</FormDescription>
                            <FormMessage />
                        </FormItem>
                    )} />
                     <FormField control={form.control} name="period" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Period</FormLabel>
                             <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl><SelectTrigger><SelectValue placeholder="Select a period" /></SelectTrigger></FormControl>
                                <SelectContent>
                                    <SelectItem value="DIA">Day</SelectItem>
                                    <SelectItem value="SEMANA">Week</SelectItem>
                                    <SelectItem value="MES">Month</SelectItem>
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )} />
                     <FormField control={form.control} name="duration" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Duration</FormLabel>
                            <FormControl><Input type="number" min="1" {...field} onChange={e => field.onChange(Math.abs(parseInt(e.target.value, 10)) || 1)} /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )} />
                    <FormField control={form.control} name="description" render={({ field }) => (
                        <FormItem className="lg:col-span-3">
                            <FormLabel>Description</FormLabel>
                            <FormControl><Textarea {...field} /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )} />
                     <FormField control={form.control} name="isDefault" render={({ field }) => (
                        <FormItem className="lg:col-span-3 flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                           <div className="space-y-0.5">
                            <FormLabel>Default Plan</FormLabel>
                            <FormDescription>Set this plan as the default option.</FormDescription>
                           </div>
                           <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                        </FormItem>
                     )} />
                </div>
                
                <Separator />

                <div>
                    <h3 className="text-lg font-medium">Features</h3>
                    <div className="space-y-4 pt-2">
                        {fields.map((field, index) => (
                           <div key={field.id} className="flex items-start gap-4 p-3 border rounded-lg">
                                <div className="grid grid-cols-2 gap-4 flex-grow">
                                     <FormField control={form.control} name={`features.${index}.name`} render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Feature Name</FormLabel>
                                            <FormControl><Input {...field} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                     <FormField control={form.control} name={`features.${index}.price`} render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Price</FormLabel>
                                            <FormControl><Input {...field} type="text" className="text-right" onChange={(e) => field.onChange(formatCurrencyInput(e.target.value))} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                </div>
                                <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} className="mt-8">
                                    <X className="h-4 w-4 text-destructive" />
                                </Button>
                           </div>
                        ))}
                        <Button type="button" variant="outline" size="sm" onClick={() => append({ name: '', price: 0 })}>
                            <PlusCircle className="mr-2 h-4 w-4" /> Add Feature
                        </Button>
                         <FormMessage>{form.formState.errors.features?.message}</FormMessage>
                    </div>
                </div>

                <Separator />
                
                <div>
                    <h3 className="text-lg font-medium">Applicable Vehicle Types</h3>
                     <FormField
                        control={form.control}
                        name="applicableVehicleTypeIds"
                        render={() => (
                            <FormItem>
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 py-2">
                                {vehicleTypes.map((item) => (
                                <FormField
                                    key={item.id}
                                    control={form.control}
                                    name="applicableVehicleTypeIds"
                                    render={({ field }) => {
                                    return (
                                        <FormItem
                                        key={item.id}
                                        className="flex flex-row items-start space-x-3 space-y-0"
                                        >
                                        <FormControl>
                                            <Checkbox
                                                checked={field.value?.includes(item.id)}
                                                onCheckedChange={(checked) => {
                                                    return checked
                                                    ? field.onChange([...(field.value || []), item.id])
                                                    : field.onChange(
                                                        field.value?.filter(
                                                        (value) => value !== item.id
                                                        )
                                                    )
                                                }}
                                            />
                                        </FormControl>
                                        <FormLabel className="font-normal">
                                            {item.name}
                                        </FormLabel>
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
});
PlanForm.displayName = "PlanForm";

export default function SubscriptionPlansPage() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [nameFilter, setNameFilter] = useState("");
  const { toast } = useToast();

  const form = useForm<PlanFormValues>({
    resolver: zodResolver(planFormSchema),
    defaultValues: {
      name: "",
      price: 0,
      period: "MES",
      duration: 30,
      isDefault: false,
      description: "",
      features: [{ name: "Standard Listing", price: 0 }],
      applicableVehicleTypeIds: [],
    },
  });

  useEffect(() => {
    const typesUnsub = onSnapshot(collection(db, "vehicleTypes"), (snapshot) => {
      const typesList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as VehicleType));
      setVehicleTypes(typesList.filter(t => !t.disabled));
    });
    return () => typesUnsub();
  }, []);

  useEffect(() => {
    setLoading(true);
    const plansUnsub = onSnapshot(collection(db, "subscriptionPlans"), (snapshot) => {
      const plansList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as SubscriptionPlan));
      setPlans(plansList);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching plans:", error);
      toast({ variant: "destructive", title: "Fetch Failed", description: "Could not fetch subscription plans." });
      setLoading(false);
    });
    return () => plansUnsub();
  }, [toast]);
  
  useEffect(() => {
    if (isFormDialogOpen) {
        if (selectedPlan) {
            form.reset({
                ...selectedPlan,
                price: formatCurrencyInput(String(selectedPlan.price)),
                features: selectedPlan.features.map(f => ({...f, price: formatCurrencyInput(String(f.price))})),
            } as any);
        } else {
            form.reset({
                name: "", price: "0", period: "MES", duration: 30, isDefault: false,
                description: "", features: [{ name: 'Standard Listing', price: '0' }],
                applicableVehicleTypeIds: [],
            } as any);
        }
    }
  }, [isFormDialogOpen, selectedPlan, form]);


  const filteredPlans = plans.filter(plan => 
      plan.name.toLowerCase().includes(nameFilter.toLowerCase())
  );
  
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
  };

  async function onSubmit(data: PlanFormValues) {
    const isEditing = !!selectedPlan;
    const planData = {
      ...data,
      disabled: isEditing ? selectedPlan.disabled : false,
    };

    try {
      if (isEditing) {
        const planDocRef = doc(db, "subscriptionPlans", selectedPlan.id);
        await updateDoc(planDocRef, planData);
        toast({ title: "Plan Updated", description: `${data.name} has been updated.` });
      } else {
        await addDoc(collection(db, "subscriptionPlans"), planData);
        toast({ title: "Plan Added", description: `${data.name} has been added.` });
      }
      setIsFormDialogOpen(false);
      setSelectedPlan(null);
    } catch (error) {
      console.error("Error saving plan:", error);
      toast({ variant: "destructive", title: "Save Failed", description: "Could not save the subscription plan." });
    }
  }

  async function handleDeletePlan(planId: string) {
    try {
      await deleteDoc(doc(db, "subscriptionPlans", planId));
      toast({ title: "Plan Deleted", description: "The plan has been removed." });
    } catch (error) {
      console.error("Error deleting plan:", error);
      toast({ variant: "destructive", title: "Delete Failed", description: "Could not delete the plan." });
    }
  }

  async function handleToggleActive(plan: SubscriptionPlan) {
    const planDocRef = doc(db, "subscriptionPlans", plan.id);
    const newDisabledState = !plan.disabled;
    try {
      await updateDoc(planDocRef, { disabled: newDisabledState });
      toast({
        title: "Success",
        description: `Plan has been ${newDisabledState ? 'deactivated' : 'activated'}.`
      });
    } catch (error) {
      console.error("Error updating status:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not update plan status."
      });
    }
  }
  
  return (
    <div id="subscription-plans-page" className="space-y-8">
      <div id="plans-header" className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Manage Subscription Plans</h1>
          <p className="text-muted-foreground">Create and manage subscription plans for listings.</p>
        </div>
        <Dialog open={isFormDialogOpen} onOpenChange={(isOpen) => { setIsFormDialogOpen(isOpen); if(!isOpen) setSelectedPlan(null); }}>
            <DialogTrigger asChild>
                <Button id="add-plan-button" onClick={() => setSelectedPlan(null)}>
                  <PlusCircle /> Add Plan
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-4xl">
                <DialogHeader>
                    <DialogTitle>{selectedPlan ? 'Edit Plan' : 'Add New Plan'}</DialogTitle>
                    <DialogDescription>
                       {selectedPlan ? 'Update the details for this subscription plan.' : 'Enter the details for the new subscription plan.'}
                    </DialogDescription>
                </DialogHeader>
                <PlanForm 
                    form={form} 
                    onSubmit={onSubmit} 
                    onCancel={() => setIsFormDialogOpen(false)}
                    vehicleTypes={vehicleTypes}
                    submitButtonText={selectedPlan ? 'Save Changes' : 'Add Plan'}
                />
            </DialogContent>
        </Dialog>
      </div>

      <Card id="plan-list-card" className="w-full">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Subscription Plan List</CardTitle>
              <CardDescription>A list of all available subscription plans.</CardDescription>
            </div>
            <Input
              placeholder="Filter by Name..."
              value={nameFilter}
              onChange={(e) => setNameFilter(e.target.value)}
              className="max-w-sm"
            />
          </div>
        </CardHeader>
        <CardContent>
          <Table id="plans-table">
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Default</TableHead>
                <TableHead>Status</TableHead>
                <TableHead><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-[200px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-6 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-6 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                  </TableRow>
                ))
              ) : filteredPlans.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">No plans found.</TableCell>
                </TableRow>
              ) : (
                filteredPlans.map(plan => (
                  <TableRow key={plan.id} id={`plan-row-${plan.id}`}>
                    <TableCell className="font-medium">{plan.name}</TableCell>
                    <TableCell>{formatCurrency(plan.price)}</TableCell>
                    <TableCell>{plan.duration} {plan.period.toLowerCase()}{plan.duration > 1 ? 's' : ''}</TableCell>
                    <TableCell>
                        {plan.isDefault && (
                             <TooltipProvider>
                                <Tooltip>
                                    <TooltipTrigger>
                                        <CheckCircle className="h-5 w-5 text-primary" />
                                    </TooltipTrigger>
                                    <TooltipContent><p>Default Plan</p></TooltipContent>
                                </Tooltip>
                             </TooltipProvider>
                        )}
                    </TableCell>
                    <TableCell>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            {plan.disabled ? (
                              <Ban className="h-5 w-5 text-destructive" />
                            ) : (
                              <CheckCircle className="h-5 w-5 text-green-500" />
                            )}
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{plan.disabled ? 'Inactive' : 'Active'}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </TableCell>
                    <TableCell>
                      <AlertDialog>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button id={`plan-actions-button-${plan.id}`} aria-haspopup="true" size="icon" variant="ghost">
                              <MoreHorizontal />
                              <span className="sr-only">Toggle menu</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => { setSelectedPlan(plan); setIsFormDialogOpen(true); }}>
                              <Pencil className="mr-2 h-4 w-4" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleToggleActive(plan)}>
                              {plan.disabled ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                              {plan.disabled ? 'Activate' : 'Deactivate'}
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
                              This action cannot be undone. This will permanently delete the plan <span className="font-bold">{plan.name}</span>.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeletePlan(plan.id)}>Continue</AlertDialogAction>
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

