
"use client";

import { useEffect, useMemo, useState, useRef, memo } from "react";
import Image from "next/image";
import { useForm, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { db, storage } from "@/lib/firebase";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { MoreHorizontal, PlusCircle, Pencil, Trash2, UploadCloud, Replace, Ban, CheckCircle, Eye } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Types and Schemas
interface VehicleTypeCategory {
  id: string;
  name: string;
  parentId?: string | null;
  disabled?: boolean;
}

interface VehicleType {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  categoryIds: string[];
  disabled?: boolean;
}

const vehicleTypeFormSchema = z.object({
  name: z.string().min(1, "El nombre del tipo es requerido."),
  description: z.string().min(1, "La descripción es requerida."),
  categoryIds: z.array(z.string()).refine(value => value.length > 0, {
    message: "Debes seleccionar al menos una categoría.",
  }),
  image: z.any().optional(),
});

type VehicleTypeFormValues = z.infer<typeof vehicleTypeFormSchema>;

interface VehicleTypeFormProps {
    form: UseFormReturn<VehicleTypeFormValues>;
    onSubmit: (data: VehicleTypeFormValues) => void;
    setIsFormDialogOpen: (isOpen: boolean) => void;
    categories: VehicleTypeCategory[];
    imagePreview: string | null;
    handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    handleRemoveImage: () => void;
    fileInputRef: React.RefObject<HTMLInputElement>;
}

const VehicleTypeForm = memo(({ form, onSubmit, setIsFormDialogOpen, categories, imagePreview, handleFileChange, handleRemoveImage, fileInputRef }: VehicleTypeFormProps) => {
    
    const [selectedParentCategory, setSelectedParentCategory] = useState<string | null>(null);

    const { parentCategories, subCategoriesByParent } = useMemo(() => {
        const parentCategories = categories.filter(c => !c.parentId);
        const subCategoriesByParent = new Map<string, VehicleTypeCategory[]>();
        categories.forEach(c => {
            if (c.parentId) {
                const subs = subCategoriesByParent.get(c.parentId) || [];
                subs.push(c);
                subCategoriesByParent.set(c.parentId, subs);
            }
        });
        return { parentCategories, subCategoriesByParent };
    }, [categories]);

    const subcategoriesToShow = selectedParentCategory ? subCategoriesByParent.get(selectedParentCategory) || [] : [];
    const parentCategoryForCheckbox = selectedParentCategory ? parentCategories.find(p => p.id === selectedParentCategory) : null;


    return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="space-y-4">
            <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem>
                    <FormLabel>Nombre</FormLabel>
                    <FormControl><Input {...field} placeholder="Ej: Sedán, SUV" /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
             <FormField
                control={form.control}
                name="categoryIds"
                render={() => (
                    <FormItem>
                        <FormLabel className="text-base">Categorías</FormLabel>
                        <p className="text-sm text-muted-foreground -mt-2">
                           Selecciona una categoría para ver las opciones. Puedes seleccionar múltiples.
                        </p>
                        
                        <Select onValueChange={setSelectedParentCategory}>
                            <SelectTrigger>
                                <SelectValue placeholder="Selecciona una categoría para ver sus subcategorías" />
                            </SelectTrigger>
                            <SelectContent>
                                {parentCategories.map(pCat => (
                                    <SelectItem key={pCat.id} value={pCat.id}>{pCat.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        
                        {selectedParentCategory && parentCategoryForCheckbox && (
                            <div className="p-4 border rounded-md space-y-4 mt-2">
                                <h4 className="font-semibold text-sm text-muted-foreground">Opciones para {parentCategoryForCheckbox.name}</h4>
                                <div className="space-y-2">
                                    {/* Checkbox for the parent category itself */}
                                    <FormField
                                        key={parentCategoryForCheckbox.id}
                                        control={form.control}
                                        name="categoryIds"
                                        render={({ field }) => (
                                            <FormItem className="flex flex-row items-start space-x-3 space-y-0 font-semibold">
                                                <FormControl>
                                                    <Checkbox
                                                        checked={field.value?.includes(parentCategoryForCheckbox.id)}
                                                        onCheckedChange={(checked) => {
                                                            return checked
                                                                ? field.onChange([...(field.value || []), parentCategoryForCheckbox.id])
                                                                : field.onChange(field.value?.filter((value) => value !== parentCategoryForCheckbox.id))
                                                        }}
                                                    />
                                                </FormControl>
                                                <FormLabel className="font-semibold">
                                                    {parentCategoryForCheckbox.name} (Categoría Principal)
                                                </FormLabel>
                                            </FormItem>
                                        )}
                                    />
                                    {/* Checkboxes for subcategories */}
                                    <div className="pl-6 grid grid-cols-2 gap-x-4 gap-y-2">
                                        {subcategoriesToShow.map(sCat => (
                                            <FormField
                                                key={sCat.id}
                                                control={form.control}
                                                name="categoryIds"
                                                render={({ field: subField }) => (
                                                    <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                                        <FormControl>
                                                            <Checkbox
                                                                checked={subField.value?.includes(sCat.id)}
                                                                onCheckedChange={(checked) => {
                                                                    return checked
                                                                        ? subField.onChange([...(subField.value || []), sCat.id])
                                                                        : subField.onChange(subField.value?.filter((value) => value !== sCat.id))
                                                                }}
                                                            />
                                                        </FormControl>
                                                        <FormLabel className="font-normal">{sCat.name}</FormLabel>
                                                    </FormItem>
                                                )}
                                            />
                                        ))}
                                    </div>
                                    {subcategoriesToShow.length === 0 && <p className="pl-6 text-sm text-center text-muted-foreground">Esta categoría no tiene subcategorías.</p>}
                                </div>
                            </div>
                        )}
                        <FormMessage />
                    </FormItem>
                )}
                />
            <FormField control={form.control} name="description" render={({ field }) => (
                <FormItem>
                    <FormLabel>Descripción</FormLabel>
                    <FormControl><Textarea {...field} placeholder="Una breve descripción del tipo de vehículo." /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
            <FormItem>
                <FormLabel>Imagen</FormLabel>
                <FormControl>
                    <div>
                        <Input 
                            id="image-upload" 
                            type="file" 
                            ref={fileInputRef} 
                            className="hidden" 
                            accept="image/*" 
                            onChange={handleFileChange} 
                        />
                        {imagePreview ? (
                            <div className="group relative w-48 h-48">
                                <Image
                                    src={imagePreview}
                                    alt="Vista previa de la imagen"
                                    width={192}
                                    height={192}
                                    className="h-48 w-48 rounded-lg object-contain border"
                                />
                                <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black bg-opacity-60 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg">
                                    <Button
                                        type="button"
                                        size="icon"
                                        variant="outline"
                                        onClick={() => fileInputRef.current?.click()}
                                    >
                                        <Replace className="h-5 w-5" />
                                        <span className="sr-only">Reemplazar</span>
                                    </Button>
                                    <Button
                                        type="button"
                                        size="icon"
                                        variant="destructive"
                                        onClick={handleRemoveImage}
                                    >
                                        <Trash2 className="h-5 w-5" />
                                        <span className="sr-only">Eliminar</span>
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <div
                                className="flex flex-col items-center justify-center w-48 h-48 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted"
                                onClick={() => fileInputRef.current?.click()}
                            >
                                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                    <UploadCloud className="w-10 h-10 mb-3 text-muted-foreground" />
                                    <p className="mb-2 text-sm text-muted-foreground">
                                        <span className="font-semibold">Haz clic para subir</span>
                                    </p>
                                    <p className="text-xs text-muted-foreground">SVG, PNG, JPG o GIF</p>
                                </div>
                            </div>
                        )}
                        <p className="text-xs text-muted-foreground mt-2">
                           Tamaño recomendado: 256x256px. Máx 2MB.
                        </p>
                    </div>
                </FormControl>
                <FormMessage />
            </FormItem>
        </div>
        <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsFormDialogOpen(false)}>Cancelar</Button>
            <Button type="submit">{form.formState.isDirty || imagePreview ? 'Guardar Cambios' : 'Añadir Tipo de Vehículo'}</Button>
        </DialogFooter>
      </form>
    </Form>
    );
});
VehicleTypeForm.displayName = "VehicleTypeForm";


export default function VehicleTypesPage() {
  const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([]);
  const [categories, setCategories] = useState<VehicleTypeCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<VehicleType | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [nameFilter, setNameFilter] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const form = useForm<VehicleTypeFormValues>({
    resolver: zodResolver(vehicleTypeFormSchema),
    defaultValues: { name: "", description: "", categoryIds: [] },
  });

  // Fetch categories
  useEffect(() => {
    const categoriesUnsub = onSnapshot(collection(db, "vehicleTypeCategories"), (snapshot) => {
        const categoriesList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as VehicleTypeCategory));
        setCategories(categoriesList.filter(c => !c.disabled));
    });
    return () => categoriesUnsub();
  }, []);

  // Fetch vehicle types in real-time
  useEffect(() => {
    setLoading(true);
    const typesCollectionRef = collection(db, "vehicleTypes");
    const unsubscribe = onSnapshot(typesCollectionRef, (snapshot) => {
      const typesList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as VehicleType));
      setVehicleTypes(typesList);
      setLoading(false);
    }, (error) => {
      console.error("Error al obtener los tipos de vehículo:", error);
      toast({ variant: "destructive", title: "Error de Carga", description: "No se pudieron obtener los datos de los tipos de vehículo." });
      setLoading(false);
    });
    return () => unsubscribe();
  }, [toast]);

  // Reset form and states when dialog closes or selection changes
  useEffect(() => {
    if (!isFormDialogOpen && !isDetailsDialogOpen) {
      setSelectedType(null);
    }

    if (isFormDialogOpen && selectedType) {
      form.reset({
        name: selectedType.name,
        description: selectedType.description,
        categoryIds: selectedType.categoryIds,
      });
      setImagePreview(selectedType.imageUrl);
    } else if (!selectedType) {
      form.reset({ name: "", description: "", categoryIds: [] });
      setImagePreview(null);
      setImageFile(null);
    }
  }, [isFormDialogOpen, isDetailsDialogOpen, selectedType, form]);


  const categoryMap = useMemo(() => new Map(categories.map(c => [c.id, c.name])), [categories]);

  const filteredTypes = useMemo(() => {
    return vehicleTypes.filter(type => 
      type.name.toLowerCase().includes(nameFilter.toLowerCase())
    );
  }, [vehicleTypes, nameFilter]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
      form.setValue("image", file, { shouldDirty: true });
    }
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview(null);
    form.setValue("image", null, { shouldDirty: true });
    if(fileInputRef.current) {
        fileInputRef.current.value = "";
    }
  }

  async function onSubmit(data: VehicleTypeFormValues) {
    const isEditing = !!selectedType;
    try {
      let imageUrl = selectedType?.imageUrl || "";
      
      if (form.formState.dirtyFields.image && !imageFile) {
        if(selectedType?.imageUrl) {
            const oldImageRef = ref(storage, selectedType.imageUrl);
            await deleteObject(oldImageRef).catch(err => console.error("La eliminación de la imagen anterior falló, puede que no exista", err));
        }
        imageUrl = "";
      }

      if (imageFile) {
        if (isEditing && selectedType?.imageUrl && selectedType.imageUrl.includes("firebasestorage")) {
             const oldImageRef = ref(storage, selectedType.imageUrl);
             await deleteObject(oldImageRef).catch(err => console.warn("No se pudo eliminar la imagen anterior, puede que no exista.", err));
        }
        const storageRef = ref(storage, `vehicle-type-images/${Date.now()}-${imageFile.name}`);
        await uploadBytes(storageRef, imageFile);
        imageUrl = await getDownloadURL(storageRef);
      }

      const typeData = {
        name: data.name,
        description: data.description,
        categoryIds: data.categoryIds,
        imageUrl: imageUrl,
        disabled: isEditing ? selectedType.disabled : false,
      };

      if (isEditing) {
        const typeDocRef = doc(db, "vehicleTypes", selectedType.id);
        await updateDoc(typeDocRef, typeData as any);
        toast({ title: "Tipo de Vehículo Actualizado", description: `${data.name} ha sido actualizado.` });
      } else {
        if (!imageUrl) {
            toast({ variant: "destructive", title: "Imagen Requerida", description: "Por favor, sube una imagen para el tipo de vehículo." });
            return;
        }
        await addDoc(collection(db, "vehicleTypes"), typeData);
        toast({ title: "Tipo de Vehículo Añadido", description: `${data.name} ha sido añadido.` });
      }

      setIsFormDialogOpen(false);
    } catch (error) {
      console.error("Error al guardar el tipo de vehículo:", error);
      toast({ variant: "destructive", title: "Error al Guardar", description: "No se pudo guardar el tipo de vehículo." });
    }
  }

  async function handleDeleteType(type: VehicleType) {
    try {
      await deleteDoc(doc(db, "vehicleTypes", type.id));

      if (type.imageUrl && !type.imageUrl.includes("placehold.co")) {
        const imageRef = ref(storage, type.imageUrl);
        await deleteObject(imageRef).catch(error => {
            if (error.code !== 'storage/object-not-found') {
                throw error;
            }
            console.warn("Archivo de imagen no encontrado, puede que ya haya sido eliminado:", type.imageUrl);
        });
      }
      
      toast({ title: "Tipo de Vehículo Eliminado", description: "El tipo de vehículo ha sido eliminado." });
    } catch (error) {
      console.error("Error al eliminar el tipo de vehículo:", error);
      toast({ variant: "destructive", title: "Error al Eliminar", description: "No se pudo eliminar el tipo de vehículo." });
    }
  }

  async function handleToggleActive(type: VehicleType) {
    const typeDocRef = doc(db, "vehicleTypes", type.id);
    const newDisabledState = !type.disabled;
    try {
      await updateDoc(typeDocRef, { disabled: newDisabledState });
      toast({
        title: "Éxito",
        description: `El tipo de vehículo ha sido ${newDisabledState ? 'desactivado' : 'activado'}.`
      });
    } catch (error) {
      console.error("Error al actualizar el estado:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo actualizar el estado del tipo de vehículo."
      });
    }
  }
  
  return (
    <div id="vehicle-types-page" className="space-y-8">
      <div id="types-header" className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Gestionar Tipos de Vehículo</h1>
          <p className="text-muted-foreground">Añade, edita y gestiona las clasificaciones de vehículos.</p>
        </div>
        <Dialog open={isFormDialogOpen} onOpenChange={setIsFormDialogOpen}>
            <DialogTrigger asChild>
                <Button id="add-type-button" onClick={() => { setSelectedType(null); form.reset(); }}>
                  <PlusCircle /> Añadir Tipo de Vehículo
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{selectedType ? 'Editar Tipo de Vehículo' : 'Añadir Nuevo Tipo de Vehículo'}</DialogTitle>
                    <DialogDescription>
                       {selectedType ? 'Actualiza los detalles de este tipo de vehículo.' : 'Introduce los detalles para el nuevo tipo de vehículo.'}
                    </DialogDescription>
                </DialogHeader>
                <VehicleTypeForm 
                    form={form} 
                    onSubmit={onSubmit} 
                    setIsFormDialogOpen={setIsFormDialogOpen} 
                    categories={categories}
                    imagePreview={imagePreview}
                    handleFileChange={handleFileChange}
                    handleRemoveImage={handleRemoveImage}
                    fileInputRef={fileInputRef}
                />
            </DialogContent>
        </Dialog>
      </div>

      <Card id="type-list-card" className="w-full">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Lista de Tipos de Vehículo</CardTitle>
              <CardDescription>Una lista de todos los tipos de vehículo registrados.</CardDescription>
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
          <Table id="types-table">
            <TableHeader>
              <TableRow>
                <TableHead className="w-[100px]">Imagen</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>Categorías</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-12 w-12 rounded-md" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[250px]" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-6 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                  </TableRow>
                ))
              ) : filteredTypes.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">No se encontraron tipos de vehículo.</TableCell>
                </TableRow>
              ) : (
                filteredTypes.map(type => (
                  <TableRow key={type.id} id={`type-row-${type.id}`}>
                    <TableCell>
                      <Image
                        src={type.imageUrl || 'https://placehold.co/128x128.png?text=No+Image'}
                        alt={`${type.name} image`}
                        width={64}
                        height={64}
                        className="h-16 w-16 rounded-md object-contain border"
                        data-ai-hint="vehicle type"
                      />
                    </TableCell>
                    <TableCell className="font-medium">{type.name}</TableCell>
                    <TableCell>
                        <div className="flex flex-wrap gap-1">
                            {type.categoryIds?.map(catId => (
                                <Badge key={catId} variant="secondary">{categoryMap.get(catId) || 'Desconocida'}</Badge>
                            ))}
                        </div>
                    </TableCell>
                    <TableCell>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            {type.disabled ? (
                              <Ban className="h-5 w-5 text-destructive" />
                            ) : (
                              <CheckCircle className="h-5 w-5 text-green-500" />
                            )}
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{type.disabled ? 'Inactivo' : 'Activo'}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </TableCell>
                    <TableCell>
                      <AlertDialog>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button id={`type-actions-button-${type.id}`} aria-haspopup="true" size="icon" variant="ghost">
                              <MoreHorizontal />
                              <span className="sr-only">Menú</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                             <DropdownMenuItem onClick={() => { setSelectedType(type); setIsDetailsDialogOpen(true); }}>
                              <Eye className="mr-2 h-4 w-4" /> Detalles
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => { setSelectedType(type); setIsFormDialogOpen(true); }}>
                              <Pencil className="mr-2 h-4 w-4" /> Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleToggleActive(type)}>
                              {type.disabled ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                              {type.disabled ? 'Activar' : 'Desactivar'}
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
                              Esta acción no se puede deshacer. Esto eliminará permanentemente el tipo de vehículo <span className="font-bold">{type.name}</span>.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteType(type)}>Continuar</AlertDialogAction>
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
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Detalles del Tipo de Vehículo</DialogTitle>
            <DialogDescription>
              Viendo los detalles completos de {selectedType?.name}.
            </DialogDescription>
          </DialogHeader>
          {selectedType && (
            <div className="space-y-4">
                <div className="rounded-lg border overflow-hidden">
                    <Image
                        src={selectedType.imageUrl || 'https://placehold.co/400x300.png?text=No+Image'}
                        alt={`${selectedType.name} image`}
                        width={400}
                        height={300}
                        className="w-full h-auto object-contain"
                        data-ai-hint="vehicle type"
                    />
                </div>
                <div className="grid grid-cols-3 gap-x-4 gap-y-2 text-sm">
                    <p className="font-medium text-muted-foreground col-span-1">Nombre</p>
                    <p className="col-span-2">{selectedType.name}</p>

                    <p className="font-medium text-muted-foreground col-span-1">Categorías</p>
                    <div className="col-span-2 flex flex-wrap gap-1">
                       {selectedType.categoryIds?.map(catId => (
                            <Badge key={catId} variant="secondary">{categoryMap.get(catId) || 'Desconocida'}</Badge>
                        ))}
                    </div>
                    
                    <p className="font-medium text-muted-foreground col-span-1">Descripción</p>
                    <p className="col-span-2">{selectedType.description}</p>
                    
                    <p className="font-medium text-muted-foreground col-span-1">Estado</p>
                    <p className="col-span-2">{selectedType.disabled ? "Inactivo" : "Activo"}</p>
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

    