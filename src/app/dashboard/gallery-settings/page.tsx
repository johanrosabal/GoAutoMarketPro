
"use client";

import { useEffect, useState, memo, useMemo } from "react";
import { useForm, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, arrayUnion, arrayRemove, writeBatch } from "firebase/firestore";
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
import { useToast } from "@/hooks/use-toast";
import { MoreHorizontal, PlusCircle, Pencil, Trash2, Ban, CheckCircle } from "lucide-react";
import { Combobox } from "@/components/ui/combobox";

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
});

type GalleryViewFormValues = z.infer<typeof galleryViewFormSchema>;

interface GalleryView extends GalleryViewFormValues {
    id: string;
    applicableVehicleTypeIds: string[];
    disabled?: boolean;
}

interface GalleryViewFormProps {
    form: UseFormReturn<GalleryViewFormValues>;
    onSubmit: (data: GalleryViewFormValues) => void;
    onCancel: () => void;
    submitButtonText: string;
}

const GalleryViewForm = memo(({ form, onSubmit, onCancel, submitButtonText }: GalleryViewFormProps) => {
    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pr-4">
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
                <DialogFooter>
                    <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
                    <Button type="submit" disabled={form.formState.isSubmitting}>{submitButtonText}</Button>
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
  const [vehicleTypeFilter, setVehicleTypeFilter] = useState("");
  const { toast } = useToast();

  const form = useForm<GalleryViewFormValues>({
    resolver: zodResolver(galleryViewFormSchema),
    defaultValues: {
      name: "",
      description: "",
      order: 0,
    },
  });
  
  useEffect(() => {
    const typesUnsub = onSnapshot(collection(db, "vehicleTypes"), (snapshot) => {
      const typesList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as VehicleType));
      setVehicleTypes(typesList);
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
  
  const handleOpenFormDialog = (view: GalleryView | null) => {
    setSelectedView(view);
    if (view) {
        form.reset({
            name: view.name,
            description: view.description || "",
            order: view.order,
        });
    } else {
        const nextOrder = galleryViews.length > 0 ? Math.max(...galleryViews.map(v => v.order)) + 1 : 0;
        form.reset({
            name: "",
            description: "",
            order: nextOrder,
        });
    }
    setIsFormDialogOpen(true);
  };


  async function onFormSubmit(data: GalleryViewFormValues) {
    const isEditing = !!selectedView;
    const viewData = {
      ...data,
      disabled: isEditing ? selectedView.disabled : false,
      // Keep existing relations when editing
      applicableVehicleTypeIds: isEditing ? selectedView.applicableVehicleTypeIds : []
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

  async function handleRelationChange(viewId: string, typeId: string, shouldExist: boolean) {
    const viewDocRef = doc(db, "galleryViews", viewId);
    try {
        if (shouldExist) {
            await updateDoc(viewDocRef, { applicableVehicleTypeIds: arrayUnion(typeId) });
        } else {
            await updateDoc(viewDocRef, { applicableVehicleTypeIds: arrayRemove(typeId) });
        }
    } catch (error) {
        console.error("Error al actualizar la relación:", error);
        toast({
            variant: "destructive",
            title: "Error de Actualización",
            description: "No se pudo actualizar la relación."
        });
    }
  }
  
  const handleSelectAllForRow = async (typeId: string, shouldSelect: boolean) => {
    const batch = writeBatch(db);
    const activeViews = galleryViews.filter(v => !v.disabled);

    activeViews.forEach(view => {
      const viewDocRef = doc(db, "galleryViews", view.id);
      if (shouldSelect) {
        batch.update(viewDocRef, { applicableVehicleTypeIds: arrayUnion(typeId) });
      } else {
        batch.update(viewDocRef, { applicableVehicleTypeIds: arrayRemove(typeId) });
      }
    });

    try {
      await batch.commit();
      toast({
        title: "Actualización Masiva Completa",
        description: `Todas las vistas para el tipo de vehículo han sido ${shouldSelect ? 'seleccionadas' : 'deseleccionadas'}.`,
      });
    } catch (error) {
      console.error("Error al actualizar la fila:", error);
      toast({
        variant: "destructive",
        title: "Error en la Actualización Masiva",
        description: "No se pudieron actualizar todas las vistas para esta fila.",
      });
    }
  };
  
  const filteredVehicleTypes = useMemo(() => {
      return vehicleTypes
        .filter(t => !t.disabled)
        .filter(t => !vehicleTypeFilter || t.id === vehicleTypeFilter);
  }, [vehicleTypes, vehicleTypeFilter]);


  return (
    <div id="gallery-settings-page" className="space-y-8">
      <div id="gallery-settings-header" className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Configuración de Galería</h1>
          <p className="text-muted-foreground">Define y asigna las vistas de imágenes requeridas para cada tipo de vehículo.</p>
        </div>
      </div>

      <Card id="view-management-card">
        <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Gestionar Vistas</CardTitle>
              <CardDescription>Añade o edita las vistas de galería disponibles.</CardDescription>
            </div>
            <Dialog open={isFormDialogOpen} onOpenChange={(isOpen) => { setIsFormDialogOpen(isOpen); if(!isOpen) setSelectedView(null); }}>
                <DialogTrigger asChild>
                    <Button id="add-view-button" onClick={() => handleOpenFormDialog(null)}>
                    <PlusCircle /> Añadir Vista
                    </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-xl">
                    <DialogHeader>
                        <DialogTitle>{selectedView ? 'Editar Vista' : 'Añadir Nueva Vista'}</DialogTitle>
                        <DialogDescription>
                        {selectedView ? 'Actualiza los detalles de esta vista de galería.' : 'Introduce los detalles para la nueva vista de galería.'}
                        </DialogDescription>
                    </DialogHeader>
                    <GalleryViewForm 
                        form={form} 
                        onSubmit={onFormSubmit} 
                        onCancel={() => setIsFormDialogOpen(false)}
                        submitButtonText={selectedView ? 'Guardar Cambios' : 'Añadir Vista'}
                    />
                </DialogContent>
            </Dialog>
        </CardHeader>
         <CardContent>
            {loading ? (
                <Skeleton className="h-20 w-full" />
            ) : galleryViews.length === 0 ? (
                <p className="text-sm text-center text-muted-foreground py-4">No hay vistas definidas. Añade una para empezar.</p>
            ) : (
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-[50px]">#</TableHead>
                        <TableHead>Nombre</TableHead>
                        <TableHead>Descripción</TableHead>
                        <TableHead className="w-[80px]">Orden</TableHead>
                        <TableHead className="w-[80px]">Estado</TableHead>
                        <TableHead className="text-right w-[100px]">Acciones</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                {galleryViews.map((view, index) => (
                     <TableRow key={view.id}>
                        <TableCell>{index + 1}</TableCell>
                        <TableCell className="font-medium">{view.name}</TableCell>
                        <TableCell className="text-muted-foreground">{view.description}</TableCell>
                        <TableCell className="text-center">{view.order}</TableCell>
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
                        <TableCell className="text-right">
                             <AlertDialog>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon">
                                            <MoreHorizontal />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuLabel>Acciones para {view.name}</DropdownMenuLabel>
                                        <DropdownMenuItem onClick={() => handleOpenFormDialog(view)}>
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
                                    Esta acción eliminará permanentemente la vista <span className="font-bold">{view.name}</span> y todas sus asignaciones.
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
                ))}
                </TableBody>
            </Table>
            )}
         </CardContent>
      </Card>

      <Card id="view-assignment-card" className="w-full">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Asignación de Vistas a Tipos de Vehículo</CardTitle>
              <CardDescription>Marca las casillas para asignar una vista a un tipo de vehículo.</CardDescription>
            </div>
            <div className="w-full max-w-sm">
              <Combobox
                  options={vehicleTypes.filter(t => !t.disabled).map(t => ({value: t.id, label: t.name}))}
                  value={vehicleTypeFilter}
                  onChange={setVehicleTypeFilter}
                  placeholder="Filtrar por Tipo de Vehículo..."
                  searchPlaceholder="Buscar tipo..."
                  emptyMessage="No se encontró el tipo."
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-x-auto">
            <Table id="assignment-table">
                <TableHeader>
                <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead className="sticky left-0 bg-background/95 z-10 min-w-[150px]">Tipo de Vehículo</TableHead>
                    <TableHead className="text-center">Seleccionar Todo</TableHead>
                    {galleryViews.filter(v => !v.disabled).map(view => (
                        <TableHead key={view.id} className="text-center">{view.name}</TableHead>
                    ))}
                </TableRow>
                </TableHeader>
                <TableBody>
                {loading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                    <TableRow key={i}>
                        <TableCell><Skeleton className="h-4 w-[30px]" /></TableCell>
                        <TableCell className="sticky left-0 bg-background/95 z-10 min-w-[150px]"><Skeleton className="h-4 w-[120px]" /></TableCell>
                        <TableCell className="text-center"><Skeleton className="h-5 w-5 mx-auto" /></TableCell>
                        {galleryViews.filter(v => !v.disabled).map(view => (
                            <TableCell key={view.id} className="text-center"><Skeleton className="h-5 w-5 mx-auto" /></TableCell>
                        ))}
                    </TableRow>
                    ))
                ) : filteredVehicleTypes.length === 0 ? (
                    <TableRow>
                        <TableCell colSpan={galleryViews.length + 3} className="h-24 text-center">No hay tipos de vehículo activos para asignar.</TableCell>
                    </TableRow>
                ) : (
                    filteredVehicleTypes.map((type, index) => {
                      const activeViews = galleryViews.filter(v => !v.disabled);
                      const allChecked = activeViews.every(view => view.applicableVehicleTypeIds.includes(type.id));
                      
                      return (
                        <TableRow key={type.id}>
                            <TableCell className="font-medium">{index + 1}</TableCell>
                            <TableCell className="font-medium sticky left-0 bg-background/95 z-10 min-w-[150px]">{type.name}</TableCell>
                            <TableCell className="text-center">
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Checkbox
                                        id={`select-all-${type.id}`}
                                        checked={allChecked}
                                        onCheckedChange={(checked) => {
                                            handleSelectAllForRow(type.id, !!checked);
                                        }}
                                      />
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      <p>Seleccionar todas las vistas para <span className="font-semibold">{type.name}</span></p>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                            </TableCell>
                            {activeViews.map(view => (
                                <TableCell key={view.id} className="text-center">
                                    <TooltipProvider>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Checkbox
                                                    id={`check-${type.id}-${view.id}`}
                                                    checked={view.applicableVehicleTypeIds.includes(type.id)}
                                                    onCheckedChange={(checked) => {
                                                        handleRelationChange(view.id, type.id, !!checked);
                                                    }}
                                                />
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p>Asignar <span className="font-semibold">{view.name}</span> a <span className="font-semibold">{type.name}</span></p>
                                            </TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                </TableCell>
                            ))}
                        </TableRow>
                      )
                    })
                )}
                </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
