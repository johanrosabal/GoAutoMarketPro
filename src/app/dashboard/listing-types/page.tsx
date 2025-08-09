
"use client";

import { useEffect, useState, memo } from "react";
import { useForm, type UseFormReturn } from "react-hook-form";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { MoreHorizontal, PlusCircle, Pencil, Trash2, Ban, CheckCircle } from "lucide-react";
import type { ListingType } from "@/lib/types";

// Schema for the form
const listingTypeFormSchema = z.object({
  name: z.string().min(1, "El nombre es requerido."),
  value: z.string().min(1, "El valor es requerido.").regex(/^[A-Z_]+$/, "El valor solo puede contener mayúsculas y guiones bajos."),
  order: z.coerce.number().int().min(0, "El orden debe ser un número positivo."),
});

type ListingTypeFormValues = z.infer<typeof listingTypeFormSchema>;

interface ListingTypeFormProps {
    form: UseFormReturn<ListingTypeFormValues>;
    onSubmit: (data: ListingTypeFormValues) => void;
    onCancel: () => void;
    submitButtonText: string;
}

const ListingTypeForm = memo(({ form, onSubmit, onCancel, submitButtonText }: ListingTypeFormProps) => {
    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                    <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Nombre Visible</FormLabel>
                                <FormControl><Input {...field} placeholder="Ej: Venta Directa" /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="order"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Orden</FormLabel>
                                <FormControl>
                                    <Input
                                        type="number"
                                        min="0"
                                        {...field}
                                        value={field.value ?? ''}
                                        onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 0)}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>
                 <FormField
                    control={form.control}
                    name="value"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Valor Interno</FormLabel>
                            <FormControl><Input {...field} placeholder="Ej: SALE" /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <DialogFooter>
                    <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
                    <Button type="submit">{submitButtonText}</Button>
                </DialogFooter>
            </form>
        </Form>
    );
});
ListingTypeForm.displayName = "ListingTypeForm";

export default function ListingTypesPage() {
  const [listingTypes, setListingTypes] = useState<ListingType[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<ListingType | null>(null);
  const { toast } = useToast();

  const form = useForm<ListingTypeFormValues>({
    resolver: zodResolver(listingTypeFormSchema),
  });

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "listingTypes"), (snapshot) => {
        const typesList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ListingType))
            .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
        setListingTypes(typesList);
        setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleOpenForm = (type: ListingType | null) => {
    setSelectedType(type);
    const nextOrder = listingTypes.length > 0 ? Math.max(...listingTypes.map(t => t.order || 0)) + 1 : 1;
    form.reset(type ? { name: type.name, value: type.value, order: type.order } : { name: "", value: "", order: nextOrder });
    setIsFormDialogOpen(true);
  };

  const handleSubmit = async (data: ListingTypeFormValues) => {
    try {
        if (selectedType) {
            await updateDoc(doc(db, "listingTypes", selectedType.id), data);
            toast({ title: "Tipo de anuncio actualizado" });
        } else {
            await addDoc(collection(db, "listingTypes"), { ...data, disabled: false });
            toast({ title: "Tipo de anuncio añadido" });
        }
        setIsFormDialogOpen(false);
    } catch (error) {
        toast({ variant: "destructive", title: "Error", description: "No se pudo guardar el tipo de anuncio." });
    }
  };

  const handleToggleActive = async (type: ListingType) => {
    try {
        await updateDoc(doc(db, "listingTypes", type.id), { disabled: !type.disabled });
        toast({ title: "Éxito", description: `El tipo de anuncio ha sido ${!type.disabled ? 'desactivado' : 'activado'}.` });
    } catch (error) {
        toast({ variant: "destructive", title: "Error", description: "No se pudo actualizar el estado." });
    }
  };

  const handleDelete = async (typeId: string) => {
    try {
        await deleteDoc(doc(db, "listingTypes", typeId));
        toast({ title: "Tipo de anuncio eliminado" });
    } catch (error) {
        toast({ variant: "destructive", title: "Error", description: "No se pudo eliminar el tipo de anuncio." });
    }
  };

  return (
    <div className="space-y-8">
        <div className="flex items-center justify-between">
            <div>
                <h1 className="text-3xl font-bold font-headline">Tipos de Anuncio</h1>
                <p className="text-muted-foreground">Gestiona los tipos de listados disponibles para los vehículos.</p>
            </div>
            <Button onClick={() => handleOpenForm(null)}><PlusCircle className="mr-2 h-4 w-4" />Añadir Tipo</Button>
        </div>

        <Card>
            <CardHeader>
                <CardTitle>Lista de Tipos de Anuncio</CardTitle>
                <CardDescription>Una lista de todos los tipos de listados definidos.</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-[80px]">Orden</TableHead>
                            <TableHead>Nombre</TableHead>
                            <TableHead>Valor</TableHead>
                            <TableHead>Estado</TableHead>
                            <TableHead className="text-right">Acciones</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            Array.from({ length: 3 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell><Skeleton className="h-5 w-10" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                                    <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
                                    <TableCell className="text-right"><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                                </TableRow>
                            ))
                        ) : listingTypes.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="h-24 text-center">No se encontraron tipos de anuncio.</TableCell>
                            </TableRow>
                        ) : (
                            listingTypes.map(type => (
                                <TableRow key={type.id}>
                                    <TableCell className="font-medium text-center">{type.order}</TableCell>
                                    <TableCell className="font-medium">{type.name}</TableCell>
                                    <TableCell><code className="bg-muted px-2 py-1 rounded-sm">{type.value}</code></TableCell>
                                    <TableCell>
                                        <TooltipProvider>
                                            <Tooltip>
                                            <TooltipTrigger>
                                                {type.disabled ? <Ban className="h-5 w-5 text-destructive" /> : <CheckCircle className="h-5 w-5 text-green-500" />}
                                            </TooltipTrigger>
                                            <TooltipContent><p>{type.disabled ? 'Inactivo' : 'Activa'}</p></TooltipContent>
                                            </Tooltip>
                                        </TooltipProvider>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <AlertDialog>
                                            <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="icon"><MoreHorizontal /></Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent>
                                                <DropdownMenuItem onClick={() => handleOpenForm(type)}><Pencil className="mr-2 h-4 w-4" />Editar</DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => handleToggleActive(type)}>
                                                    {type.disabled ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                                                    {type.disabled ? 'Activar' : 'Desactivar'}
                                                </DropdownMenuItem>
                                                <AlertDialogTrigger asChild>
                                                    <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}><Trash2 className="mr-2 h-4 w-4" />Eliminar</DropdownMenuItem>
                                                </AlertDialogTrigger>
                                            </DropdownMenuContent>
                                            </DropdownMenu>
                                             <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                                                    <AlertDialogDescription>Esta acción eliminará el tipo de anuncio <span className="font-bold">{type.name}</span>. No se puede deshacer.</AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleDelete(type.id)}>Continuar</AlertDialogAction>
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

        <Dialog open={isFormDialogOpen} onOpenChange={setIsFormDialogOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{selectedType ? `Editando "${selectedType.name}"` : "Añadir Nuevo Tipo de Anuncio"}</DialogTitle>
                </DialogHeader>
                <ListingTypeForm 
                    form={form}
                    onSubmit={handleSubmit}
                    onCancel={() => setIsFormDialogOpen(false)}
                    submitButtonText={selectedType ? "Guardar Cambios" : "Añadir Tipo"}
                />
            </DialogContent>
        </Dialog>
    </div>
  );
}
