
"use client";

import { useEffect, useState, useMemo, memo } from "react";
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
import { useToast } from "@/hooks/use-toast";
import { MoreHorizontal, PlusCircle, Pencil, Trash2, Ban, CheckCircle, MapPin } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";

// Types and Schemas
interface Location {
  id: string;
  name: string;
  levelName: string; // e.g., "País", "Provincia", "Cantón"
  parentId?: string | null;
  disabled?: boolean;
}

const locationFormSchema = z.object({
  name: z.string().min(1, "El nombre de la ubicación es requerido."),
  levelName: z.string().min(1, "El nombre del nivel es requerido."),
});

type LocationFormValues = z.infer<typeof locationFormSchema>;

const LocationItem = memo(({ location, onEdit, onDelete, onAddSub, onToggle, level = 0 }: { location: Location; onEdit: (loc: Location) => void; onDelete: (loc: Location) => void; onAddSub: (loc: Location) => void; onToggle: (loc: Location) => void; level?: number }) => {
    return (
        <div className="flex items-center justify-between" style={{ paddingLeft: `${level * 1.5}rem`}}>
            <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground"/>
                <span>{location.name} <Badge variant="outline">{location.levelName}</Badge></span>
            </div>
            <div className="flex items-center gap-2">
                <Badge variant={location.disabled ? "destructive" : "default"}>{location.disabled ? 'Inactiva' : 'Activa'}</Badge>
                <AlertDialog>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button size="icon" variant="ghost"><MoreHorizontal /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                            <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => onAddSub(location)}><PlusCircle className="mr-2 h-4 w-4" /> Añadir Sub-Ubicación</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => onEdit(location)}><Pencil className="mr-2 h-4 w-4" /> Editar</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => onToggle(location)}>
                                {location.disabled ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                                {location.disabled ? 'Activar' : 'Desactivar'}
                            </DropdownMenuItem>
                            <AlertDialogTrigger asChild>
                                <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}><Trash2 className="mr-2 h-4 w-4" /> Eliminar</DropdownMenuItem>
                            </AlertDialogTrigger>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                            <AlertDialogDescription>Esta acción eliminará la ubicación <span className="font-bold">{location.name}</span> y todas sus sub-ubicaciones. No se puede deshacer.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => onDelete(location)}>Continuar</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </div>
    );
});
LocationItem.displayName = 'LocationItem';

const LocationBranch = memo(({ locations, parentId, allLocations, onEdit, onDelete, onAddSub, onToggle, level = 0 }: { locations: Location[]; parentId: string | null; allLocations: Location[]; onEdit: (loc: Location) => void; onDelete: (loc: Location) => void; onAddSub: (loc: Location) => void; onToggle: (loc: Location) => void; level?: number }) => {
    return (
        <div className="space-y-2">
            {locations.map(location => (
                <div key={location.id} className="py-2 border-b">
                    <LocationItem location={location} onEdit={onEdit} onDelete={onDelete} onAddSub={onAddSub} onToggle={onToggle} level={level}/>
                    <div className="pt-2">
                        <LocationBranch 
                            locations={allLocations.filter(l => l.parentId === location.id)}
                            parentId={location.id}
                            allLocations={allLocations}
                            onEdit={onEdit} onDelete={onDelete} onAddSub={onAddSub} onToggle={onToggle}
                            level={level + 1}
                        />
                    </div>
                </div>
            ))}
        </div>
    );
});
LocationBranch.displayName = 'LocationBranch';


export default function LocationsPage() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);
  const [parentLocation, setParentLocation] = useState<Location | null>(null);
  const { toast } = useToast();

  const form = useForm<LocationFormValues>({ resolver: zodResolver(locationFormSchema) });

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "locations"), (snapshot) => {
      const locs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Location));
      setLocations(locs);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const rootLocations = useMemo(() => locations.filter(l => !l.parentId), [locations]);

  const openForm = (location: Location | null, parent: Location | null) => {
    setEditingLocation(location);
    setParentLocation(parent);
    form.reset(location ? { name: location.name, levelName: location.levelName } : { name: "", levelName: "" });
    setIsFormOpen(true);
  };
  
  const handleFormSubmit = async (data: LocationFormValues) => {
    try {
      if (editingLocation) {
        await updateDoc(doc(db, "locations", editingLocation.id), data);
        toast({ title: "Ubicación Actualizada" });
      } else {
        await addDoc(collection(db, "locations"), { ...data, parentId: parentLocation?.id || null, disabled: false });
        toast({ title: "Ubicación Creada" });
      }
      setIsFormOpen(false);
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "No se pudo guardar la ubicación." });
    }
  };

  const deleteLocationAndChildren = async (locationId: string) => {
      const childrenQuery = query(collection(db, "locations"), where("parentId", "==", locationId));
      const childrenSnapshot = await getDocs(childrenQuery);
      
      const batch = writeBatch(db);
      
      for (const childDoc of childrenSnapshot.docs) {
          await deleteLocationAndChildren(childDoc.id); // Recursively delete grandchildren
      }
      
      batch.delete(doc(db, "locations", locationId));
      await batch.commit(); // This might need to be outside the recursion
  };


  const handleDelete = async (location: Location) => {
      try {
          const q = query(collection(db, "locations"), where("parentId", "==", location.id));
          const subLocations = await getDocs(q);
          if(!subLocations.empty) {
              const batch = writeBatch(db);
              subLocations.forEach(doc => batch.delete(doc.ref));
              await batch.commit();
          }
          await deleteDoc(doc(db, "locations", location.id));
          toast({ title: "Ubicación eliminada" });
      } catch (error) {
          toast({ variant: "destructive", title: "Error", description: `No se pudo eliminar la ubicación.` });
      }
  };

  const handleToggle = async (location: Location) => {
    await updateDoc(doc(db, "locations", location.id), { disabled: !location.disabled });
    toast({ title: `Ubicación ${!location.disabled ? "activada" : "desactivada"}` });
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Ubicaciones</h1>
          <p className="text-muted-foreground">Gestiona países y sus divisiones geográficas anidadas.</p>
        </div>
        <Button onClick={() => openForm(null, null)}><PlusCircle /> Añadir Ubicación Raíz (País)</Button>
      </div>

      <Card>
        <CardHeader>
            <CardTitle>Jerarquía de Ubicaciones</CardTitle>
            <CardDescription>Expande un país para ver y gestionar sus sub-ubicaciones.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-24 w-full" />
          ) : rootLocations.length === 0 ? (
            <div className="text-center text-muted-foreground py-10">
              <p>No hay ubicaciones raíz definidas.</p>
              <p>Añade una para empezar a construir la jerarquía.</p>
            </div>
          ) : (
            <LocationBranch 
                locations={rootLocations}
                parentId={null}
                allLocations={locations}
                onEdit={(loc) => openForm(loc, null)}
                onDelete={handleDelete}
                onAddSub={(loc) => openForm(null, loc)}
                onToggle={handleToggle}
            />
          )}
        </CardContent>
      </Card>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingLocation ? 'Editar' : 'Añadir'} Ubicación</DialogTitle>
            <DialogDescription>
                {parentLocation ? `Añadiendo sub-ubicación a ${parentLocation.name}.` : editingLocation ? `Editando ${editingLocation.name}` : 'Añadiendo una nueva ubicación raíz (País).'}
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4">
              <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem><FormLabel>Nombre de la Ubicación</FormLabel><FormControl><Input {...field} placeholder="Ej: Costa Rica, San José, etc." /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="levelName" render={({ field }) => (
                <FormItem><FormLabel>Nombre del Nivel</FormLabel><FormControl><Input {...field} placeholder="Ej: País, Provincia, Cantón" /></FormControl><FormMessage /></FormItem>
              )} />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>Cancelar</Button>
                <Button type="submit">Guardar</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
    