
"use client";

import { useEffect, useState, memo, useMemo } from "react";
import { useForm, type UseFormReturn } from "react-hook-form";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { MoreHorizontal, PlusCircle, Pencil, Trash2, Ban, CheckCircle } from "lucide-react";
import { Separator } from "@/components/ui/separator";

// Types and Schemas
interface VehicleType {
  id: string;
  name: string;
  disabled?: boolean;
}

const galleryViewFormSchema = z.object({
  name: z.string().min(1, "El nombre de la vista es requerido."),
  description: z.string().optional(),
  order: z.coerce.number().int().min(0, "El orden debe ser un número positivo."),
  applicableVehicleTypeIds: z.array(z.string()).refine(value => value.length > 0, {
    message: "Debes seleccionar al menos un tipo de vehículo.",
  }),
});

type GalleryViewFormValues = z.infer<typeof galleryViewFormSchema>;

interface GalleryView extends GalleryViewFormValues {
    id: string;
    disabled?: boolean;
}

interface GalleryViewFormProps {
    form: UseFormReturn<GalleryViewFormValues>;
    onSubmit: (data: GalleryViewFormValues) => void;
    onCancel: () => void;
    vehicleTypes: VehicleType[];
    submitButtonText: string;
}

const GalleryViewForm = memo(({ form, onSubmit, onCancel, vehicleTypes, submitButtonText }: GalleryViewFormProps) => {
    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 max-h-[75vh] overflow-y-auto pr-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="name" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Nombre de la Vista</FormLabel>
                            <FormControl><Input {...field} placeholder="Ej: Vista Frontal, Interior" /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )} />
                    <FormField control={form.control} name="order" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Orden</FormLabel>
                            <FormControl><Input type="number" min="0" {...field} /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )} />
                </div>
                 <FormField control={form.control} name="description" render={({ field }) => (
                    <FormItem>
                        <FormLabel>Descripción</FormLabel>
                        <FormControl><Textarea {...field} placeholder="Una breve explicación de lo que esta vista debe capturar." /></FormControl>
                        <FormMessage />
                    </FormItem>
                )} />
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
                                    render={({ field }) => (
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
                                    )}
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
});
GalleryViewForm.displayName = "GalleryViewForm";

export default function GallerySettingsPage() {
  const [galleryViews, setGalleryViews] = useState<GalleryView[]>([]);
  const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
  const [selectedView, setSelectedView] = useState<GalleryView | null>(null);
  const { toast } = useToast();

  const form = useForm<GalleryViewFormValues>({
    resolver: zodResolver(galleryViewFormSchema),
    defaultValues: {
      name: "",
      description: "",
      order: 0,
      applicableVehicleTypeIds: [],
    },
  });

  useEffect(() => {
    const typesUnsub = onSnapshot(collection(db, "vehicleTypes"), (snapshot) => {
      const typesList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as VehicleType));
      setVehicleTypes(typesList.filter(t => !t.disabled));
    });

    const viewsUnsub = onSnapshot(collection(db, "galleryViews"), (snapshot) => {
        const viewsList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as GalleryView)).sort((a, b) => a.order - b.order);
        setGalleryViews(viewsList);
        setLoading(false);
    }, (error) => {
        console.error("Error al obtener las vistas de galería:", error);
        toast({ variant: "destructive", title: "Error de Carga", description: "No se pudieron obtener los datos de configuración de la galería." });
        setLoading(false);
    });

    return () => {
      typesUnsub();
      viewsUnsub();
    };
  }, [toast]);
  
  useEffect(() => {
    if (isFormDialogOpen) {
        if (selectedView) {
            form.reset({
                ...selectedView,
                description: selectedView.description || "",
            });
        } else {
            form.reset({
                name: "", description: "", order: 0,
                applicableVehicleTypeIds: [],
            });
        }
    }
  }, [isFormDialogOpen, selectedView, form]);

  const vehicleTypesMap = useMemo(() => new Map(vehicleTypes.map(t => [t.id, t.name])), [vehicleTypes]);

  async function onSubmit(data: GalleryViewFormValues) {
    const isEditing = !!selectedView;
    const viewData: Omit<GalleryView, 'id'> = {
      ...data,
      disabled: isEditing ? selectedView.disabled : false,
    };

    try {
      if (isEditing) {
        const viewDocRef = doc(db, "galleryViews", selectedView.id);
        await updateDoc(viewDocRef, viewData as any);
        toast({ title: "Vista Actualizada", description: `${data.name} ha sido actualizada.` });
      } else {
        await addDoc(collection(db, "galleryViews"), viewData);
        toast({ title: "Vista Añadida", description: `${data.name} ha sido añadida.` });
      }
      setIsFormDialogOpen(false);
      setSelectedView(null);
    } catch (error) {
      console.error("Error al guardar la vista:", error);
      toast({ variant: "destructive", title: "Error al Guardar", description: "No se pudo guardar la vista de la galería." });
    }
  }

  async function handleDeleteView(viewId: string) {
    try {
      await deleteDoc(doc(db, "galleryViews", viewId));
      toast({ title: "Vista Eliminada", description: "La vista de la galería ha sido eliminada." });
    } catch (error) {
      console.error("Error al eliminar la vista:", error);
      toast({ variant: "destructive", title: "Error al Eliminar", description: "No se pudo eliminar la vista de la galería." });
    }
  }

  async function handleToggleActive(view: GalleryView) {
    const viewDocRef = doc(db, "galleryViews", view.id);
    const newDisabledState = !view.disabled;
    try {
      await updateDoc(viewDocRef, { disabled: newDisabledState });
      toast({
        title: "Éxito",
        description: `La vista ha sido ${newDisabledState ? 'desactivada' : 'activada'}.`
      });
    } catch (error) {
      console.error("Error al actualizar el estado:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo actualizar el estado de la vista."
      });
    }
  }
  
  return (
    <div id="gallery-settings-page" className="space-y-8">
      <div id="gallery-settings-header" className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Configuración de Galería</h1>
          <p className="text-muted-foreground">Define las vistas de imágenes requeridas para cada tipo de vehículo.</p>
        </div>
        <Dialog open={isFormDialogOpen} onOpenChange={(isOpen) => { setIsFormDialogOpen(isOpen); if(!isOpen) setSelectedView(null); }}>
            <DialogTrigger asChild>
                <Button id="add-view-button" onClick={() => setSelectedView(null)}>
                  <PlusCircle /> Añadir Vista
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>{selectedView ? 'Editar Vista' : 'Añadir Nueva Vista'}</DialogTitle>
                    <DialogDescription>
                       {selectedView ? 'Actualiza los detalles de esta vista.' : 'Introduce los detalles para la nueva vista de galería.'}
                    </DialogDescription>
                </DialogHeader>
                <GalleryViewForm 
                    form={form} 
                    onSubmit={onSubmit} 
                    onCancel={() => setIsFormDialogOpen(false)}
                    vehicleTypes={vehicleTypes}
                    submitButtonText={selectedView ? 'Guardar Cambios' : 'Añadir Vista'}
                />
            </DialogContent>
        </Dialog>
      </div>

      <Card id="view-list-card" className="w-full">
        <CardHeader>
          <CardTitle>Lista de Vistas de Galería</CardTitle>
          <CardDescription>Una lista de todas las vistas de imágenes definidas.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table id="views-table">
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px]">Orden</TableHead>
                <TableHead>Nombre</TableHead>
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
                    <TableCell><Skeleton className="h-4 w-[200px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[300px]" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-6 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                  </TableRow>
                ))
              ) : galleryViews.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">No se encontraron vistas de galería.</TableCell>
                </TableRow>
              ) : (
                galleryViews.map(view => (
                  <TableRow key={view.id} id={`view-row-${view.id}`}>
                    <TableCell className="font-medium text-center">{view.order}</TableCell>
                    <TableCell>{view.name}</TableCell>
                    <TableCell className="max-w-xs truncate">
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <div className="flex flex-wrap gap-1">
                                        {view.applicableVehicleTypeIds.slice(0, 3).map(id => <Badge key={id} variant="secondary">{vehicleTypesMap.get(id) || 'N/A'}</Badge>)}
                                        {view.applicableVehicleTypeIds.length > 3 && <Badge variant="outline">+{view.applicableVehicleTypeIds.length - 3} más</Badge>}
                                    </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>{view.applicableVehicleTypeIds.map(id => vehicleTypesMap.get(id)).join(', ')}</p>
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                    </TableCell>
                    <TableCell>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            {view.disabled ? (
                              <Ban className="h-5 w-5 text-destructive" />
                            ) : (
                              <CheckCircle className="h-5 w-5 text-green-500" />
                            )}
                          </TooltipTrigger>
                          <TooltipContent><p>{view.disabled ? 'Inactiva' : 'Activa'}</p></TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </TableCell>
                    <TableCell>
                      <AlertDialog>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button id={`view-actions-button-${view.id}`} aria-haspopup="true" size="icon" variant="ghost">
                              <MoreHorizontal />
                              <span className="sr-only">Menú</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => { setSelectedView(view); setIsFormDialogOpen(true); }}>
                              <Pencil className="mr-2 h-4 w-4" /> Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleToggleActive(view)}>
                              {view.disabled ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                              {view.disabled ? 'Activar' : 'Desactivar'}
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
                              Esta acción no se puede deshacer. Esto eliminará permanentemente la vista <span className="font-bold">{view.name}</span>.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteView(view.id)}>Continuar</AlertDialogAction>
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
