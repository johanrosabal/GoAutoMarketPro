
"use client";

import { useEffect, useMemo, useState, memo, useRef } from "react";
import { useForm, type UseFormReturn, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, writeBatch } from "firebase/firestore";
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
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { MoreHorizontal, PlusCircle, Pencil, Trash2, Ban, CheckCircle, Eye, Download, Upload, Copy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Combobox } from "@/components/ui/combobox";

// Types and Schemas
interface Brand {
  id: string;
  name: string;
}

interface VehicleType {
  id: string;
  name: string;
}

interface Model {
  id: string;
  name: string;
  brandId: string;
  vehicleTypeIds: string[];
  startYear: number;
  endYear?: number;
  hasEndYear?: boolean;
  disabled?: boolean;
}

const modelFormSchema = z.object({
  name: z.string().min(1, "El nombre del modelo es requerido."),
  brandId: z.string().min(1, "La marca es requerida."),
  vehicleTypeIds: z.array(z.string()).refine(value => value.length > 0, {
    message: "Debes seleccionar al menos un tipo de vehículo.",
  }),
  startYear: z.coerce.number().int().min(1900, "El año debe ser válido.").max(new Date().getFullYear() + 1, `El año no puede ser superior a ${new Date().getFullYear() + 1}.`),
  hasEndYear: z.boolean().default(false),
  endYear: z.coerce.number().int().optional(),
}).refine(data => {
    if (data.hasEndYear) {
        return !!data.endYear && data.endYear >= data.startYear;
    }
    return true;
}, {
    message: "El año de finalización debe ser igual o mayor que el año de inicio.",
    path: ["endYear"],
});


type ModelFormValues = z.infer<typeof modelFormSchema>;

interface ModelFormProps {
    form: UseFormReturn<ModelFormValues>;
    onSubmit: (data: ModelFormValues) => void;
    onCancel: () => void;
    brands: Brand[];
    vehicleTypes: VehicleType[];
    submitButtonText: string;
}

const ModelForm = memo(({ form, onSubmit, onCancel, brands, vehicleTypes, submitButtonText }: ModelFormProps) => {
    const hasEndYear = useWatch({
        control: form.control,
        name: "hasEndYear",
    });

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="max-h-[70vh] overflow-y-auto pr-4 space-y-4">
                    <FormField control={form.control} name="brandId" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Marca</FormLabel>
                             <Combobox
                                options={brands.map(b => ({ value: b.id, label: b.name }))}
                                value={field.value}
                                onChange={field.onChange}
                                placeholder="Selecciona una marca"
                                searchPlaceholder="Buscar marca..."
                                emptyMessage="No se encontró la marca."
                            />
                            <FormMessage />
                        </FormItem>
                    )} />
                    <FormField
                        control={form.control}
                        name="vehicleTypeIds"
                        render={() => (
                            <FormItem>
                                <div className="mb-4">
                                    <FormLabel className="text-base">Tipos de Vehículo</FormLabel>
                                    <FormDescription>
                                        Selecciona todos los tipos a los que este modelo puede pertenecer.
                                    </FormDescription>
                                </div>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                {vehicleTypes.map((item) => (
                                    <FormField
                                    key={item.id}
                                    control={form.control}
                                    name="vehicleTypeIds"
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
                    <FormField control={form.control} name="name" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Nombre del Modelo</FormLabel>
                            <FormControl><Input {...field} placeholder="Ej: Corolla, F-150" /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )} />
                    <div className="grid grid-cols-2 gap-4">
                        <FormField control={form.control} name="startYear" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Año de Inicio</FormLabel>
                            <FormControl>
                                <Input 
                                    type="number" 
                                    {...field} 
                                    value={field.value ?? ''}
                                    onChange={e => field.onChange(e.target.value === '' ? '' : parseInt(e.target.value, 10))}
                                    placeholder="Ej: 2021" 
                                />
                            </FormControl>
                            <FormDescription>Año en que el modelo empezó a fabricarse.</FormDescription>
                            <FormMessage />
                        </FormItem>
                        )} />
                        {hasEndYear && (
                            <FormField control={form.control} name="endYear" render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Año de Finalización</FormLabel>
                                    <FormControl>
                                        <Input 
                                            type="number" 
                                            {...field}
                                            value={field.value ?? ""}
                                            onChange={e => field.onChange(e.target.value === '' ? undefined : e.target.value)}
                                            placeholder="Ej: 2024" 
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />
                        )}
                    </div>
                    <FormField
                        control={form.control}
                        name="hasEndYear"
                        render={({ field }) => (
                            <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-3">
                            <FormControl>
                                <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                                <FormLabel>
                                    Añadir año de finalización
                                </FormLabel>
                                <FormDescription>
                                    Marca esta casilla si el modelo ya no se produce.
                                </FormDescription>
                            </div>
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
ModelForm.displayName = "ModelForm";

export default function ModelsPage() {
  const [models, setModels] = useState<Model[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [selectedModel, setSelectedModel] = useState<Model | null>(null);
  const [nameFilter, setNameFilter] = useState("");
  const [brandFilter, setBrandFilter] = useState("");
  const [vehicleTypeFilter, setVehicleTypeFilter] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const form = useForm<ModelFormValues>({
    resolver: zodResolver(modelFormSchema),
    defaultValues: { name: "", brandId: "", vehicleTypeIds: [], startYear: new Date().getFullYear(), hasEndYear: false },
  });

  // Fetch related data
  useEffect(() => {
    const brandsUnsub = onSnapshot(collection(db, "brands"), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Brand));
      setBrands(list);
    });
    const typesUnsub = onSnapshot(collection(db, "vehicleTypes"), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as VehicleType));
      setVehicleTypes(list);
    });
    return () => {
      brandsUnsub();
      typesUnsub();
    };
  }, []);

  // Fetch models
  useEffect(() => {
    setLoading(true);
    const modelsUnsub = onSnapshot(collection(db, "models"), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Model));
      setModels(list);
      setLoading(false);
    }, (error) => {
      console.error("Error al obtener modelos:", error);
      toast({ variant: "destructive", title: "Error de Carga", description: "No se pudieron obtener los datos de los modelos." });
      setLoading(false);
    });
    return () => modelsUnsub();
  }, [toast]);

  // Reset logic for forms
  useEffect(() => {
    if (isFormDialogOpen) {
        if (selectedModel) {
            form.reset({
                name: selectedModel.name,
                brandId: selectedModel.brandId,
                vehicleTypeIds: selectedModel.vehicleTypeIds || [],
                startYear: selectedModel.startYear,
                hasEndYear: selectedModel.hasEndYear || false,
                endYear: selectedModel.endYear,
            });
        } else {
            form.reset({ name: "", brandId: "", vehicleTypeIds: [], startYear: new Date().getFullYear(), hasEndYear: false, endYear: undefined });
        }
    }
  }, [isFormDialogOpen, selectedModel, form]);

  useEffect(() => {
    if (isDetailsDialogOpen && !selectedModel) {
        setIsDetailsDialogOpen(false);
    }
  }, [isDetailsDialogOpen, selectedModel]);


  const brandsMap = useMemo(() => new Map(brands.map(b => [b.id, b.name])), [brands]);
  const typesMap = useMemo(() => new Map(vehicleTypes.map(t => [t.id, t.name])), [vehicleTypes]);

  const filteredModels = useMemo(() => {
    return models.filter(model => {
      const nameMatch = nameFilter ? model.name.toLowerCase().includes(nameFilter.toLowerCase()) : true;
      const brandMatch = brandFilter ? model.brandId === brandFilter : true;
      const typeMatch = vehicleTypeFilter ? model.vehicleTypeIds.includes(vehicleTypeFilter) : true;
      return nameMatch && brandMatch && typeMatch;
    });
  }, [models, nameFilter, brandFilter, vehicleTypeFilter]);

  async function onSubmit(data: ModelFormValues) {
    const isEditing = !!selectedModel;
    const modelData = {
      ...data,
      endYear: data.hasEndYear ? data.endYear : null,
      disabled: isEditing ? selectedModel.disabled : false,
    };

    try {
      if (isEditing) {
        const modelDocRef = doc(db, "models", selectedModel.id);
        await updateDoc(modelDocRef, modelData as any);
        toast({ title: "Modelo Actualizado", description: `${data.name} ha sido actualizado.` });
      } else {
        await addDoc(collection(db, "models"), modelData);
        toast({ title: "Modelo Añadido", description: `${data.name} ha sido añadido.` });
      }
      setIsFormDialogOpen(false);
      setSelectedModel(null);
    } catch (error) {
      console.error("Error al guardar el modelo:", error);
      toast({ variant: "destructive", title: "Error al Guardar", description: "No se pudo guardar el modelo." });
    }
  }

  async function handleDeleteModel(modelId: string) {
    try {
      await deleteDoc(doc(db, "models", modelId));
      toast({ title: "Modelo Eliminado", description: "El modelo ha sido eliminado." });
    } catch (error) {
      console.error("Error al eliminar el modelo:", error);
      toast({ variant: "destructive", title: "Error al Eliminar", description: "No se pudo eliminar el modelo." });
    }
  }

  async function handleDeleteFilteredModels() {
    if (filteredModels.length === 0) {
      toast({
        variant: "destructive",
        title: "No hay datos que eliminar",
        description: "Los filtros actuales no muestran ningún modelo para eliminar.",
      });
      return;
    }

    try {
      const batch = writeBatch(db);
      filteredModels.forEach((model) => {
        batch.delete(doc(db, "models", model.id));
      });
      await batch.commit();

      toast({
        title: "Modelos Eliminados",
        description: `${filteredModels.length} modelos han sido eliminados correctamente.`,
      });
    } catch (error) {
      console.error("Error al eliminar modelos filtrados:", error);
      toast({
        variant: "destructive",
        title: "Error en la Eliminación Masiva",
        description: "No se pudieron eliminar los modelos seleccionados.",
      });
    }
  }


  async function handleToggleActive(model: Model) {
    const modelDocRef = doc(db, "models", model.id);
    const newDisabledState = !model.disabled;
    try {
      await updateDoc(modelDocRef, { disabled: newDisabledState });
      toast({
        title: "Éxito",
        description: `El modelo ha sido ${newDisabledState ? 'desactivado' : 'activado'}.`
      });
    } catch (error) {
      console.error("Error al actualizar el estado:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo actualizar el estado del modelo."
      });
    }
  }
  
  const handleOpenDialog = (model: Model | null, type: 'form' | 'details') => {
    setSelectedModel(model);
    if(type === 'form') setIsFormDialogOpen(true);
    if(type === 'details') setIsDetailsDialogOpen(true);
  }

  const handleExport = () => {
    try {
      const headers = ["name", "brandId", "vehicleTypeIds", "startYear", "endYear"];
      
      const rows = filteredModels.map(model => {
        const endYear = model.hasEndYear && model.endYear ? model.endYear : '';
        
        return [
          `"${model.name.replace(/"/g, '""')}"`,
          model.brandId,
          `"${(model.vehicleTypeIds || []).join('|')}"`,
          model.startYear,
          endYear
        ].join(',');
      });

      const csvContent = [headers.join(','), ...rows].join('\n');
      
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", "modelos.csv");
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

       toast({ title: "Exportación Exitosa", description: "Los datos de los modelos han sido exportados." });

    } catch (error) {
       console.error("Fallo al exportar modelos:", error);
       toast({ variant: "destructive", title: "Exportación Fallida", description: "No se pudieron exportar los datos de los modelos." });
    }
  };
  
  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      toast({ variant: "destructive", title: "Importación Fallida", description: "No se seleccionó ningún archivo." });
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const text = e.target?.result as string;
            const lines = text.split('\n').filter(line => line.trim() !== '');
            
            if (lines.length < 2) {
                 toast({ variant: "destructive", title: "Importación Fallida", description: "El archivo CSV no tiene filas de datos." });
                 return;
            }
            
            const header = lines[0].trim();
            const dataLines = lines.slice(1);

            const commaCount = (header.match(/,/g) || []).length;
            const semicolonCount = (header.match(/;/g) || []).length;
            const delimiter = semicolonCount > commaCount ? ';' : ',';
            
            const importSchema = z.object({
                name: z.string().min(1),
                brandId: z.string().min(1),
                vehicleTypeIds: z.array(z.string()).optional(),
                startYear: z.coerce.number().int(),
                hasEndYear: z.boolean(),
                endYear: z.coerce.number().int().optional().nullable(),
                disabled: z.boolean()
            }).refine(data => {
                if (data.hasEndYear) {
                    return data.endYear === null || (!!data.endYear && data.endYear >= data.startYear);
                }
                return true;
            });
            
            const batch = writeBatch(db);
            const importedData = dataLines.map((line) => {
                const values = line.split(delimiter);
                const [name, brandId, vehicleTypeIdsStr, startYear, endYear] = values.map(v => v ? v.trim().replace(/"/g, '') : '');
                
                const modelData = {
                  name,
                  brandId,
                  vehicleTypeIds: (vehicleTypeIdsStr || "").split('|').filter(Boolean),
                  startYear: parseInt(startYear, 10),
                  hasEndYear: !!endYear,
                  endYear: endYear ? parseInt(endYear, 10) : null,
                  disabled: false,
                }
                
                const validation = importSchema.safeParse(modelData);

                if(validation.success){
                  const docRef = doc(collection(db, "models"));
                  batch.set(docRef, validation.data);
                } else {
                  console.warn("Omitiendo fila inválida:", modelData, validation.error.flatten().fieldErrors);
                }
                return modelData;
            });
            
            await batch.commit();
            
            toast({ title: "Importación Exitosa", description: `${importedData.length} modelos procesados.` });

        } catch (error) {
             console.error("Fallo al analizar o importar CSV:", error);
             toast({ variant: "destructive", title: "Importación Fallida", description: "No se pudo importar el archivo CSV." });
        } finally {
            if(fileInputRef.current) {
                fileInputRef.current.value = "";
            }
        }
    };
    reader.readAsText(file);
  };

  return (
    <div id="models-page" className="space-y-8">
      <div id="models-header" className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Gestionar Modelos</h1>
          <p className="text-muted-foreground">Añade, edita y gestiona los modelos de vehículos.</p>
        </div>
        <div className="flex items-center gap-2">
            <AlertDialog>
                <AlertDialogTrigger asChild>
                    <Button variant="destructive" disabled={filteredModels.length === 0}>
                        <Trash2 className="mr-2 h-4 w-4" /> Eliminar Datos Visibles
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                    <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Esta acción eliminará permanentemente los <strong>{filteredModels.length}</strong> modelos visibles. No se puede deshacer.
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction
                        className="bg-destructive hover:bg-destructive/90"
                        onClick={handleDeleteFilteredModels}
                    >
                        Eliminar
                    </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            <Input id="import-models-input" type="file" ref={fileInputRef} className="hidden" accept=".csv" onChange={handleFileChange} />
            <Button id="import-models-button" variant="outline" onClick={handleImportClick}>
                <Upload className="mr-2 h-4 w-4" /> Importar
            </Button>
            <Button id="export-models-button" variant="outline" onClick={handleExport}>
                <Download className="mr-2 h-4 w-4" /> Exportar
            </Button>
            <Dialog open={isFormDialogOpen} onOpenChange={(isOpen) => { setIsFormDialogOpen(isOpen); if(!isOpen) setSelectedModel(null); }}>
                <DialogTrigger asChild>
                    <Button id="add-model-button" onClick={() => handleOpenDialog(null, 'form')}>
                    <PlusCircle /> Añadir Modelo
                    </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>{selectedModel ? 'Editar Modelo' : 'Añadir Nuevo Modelo'}</DialogTitle>
                        <DialogDescription>
                        {selectedModel ? 'Actualiza los detalles de este modelo.' : 'Introduce los detalles para el nuevo modelo.'}
                        </DialogDescription>
                    </DialogHeader>
                    <ModelForm 
                        form={form} 
                        onSubmit={onSubmit} 
                        onCancel={() => setIsFormDialogOpen(false)}
                        brands={brands}
                        vehicleTypes={vehicleTypes}
                        submitButtonText={selectedModel ? 'Guardar Cambios' : 'Añadir Modelo'}
                    />
                </DialogContent>
            </Dialog>
        </div>
      </div>

      <Card id="model-list-card" className="w-full">
        <CardHeader>
          <div className="flex flex-col gap-4 md:flex-row md:justify-between md:items-center">
            <div>
              <CardTitle>Lista de Modelos</CardTitle>
              <CardDescription>Una lista de todos los modelos de vehículos registrados.</CardDescription>
            </div>
            <div className="flex flex-col md:flex-row gap-2">
              <Input
                placeholder="Filtrar por Nombre..."
                value={nameFilter}
                onChange={(e) => setNameFilter(e.target.value)}
                className="max-w-sm"
              />
              <Combobox
                  options={brands.map(b => ({ value: b.id, label: b.name }))}
                  value={brandFilter}
                  onChange={setBrandFilter}
                  placeholder="Filtrar por Marca..."
                  searchPlaceholder="Buscar marca..."
                  emptyMessage="No se encontró la marca."
              />
              <Combobox
                  options={vehicleTypes.map(vt => ({ value: vt.id, label: vt.name }))}
                  value={vehicleTypeFilter}
                  onChange={setVehicleTypeFilter}
                  placeholder="Filtrar por Tipo..."
                  searchPlaceholder="Buscar tipo..."
                  emptyMessage="No se encontró el tipo."
              />
              {(nameFilter || brandFilter || vehicleTypeFilter) && (
                  <Button variant="ghost" onClick={() => { setNameFilter(""); setBrandFilter(""); setVehicleTypeFilter(""); }}>
                      Limpiar
                  </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table id="models-table">
            <TableHeader>
              <TableRow>
                <TableHead>#</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>Marca</TableHead>
                <TableHead>Tipos de Vehículo</TableHead>
                <TableHead>Año</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-[30px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[200px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-6 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                  </TableRow>
                ))
              ) : filteredModels.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center">No se encontraron modelos.</TableCell>
                </TableRow>
              ) : (
                filteredModels.map((model, index) => (
                  <TableRow key={model.id} id={`model-row-${model.id}`}>
                    <TableCell className="font-medium">{index + 1}</TableCell>
                    <TableCell className="font-medium">{model.name}</TableCell>
                    <TableCell>{brandsMap.get(model.brandId) || 'N/A'}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {(model.vehicleTypeIds || []).map(id => <Badge key={id} variant="secondary">{typesMap.get(id) || 'N/A'}</Badge>)}
                      </div>
                    </TableCell>
                    <TableCell>{model.startYear}{model.endYear ? ` - ${model.endYear}` : ' - Presente'}</TableCell>
                    <TableCell>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            {model.disabled ? (
                              <Ban className="h-5 w-5 text-destructive" />
                            ) : (
                              <CheckCircle className="h-5 w-5 text-green-500" />
                            )}
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{model.disabled ? 'Inactivo' : 'Activo'}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </TableCell>
                    <TableCell>
                      <AlertDialog>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button id={`model-actions-button-${model.id}`} aria-haspopup="true" size="icon" variant="ghost">
                              <MoreHorizontal />
                              <span className="sr-only">Menú</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => handleOpenDialog(model, 'details')}>
                              <Eye className="mr-2 h-4 w-4" /> Detalles
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleOpenDialog(model, 'form')}>
                              <Pencil className="mr-2 h-4 w-4" /> Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleToggleActive(model)}>
                              {model.disabled ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                              {model.disabled ? 'Activar' : 'Desactivar'}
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
                              Esta acción no se puede deshacer. Esto eliminará permanentemente el modelo <span className="font-bold">{model.name}</span>.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteModel(model.id)}>Continuar</AlertDialogAction>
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

      <Dialog open={isDetailsDialogOpen} onOpenChange={(isOpen) => { if(!isOpen) setSelectedModel(null); setIsDetailsDialogOpen(isOpen); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Detalles del Modelo</DialogTitle>
            <DialogDescription>Viendo los detalles completos de {selectedModel?.name}.</DialogDescription>
          </DialogHeader>
          {selectedModel && (
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <p className="font-medium text-muted-foreground col-span-2">Nombre</p>
              <p className="col-span-2">{selectedModel.name}</p>
              <p className="font-medium text-muted-foreground col-span-2">Marca</p>
              <p className="col-span-2">{brandsMap.get(selectedModel.brandId) || 'N/A'}</p>
              <p className="font-medium text-muted-foreground col-span-2">Tipos de Vehículo</p>
              <div className="col-span-2 flex flex-wrap gap-1">
                {(selectedModel.vehicleTypeIds || []).map(id => <Badge key={id} variant="secondary">{typesMap.get(id) || 'N/A'}</Badge>)}
              </div>
              <p className="font-medium text-muted-foreground">Año de Inicio</p>
              <p>{selectedModel.startYear}</p>
              {selectedModel.hasEndYear && selectedModel.endYear && (
                 <>
                    <p className="font-medium text-muted-foreground">Año de Finalización</p>
                    <p>{selectedModel.endYear}</p>
                 </>
              )}
              <p className="font-medium text-muted-foreground">Estado</p>
              <p>{selectedModel.disabled ? "Inactivo" : "Activo"}</p>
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
