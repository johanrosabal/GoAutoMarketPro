
"use client";

import { useEffect, useState, useMemo } from "react";
import { useForm } from "react-hook-form";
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
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { MoreHorizontal, PlusCircle, Pencil, Trash2, Ban, CheckCircle } from "lucide-react";

// Types and Schemas
interface VehicleTypeCategory {
  id: string;
  name: string;
  description: string;
  disabled?: boolean;
}

const categoryFormSchema = z.object({
  name: z.string().min(1, "El nombre de la categoría es requerido."),
  description: z.string().min(1, "La descripción es requerida."),
});

type CategoryFormValues = z.infer<typeof categoryFormSchema>;


export default function VehicleTypeCategoriesPage() {
  const [categories, setCategories] = useState<VehicleTypeCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<VehicleTypeCategory | null>(null);
  const [nameFilter, setNameFilter] = useState("");
  const { toast } = useToast();

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: { name: "", description: "" },
  });

  // Fetch categories in real-time
  useEffect(() => {
    setLoading(true);
    const categoriesCollectionRef = collection(db, "vehicleTypeCategories");
    const unsubscribe = onSnapshot(categoriesCollectionRef, (snapshot) => {
      const list = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as VehicleTypeCategory));
      setCategories(list);
      setLoading(false);
    }, (error) => {
      console.error("Error al obtener las categorías:", error);
      toast({ variant: "destructive", title: "Error de Carga", description: "No se pudieron obtener los datos de las categorías." });
      setLoading(false);
    });
    return () => unsubscribe();
  }, [toast]);

  // Reset form and states when dialog closes or selection changes
  useEffect(() => {
    if (isFormDialogOpen && selectedCategory) {
      form.reset({
        name: selectedCategory.name,
        description: selectedCategory.description,
      });
    } else {
      form.reset({ name: "", description: "" });
    }
  }, [isFormDialogOpen, selectedCategory, form]);


  const filteredCategories = useMemo(() => {
    return categories.filter(category => 
      category.name.toLowerCase().includes(nameFilter.toLowerCase())
    );
  }, [categories, nameFilter]);

  async function onSubmit(data: CategoryFormValues) {
    const isEditing = !!selectedCategory;
    try {
      const categoryData = {
        ...data,
        disabled: isEditing ? selectedCategory.disabled : false,
      };

      if (isEditing) {
        const typeDocRef = doc(db, "vehicleTypeCategories", selectedCategory.id);
        await updateDoc(typeDocRef, categoryData);
        toast({ title: "Categoría Actualizada", description: `${data.name} ha sido actualizada.` });
      } else {
        await addDoc(collection(db, "vehicleTypeCategories"), categoryData);
        toast({ title: "Categoría Añadida", description: `${data.name} ha sido añadida.` });
      }
      setIsFormDialogOpen(false);
    } catch (error) {
      console.error("Error al guardar la categoría:", error);
      toast({ variant: "destructive", title: "Error al Guardar", description: "No se pudo guardar la categoría." });
    }
  }

  async function handleDelete(category: VehicleTypeCategory) {
    try {
      await deleteDoc(doc(db, "vehicleTypeCategories", category.id));
      toast({ title: "Categoría Eliminada", description: "La categoría ha sido eliminada." });
    } catch (error) {
      console.error("Error al eliminar la categoría:", error);
      toast({ variant: "destructive", title: "Error al Eliminar", description: "No se pudo eliminar la categoría." });
    }
  }

  async function handleToggleActive(category: VehicleTypeCategory) {
    const categoryDocRef = doc(db, "vehicleTypeCategories", category.id);
    const newDisabledState = !category.disabled;
    try {
      await updateDoc(categoryDocRef, { disabled: newDisabledState });
      toast({
        title: "Éxito",
        description: `La categoría ha sido ${newDisabledState ? 'desactivada' : 'activada'}.`
      });
    } catch (error) {
      console.error("Error al actualizar el estado:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo actualizar el estado de la categoría."
      });
    }
  }
  
  return (
    <div id="vehicle-type-categories-page" className="space-y-8">
      <div id="categories-header" className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Categorías de Tipos de Vehículo</h1>
          <p className="text-muted-foreground">Añade y gestiona las categorías para los tipos de vehículo.</p>
        </div>
        <Dialog open={isFormDialogOpen} onOpenChange={setIsFormDialogOpen}>
            <DialogTrigger asChild>
                <Button id="add-category-button" onClick={() => { setSelectedCategory(null); form.reset(); }}>
                  <PlusCircle /> Añadir Categoría
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{selectedCategory ? 'Editar Categoría' : 'Añadir Nueva Categoría'}</DialogTitle>
                    <DialogDescription>
                       {selectedCategory ? 'Actualiza los detalles de esta categoría.' : 'Introduce los detalles para la nueva categoría.'}
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField control={form.control} name="name" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Nombre</FormLabel>
                                <FormControl><Input {...field} placeholder="Ej: Vehículos de Pasajeros" /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />
                        <FormField control={form.control} name="description" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Descripción</FormLabel>
                                <FormControl><Textarea {...field} placeholder="Una breve descripción de la categoría." /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setIsFormDialogOpen(false)}>Cancelar</Button>
                            <Button type="submit">Guardar</Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
      </div>

      <Card id="category-list-card" className="w-full">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Lista de Categorías</CardTitle>
              <CardDescription>Una lista de todas las categorías de tipos de vehículo.</CardDescription>
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Filtrar por Nombre..."
                value={nameFilter}
                onChange={(e) => setNameFilter(e.target.value)}
                className="max-w-sm"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table id="categories-table">
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Descripción</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[250px]" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-6 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                  </TableRow>
                ))
              ) : filteredCategories.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center">No se encontraron categorías.</TableCell>
                </TableRow>
              ) : (
                filteredCategories.map(category => (
                  <TableRow key={category.id} id={`category-row-${category.id}`}>
                    <TableCell className="font-medium">{category.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-sm truncate">{category.description}</TableCell>
                    <TableCell>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            {category.disabled ? (
                              <Ban className="h-5 w-5 text-destructive" />
                            ) : (
                              <CheckCircle className="h-5 w-5 text-green-500" />
                            )}
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{category.disabled ? 'Inactiva' : 'Activa'}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </TableCell>
                    <TableCell>
                      <AlertDialog>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button id={`category-actions-button-${category.id}`} aria-haspopup="true" size="icon" variant="ghost">
                              <MoreHorizontal />
                              <span className="sr-only">Menú</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => { setSelectedCategory(category); setIsFormDialogOpen(true); }}>
                              <Pencil className="mr-2 h-4 w-4" /> Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleToggleActive(category)}>
                              {category.disabled ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                              {category.disabled ? 'Activar' : 'Desactivar'}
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
                              Esta acción no se puede deshacer. Esto eliminará permanentemente la categoría <span className="font-bold">{category.name}</span>.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDelete(category)}>Continuar</AlertDialogAction>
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
