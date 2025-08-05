
"use client";

import { useEffect, useState, memo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, query, where } from "firebase/firestore";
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
import { MoreHorizontal, PlusCircle, Pencil, Trash2, Ban, CheckCircle, Eye } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";

// Types and Schemas
interface FeatureCategory {
  id: string;
  name: string;
  description?: string;
  disabled?: boolean;
}

interface AdditionalFeature {
  id: string;
  categoryId: string;
  name: string;
  description?: string;
  disabled?: boolean;
}

const categoryFormSchema = z.object({
  name: z.string().min(1, "El nombre de la categoría es requerido."),
  description: z.string().optional(),
});
type CategoryFormValues = z.infer<typeof categoryFormSchema>;

const featureFormSchema = z.object({
  name: z.string().min(1, "El nombre de la característica es requerido."),
  description: z.string().optional(),
});
type FeatureFormValues = z.infer<typeof featureFormSchema>;

export default function AdditionalFeaturesPage() {
  const [categories, setCategories] = useState<FeatureCategory[]>([]);
  const [features, setFeatures] = useState<Record<string, AdditionalFeature[]>>({});
  const [loading, setLoading] = useState(true);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isFeatureModalOpen, setIsFeatureModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<FeatureCategory | null>(null);
  const [selectedFeature, setSelectedFeature] = useState<AdditionalFeature | null>(null);
  const { toast } = useToast();

  const categoryForm = useForm<CategoryFormValues>({ resolver: zodResolver(categoryFormSchema) });
  const featureForm = useForm<FeatureFormValues>({ resolver: zodResolver(featureFormSchema) });

  useEffect(() => {
    const unsubCategories = onSnapshot(collection(db, "featureCategories"), (snapshot) => {
      const cats = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as FeatureCategory));
      setCategories(cats);
      setLoading(false);
    });
    return () => unsubCategories();
  }, []);
  
  useEffect(() => {
    categories.forEach(category => {
      const q = query(collection(db, "additionalFeatures"), where("categoryId", "==", category.id));
      onSnapshot(q, (snapshot) => {
        const feats = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AdditionalFeature));
        setFeatures(prev => ({...prev, [category.id]: feats }));
      });
    });
  }, [categories]);

  const openCategoryModal = (category: FeatureCategory | null) => {
    setSelectedCategory(category);
    categoryForm.reset(category || { name: "", description: "" });
    setIsCategoryModalOpen(true);
  };

  const openFeatureModal = (feature: AdditionalFeature | null, category: FeatureCategory) => {
    setSelectedCategory(category);
    setSelectedFeature(feature);
    featureForm.reset(feature || { name: "", description: "" });
    setIsFeatureModalOpen(true);
  };
  
  const openDetailsModal = (feature: AdditionalFeature, category: FeatureCategory) => {
    setSelectedCategory(category);
    setSelectedFeature(feature);
    setIsDetailsModalOpen(true);
  };


  const handleCategorySubmit = async (data: CategoryFormValues) => {
    try {
      if (selectedCategory) {
        await updateDoc(doc(db, "featureCategories", selectedCategory.id), data);
        toast({ title: "Categoría Actualizada" });
      } else {
        await addDoc(collection(db, "featureCategories"), data);
        toast({ title: "Categoría Creada" });
      }
      setIsCategoryModalOpen(false);
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "No se pudo guardar la categoría." });
    }
  };
  
  const handleFeatureSubmit = async (data: FeatureFormValues) => {
      if (!selectedCategory) return;
      try {
        if (selectedFeature) {
          await updateDoc(doc(db, "additionalFeatures", selectedFeature.id), { ...data, categoryId: selectedCategory.id });
          toast({ title: "Característica Actualizada" });
        } else {
          await addDoc(collection(db, "additionalFeatures"), { ...data, categoryId: selectedCategory.id });
          toast({ title: "Característica Creada" });
        }
        setIsFeatureModalOpen(false);
      } catch (error) {
        toast({ variant: "destructive", title: "Error", description: "No se pudo guardar la característica." });
      }
  };

  const handleDelete = async (collectionName: string, id: string, name: string) => {
      try {
          await deleteDoc(doc(db, collectionName, id));
          toast({ title: "Eliminado", description: `${name} ha sido eliminado.` });
      } catch (error) {
          toast({ variant: "destructive", title: "Error", description: `No se pudo eliminar.` });
      }
  }

  const handleToggleActive = async (collectionName: string, item: {id: string, disabled?: boolean}) => {
    const itemDocRef = doc(db, collectionName, item.id);
    const newDisabledState = !item.disabled;
    try {
      await updateDoc(itemDocRef, { disabled: newDisabledState });
      toast({
        title: "Éxito",
        description: `El elemento ha sido ${newDisabledState ? 'desactivado' : 'activado'}.`
      });
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "No se pudo actualizar el estado." });
    }
  }


  return (
    <div id="additional-features-page" className="space-y-8">
      <div id="features-header" className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Características Adicionales</h1>
          <p className="text-muted-foreground">Gestiona categorías y sus características únicas.</p>
        </div>
        <Button onClick={() => openCategoryModal(null)}><PlusCircle /> Añadir Categoría</Button>
      </div>

      <Card>
        <CardHeader><CardTitle>Categorías</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-24 w-full" />
          ) : categories.length === 0 ? (
            <div className="text-center text-muted-foreground py-10">
              <p>No hay categorías definidas.</p>
              <p>Añade una para empezar a gestionar características.</p>
            </div>
          ) : (
            <Accordion type="multiple" className="w-full">
              {categories.map((category) => (
                <AccordionItem value={category.id} key={category.id}>
                  <div className="flex items-center justify-between pr-4">
                    <AccordionTrigger className="flex-grow">{category.name}</AccordionTrigger>
                    <div className="flex items-center gap-2">
                        <Badge variant={category.disabled ? "outline" : "default"}>{category.disabled ? 'Inactiva' : 'Activa'}</Badge>
                        <AlertDialog>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button size="icon" variant="ghost"><MoreHorizontal /></Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent>
                                    <DropdownMenuLabel>Acciones de Categoría</DropdownMenuLabel>
                                    <DropdownMenuItem onClick={() => openCategoryModal(category)}><Pencil className="mr-2 h-4 w-4" /> Editar</DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleToggleActive('featureCategories', category)}>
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
                                    <AlertDialogDescription>Esta acción eliminará la categoría <span className="font-bold">{category.name}</span> y todas sus características. No se puede deshacer.</AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleDelete('featureCategories', category.id, category.name)}>Continuar</AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                  </div>
                  <AccordionContent>
                      <div className="px-4 py-2 border rounded-md">
                          <div className="flex justify-between items-center mb-2">
                              <h4 className="font-semibold">Características en {category.name}</h4>
                              <Button variant="outline" size="sm" onClick={() => openFeatureModal(null, category)}><PlusCircle className="mr-2 h-4 w-4" />Añadir Característica</Button>
                          </div>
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
                                  {features[category.id]?.map((feature, index) => (
                                      <TableRow key={feature.id}>
                                          <TableCell>{index + 1}</TableCell>
                                          <TableCell>{feature.name}</TableCell>
                                          <TableCell>{feature.description || 'N/A'}</TableCell>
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
                                          <TableCell className="text-right">
                                             <AlertDialog>
                                                  <DropdownMenu>
                                                      <DropdownMenuTrigger asChild>
                                                          <Button size="icon" variant="ghost"><MoreHorizontal /></Button>
                                                      </DropdownMenuTrigger>
                                                      <DropdownMenuContent>
                                                          <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                                                          <DropdownMenuItem onClick={() => openDetailsModal(feature, category)}><Eye className="mr-2 h-4 w-4" /> Ver Detalles</DropdownMenuItem>
                                                          <DropdownMenuItem onClick={() => openFeatureModal(feature, category)}><Pencil className="mr-2 h-4 w-4" /> Editar</DropdownMenuItem>
                                                          <DropdownMenuItem onClick={() => handleToggleActive('additionalFeatures', feature)}>
                                                              {feature.disabled ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                                                              {feature.disabled ? 'Activar' : 'Desactivar'}
                                                          </DropdownMenuItem>
                                                          <AlertDialogTrigger asChild>
                                                              <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}><Trash2 className="mr-2 h-4 w-4" /> Eliminar</DropdownMenuItem>
                                                          </AlertDialogTrigger>
                                                      </DropdownMenuContent>
                                                  </DropdownMenu>
                                                  <AlertDialogContent>
                                                      <AlertDialogHeader>
                                                          <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                                                          <AlertDialogDescription>Esta acción eliminará la característica <span className="font-bold">{feature.name}</span>.</AlertDialogDescription>
                                                      </AlertDialogHeader>
                                                      <AlertDialogFooter>
                                                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                          <AlertDialogAction onClick={() => handleDelete('additionalFeatures', feature.id, feature.name)}>Continuar</AlertDialogAction>
                                                      </AlertDialogFooter>
                                                  </AlertDialogContent>
                                              </AlertDialog>
                                          </TableCell>
                                      </TableRow>
                                  ))}
                              </TableBody>
                           </Table>
                           {(!features[category.id] || features[category.id].length === 0) && (
                              <p className="text-sm text-muted-foreground text-center py-4">No hay características en esta categoría.</p>
                           )}
                      </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </CardContent>
      </Card>
      
      {/* Category Modal */}
      <Dialog open={isCategoryModalOpen} onOpenChange={setIsCategoryModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedCategory ? 'Editar' : 'Añadir'} Categoría</DialogTitle>
            <DialogDescription>Completa los detalles de la categoría.</DialogDescription>
          </DialogHeader>
          <Form {...categoryForm}>
            <form onSubmit={categoryForm.handleSubmit(handleCategorySubmit)} className="space-y-4">
              <FormField control={categoryForm.control} name="name" render={({ field }) => (
                <FormItem><FormLabel>Nombre</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={categoryForm.control} name="description" render={({ field }) => (
                <FormItem><FormLabel>Descripción</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsCategoryModalOpen(false)}>Cancelar</Button>
                <Button type="submit" disabled={categoryForm.formState.isSubmitting}>Guardar</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      {/* Feature Modal */}
      <Dialog open={isFeatureModalOpen} onOpenChange={setIsFeatureModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedFeature ? 'Editar' : 'Añadir'} Característica en {selectedCategory?.name}</DialogTitle>
             <DialogDescription>Completa los detalles de la característica.</DialogDescription>
          </DialogHeader>
          <Form {...featureForm}>
            <form onSubmit={featureForm.handleSubmit(handleFeatureSubmit)} className="space-y-4">
              <FormField control={featureForm.control} name="name" render={({ field }) => (
                <FormItem><FormLabel>Nombre</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={featureForm.control} name="description" render={({ field }) => (
                <FormItem><FormLabel>Descripción</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsFeatureModalOpen(false)}>Cancelar</Button>
                <Button type="submit" disabled={featureForm.formState.isSubmitting}>Guardar</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      {/* Details Modal */}
      <Dialog open={isDetailsModalOpen} onOpenChange={setIsDetailsModalOpen}>
          <DialogContent>
              <DialogHeader>
                  <DialogTitle>Detalles de Característica</DialogTitle>
                  <DialogDescription>Viendo detalles para <span className="font-bold">{selectedFeature?.name}</span> en la categoría <span className="font-bold">{selectedCategory?.name}</span>.</DialogDescription>
              </DialogHeader>
              <div className="space-y-2">
                  <p><span className="font-semibold">Nombre:</span> {selectedFeature?.name}</p>
                  <p><span className="font-semibold">Descripción:</span> {selectedFeature?.description || "N/A"}</p>
                   <p><span className="font-semibold">Estado:</span> {selectedFeature?.disabled ? "Inactiva" : "Activa"}</p>
              </div>
              <DialogFooter>
                  <Button variant="outline" onClick={() => setIsDetailsModalOpen(false)}>Cerrar</Button>
              </DialogFooter>
          </DialogContent>
      </Dialog>
    </div>
  );
}
