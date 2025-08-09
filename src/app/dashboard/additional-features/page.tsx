
"use client";

import { useEffect, useState, memo, useMemo, Fragment } from "react";
import { useForm, useFieldArray, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { MoreHorizontal, PlusCircle, Pencil, Trash2, Ban, CheckCircle, X, Eye, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { Combobox } from "@/components/ui/combobox";

// Types and Schemas
interface VehicleType {
  id: string;
  name: string;
  disabled?: boolean;
}

const optionSchema = z.object({ value: z.string().min(1, "La opción no puede estar vacía.") });

const featureFormSchema = z.object({
  name: z.string().min(1, "El nombre de la característica es requerido."),
  description: z.string().optional(),
  applicableVehicleTypeIds: z.array(z.string()).refine(value => value.length > 0, {
    message: "Debes seleccionar al menos un tipo de vehículo.",
  }),
  options: z.array(optionSchema).refine(value => value.length > 0, {
    message: "Debes añadir al menos una opción.",
  }),
});

type FeatureFormValues = z.infer<typeof featureFormSchema>;

interface AdditionalFeature extends FeatureFormValues {
  id: string;
  disabled?: boolean;
}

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

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 max-h-[75vh] overflow-y-auto pr-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <FormField control={form.control} name="name" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Nombre del Grupo de Características</FormLabel>
                            <FormControl><Input {...field} placeholder="Ej: Seguridad, Confort" /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )} />
                </div>
                 <FormField control={form.control} name="description" render={({ field }) => (
                    <FormItem>
                        <FormLabel>Descripción</FormLabel>
                        <FormControl><Textarea {...field} placeholder="Una breve explicación del grupo de características." /></FormControl>
                        <FormMessage />
                    </FormItem>
                )} />

                <Separator className="my-4"/>

                <div>
                    <h3 className="text-lg font-medium">Opciones Seleccionables</h3>
                    <div className="space-y-3 pt-2">
                        {fields.map((field, index) => (
                            <div key={field.id} className="flex items-center gap-2">
                                <FormField
                                    control={form.control}
                                    name={`options.${index}.value`}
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
                        ))}
                        <Button type="button" variant="outline" size="sm" onClick={() => append({ value: '' })}>
                            <PlusCircle className="mr-2 h-4 w-4" /> Añadir Opción
                        </Button>
                        <FormMessage>{form.formState.errors.options?.message || form.formState.errors.options?.root?.message}</FormMessage>
                    </div>
                </div>

                 <Separator className="my-4"/>
                 <div>
                    <h3 className="text-lg font-medium">Tipos de Vehículo Aplicables</h3>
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
                    <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
                    <Button type="submit">{submitButtonText}</Button>
                </DialogFooter>
            </form>
        </Form>
    );
};

export default function AdditionalFeaturesPage() {
  const [features, setFeatures] = useState<AdditionalFeature[]>([]);
  const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [selectedFeature, setSelectedFeature] = useState<AdditionalFeature | null>(null);
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});
  const [nameFilter, setNameFilter] = useState("");
  const [optionFilter, setOptionFilter] = useState("");
  const [vehicleTypeFilter, setVehicleTypeFilter] = useState("");
  const { toast } = useToast();

  const form = useForm<FeatureFormValues>({
    resolver: zodResolver(featureFormSchema),
    defaultValues: {
      name: "",
      description: "",
      applicableVehicleTypeIds: [],
      options: [{value: ""}],
    },
  });

  useEffect(() => {
    const typesUnsub = onSnapshot(collection(db, "vehicleTypes"), (snapshot) => {
      const typesList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as VehicleType));
      setVehicleTypes(typesList.filter(t => !t.disabled));
    });

    const featuresUnsub = onSnapshot(collection(db, "additionalFeatures"), (snapshot) => {
        const featuresList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as AdditionalFeature));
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
            form.reset({
                ...selectedFeature,
                description: selectedFeature.description || "",
                options: selectedFeature.options || [],
            });
        } else {
            form.reset({
                name: "", description: "", applicableVehicleTypeIds: [], options: [{value: ""}],
            });
        }
    }
  }, [isFormDialogOpen, selectedFeature, form]);

  const vehicleTypesMap = useMemo(() => new Map(vehicleTypes.map(t => [t.id, t.name])), [vehicleTypes]);

   const filteredFeatures = useMemo(() => {
    return features.filter(feature => {
        const nameMatch = nameFilter ? feature.name.toLowerCase().includes(nameFilter.toLowerCase()) : true;
        const optionMatch = optionFilter ? (feature.options || []).some(opt => opt.value.toLowerCase().includes(optionFilter.toLowerCase())) : true;
        const vehicleTypeMatch = vehicleTypeFilter ? (feature.applicableVehicleTypeIds || []).includes(vehicleTypeFilter) : true;
        return nameMatch && optionMatch && vehicleTypeMatch;
    });
  }, [features, nameFilter, optionFilter, vehicleTypeFilter]);


  async function onSubmit(data: FeatureFormValues) {
    const isEditing = !!selectedFeature;
    const featureData = {
      ...data,
      disabled: isEditing ? selectedFeature.disabled : false,
    };

    try {
      if (isEditing) {
        const featureDocRef = doc(db, "additionalFeatures", selectedFeature.id);
        await updateDoc(featureDocRef, featureData as any);
        toast({ title: "Característica Actualizada", description: `${data.name} ha sido actualizada.` });
      } else {
        await addDoc(collection(db, "additionalFeatures"), featureData);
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
      await deleteDoc(doc(db, "additionalFeatures", featureId));
      toast({ title: "Característica Eliminada" });
    } catch (error) {
      console.error("Error al eliminar la característica:", error);
      toast({ variant: "destructive", title: "Error al Eliminar", description: "No se pudo eliminar la característica." });
    }
  }

  async function handleToggleActive(feature: AdditionalFeature) {
    const featureDocRef = doc(db, "additionalFeatures", feature.id);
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
        description: "No se pudo actualizar el estado."
      });
    }
  }
  
  const toggleRow = (id: string) => {
    setExpandedRows(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div id="additional-features-page" className="space-y-8">
      <div id="features-header" className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Características Adicionales</h1>
          <p className="text-muted-foreground">Define grupos de características opcionales para los vehículos.</p>
        </div>
        <Dialog open={isFormDialogOpen} onOpenChange={(isOpen) => { setIsFormDialogOpen(isOpen); if(!isOpen) setSelectedFeature(null); }}>
            <DialogTrigger asChild>
                <Button id="add-feature-button" onClick={() => setSelectedFeature(null)}>
                  <PlusCircle /> Añadir Grupo
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>{selectedFeature ? 'Editar Grupo de Características' : 'Añadir Nuevo Grupo'}</DialogTitle>
                    <DialogDescription>
                       {selectedFeature ? 'Actualiza los detalles de este grupo.' : 'Introduce los detalles para el nuevo grupo.'}
                    </DialogDescription>
                </DialogHeader>
                <FeatureForm 
                    form={form} 
                    onSubmit={onSubmit} 
                    onCancel={() => setIsFormDialogOpen(false)}
                    vehicleTypes={vehicleTypes}
                    submitButtonText={selectedFeature ? 'Guardar Cambios' : 'Añadir Grupo'}
                />
            </DialogContent>
        </Dialog>
      </div>

      <Card id="feature-list-card" className="w-full">
        <CardHeader>
           <div className="space-y-4">
             <div>
                <CardTitle>Lista de Grupos de Características</CardTitle>
                <CardDescription>Una lista de todos los grupos de características opcionales definidos.</CardDescription>
             </div>
             <div className="flex items-center gap-2">
                <Input
                    placeholder="Filtrar por nombre de grupo..."
                    value={nameFilter}
                    onChange={(e) => setNameFilter(e.target.value)}
                    className="max-w-sm"
                />
                 <Input
                    placeholder="Filtrar por opción..."
                    value={optionFilter}
                    onChange={(e) => setOptionFilter(e.target.value)}
                    className="max-w-sm"
                />
                <Combobox
                    options={vehicleTypes.map(vt => ({ value: vt.id, label: vt.name }))}
                    value={vehicleTypeFilter}
                    onChange={setVehicleTypeFilter}
                    placeholder="Filtrar por 'Aplica A'..."
                    searchPlaceholder="Buscar tipo..."
                    emptyMessage="No se encontró el tipo."
                />
                {(nameFilter || optionFilter || vehicleTypeFilter) && (
                    <Button variant="ghost" onClick={() => { setNameFilter(""); setOptionFilter(""); setVehicleTypeFilter(""); }}>
                        Limpiar Filtros
                    </Button>
                )}
             </div>
           </div>
        </CardHeader>
        <CardContent>
          <Table id="features-table">
            <TableHeader>
              <TableRow>
                <TableHead className="w-12"></TableHead>
                <TableHead>Nombre del Grupo</TableHead>
                <TableHead>Nº de Opciones</TableHead>
                <TableHead>Aplica A</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-4" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[200px]" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-6 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                  </TableRow>
                ))
              ) : filteredFeatures.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">No se encontraron características.</TableCell>
                </TableRow>
              ) : (
                filteredFeatures.map(feature => (
                  <Fragment key={feature.id}>
                    <TableRow id={`feature-row-${feature.id}`} className={expandedRows[feature.id] ? "border-b-0" : ""}>
                       <TableCell>
                          <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => toggleRow(feature.id)}
                              disabled={!feature.options || feature.options.length === 0}
                          >
                              <ChevronRight className={cn("h-4 w-4 transition-transform", expandedRows[feature.id] && "rotate-90")} />
                          </Button>
                      </TableCell>
                      <TableCell className="font-medium">{feature.name}</TableCell>
                      <TableCell>{feature.options?.length || 0}</TableCell>
                      <TableCell className="max-w-xs truncate">
                          {(feature.applicableVehicleTypeIds || []).map(id => vehicleTypesMap.get(id)).join(', ')}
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
                                Esta acción no se puede deshacer. Esto eliminará permanentemente el grupo <span className="font-bold">{feature.name}</span>.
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
                     {expandedRows[feature.id] && feature.options && feature.options.length > 0 && (
                      <TableRow id={`options-row-${feature.id}`} className="bg-muted/50 hover:bg-muted/50">
                          <TableCell colSpan={6} className="py-2 px-4">
                              <div className="p-2 border-l-4 border-primary/50">
                                  <h4 className="font-semibold text-sm mb-2">Opciones en "{feature.name}"</h4>
                                  <ul className="list-disc pl-5 text-sm grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-1">
                                      {feature.options.map((option, index) => (
                                          <li key={index}>{option.value}</li>
                                      ))}
                                  </ul>
                              </div>
                          </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
          <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                  <DialogTitle>Detalles de {selectedFeature?.name}</DialogTitle>
                  <DialogDescription>Viendo detalles para <span className="font-bold">{selectedFeature?.name}</span>.</DialogDescription>
              </DialogHeader>
               {selectedFeature && (
                <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-4">
                  <div className="space-y-2 text-sm">
                      <p className="font-medium text-muted-foreground">Descripción</p>
                      <p>{selectedFeature.description || 'N/A'}</p>
                      <p className="font-medium text-muted-foreground">Estado</p>
                      <p>{selectedFeature.disabled ? 'Inactiva' : 'Activa'}</p>
                  </div>

                  <div>
                    <Separator className="my-2"/>
                    <h4 className="font-medium text-sm mb-2">Opciones</h4>
                    <ul className="list-disc pl-5 text-sm space-y-1">
                      {selectedFeature.options?.map((option, index) => (
                         <li key={index}>{option.value}</li>
                      )) || <li>No hay opciones</li>}
                    </ul>
                  </div>

                  <div>
                    <Separator className="my-2"/>
                    <h4 className="font-medium text-sm mb-2">Aplicable a Tipos de Vehículo</h4>
                    <div className="flex flex-wrap gap-1">
                      {selectedFeature.applicableVehicleTypeIds.length > 0 ? (
                        selectedFeature.applicableVehicleTypeIds.map(id => (
                          <Badge key={id} variant="secondary">{vehicleTypesMap.get(id) || id}</Badge>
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
