
"use client";

import { useEffect, useState, useMemo, memo } from "react";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { useToast } from "@/hooks/use-toast";
import { MoreHorizontal, PlusCircle, Pencil, Trash2, Ban, CheckCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Combobox } from "@/components/ui/combobox";

// Types and Schemas
interface LocationLevel {
    id: string;
    level: number;
    name: string;
    description?: string;
    disabled?: boolean;
}

const locationLevelFormSchema = z.object({
  level: z.coerce.number().int().min(1, "El nivel es requerido.").max(6, "El nivel no puede ser mayor que 6."),
  name: z.string().min(1, "El nombre del nivel es requerido."),
  description: z.string().optional(),
});
type LocationLevelFormValues = z.infer<typeof locationLevelFormSchema>;


interface LocationLevelFormProps {
    form: UseFormReturn<LocationLevelFormValues>;
    onSubmit: (data: LocationLevelFormValues) => void;
    onCancel: () => void;
    submitButtonText: string;
}

const LocationLevelForm = memo(({ form, onSubmit, onCancel, submitButtonText }: LocationLevelFormProps) => {
    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                    control={form.control}
                    name="level"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Nivel</FormLabel>
                        <Select onValueChange={(value) => field.onChange(parseInt(value, 10))} defaultValue={String(field.value)}>
                            <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder="Selecciona un nivel" />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                {[1,2,3,4,5,6].map(levelNum => (
                                    <SelectItem key={levelNum} value={String(levelNum)}>{levelNum}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem>
                    <FormLabel>Nombre del Nivel</FormLabel>
                    <FormControl><Input {...field} placeholder="Ej: Provincia" /></FormControl>
                    <FormMessage />
                    </FormItem>
                )} />
              </div>
              <FormField control={form.control} name="description" render={({ field }) => (
                <FormItem>
                  <FormLabel>Descripción (Opcional)</FormLabel>
                  <FormControl><Textarea {...field} placeholder="Describe este nivel geográfico." /></FormControl>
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
LocationLevelForm.displayName = 'LocationLevelForm';


export default function LocationLevelsPage() {
  const [locationLevels, setLocationLevels] = useState<LocationLevel[]>([]);
  const [loadingLevels, setLoadingLevels] = useState(true);
  const [isLevelFormOpen, setIsLevelFormOpen] = useState(false);
  const [editingLevel, setEditingLevel] = useState<LocationLevel | null>(null);
  const [levelNameFilter, setLevelNameFilter] = useState("");
  const { toast } = useToast();

  const levelForm = useForm<LocationLevelFormValues>({
    resolver: zodResolver(locationLevelFormSchema),
    defaultValues: { level: 1, name: "", description: "" }
  });
  
  useEffect(() => {
    const unsubLevels = onSnapshot(collection(db, "locationLevels"), (snapshot) => {
        const levels = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as LocationLevel)).sort((a,b) => a.level - b.level);
        setLocationLevels(levels);
        setLoadingLevels(false);
    });

    return () => unsubLevels();
  }, []);

  const filteredLocationLevels = useMemo(() => {
    return locationLevels.filter(level => 
      !levelNameFilter || level.name.toLowerCase() === levelNameFilter.toLowerCase()
    );
  }, [locationLevels, levelNameFilter]);
  
  const openLevelForm = (level: LocationLevel | null) => {
    setEditingLevel(level);
    levelForm.reset({
      level: level?.level || 1,
      name: level?.name || "",
      description: level?.description || "",
    });
    setIsLevelFormOpen(true);
  };
  
  const handleLevelSubmit = async (data: LocationLevelFormValues) => {
      try {
          if(editingLevel) {
              await updateDoc(doc(db, "locationLevels", editingLevel.id), data);
              toast({ title: "Nivel actualizado" });
          } else {
              await addDoc(collection(db, "locationLevels"), data);
              toast({ title: "Nivel creado" });
          }
          setIsLevelFormOpen(false);
      } catch (error) {
           console.error("Error guardando nivel:", error);
           toast({ variant: "destructive", title: "Error", description: "No se pudo guardar el nivel." });
      }
  }

  const handleDeleteLevel = async (levelId: string) => {
    try {
        await deleteDoc(doc(db, "locationLevels", levelId));
        toast({ title: "Nivel Eliminado" });
    } catch (error) {
        toast({ variant: "destructive", title: "Error", description: "No se pudo eliminar el nivel." });
    }
  };

  const handleToggleLevelActive = async (level: LocationLevel) => {
    await updateDoc(doc(db, "locationLevels", level.id), { disabled: !level.disabled });
    toast({ title: `Nivel ${!level.disabled ? "desactivado" : "activado"}` });
  };

  return (
    <div className="space-y-8">
      <div>
          <h1 className="text-3xl font-bold font-headline">Niveles de Ubicación</h1>
          <p className="text-muted-foreground">Gestiona los niveles geográficos (ej. País, Provincia, Cantón) que se usarán en todo el sistema.</p>
      </div>

       <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Gestión de Niveles</CardTitle>
              <CardDescription>Crea y administra los nombres de los niveles.</CardDescription>
            </div>
            <div className="flex items-center gap-2">
               <Combobox
                options={[...new Set(locationLevels.map(l => l.name))].map(name => ({ value: name, label: name }))}
                value={levelNameFilter}
                onChange={setLevelNameFilter}
                placeholder="Filtrar por Nombre..."
                searchPlaceholder="Buscar nombre..."
                emptyMessage="No se encontró el nivel."
              />
              <Dialog open={isLevelFormOpen} onOpenChange={setIsLevelFormOpen}>
                <DialogTrigger asChild>
                    <Button onClick={() => openLevelForm(null)}><PlusCircle className="mr-2"/>Añadir Nivel</Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{editingLevel ? `Editando ${editingLevel.name}` : 'Añadir Nuevo Nivel'}</DialogTitle>
                        <DialogDescription>Define un nuevo nivel geográfico para usar en tus ubicaciones.</DialogDescription>
                    </DialogHeader>
                    <LocationLevelForm
                        form={levelForm}
                        onSubmit={handleLevelSubmit}
                        onCancel={() => setIsLevelFormOpen(false)}
                        submitButtonText={editingLevel ? "Guardar Cambios" : "Añadir Nivel"}
                    />
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-[50px]">#</TableHead>
                        <TableHead>Nivel</TableHead>
                        <TableHead>Nombre</TableHead>
                        <TableHead>Descripción</TableHead>
                        <TableHead>Estado</TableHead>
                        <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {loadingLevels ? <TableRow><TableCell colSpan={6}><Skeleton className="h-10 w-full"/></TableCell></TableRow> 
                    : filteredLocationLevels.length === 0 ? <TableRow><TableCell colSpan={6} className="text-center h-24">No hay niveles que coincidan con el filtro.</TableCell></TableRow>
                    : filteredLocationLevels.map((level, index) => (
                        <TableRow key={level.id}>
                            <TableCell>{index + 1}</TableCell>
                            <TableCell>{level.level}</TableCell>
                            <TableCell>{level.name}</TableCell>
                            <TableCell>{level.description || 'N/A'}</TableCell>
                            <TableCell><Badge variant={level.disabled ? "outline" : "default"}>{level.disabled ? "Inactivo" : "Activo"}</Badge></TableCell>
                            <TableCell className="text-right">
                                <AlertDialog>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal/></Button></DropdownMenuTrigger>
                                        <DropdownMenuContent>
                                            <DropdownMenuItem onClick={() => openLevelForm(level)}><Pencil className="mr-2"/>Editar</DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => handleToggleLevelActive(level)}>{level.disabled ? <CheckCircle className="mr-2"/> : <Ban className="mr-2"/>}{level.disabled ? 'Activar' : 'Desactivar'}</DropdownMenuItem>
                                            <AlertDialogTrigger asChild><DropdownMenuItem className="text-destructive"><Trash2 className="mr-2"/>Eliminar</DropdownMenuItem></AlertDialogTrigger>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                     <AlertDialogContent>
                                        <AlertDialogHeader><AlertDialogTitle>¿Estás seguro?</AlertDialogTitle><AlertDialogDescription>Esta acción no se puede deshacer.</AlertDialogDescription></AlertDialogHeader>
                                        <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => handleDeleteLevel(level.id)}>Continuar</AlertDialogAction></AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </CardContent>
      </Card>
    </div>
  );
}
