
"use client";

import { useEffect, useMemo, useState, memo } from "react";
import { useForm, useFieldArray, type UseFormReturn } from "react-hook-form";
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
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { MoreHorizontal, PlusCircle, Pencil, Trash2, Ban, CheckCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ColorSelector, tailwindColors } from "@/components/ui/color-selector";
import { AnimatedBadge } from "@/components/ui/animated-badge";

// Types and Schemas
interface SpecialTag {
  id: string;
  name: string;
  price: number;
  bgColor: string;
  textColor: string;
  animatedMessages: [string, string, string];
  disabled?: boolean;
}

const specialTagFormSchema = z.object({
  name: z.string().min(1, "El nombre de la etiqueta es requerido."),
  price: z.preprocess(
    (val) => String(val).replace(/,/g, ''),
    z.coerce.number({invalid_type_error: "El precio debe ser un número."}).nonnegative("El precio no puede ser negativo.")
  ),
  bgColor: z.string().min(1, "La clase de color de fondo es requerida."),
  textColor: z.string().min(1, "La clase de color de texto es requerida."),
  animatedMessages: z.tuple([
      z.string().optional(),
      z.string().optional(),
      z.string().optional(),
  ]).transform(arr => arr.map(s => s || "") as [string, string, string]),
});

type SpecialTagFormValues = z.infer<typeof specialTagFormSchema>;

interface SpecialTagFormProps {
    form: UseFormReturn<SpecialTagFormValues>;
    onSubmit: (data: SpecialTagFormValues) => void;
    onCancel: () => void;
    submitButtonText: string;
}

const formatCurrencyInput = (value: string | number): string => {
    let num = String(value).replace(/[^\d.]/g, '');
    const parts = num.split('.');
    let integerPart = parts[0];
    let decimalPart = parts.length > 1 ? '.' + parts[1].slice(0, 2) : '';

    if (integerPart.length > 12) {
      integerPart = integerPart.slice(0, 12);
    }

    integerPart = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    
    return integerPart + decimalPart;
};

const SpecialTagForm = memo(({ form, onSubmit, onCancel, submitButtonText }: SpecialTagFormProps) => {
    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "animatedMessages",
    });

    const watchedName = form.watch('name');
    const watchedBgColor = form.watch('bgColor');
    const watchedTextColor = form.watch('textColor');
    const watchedAnimatedMessages = form.watch('animatedMessages');


    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="name" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Nombre de la Etiqueta</FormLabel>
                            <FormControl><Input {...field} placeholder="Ej: Urgente" /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )} />
                    <FormField control={form.control} name="price" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Precio</FormLabel>
                            <FormControl>
                                <Input
                                    {...field}
                                    type="text"
                                    className="text-right"
                                    onChange={(e) => {
                                        const formattedValue = formatCurrencyInput(e.target.value);
                                        field.onChange(formattedValue);
                                    }}
                                />
                            </FormControl>
                            <FormDescription>Precio base en USD.</FormDescription>
                            <FormMessage />
                        </FormItem>
                    )} />
                    <FormField
                        control={form.control}
                        name="bgColor"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Color de Fondo</FormLabel>
                                <ColorSelector
                                    colorType="bg"
                                    value={field.value}
                                    onChange={field.onChange}
                                />
                                <FormMessage />
                            </FormItem>
                        )}
                        />
                    <FormField
                        control={form.control}
                        name="textColor"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Color del Texto</FormLabel>
                                <ColorSelector
                                    colorType="text"
                                    value={field.value}
                                    onChange={field.onChange}
                                />
                                <FormMessage />
                            </FormItem>
                        )}
                        />
                    
                </div>

                <div>
                  <FormLabel>Vista Previa de la Etiqueta</FormLabel>
                  <div className="flex items-center justify-center p-4 border border-dashed mt-2 h-[30px]">
                     <AnimatedBadge 
                        baseText={watchedName || "Vista Previa"} 
                        animatedMessages={watchedAnimatedMessages} 
                        bgColor={watchedBgColor} 
                        textColor={watchedTextColor} 
                      />
                  </div>
                </div>

                <div>
                  <FormLabel>Mensajes Animados</FormLabel>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-2">
                      <FormField control={form.control} name="animatedMessages.0" render={({ field }) => (
                          <FormItem><FormControl><Input {...field} placeholder="Texto 1" /></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="animatedMessages.1" render={({ field }) => (
                          <FormItem><FormControl><Input {...field} placeholder="Texto 2" /></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="animatedMessages.2" render={({ field }) => (
                          <FormItem><FormControl><Input {...field} placeholder="Texto 3" /></FormControl><FormMessage /></FormItem>
                      )} />
                  </div>
                </div>
                <DialogFooter>
                    <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
                    <Button type="submit" disabled={form.formState.isSubmitting}>{submitButtonText}</Button>
                </DialogFooter>
            </form>
        </Form>
    );
});
SpecialTagForm.displayName = "SpecialTagForm";

export default function SpecialTagsPage() {
  const [tags, setTags] = useState<SpecialTag[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
  const [selectedTag, setSelectedTag] = useState<SpecialTag | null>(null);
  const [nameFilter, setNameFilter] = useState("");
  const { toast } = useToast();

  const form = useForm<SpecialTagFormValues>({
    resolver: zodResolver(specialTagFormSchema),
    defaultValues: { name: "", price: 0, bgColor: "bg-primary", textColor: "text-primary-foreground", animatedMessages: ["", "", ""] },
  });

  useEffect(() => {
    setLoading(true);
    const tagsCollectionRef = collection(db, "specialTags");
    const unsubscribe = onSnapshot(tagsCollectionRef, (snapshot) => {
      const tagsList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as SpecialTag));
      setTags(tagsList);
      setLoading(false);
    }, (error) => {
      console.error("Error al obtener etiquetas especiales:", error);
      toast({ variant: "destructive", title: "Error de Carga", description: "No se pudieron obtener los datos de las etiquetas especiales." });
      setLoading(false);
    });
    return () => unsubscribe();
  }, [toast]);

  useEffect(() => {
    if (isFormDialogOpen) {
        if (selectedTag) {
            form.reset({
                ...selectedTag,
                price: formatCurrencyInput(String(selectedTag.price)) as any,
            });
        } else {
            form.reset({ name: "", price: "0" as any, bgColor: "bg-primary", textColor: "text-primary-foreground", animatedMessages: ["", "", ""] });
        }
    }
  }, [isFormDialogOpen, selectedTag, form]);

  const filteredTags = useMemo(() => {
    return tags.filter(tag => 
      tag.name.toLowerCase().includes(nameFilter.toLowerCase())
    );
  }, [tags, nameFilter]);
  
  const formatCurrency = (amount: number) => {
    const options: Intl.NumberFormatOptions = {
        style: "currency",
        currency: "USD", // Ajustar la moneda según sea necesario
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    };
    return new Intl.NumberFormat("en-US", options).format(amount);
  };

  async function onSubmit(data: SpecialTagFormValues) {
    const isEditing = !!selectedTag;
    const tagData = {
      ...data,
      disabled: isEditing ? selectedTag.disabled : false,
    };

    try {
      if (isEditing) {
        const tagDocRef = doc(db, "specialTags", selectedTag.id);
        await updateDoc(tagDocRef, tagData);
        toast({ title: "Etiqueta Actualizada", description: `${data.name} ha sido actualizada.` });
      } else {
        await addDoc(collection(db, "specialTags"), tagData);
        toast({ title: "Etiqueta Añadida", description: `${data.name} ha sido añadida.` });
      }
      setIsFormDialogOpen(false);
      setSelectedTag(null);
    } catch (error) {
      console.error("Error al guardar la etiqueta:", error);
      toast({ variant: "destructive", title: "Error al Guardar", description: "No se pudo guardar la etiqueta especial." });
    }
  }

  async function handleDeleteTag(tagId: string) {
    try {
      await deleteDoc(doc(db, "specialTags", tagId));
      toast({ title: "Etiqueta Eliminada", description: "La etiqueta especial ha sido eliminada." });
    } catch (error) {
      console.error("Error al eliminar la etiqueta:", error);
      toast({ variant: "destructive", title: "Error al Eliminar", description: "No se pudo eliminar la etiqueta especial." });
    }
  }

  async function handleToggleActive(tag: SpecialTag) {
    const tagDocRef = doc(db, "specialTags", tag.id);
    const newDisabledState = !tag.disabled;
    try {
      await updateDoc(tagDocRef, { disabled: newDisabledState });
      toast({
        title: "Éxito",
        description: `La etiqueta ha sido ${newDisabledState ? 'desactivada' : 'activada'}.`
      });
    } catch (error) {
      console.error("Error al actualizar el estado:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo actualizar el estado de la etiqueta."
      });
    }
  }
  
  return (
    <div id="special-tags-page" className="space-y-8">
      <div id="tags-header" className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Gestionar Etiquetas Especiales</h1>
          <p className="text-muted-foreground">Crea y gestiona etiquetas especiales para los listados.</p>
        </div>
        <Dialog open={isFormDialogOpen} onOpenChange={(isOpen) => { setIsFormDialogOpen(isOpen); if(!isOpen) setSelectedTag(null); }}>
            <DialogTrigger asChild>
                <Button id="add-tag-button" onClick={() => setSelectedTag(null)}>
                  <PlusCircle /> Añadir Etiqueta
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>{selectedTag ? 'Editar Etiqueta Especial' : 'Añadir Nueva Etiqueta Especial'}</DialogTitle>
                    <DialogDescription>
                       {selectedTag ? 'Actualiza los detalles de esta etiqueta especial.' : 'Introduce los detalles para el nuevo plan de suscripción.'}
                    </DialogDescription>
                </DialogHeader>
                <SpecialTagForm 
                    form={form} 
                    onSubmit={onSubmit} 
                    onCancel={() => setIsFormDialogOpen(false)}
                    submitButtonText={selectedTag ? 'Guardar Cambios' : 'Añadir Etiqueta'}
                />
            </DialogContent>
        </Dialog>
      </div>

      <Card id="tag-list-card" className="w-full">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Lista de Etiquetas Especiales</CardTitle>
              <CardDescription>Una lista de todas las etiquetas especiales disponibles.</CardDescription>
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
          <Table id="tags-table">
            <TableHeader>
              <TableRow>
                <TableHead>#</TableHead>
                <TableHead>Vista Previa</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>Precio</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-[30px]" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-24 rounded-md" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-6 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                  </TableRow>
                ))
              ) : filteredTags.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">No se encontraron etiquetas especiales.</TableCell>
                </TableRow>
              ) : (
                filteredTags.map((tag, index) => (
                  <TableRow key={tag.id} id={`tag-row-${tag.id}`}>
                    <TableCell>{index + 1}</TableCell>
                    <TableCell>
                        <AnimatedBadge 
                           baseText={tag.name}
                           animatedMessages={tag.animatedMessages}
                           bgColor={tag.bgColor}
                           textColor={tag.textColor}
                        />
                    </TableCell>
                    <TableCell className="font-medium">{tag.name}</TableCell>
                    <TableCell>{formatCurrency(tag.price)}</TableCell>
                    <TableCell>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            {tag.disabled ? (
                              <Ban className="h-5 w-5 text-destructive" />
                            ) : (
                              <CheckCircle className="h-5 w-5 text-green-500" />
                            )}
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{tag.disabled ? 'Inactiva' : 'Activa'}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </TableCell>
                    <TableCell>
                      <AlertDialog>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button id={`tag-actions-button-${tag.id}`} aria-haspopup="true" size="icon" variant="ghost">
                              <MoreHorizontal />
                              <span className="sr-only">Menú</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => { setSelectedTag(tag); setIsFormDialogOpen(true); }}>
                              <Pencil className="mr-2 h-4 w-4" /> Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleToggleActive(tag)}>
                              {tag.disabled ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                              {tag.disabled ? 'Activar' : 'Desactivar'}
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
                              Esta acción no se puede deshacer. Esto eliminará permanentemente la etiqueta <span className="font-bold">{tag.name}</span>.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteTag(tag.id)}>Continuar</AlertDialogAction>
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
