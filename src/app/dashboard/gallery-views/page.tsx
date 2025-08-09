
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
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { MoreHorizontal, PlusCircle, Pencil, Trash2, Ban, CheckCircle } from "lucide-react";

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

export default function GalleryViewsPage() {
  const [galleryViews, setGalleryViews] = useState<GalleryView[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
  const [selectedView, setSelectedView] = useState<GalleryView | null>(null);
  const [nameFilter, setNameFilter] = useState("");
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

  const filteredViews = useMemo(() => {
    return galleryViews.filter(view => 
        view.name.toLowerCase().includes(nameFilter.toLowerCase())
    );
  }, [galleryViews, nameFilter]);


  async function onFormSubmit(data: GalleryViewFormValues) {
    const isEditing = !!selectedView;
    const viewData = {
      ...data,
      disabled: isEditing ? selectedView.disabled : false,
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

  return (
    <div id="gallery-views-page" className="space-y-8">
      <div id="gallery-views-header" className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Vistas de Galería</h1>
          <p className="text-muted-foreground">Define las vistas de imágenes requeridas para los anuncios.</p>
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
      </div>

       <Card>
        <CardHeader>
           <div className="flex justify-between items-center">
            <div>
              <CardTitle>Lista de Vistas de Galería</CardTitle>
              <CardDescription>Una lista de todas las vistas de galería disponibles en el sistema.</CardDescription>
            </div>
            <Input
              placeholder="Filtrar por nombre..."
              value={nameFilter}
              onChange={(e) => setNameFilter(e.target.value)}
              className="max-w-sm"
            />
          </div>
        </CardHeader>
         <CardContent>
            {loading ? (
                <Skeleton className="h-20 w-full" />
            ) : filteredViews.length === 0 ? (
                <p className="text-sm text-center text-muted-foreground py-4">No hay vistas que coincidan con el filtro.</p>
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
                {filteredViews.map((view, index) => (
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
    </div>
  );
}
