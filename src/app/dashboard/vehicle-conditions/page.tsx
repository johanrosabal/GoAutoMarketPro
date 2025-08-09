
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
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { MoreHorizontal, PlusCircle, Pencil, Trash2, Ban, CheckCircle } from "lucide-react";
import type { VehicleCondition } from "@/lib/types";

// Schema for the form
const vehicleConditionFormSchema = z.object({
  name: z.string().min(1, "El nombre es requerido."),
  value: z.string().min(1, "El valor es requerido.").regex(/^[A-Z_]+$/, "El valor solo puede contener mayúsculas y guiones bajos."),
});

type VehicleConditionFormValues = z.infer<typeof vehicleConditionFormSchema>;

interface VehicleConditionFormProps {
    form: UseFormReturn<VehicleConditionFormValues>;
    onSubmit: (data: VehicleConditionFormValues) => void;
    onCancel: () => void;
    submitButtonText: string;
}

const VehicleConditionForm = memo(({ form, onSubmit, onCancel, submitButtonText }: VehicleConditionFormProps) => {
    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Nombre Visible</FormLabel>
                            <FormControl><Input {...field} placeholder="Ej: Semi-Nuevo" /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                 <FormField
                    control={form.control}
                    name="value"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Valor Interno</FormLabel>
                            <FormControl><Input {...field} placeholder="Ej: LIKE_NEW" /></FormControl>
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
VehicleConditionForm.displayName = "VehicleConditionForm";

export default function VehicleConditionsPage() {
  const [vehicleConditions, setVehicleConditions] = useState<VehicleCondition[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
  const [selectedCondition, setSelectedCondition] = useState<VehicleCondition | null>(null);
  const { toast } = useToast();

  const form = useForm<VehicleConditionFormValues>({
    resolver: zodResolver(vehicleConditionFormSchema),
  });

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "vehicleConditions"), (snapshot) => {
        const conditionsList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as VehicleCondition));
        setVehicleConditions(conditionsList);
        setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleOpenForm = (condition: VehicleCondition | null) => {
    setSelectedCondition(condition);
    form.reset(condition ? { name: condition.name, value: condition.value } : { name: "", value: "" });
    setIsFormDialogOpen(true);
  };

  const handleSubmit = async (data: VehicleConditionFormValues) => {
    try {
        if (selectedCondition) {
            await updateDoc(doc(db, "vehicleConditions", selectedCondition.id), data);
            toast({ title: "Condición actualizada" });
        } else {
            await addDoc(collection(db, "vehicleConditions"), { ...data, disabled: false });
            toast({ title: "Condición añadida" });
        }
        setIsFormDialogOpen(false);
    } catch (error) {
        toast({ variant: "destructive", title: "Error", description: "No se pudo guardar la condición." });
    }
  };

  const handleToggleActive = async (condition: VehicleCondition) => {
    try {
        await updateDoc(doc(db, "vehicleConditions", condition.id), { disabled: !condition.disabled });
        toast({ title: "Éxito", description: `La condición ha sido ${!condition.disabled ? 'desactivada' : 'activada'}.` });
    } catch (error) {
        toast({ variant: "destructive", title: "Error", description: "No se pudo actualizar el estado." });
    }
  };

  const handleDelete = async (conditionId: string) => {
    try {
        await deleteDoc(doc(db, "vehicleConditions", conditionId));
        toast({ title: "Condición eliminada" });
    } catch (error) {
        toast({ variant: "destructive", title: "Error", description: "No se pudo eliminar la condición." });
    }
  };

  return (
    <div className="space-y-8">
        <div className="flex items-center justify-between">
            <div>
                <h1 className="text-3xl font-bold font-headline">Condiciones de Vehículos</h1>
                <p className="text-muted-foreground">Gestiona las condiciones de vehículos disponibles (Nuevo, Usado, etc.).</p>
            </div>
            <Button onClick={() => handleOpenForm(null)}><PlusCircle className="mr-2 h-4 w-4" />Añadir Condición</Button>
        </div>

        <Card>
            <CardHeader>
                <CardTitle>Lista de Condiciones</CardTitle>
                <CardDescription>Una lista de todas las condiciones de vehículos definidas.</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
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
                                    <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                                    <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
                                    <TableCell className="text-right"><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                                </TableRow>
                            ))
                        ) : vehicleConditions.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={4} className="h-24 text-center">No se encontraron condiciones.</TableCell>
                            </TableRow>
                        ) : (
                            vehicleConditions.map(condition => (
                                <TableRow key={condition.id}>
                                    <TableCell className="font-medium">{condition.name}</TableCell>
                                    <TableCell><code className="bg-muted px-2 py-1 rounded-sm">{condition.value}</code></TableCell>
                                    <TableCell>
                                        <TooltipProvider>
                                            <Tooltip>
                                            <TooltipTrigger>
                                                {condition.disabled ? <Ban className="h-5 w-5 text-destructive" /> : <CheckCircle className="h-5 w-5 text-green-500" />}
                                            </TooltipTrigger>
                                            <TooltipContent><p>{condition.disabled ? 'Inactiva' : 'Activa'}</p></TooltipContent>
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
                                                <DropdownMenuItem onClick={() => handleOpenForm(condition)}><Pencil className="mr-2 h-4 w-4" />Editar</DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => handleToggleActive(condition)}>
                                                    {condition.disabled ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                                                    {condition.disabled ? 'Activar' : 'Desactivar'}
                                                </DropdownMenuItem>
                                                <AlertDialogTrigger asChild>
                                                    <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}><Trash2 className="mr-2 h-4 w-4" />Eliminar</DropdownMenuItem>
                                                </AlertDialogTrigger>
                                            </DropdownMenuContent>
                                            </DropdownMenu>
                                             <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                                                    <AlertDialogDescription>Esta acción eliminará la condición <span className="font-bold">{condition.name}</span>. No se puede deshacer.</AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleDelete(condition.id)}>Continuar</AlertDialogAction>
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
                    <DialogTitle>{selectedCondition ? `Editando "${selectedCondition.name}"` : "Añadir Nueva Condición"}</DialogTitle>
                </DialogHeader>
                <VehicleConditionForm 
                    form={form}
                    onSubmit={handleSubmit}
                    onCancel={() => setIsFormDialogOpen(false)}
                    submitButtonText={selectedCondition ? "Guardar Cambios" : "Añadir Condición"}
                />
            </DialogContent>
        </Dialog>
    </div>
  );
}
