
"use client";

import { useEffect, useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, query, where, getDocs } from "firebase/firestore";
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
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Types and Schemas
interface VehicleTypeCategory {
  id: string;
  name: string;
  description: string;
  parentId?: string | null;
  disabled?: boolean;
}

const categoryFormSchema = z.object({
  name: z.string().min(1, "El nombre de la categoría es requerido."),
  description: z.string().min(1, "La descripción es requerida."),
  parentId: z.string().optional().nullable(),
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
    defaultValues: { name: "", description: "", parentId: null },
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
  
  const handleOpenFormDialog = (category: VehicleTypeCategory | null, parentId: string | null = null) => {
    setSelectedCategory(category);
    if(category) {
      form.reset({
        name: category.name,
        description: category.description,
        parentId: category.parentId,
      });
    } else {
      form.reset({
        name: "",
        description: "",
        parentId: parentId,
      });
    }
    setIsFormDialogOpen(true);
  };
  
  const { subCategoriesByParent, filteredParentCategories } = useMemo(() => {
    const parentCategories = categories.filter(c => !c.parentId);
    const subCategoriesByParent = new Map<string, VehicleTypeCategory[]>();
    categories.forEach(c => {
        if(c.parentId) {
            const subs = subCategoriesByParent.get(c.parentId) || [];
            subs.push(c);
            subCategoriesByParent.set(c.parentId, subs);
        }
    });

    if (!nameFilter) {
      return { filteredParentCategories: parentCategories, subCategoriesByParent };
    }

    const lowercasedFilter = nameFilter.toLowerCase();
    const filteredParents = parentCategories.filter(p => {
        if (p.name.toLowerCase().includes(lowercasedFilter)) {
            return true;
        }
        const children = subCategoriesByParent.get(p.id) || [];
        return children.some(child => child.name.toLowerCase().includes(lowercasedFilter));
    });

    return { filteredParentCategories: filteredParents, subCategoriesByParent };
  }, [categories, nameFilter]);

  async function onSubmit(data: CategoryFormValues) {
    const isEditing = !!selectedCategory;
    try {
      const categoryData = {
        name: data.name,
        description: data.description,
        parentId: !data.parentId || data.parentId === "none" ? null : data.parentId,
        disabled: isEditing ? selectedCategory.disabled : false,
      };

      if (isEditing) {
        if (selectedCategory.id === data.parentId) {
            toast({ variant: "destructive", title: "Error de Lógica", description: "Una categoría no puede ser su propio padre." });
            return;
        }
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
       if (!category.parentId) {
        const subCategories = subCategoriesByParent.get(category.id);
        if (subCategories && subCategories.length > 0) {
            toast({
              variant: "destructive",
              title: "Acción Bloqueada",
              description: "No se puede eliminar una categoría que contiene subcategorías.",
            });
            return;
        }
      }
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
          <p className="text-muted-foreground">Añade y gestiona las categorías y subcategorías para los tipos de vehículo.</p>
        </div>
        <Dialog open={isFormDialogOpen} onOpenChange={setIsFormDialogOpen}>
            <DialogTrigger asChild>
                <Button id="add-category-button" onClick={() => handleOpenFormDialog(null)}>
                    <PlusCircle /> Añadir Categoría
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                  <DialogTitle>{selectedCategory ? 'Editar' : 'Añadir'} Categoría</DialogTitle>
                  <DialogDescription>Completa los detalles de la categoría.</DialogDescription>
              </DialogHeader>
              <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                       <FormField
                            control={form.control}
                            name="parentId"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Categoría Padre (Opcional)</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value || "none"} value={field.value || "none"}>
                                    <FormControl>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Selecciona una categoría padre para crear una subcategoría" />
                                    </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        <SelectItem value="none">Ninguna (Categoría Principal)</SelectItem>
                                        {categories.filter(c => !c.parentId).map((cat) => (
                                             <SelectItem key={cat.id} value={cat.id} disabled={selectedCategory?.id === cat.id}>
                                                {cat.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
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
                          <Button type="submit" disabled={form.formState.isSubmitting}>Guardar</Button>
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
                <CardTitle>Jerarquía de Categorías</CardTitle>
                <CardDescription>Una lista de todas las categorías y sus subcategorías.</CardDescription>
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
                <div className="space-y-2">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                </div>
            ) : filteredParentCategories.length === 0 ? (
                <p className="text-center text-muted-foreground py-10">
                  No se encontraron categorías que coincidan con el filtro.
                </p>
            ) : (
                <Accordion type="multiple" className="w-full" defaultValue={nameFilter ? filteredParentCategories.map(c => c.id) : undefined}>
                    {filteredParentCategories.map((category) => {
                        const subCategories = subCategoriesByParent.get(category.id) || [];
                        return (
                        <AccordionItem value={category.id} key={category.id}>
                            <div className="flex items-center justify-between pr-4 border-b">
                                <AccordionTrigger className="flex-grow text-lg">{category.name}</AccordionTrigger>
                                <div className="flex items-center gap-2">
                                    <Badge variant={category.disabled ? "outline" : "default"}>{category.disabled ? 'Inactiva' : 'Activa'}</Badge>
                                    <AlertDialog>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button size="icon" variant="ghost"><MoreHorizontal /></Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent>
                                                <DropdownMenuLabel>Acciones de Categoría</DropdownMenuLabel>
                                                <DropdownMenuItem onClick={() => handleOpenFormDialog(null, category.id)}><PlusCircle className="mr-2 h-4 w-4" /> Añadir Subcategoría</DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => handleOpenFormDialog(category)}><Pencil className="mr-2 h-4 w-4" /> Editar</DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => handleToggleActive(category)}>
                                                    {category.disabled ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                                                    {category.disabled ? 'Activar' : 'Desactivar'}
                                                </DropdownMenuItem>
                                                <AlertDialogTrigger asChild>
                                                <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}><Trash2 className="mr-2 h-4 w-4" /> Eliminar</DropdownMenuItem>
                                                </AlertDialogTrigger>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                                                <AlertDialogDescription>Esta acción eliminará la categoría <span className="font-bold">{category.name}</span>. No se puede deshacer.</AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                <AlertDialogAction onClick={() => handleDelete(category)}>Continuar</AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </div>
                            </div>
                             <AccordionContent>
                                <div className="px-4 py-2 border rounded-md mt-2">
                                    <h4 className="font-semibold mb-2">Subcategorías en {category.name}</h4>
                                     <Table>
                                        <TableHeader>
                                            <TableRow>
                                            <TableHead className="w-[50px]">#</TableHead>
                                            <TableHead>Nombre</TableHead>
                                            <TableHead>Descripción</TableHead>
                                            <TableHead>Estado</TableHead>
                                            <TableHead className="text-right">Acciones</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {subCategories.map((sub, index) => (
                                                <TableRow key={sub.id}>
                                                    <TableCell>{index + 1}</TableCell>
                                                    <TableCell>{sub.name}</TableCell>
                                                    <TableCell>{sub.description}</TableCell>
                                                    <TableCell>
                                                        <TooltipProvider>
                                                            <Tooltip>
                                                            <TooltipTrigger>
                                                                {sub.disabled ? (
                                                                <Ban className="h-5 w-5 text-destructive" />
                                                                ) : (
                                                                <CheckCircle className="h-5 w-5 text-green-500" />
                                                                )}
                                                            </TooltipTrigger>
                                                            <TooltipContent><p>{sub.disabled ? 'Inactiva' : 'Activa'}</p></TooltipContent>
                                                            </Tooltip>
                                                        </TooltipProvider>
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                         <AlertDialog>
                                                            <DropdownMenu>
                                                                <DropdownMenuTrigger asChild>
                                                                    <Button size="icon" variant="ghost"><MoreHorizontal /></Button>
                                                                </DropdownMenuTrigger>
                                                                <DropdownMenuContent>
                                                                    <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                                                                    <DropdownMenuItem onClick={() => handleOpenFormDialog(sub, sub.parentId)}><Pencil className="mr-2 h-4 w-4" /> Editar</DropdownMenuItem>
                                                                    <DropdownMenuItem onClick={() => handleToggleActive(sub)}>
                                                                        {sub.disabled ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                                                                        {sub.disabled ? 'Activar' : 'Desactivar'}
                                                                    </DropdownMenuItem>
                                                                    <AlertDialogTrigger asChild>
                                                                        <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}><Trash2 className="mr-2 h-4 w-4" /> Eliminar</DropdownMenuItem>
                                                                    </AlertDialogTrigger>
                                                                </DropdownMenuContent>
                                                            </DropdownMenu>
                                                            <AlertDialogContent>
                                                                <AlertDialogHeader>
                                                                    <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                                                                    <AlertDialogDescription>Esta acción eliminará la subcategoría <span className="font-bold">{sub.name}</span>.</AlertDialogDescription>
                                                                </AlertDialogHeader>
                                                                <AlertDialogFooter>
                                                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                                    <AlertDialogAction onClick={() => handleDelete(sub)}>Continuar</AlertDialogAction>
                                                                </AlertDialogFooter>
                                                            </AlertDialogContent>
                                                        </AlertDialog>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                     </Table>
                                    {subCategories.length === 0 && (
                                        <p className="text-sm text-muted-foreground text-center py-4">No hay subcategorías aquí.</p>
                                    )}
                                </div>
                            </AccordionContent>
                        </AccordionItem>
                    )})}
                </Accordion>
            )}
        </CardContent>
      </Card>
      
    </div>
  );
}
