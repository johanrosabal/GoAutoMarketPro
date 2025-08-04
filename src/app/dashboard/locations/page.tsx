
"use client";

import { useEffect, useState, useMemo, memo } from "react";
import { useForm, type UseFormReturn } from "react-hook-form";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
  parentId?: string | null;
  countryId?: string | null;
  childLevelName?: string;
  disabled?: boolean;
}

const locationFormSchema = z.object({
  name: z.string().min(1, "El nombre de la ubicación es requerido."),
  childLevelName: z.string().optional(),
});
type LocationFormValues = z.infer<typeof locationFormSchema>;

const rootLocationFormSchema = z.object({
  countryId: z.string().min(1, "Debes seleccionar un país."),
  childLevelName: z.string().optional(),
});
type RootLocationFormValues = z.infer<typeof rootLocationFormSchema>;


interface LocationItemProps {
    location: Location;
    hasChildren: boolean;
    isExpanded: boolean;
    onToggleExpand: (id: string) => void;
    onEdit: (loc: Location) => void;
    onDelete: (loc: Location) => void;
    onAddSub: (parentLoc: Location) => void;
    onToggleActive: (loc: Location) => void;
    level?: number;
}

const LocationItem = memo(({ location, hasChildren, isExpanded, onToggleExpand, onEdit, onDelete, onAddSub, onToggleActive, level = 0 }: LocationItemProps) => {
    return (
        <div className="flex items-center justify-between py-2 border-b group" style={{ paddingLeft: `${level * 1.5}rem`}}>
            <div className="flex items-center gap-2 flex-grow">
                 <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => onToggleExpand(location.id)} disabled={!hasChildren}>
                    {hasChildren && <ChevronRight className={cn("h-4 w-4 transition-transform", isExpanded && "rotate-90")} />}
                 </Button>
                <MapPin className="h-4 w-4 text-muted-foreground flex-shrink-0"/>
                <span className="font-medium">{location.name}</span>
                <Badge variant="outline">{location.levelName}</Badge>
            </div>
            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <Badge variant={location.disabled ? "secondary" : "default"} className={location.disabled ? 'text-muted-foreground' : ''}>
                    {location.disabled ? 'Inactiva' : 'Activa'}
                </Badge>
                 <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onAddSub(location)}>
                    <Plus className="h-4 w-4" />
                    <span className="sr-only">Añadir sub-ubicación a {location.name}</span>
                 </Button>
                <AlertDialog>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button size="icon" variant="ghost"><MoreHorizontal /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Acciones</DropdownMenuLabel>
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
    onAddSub: (parentLoc: Location) => void;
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
    const unsubCountries = onSnapshot(collection(db, "countries"), (snapshot) => {
      const countryList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Country));
      setCountries(countryList);
    });

    const unsubLocations = onSnapshot(collection(db, "locations"), (snapshot) => {
      const locs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Location));
      setLocations(locs);
      setLoading(false);
    });
    return () => {
      unsubCountries();
      unsubLocations();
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
    const rootLocations = locations.filter(l => !l.parentId).sort((a,b) => a.name.localeCompare(b.name));
    return { rootLocations, childMap };
  }, [locations]);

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
        if (!parentLocation) throw new Error("No parent location set");
        const newLocationData: Omit<Location, 'id'| 'levelName' | 'countryId'> = {
            name: data.name,
            childLevelName: data.childLevelName || "",
            parentId: parentLocation.id,
            disabled: false,
        };
        const levelName = parentLocation.childLevelName || 'Sub-nivel';
        await addDoc(collection(db, "locations"), {
            ...newLocationData,
            levelName,
            countryId: parentLocation.countryId || parentLocation.id,
        });
        toast({ title: "Sub-ubicación Creada" });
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

  const availableCountries = useMemo(() => {
    const usedCountryIds = new Set(rootLocations.map(l => l.countryId));
    return countries.filter(c => !usedCountryIds.has(c.id));
  }, [countries, rootLocations]);


  const handleRootFormSubmit = async (data: RootLocationFormValues) => {
    const selectedCountry = countries.find(c => c.id === data.countryId);
    if (!selectedCountry) {
        toast({ variant: "destructive", title: "Error", description: "País seleccionado no encontrado." });
        return;
    }

    try {
      const newLocationData: Omit<Location, 'id'> = {
          name: selectedCountry.commonName,
          levelName: 'País',
          parentId: null,
          countryId: selectedCountry.id,
          childLevelName: data.childLevelName || "",
          disabled: false,
      };
      await addDoc(collection(db, "locations"), newLocationData);
      toast({ title: "Ubicación Raíz Creada" });
      setIsRootFormOpen(false);
      rootForm.reset();
    } catch (error) {
      console.error("Error creando ubicación raíz:", error);
      toast({ variant: "destructive", title: "Error", description: "No se pudo crear la ubicación raíz." });
    }
  };


  const deleteLocationAndChildren = async (locationId: string) => {
      const locationsToDelete: string[] = [locationId];
      const q = [locationId];

      while (q.length > 0) {
        const currentId = q.shift();
        const children = childMap.get(currentId!) || [];
        for (const child of children) {
          locationsToDelete.push(child.id);
          q.push(child.id);
        }
      }
      
      const batch = writeBatch(db);
      locationsToDelete.forEach(id => {
        batch.delete(doc(db, "locations", id));
      });
      await batch.commit();
  };


  const handleDelete = async (location: Location) => {
      try {
          await deleteLocationAndChildren(location.id);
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
          <p className="text-muted-foreground">Gestiona la jerarquía de ubicaciones para las direcciones.</p>
        </div>
        <Button onClick={() => setIsRootFormOpen(true)}><PlusCircle /> Añadir Ubicación Raíz (País)</Button>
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
                onEdit={(loc) => openForm(loc, null)} // Parent is null for root locations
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
            <DialogDescription>
                Selecciona un país para iniciar una nueva jerarquía de ubicaciones.
            </DialogDescription>
          </DialogHeader>
          <Form {...rootForm}>
            <form onSubmit={rootForm.handleSubmit(handleRootFormSubmit)} className="space-y-4">
              <FormField
                control={rootForm.control}
                name="countryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>País</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecciona un país" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {availableCountries.map((country) => (
                          <SelectItem key={country.id} value={country.id}>{country.commonName}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={rootForm.control}
                name="childLevelName"
                render={({ field }) => (
                  <FormItem>
                      <FormLabel>Nombre del Nivel para Sub-ubicaciones</FormLabel>
                      <FormControl><Input {...field} placeholder="Ej: Provincia, Estado" /></FormControl>
                      <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsRootFormOpen(false)}>Cancelar</Button>
                <Button type="submit">Guardar País</Button>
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
                {parentLocation ? `Añadiendo sub-ubicación a ${parentLocation.name}.` : editingLocation ? `Editando ${editingLocation.name}` : ''}
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4">
              <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre de la Ubicación</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder={parentLocation?.childLevelName ? `Ej: Nombre de ${parentLocation.childLevelName}` : "Ej: San José"} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="childLevelName" render={({ field }) => (
                <FormItem>
                    <FormLabel>Nombre del Nivel para Sub-ubicaciones (Ej: Cantón, Condado)</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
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
