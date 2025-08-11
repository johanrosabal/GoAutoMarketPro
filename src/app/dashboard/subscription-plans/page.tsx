
"use client";

import { useEffect, useState, memo, useMemo } from "react";
import { useForm, useFieldArray, type UseFormReturn, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, writeBatch, query, where, getDocs } from "firebase/firestore";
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
import { MoreHorizontal, PlusCircle, Pencil, Trash2, Ban, CheckCircle, X, Eye, Copy } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import type { SubscriptionPlan, VehicleType } from "@/lib/types";


const featureSchema = z.object({
    name: z.string().min(1, "El nombre de la característica es requerido."),
    price: z.preprocess(
      (val) => String(val).replace(/,/g, ''),
      z.coerce.number({invalid_type_error: "El precio debe ser un número."}).nonnegative("El precio no puede ser negativo.")
    ),
});

const informationalItemSchema = z.object({
  value: z.string().min(1, "El texto no puede estar vacío."),
});

const planFormSchema = z.object({
  name: z.string().min(1, "El nombre del plan es requerido."),
  price: z.preprocess(
    (val) => String(val).replace(/,/g, ''),
    z.coerce.number({invalid_type_error: "El precio debe ser un número."}).nonnegative("El precio no puede ser negativo.")
  ),
  period: z.enum(['DIA', 'SEMANA', 'MES'], { required_error: "El período es requerido." }),
  duration: z.coerce.number().int().min(1, "La duración debe ser de al menos 1."),
  isDefault: z.boolean().default(false),
  description: z.string().min(1, "La descripción es requerida."),
  features: z.array(featureSchema).optional(),
  informationalItems: z.array(informationalItemSchema).optional(),
  applicableVehicleTypeIds: z.array(z.string()).refine(value => value.some(item => item), {
    message: "Debes seleccionar al menos un tipo de vehículo.",
  }),
});

type PlanFormValues = z.infer<typeof planFormSchema>;

const formatCurrencyInput = (value: string | number): string => {
    if (!value) return "0";
    let num = String(value).replace(/[^\d.]/g, '');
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
    const { fields: featureFields, append: appendFeature, remove: removeFeature } = useFieldArray({
        control: form.control,
        name: "features"
    });
    
    const { fields: infoItemFields, append: appendInfoItem, remove: removeInfoItem } = useFieldArray({
        control: form.control,
        name: "informationalItems"
    });

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 max-h-[75vh] overflow-y-auto pr-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <FormField control={form.control} name="name" render={({ field }) => (
                        <FormItem className="lg:col-span-3">
                            <FormLabel>Nombre del Plan</FormLabel>
                            <FormControl><Input {...field} /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )} />
                    <FormField control={form.control} name="price" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Precio Base</FormLabel>
                             <FormControl><Input {...field} type="text" className="text-right" onChange={(e) => field.onChange(formatCurrencyInput(e.target.value))} /></FormControl>
                            <FormDescription>Precio base en USD.</FormDescription>
                            <FormMessage />
                        </FormItem>
                    )} />
                     <FormField control={form.control} name="period" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Período</FormLabel>
                             <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl><SelectTrigger><SelectValue placeholder="Selecciona un período" /></SelectTrigger></FormControl>
                                <SelectContent>
                                    <SelectItem value="DIA">Día</SelectItem>
                                    <SelectItem value="SEMANA">Semana</SelectItem>
                                    <SelectItem value="MES">Mes</SelectItem>
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )} />
                     <FormField control={form.control} name="duration" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Duración</FormLabel>
                            <FormControl><Input type="number" min="1" {...field} onChange={e => field.onChange(Math.abs(parseInt(e.target.value, 10)) || 1)} /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )} />
                    <FormField control={form.control} name="description" render={({ field }) => (
                        <FormItem className="lg:col-span-3">
                            <FormLabel>Descripción</FormLabel>
                            <FormControl><Textarea {...field} /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )} />
                     <FormField control={form.control} name="isDefault" render={({ field }) => (
                        <FormItem className="lg:col-span-3 flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                           <div className="space-y-0.5">
                            <FormLabel>Plan por Defecto</FormLabel>
                            <FormDescription>Establecer este plan como la opción por defecto.</FormDescription>
                           </div>
                           <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                        </FormItem>
                     )} />
                </div>
                
                <Separator />
                
                <div>
                    <h3 className="text-lg font-medium">Puntos Informativos</h3>
                    <div className="space-y-2 pt-2">
                        {infoItemFields.map((field, index) => (
                           <div key={field.id} className="flex items-center gap-4">
                               <FormField
                                  control={form.control}
                                  name={`informationalItems.${index}.value`}
                                  render={({ field }) => (
                                      <FormItem className="flex-grow">
                                          <FormControl><Input {...field} placeholder={`Punto informativo ${index + 1}`} /></FormControl>
                                          <FormMessage />
                                      </FormItem>
                                  )}
                              />
                              <Button type="button" variant="ghost" size="icon" onClick={() => removeInfoItem(index)}>
                                  <X className="h-4 w-4 text-destructive" />
                              </Button>
                           </div>
                        ))}
                        <Button type="button" variant="outline" size="sm" onClick={() => appendInfoItem({ value: '' })}>
                            <PlusCircle className="mr-2 h-4 w-4" /> Añadir Punto Informativo
                        </Button>
                        <FormMessage>{form.formState.errors.informationalItems?.message}</FormMessage>
                    </div>
                </div>


                <Separator />

                <div>
                    <h3 className="text-lg font-medium">Características con Precio Adicional</h3>
                    <div className="space-y-4 pt-2">
                        {featureFields.map((field, index) => (
                           <div key={field.id} className="flex items-start gap-4 p-3 border rounded-lg">
                                <div className="grid grid-cols-2 gap-4 flex-grow">
                                     <FormField control={form.control} name={`features.${index}.name`} render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Nombre de la Característica</FormLabel>
                                            <FormControl><Input {...field} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                     <FormField control={form.control} name={`features.${index}.price`} render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Precio</FormLabel>
                                            <FormControl><Input {...field} type="text" className="text-right" onChange={(e) => field.onChange(formatCurrencyInput(String(e.target.value)))} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                </div>
                                <Button type="button" variant="ghost" size="icon" onClick={() => removeFeature(index)} className="mt-8">
                                    <X className="h-4 w-4 text-destructive" />
                                </Button>
                           </div>
                        ))}
                        <Button type="button" variant="outline" size="sm" onClick={() => appendFeature({ name: '', price: 0 })}>
                            <PlusCircle className="mr-2 h-4 w-4" /> Añadir Característica
                        </Button>
                         <FormMessage>{form.formState.errors.features?.message}</FormMessage>
                    </div>
                </div>

                <Separator />
                
                <div>
                    <h3 className="text-lg font-medium">Tipos de Vehículo Aplicables</h3>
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
                    <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
                    <Button type="submit" disabled={form.formState.isSubmitting}>{submitButtonText}</Button>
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
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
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
      features: [],
      informationalItems: [],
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
      console.error("Error al obtener planes:", error);
      toast({ variant: "destructive", title: "Error de Carga", description: "No se pudieron obtener los planes de suscripción." });
      setLoading(false);
    });
    return () => plansUnsub();
  }, [toast]);
  
  useEffect(() => {
    if (isFormDialogOpen && selectedPlan) {
        form.reset({
            ...selectedPlan,
            price: formatCurrencyInput(String(selectedPlan.price)) as any,
            features: selectedPlan.features?.map(f => ({...f, price: formatCurrencyInput(String(f.price)) as any })) || [],
            informationalItems: selectedPlan.informationalItems?.map(item => ({value: item})) || []
        });
    } else {
        form.reset({
            name: "", price: 0, period: "MES", duration: 30, isDefault: false,
            description: "", features: [], informationalItems: [],
            applicableVehicleTypeIds: [],
        });
    }
  }, [isFormDialogOpen, selectedPlan, form]);


  const filteredPlans = useMemo(() => plans.filter(plan => 
    plan.name.toLowerCase().includes(nameFilter.toLowerCase())
  ), [plans, nameFilter]);
  
  const vehicleTypesMap = useMemo(() => new Map(vehicleTypes.map(t => [t.id, t.name])), [vehicleTypes]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
  };
  
  const handleClonePlan = (plan: SubscriptionPlan) => {
    const clonedData = {
        ...plan,
        name: `${plan.name} (Copia)`,
        isDefault: false, // El plan clonado no debe ser el predeterminado
    };
    setSelectedPlan(clonedData as SubscriptionPlan); // Se convierte ya que aún no tiene ID
    setIsFormDialogOpen(true);
  };


  async function onSubmit(data: PlanFormValues) {
    const isEditing = !!selectedPlan?.id;
    const planData = {
      ...data,
      disabled: isEditing ? selectedPlan.disabled : false,
      informationalItems: data.informationalItems?.map(item => item.value) || [],
    };

    try {
        const batch = writeBatch(db);

        // Si se establece este plan como predeterminado, desmarcar cualquier otro plan predeterminado
        if (data.isDefault) {
            const q = query(collection(db, "subscriptionPlans"), where("isDefault", "==", true));
            const querySnapshot = await getDocs(q);
            querySnapshot.forEach((doc) => {
                if (!isEditing || (isEditing && doc.id !== selectedPlan.id)) {
                    batch.update(doc.ref, { isDefault: false });
                }
            });
        }

      if (isEditing) {
        const planDocRef = doc(db, "subscriptionPlans", selectedPlan.id);
        batch.update(planDocRef, planData as any);
        toast({ title: "Plan Actualizado", description: `${data.name} ha sido actualizado.` });
      } else {
        const newPlanRef = doc(collection(db, "subscriptionPlans"));
        batch.set(newPlanRef, planData as any);
        toast({ title: "Plan Añadido", description: `${data.name} ha sido añadido.` });
      }
      
      await batch.commit();
      setIsFormDialogOpen(false);
      setSelectedPlan(null);
    } catch (error) {
      console.error("Error al guardar el plan:", error);
      toast({ variant: "destructive", title: "Error al Guardar", description: "No se pudo guardar el plan de suscripción." });
    }
  }

  async function handleDeletePlan(planId: string) {
    try {
      await deleteDoc(doc(db, "subscriptionPlans", planId));
      toast({ title: "Plan Eliminado", description: "El plan ha sido eliminado." });
    } catch (error) {
      console.error("Error al eliminar el plan:", error);
      toast({ variant: "destructive", title: "Error al Eliminar", description: "No se pudo eliminar el plan." });
    }
  }

  async function handleToggleActive(plan: SubscriptionPlan) {
    const planDocRef = doc(db, "subscriptionPlans", plan.id);
    const newDisabledState = !plan.disabled;
    try {
      await updateDoc(planDocRef, { disabled: newDisabledState });
      toast({
        title: "Éxito",
        description: `El plan ha sido ${newDisabledState ? 'desactivado' : 'activado'}.`
      });
    } catch (error) {
      console.error("Error al actualizar el estado:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo actualizar el estado del plan."
      });
    }
  }
  
  return (
    <div id="subscription-plans-page" className="space-y-8">
      <div id="plans-header" className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Gestionar Planes de Suscripción</h1>
          <p className="text-muted-foreground">Crea y gestiona los planes de suscripción para los listados.</p>
        </div>
        <Dialog open={isFormDialogOpen} onOpenChange={(isOpen) => { setIsFormDialogOpen(isOpen); if(!isOpen) setSelectedPlan(null); }}>
            <DialogTrigger asChild>
                <Button id="add-plan-button" onClick={() => setSelectedPlan(null)}>
                  <PlusCircle /> Añadir Plan
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-4xl">
                <DialogHeader>
                    <DialogTitle>{selectedPlan?.id ? 'Editar Plan' : 'Añadir Nuevo Plan'}</DialogTitle>
                    <DialogDescription>
                       {selectedPlan?.id ? 'Actualiza los detalles de este plan de suscripción.' : 'Introduce los detalles para el nuevo plan de suscripción.'}
                    </DialogDescription>
                </DialogHeader>
                <PlanForm 
                    form={form} 
                    onSubmit={onSubmit} 
                    onCancel={() => setIsFormDialogOpen(false)}
                    vehicleTypes={vehicleTypes}
                    submitButtonText={selectedPlan?.id ? 'Guardar Cambios' : 'Añadir Plan'}
                />
            </DialogContent>
        </Dialog>
      </div>

      <Card id="plan-list-card" className="w-full">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Lista de Planes de Suscripción</CardTitle>
              <CardDescription>Una lista de todos los planes de suscripción disponibles.</CardDescription>
            </div>
            <Input
              placeholder="Filtrar por Nombre..."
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
                <TableHead>#</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>Precio</TableHead>
                <TableHead>Duración</TableHead>
                <TableHead>Por Defecto</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-[30px]" /></TableCell>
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
                  <TableCell colSpan={7} className="h-24 text-center">No se encontraron planes.</TableCell>
                </TableRow>
              ) : (
                filteredPlans.map((plan, index) => (
                  <TableRow key={plan.id} id={`plan-row-${plan.id}`}>
                    <TableCell className="font-medium">{index + 1}</TableCell>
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
                                    <TooltipContent><p>Plan por Defecto</p></TooltipContent>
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
                            <p>{plan.disabled ? 'Inactivo' : 'Activo'}</p>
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
                              <span className="sr-only">Menú</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                             <DropdownMenuItem onClick={() => { setSelectedPlan(plan); setIsDetailsDialogOpen(true); }}>
                              <Eye className="mr-2 h-4 w-4" /> Detalles
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => { setSelectedPlan(plan); setIsFormDialogOpen(true); }}>
                              <Pencil className="mr-2 h-4 w-4" /> Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleClonePlan(plan)}>
                              <Copy className="mr-2 h-4 w-4" /> Clonar
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleToggleActive(plan)}>
                              {plan.disabled ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                              {plan.disabled ? 'Activar' : 'Desactivar'}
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
                              Esta acción no se puede deshacer. Esto eliminará permanentemente el plan <span className="font-bold">{plan.name}</span>.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeletePlan(plan.id)}>Continuar</AlertDialogAction>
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
            <DialogTitle>Detalles del Plan: {selectedPlan?.name}</DialogTitle>
             <DialogDescription>{selectedPlan?.description}</DialogDescription>
          </DialogHeader>
          {selectedPlan && (
             <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-4">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                    <div>
                        <p className="font-medium text-muted-foreground">Precio</p>
                        <p className="text-lg font-semibold">{formatCurrency(selectedPlan.price)}</p>
                    </div>
                     <div>
                        <p className="font-medium text-muted-foreground">Duración</p>
                        <p>{selectedPlan.duration} {selectedPlan.period.toLowerCase()}{selectedPlan.duration > 1 && 's'}</p>
                    </div>
                     <div>
                        <p className="font-medium text-muted-foreground">Estado</p>
                        <Badge variant={selectedPlan.disabled ? "outline" : "default"}>{selectedPlan.disabled ? "Inactivo" : "Activo"}</Badge>
                    </div>
                    {selectedPlan.isDefault && (
                        <div>
                            <p className="font-medium text-muted-foreground">Plan por Defecto</p>
                            <Badge variant="secondary">Sí</Badge>
                        </div>
                    )}
                </div>
                <Separator />
                <div>
                    <h4 className="font-medium mb-2">Puntos Informativos</h4>
                     <ul className="list-disc pl-4 space-y-1 text-sm">
                        {selectedPlan.informationalItems?.map((item, idx) => <li key={idx}>{item}</li>)}
                    </ul>
                </div>
                <Separator />
                <div>
                    <h4 className="font-medium mb-2">Características Incluidas</h4>
                    <ul className="space-y-2 text-sm">
                        {selectedPlan.features?.map((feature, index) => (
                            <li key={index} className="flex justify-between items-center">
                                <span>{feature.name}</span>
                                <span className="font-mono text-muted-foreground">{formatCurrency(feature.price)}</span>
                            </li>
                        ))}
                    </ul>
                </div>
                <Separator />
                 <div>
                    <h4 className="font-medium mb-2">Tipos de Vehículo Aplicables</h4>
                    <div className="flex flex-wrap gap-2">
                        {selectedPlan.applicableVehicleTypeIds.map(typeId => (
                            <Badge key={typeId} variant="outline">{vehicleTypesMap.get(typeId) || "Tipo Desconocido"}</Badge>
                        ))}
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
