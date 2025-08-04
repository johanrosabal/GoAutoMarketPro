
"use client";

import { useEffect, useState, useMemo, memo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, writeBatch, query, where, getDocs } from "firebase/firestore";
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
import { MoreHorizontal, PlusCircle, Pencil, Trash2, Ban, CheckCircle, MapPin, ChevronRight, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";


// Types and Schemas
interface Country {
    id: string;
    commonName: string;
}

interface Location {
  id: string;
  name: string;
  levelName: string; 
  childLevelName?: string;
  parentId?: string | null;
  disabled?: boolean;
}

const rootLocationFormSchema = z.object({
  countryId: z.string().min(1, "Debes seleccionar un país."),
  childLevelName: z.string().min(1, "El nombre para el siguiente nivel es requerido."),
});
type RootLocationFormValues = z.infer<typeof rootLocationFormSchema>;


const locationFormSchema = z.object({
  name: z.string().min(1, "El nombre de la ubicación es requerido."),
  childLevelName: z.string().optional(),
});
type LocationFormValues = z.infer<typeof locationFormSchema>;

interface LocationItemProps {
    location: Location;
    hasChildren: boolean;
    isExpanded: boolean;
    onToggleExpand: (id: string) => void;
    onEdit: (loc: Location) => void;
    onDelete: (loc: Location) => void;
    onAddSub: (loc: Location) => void;
    onToggleActive: (loc: Location) => void;
    level?: number;
}

const LocationItem = memo(({ location, hasChildren, isExpanded, onToggleExpand, onEdit, onDelete, onAddSub, onToggleActive, level = 0 }: LocationItemProps) => {
    return (
        <div className="flex items-center justify-between py-2 border-b group" style={{ paddingLeft: `${level * 1.5}rem`}}>
            <div className="flex items-center gap-2 flex-grow">
                {hasChildren ? (
                     <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => onToggleExpand(location.id)}>
                        <ChevronRight className={cn("h-4 w-4 transition-transform", isExpanded && "rotate-90")} />
                     </Button>
                ) : (
                    <div className="w-6 h-6" /> // Placeholder for alignment
                )}
                <MapPin className="h-4 w-4 text-muted-foreground flex-shrink-0"/>
                <span className="font-medium">{location.name}</span>
                <Badge variant="outline">{location.levelName}</Badge>
                {location.childLevelName && (
                   <Button variant="ghost" size="icon" className="h-5 w-5 opacity-0 group-hover:opacity-100" onClick={() => onAddSub(location)}>
                        <Plus className="h-4 w-4" />
                        <span className="sr-only">Añadir {location.childLevelName}</span>
                    </Button>
                )}
            </div>
            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <Badge variant={location.disabled ? "secondary" : "default"} className={location.disabled ? 'text-muted-foreground' : ''}>
                    {location.disabled ? 'Inactiva' : 'Activa'}
                </Badge>
                <AlertDialog>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button size="icon" variant="ghost"><MoreHorizontal /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                            {location.childLevelName && <DropdownMenuItem onClick={() => onAddSub(location)}><PlusCircle className="mr-2 h-4 w-4" /> Añadir {location.childLevelName}</DropdownMenuItem>}
                            <DropdownMenuItem onClick={() => onEdit(location)}><Pencil className="mr-2 h-4 w-4" /> Editar</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => onToggleActive(location)}>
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


interface LocationBranchProps {
    locations: Location[];
    childMap: Map<string, Location[]>;
    expandedState: Record<string, boolean>;
    onToggleExpand: (id: string) => void;
    onEdit: (loc: Location) => void;
    onDelete: (loc: Location) => void;
    onAddSub: (loc: Location) => void;
    onToggleActive: (loc: Location) => void;
    level?: number;
}

const LocationBranch = memo(({ locations, childMap, expandedState, onToggleExpand, onEdit, onDelete, onAddSub, onToggleActive, level = 0 }: LocationBranchProps) => {
    return (
        <div className="space-y-1">
            {locations.map(location => {
                const children = childMap.get(location.id) || [];
                const isExpanded = expandedState[location.id] || false;
                return (
                  <div key={location.id}>
                    <LocationItem
                      location={location}
                      hasChildren={children.length > 0}
                      isExpanded={isExpanded}
                      onToggleExpand={onToggleExpand}
                      onEdit={onEdit}
                      onDelete={onDelete}
                      onAddSub={onAddSub}
                      onToggleActive={onToggleActive}
                      level={level}
                    />
                    {isExpanded && children.length > 0 && (
                      <LocationBranch
                        locations={children}
                        childMap={childMap}
                        expandedState={expandedState}
                        onToggleExpand={onToggleExpand}
                        onEdit={onEdit}
                        onDelete={onDelete}
                        onAddSub={onAddSub}
                        onToggleActive={onToggleActive}
                        level={level + 1}
                      />
                    )}
                  </div>
                )
            })}
        </div>
    );
});
LocationBranch.displayName = 'LocationBranch';


export default function LocationsPage() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isRootFormOpen, setIsRootFormOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);
  const [parentLocation, setParentLocation] = useState<Location | null>(null);
  const [expandedState, setExpandedState] = useState<Record<string, boolean>>({});
  const { toast } = useToast();

  const form = useForm<LocationFormValues>({ 
    resolver: zodResolver(locationFormSchema),
    defaultValues: {
      name: "",
      childLevelName: "",
    }
  });

  const rootForm = useForm<RootLocationFormValues>({ 
    resolver: zodResolver(rootLocationFormSchema),
    defaultValues: {
        countryId: "",
        childLevelName: "",
    }
  });

  useEffect(() => {
    const unsubLocations = onSnapshot(collection(db, "locations"), (snapshot) => {
      const locs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Location));
      setLocations(locs);
      setLoading(false);
    });
    const unsubCountries = onSnapshot(collection(db, "countries"), (snapshot) => {
      const c = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Country));
      setCountries(c);
    });
    return () => {
        unsubLocations();
        unsubCountries();
    };
  }, []);

  const { rootLocations, childMap } = useMemo(() => {
    const childMap = new Map<string, Location[]>();
    locations.forEach(l => {
      if (l.parentId) {
        const children = childMap.get(l.parentId) || [];
        children.push(l);
        childMap.set(l.parentId, children);
      }
    });
    const rootLocations = locations.filter(l => !l.parentId);
    return { rootLocations, childMap };
  }, [locations]);

  const availableCountries = useMemo(() => {
    const existingRootNames = new Set(rootLocations.map(l => l.name));
    return countries.filter(c => !existingRootNames.has(c.commonName));
  }, [countries, rootLocations]);


  const onToggleExpand = (id: string) => {
    setExpandedState(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const openForm = (locationToEdit: Location | null, parent: Location | null) => {
    setEditingLocation(locationToEdit);
    setParentLocation(parent);
    form.reset({
        name: locationToEdit?.name || "",
        childLevelName: locationToEdit?.childLevelName || "",
    });
    setIsFormOpen(true);
  };
  
  const handleFormSubmit = async (data: LocationFormValues) => {
    try {
      if (editingLocation) {
        await updateDoc(doc(db, "locations", editingLocation.id), {
            name: data.name,
            childLevelName: data.childLevelName || "",
        });
        toast({ title: "Ubicación Actualizada" });
      } else {
        const newLocationData = {
            name: data.name,
            childLevelName: data.childLevelName || "",
            parentId: parentLocation?.id || null,
            levelName: parentLocation?.childLevelName || "País",
            disabled: false,
        };
        await addDoc(collection(db, "locations"), newLocationData);
        toast({ title: "Ubicación Creada" });
        if(parentLocation && !expandedState[parentLocation.id]) {
            setExpandedState(prev => ({ ...prev, [parentLocation.id]: true }));
        }
      }
      setIsFormOpen(false);
    } catch (error) {
      console.error("Error guardando ubicación:", error);
      toast({ variant: "destructive", title: "Error", description: "No se pudo guardar la ubicación." });
    }
  };

  const handleRootFormSubmit = async (data: RootLocationFormValues) => {
    const selectedCountry = countries.find(c => c.id === data.countryId);
    if (!selectedCountry) {
        toast({ variant: "destructive", title: "Error", description: "País seleccionado no válido." });
        return;
    }
    try {
        await addDoc(collection(db, "locations"), {
            name: selectedCountry.commonName,
            levelName: "País",
            parentId: null,
            childLevelName: data.childLevelName,
            disabled: false,
        });
        toast({ title: "Ubicación Raíz Creada", description: `${selectedCountry.commonName} ha sido añadido.` });
        setIsRootFormOpen(false);
        rootForm.reset();
    } catch (error) {
        console.error("Error creando ubicación raíz:", error);
        toast({ variant: "destructive", title: "Error", description: "No se pudo crear la ubicación raíz." });
    }
  };


  const deleteLocationAndChildren = async (locationId: string, batch: any) => {
      const children = childMap.get(locationId) || [];
      for (const child of children) {
          await deleteLocationAndChildren(child.id, batch);
      }
      batch.delete(doc(db, "locations", locationId));
  };


  const handleDelete = async (location: Location) => {
      try {
          const batch = writeBatch(db);
          await deleteLocationAndChildren(location.id, batch);
          await batch.commit();
          toast({ title: "Ubicación eliminada", description: `Se ha eliminado ${location.name} y todas sus sub-ubicaciones.`});
      } catch (error) {
          console.error("Error al eliminar la ubicación y sus hijos:", error);
          toast({ variant: "destructive", title: "Error", description: `No se pudo eliminar la ubicación.` });
      }
  };

  const handleToggleActive = async (location: Location) => {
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
        <Button onClick={() => setIsRootFormOpen(true)}><PlusCircle /> Añadir Ubicación Raíz</Button>
      </div>

      <Card>
        <CardHeader>
            <CardTitle>Jerarquía de Ubicaciones</CardTitle>
            <CardDescription>Visualiza y gestiona la estructura de ubicaciones anidadas.</CardDescription>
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
                childMap={childMap}
                expandedState={expandedState}
                onToggleExpand={onToggleExpand}
                onEdit={(loc) => openForm(loc, null)}
                onDelete={handleDelete}
                onAddSub={(loc) => openForm(null, loc)}
                onToggleActive={handleToggleActive}
            />
          )}
        </CardContent>
      </Card>

      <Dialog open={isRootFormOpen} onOpenChange={setIsRootFormOpen}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Añadir Nueva Ubicación Raíz</DialogTitle>
                <DialogDescription>Selecciona un país de tu lista para iniciar una nueva jerarquía de ubicaciones.</DialogDescription>
            </DialogHeader>
            <Form {...rootForm}>
                <form onSubmit={rootForm.handleSubmit(handleRootFormSubmit)} className="space-y-4">
                    <FormField control={rootForm.control} name="countryId" render={({ field }) => (
                        <FormItem>
                            <FormLabel>País</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl><SelectTrigger><SelectValue placeholder="Selecciona un país" /></SelectTrigger></FormControl>
                                <SelectContent>
                                    {availableCountries.map(country => (
                                        <SelectItem key={country.id} value={country.id}>{country.commonName}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )} />
                     <FormField control={rootForm.control} name="childLevelName" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Nombre del Primer Nivel Secundario</FormLabel>
                            <FormControl><Input {...field} placeholder="Ej: Provincia, Estado" /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )} />
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setIsRootFormOpen(false)}>Cancelar</Button>
                        <Button type="submit">Crear Ubicación Raíz</Button>
                    </DialogFooter>
                </form>
            </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingLocation ? 'Editar' : 'Añadir'} Ubicación</DialogTitle>
            <DialogDescription>
                {parentLocation ? `Añadiendo ${parentLocation.childLevelName || 'sub-ubicación'} a ${parentLocation.name}.` : editingLocation ? `Editando ${editingLocation.name}` : 'Añadiendo una nueva ubicación raíz.'}
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4">
              <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem><FormLabel>Nombre de la Ubicación</FormLabel><FormControl><Input {...field} placeholder={parentLocation?.childLevelName ? `Ej: ${parentLocation.childLevelName} Central` : "Ej: Costa Rica"} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="childLevelName" render={({ field }) => (
                <FormItem>
                    <FormLabel>Nombre del Nivel de Sub-Ubicación (Opcional)</FormLabel>
                    <FormControl><Input {...field} placeholder="Ej: Cantón, Ciudad" /></FormControl>
                    <FormMessage />
                </FormItem>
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

    