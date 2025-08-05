
"use client";

import { useEffect, useState, useMemo, memo, Fragment } from "react";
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
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Combobox } from "@/components/ui/combobox";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";


// Types and Schemas
interface Country {
  id: string;
  commonName: string;
  disabled?: boolean;
}

interface LocationLevel {
    id: string;
    level: number;
    name: string;
    description?: string;
    disabled?: boolean;
}

interface Location {
  id: string;
  name: string;
  level: number;
  levelName: string;
  parentId?: string | null;
  countryId: string;
  disabled?: boolean;
}

const locationLevelFormSchema = z.object({
  level: z.coerce.number().int().min(1, "El nivel es requerido.").max(6, "El nivel no puede ser mayor que 6."),
  name: z.string().min(1, "El nombre del nivel es requerido."),
  description: z.string().optional(),
});
type LocationLevelFormValues = z.infer<typeof locationLevelFormSchema>;

const locationFormSchema = z.object({
  name: z.string().min(1, "El nombre de la ubicación es requerido."),
  levelName: z.string().min(1, "El nombre del nivel es requerido."),
  countryId: z.string().min(1, "El país es requerido para ubicaciones raíz."),
});
type LocationFormValues = z.infer<typeof locationFormSchema>;


interface LocationRowProps {
    location: Location;
    hasChildren: boolean;
    isExpanded: boolean;
    onToggleExpand: (id: string) => void;
    onEdit: (loc: Location) => void;
    onDelete: (loc: Location) => void;
    onAddSub: (parentLoc: Location) => void;
    onToggleActive: (loc: Location) => void;
    level?: number;
    index: number;
}

const LocationRow = memo(({ location, hasChildren, isExpanded, onToggleExpand, onEdit, onDelete, onAddSub, onToggleActive, level = 0, index }: LocationRowProps) => {
    return (
        <TableRow>
            <TableCell>{index}</TableCell>
            <TableCell style={{ paddingLeft: `${level * 1.5 + 1}rem`}}>
                 <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => onToggleExpand(location.id)} disabled={!hasChildren}>
                        {hasChildren ? <ChevronRight className={cn("h-4 w-4 transition-transform", isExpanded && "rotate-90")} /> : <span className="w-6"/>}
                    </Button>
                    <MapPin className="h-4 w-4 text-muted-foreground flex-shrink-0"/>
                    <span className="font-medium">{location.name}</span>
                 </div>
            </TableCell>
            <TableCell><Badge variant="outline">{location.levelName}</Badge></TableCell>
            <TableCell><Badge variant={location.disabled ? "secondary" : "default"} className={location.disabled ? 'text-muted-foreground' : ''}>
                    {location.disabled ? 'Inactiva' : 'Activa'}
            </Badge></TableCell>
            <TableCell className="text-right">
                <Button variant="ghost" size="sm" onClick={() => onAddSub(location)} disabled={location.level >= 6}>
                    <Plus className="h-4 w-4 mr-1" />
                    Añadir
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
            </TableCell>
        </TableRow>
    );
});
LocationRow.displayName = 'LocationRow';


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
    baseIndex: number;
}

const LocationBranch = memo(({ locations, childMap, expandedState, onToggleExpand, onEdit, onDelete, onAddSub, onToggleActive, level = 0, baseIndex }: LocationBranchProps) => {
    return (
       <Fragment>
            {locations.map((location, index) => {
                const children = childMap.get(location.id) || [];
                const isExpanded = expandedState[location.id] || false;
                return (
                  <Fragment key={location.id}>
                    <LocationRow
                      location={location}
                      hasChildren={children.length > 0}
                      isExpanded={isExpanded}
                      onToggleExpand={onToggleExpand}
                      onEdit={onEdit}
                      onDelete={onDelete}
                      onAddSub={onAddSub}
                      onToggleActive={onToggleActive}
                      level={level}
                      index={baseIndex + index + 1}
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
                        baseIndex={baseIndex + index} // This will not be perfect but gives a sense of order
                      />
                    )}
                  </Fragment>
                )
            })}
        </Fragment>
    );
});
LocationBranch.displayName = 'LocationBranch';

interface LocationFormProps {
    form: UseFormReturn<LocationFormValues>;
    onSubmit: (data: LocationFormValues) => void;
    onCancel: () => void;
    submitButtonText: string;
    parentLocation: Location | null;
    editingLocation: Location | null;
    locationLevels: LocationLevel[];
    countries: Country[];
}

const LocationForm = memo(({ form, onSubmit, onCancel, submitButtonText, parentLocation, editingLocation, locationLevels, countries }: LocationFormProps) => {
    
    const targetLevel = useMemo(() => {
        if (editingLocation) return editingLocation.level;
        if (parentLocation) return parentLocation.level + 1;
        return 1;
    }, [editingLocation, parentLocation]);

    const filteredLevels = useMemo(() => {
        return locationLevels.filter(l => l.level === targetLevel);
    }, [locationLevels, targetLevel]);

    useEffect(() => {
        if (filteredLevels.length === 1 && form.getValues("levelName") !== filteredLevels[0].name) {
            form.setValue("levelName", filteredLevels[0].name);
        }
    }, [filteredLevels, form]);
    
    useEffect(() => {
        const countryId = form.watch("countryId");
        if (!parentLocation && countryId && !editingLocation) {
            const selectedCountry = countries.find(c => c.id === countryId);
            if (selectedCountry && form.getValues("name") !== selectedCountry.commonName) {
                form.setValue("name", selectedCountry.commonName);
            }
        }
    }, [form.watch("countryId"), countries, form, parentLocation, editingLocation]);
    
    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              {parentLocation ? (
                  <div className="space-y-1">
                      <Label>Padre</Label>
                      <p className="text-sm font-medium text-muted-foreground p-2 border rounded-md">{parentLocation.name}</p>
                  </div>
              ) : !editingLocation && (
                <FormField
                    control={form.control}
                    name="countryId"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>País</FormLabel>
                            <Combobox
                                options={countries.map(c => ({ value: c.id, label: c.commonName }))}
                                value={field.value}
                                onChange={field.onChange}
                                placeholder="Selecciona un país"
                                searchPlaceholder="Buscar país..."
                                emptyMessage="No se encontró el país."
                            />
                            <FormMessage />
                        </FormItem>
                    )}
                />
              )}
               <FormField control={form.control} name="levelName" render={({ field }) => (
                <FormItem>
                    <FormLabel>Nombre del Nivel (Nivel {targetLevel})</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecciona un nombre de nivel" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {filteredLevels.map(level => (
                             <SelectItem key={level.id} value={level.name}>{level.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {filteredLevels.length === 0 && <p className="text-xs text-destructive">No hay nombres de nivel definidos para el nivel {targetLevel}.</p>}
                    <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre de la Ubicación</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder={"Ej: Costa Rica, San José, Escazú..."} />
                  </FormControl>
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
LocationForm.displayName = 'LocationForm';


export default function LocationsPage() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [locationLevels, setLocationLevels] = useState<LocationLevel[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingLevels, setLoadingLevels] = useState(true);
  
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);
  const [parentLocation, setParentLocation] = useState<Location | null>(null);

  const [isLevelFormOpen, setIsLevelFormOpen] = useState(false);
  const [editingLevel, setEditingLevel] = useState<LocationLevel | null>(null);
  
  const [levelNameFilter, setLevelNameFilter] = useState("");

  const [expandedState, setExpandedState] = useState<Record<string, boolean>>({});
  const { toast } = useToast();
  
  const form = useForm<LocationFormValues>({
    resolver: zodResolver(locationFormSchema),
    defaultValues: { name: "", levelName: "", countryId: "" }
  });

  const levelForm = useForm<LocationLevelFormValues>({
    resolver: zodResolver(locationLevelFormSchema),
    defaultValues: { level: 1, name: "", description: "" }
  });
  
  useEffect(() => {
    const unsubLocations = onSnapshot(collection(db, "locations"), (snapshot) => {
      const locs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Location));
      setLocations(locs);
      setLoading(false);
    });

    const unsubLevels = onSnapshot(collection(db, "locationLevels"), (snapshot) => {
        const levels = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as LocationLevel)).sort((a,b) => a.level - b.level);
        setLocationLevels(levels);
        setLoadingLevels(false);
    });
    
    const unsubCountries = onSnapshot(collection(db, "countries"), (snapshot) => {
      const countryList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Country));
      setCountries(countryList.filter(c => !c.disabled));
    });

    return () => {
        unsubLocations();
        unsubLevels();
        unsubCountries();
    }
  }, []);

  const { rootLocationsByCountry, childMap } = useMemo(() => {
    const childMap = new Map<string, Location[]>();
    const rootLocationsByCountry = new Map<string, Location[]>();

    locations.forEach(l => {
      if (l.parentId) {
        const children = childMap.get(l.parentId) || [];
        children.push(l);
        childMap.set(l.parentId, children.sort((a,b) => a.name.localeCompare(b.name)));
      } else {
        const roots = rootLocationsByCountry.get(l.countryId) || [];
        roots.push(l);
        rootLocationsByCountry.set(l.countryId, roots.sort((a,b) => a.name.localeCompare(b.name)));
      }
    });
    return { rootLocationsByCountry, childMap };
  }, [locations]);
  
  const countriesMap = useMemo(() => new Map(countries.map(c => [c.id, c.commonName])), [countries]);
  
  const filteredLocationLevels = useMemo(() => {
    return locationLevels.filter(level => 
      level.name.toLowerCase().includes(levelNameFilter.toLowerCase())
    );
  }, [locationLevels, levelNameFilter]);

  const onToggleExpand = (id: string) => {
    setExpandedState(prev => ({ ...prev, [id]: !prev[id] }));
  };
  
  const openLocationForm = (locationToEdit: Location | null, parent: Location | null) => {
    setEditingLocation(locationToEdit);
    setParentLocation(parent);
    
    let targetLevel = 1;
    if (locationToEdit) {
      targetLevel = locationToEdit.level;
    } else if (parent) {
      targetLevel = parent.level + 1;
    }

    const possibleLevels = locationLevels.filter(l => l.level === targetLevel && !l.disabled);
    const defaultLevelName = possibleLevels.length > 0 ? possibleLevels[0].name : "";

    form.reset({
      name: locationToEdit?.name || "",
      countryId: locationToEdit?.countryId || parent?.countryId || "",
      levelName: locationToEdit?.levelName || defaultLevelName,
    });
    setIsFormOpen(true);
  };
  
  const openLevelForm = (level: LocationLevel | null) => {
    setEditingLevel(level);
    levelForm.reset({
      level: level?.level || 1,
      name: level?.name || "",
      description: level?.description || "",
    });
    setIsLevelFormOpen(true);
  };


  const handleLocationSubmit = async (data: LocationFormValues) => {
    try {
      if (editingLocation) {
        await updateDoc(doc(db, "locations", editingLocation.id), {
          name: data.name,
          levelName: data.levelName,
        });
        toast({ title: "Ubicación Actualizada" });
      } else {
        const countryId = parentLocation ? parentLocation.countryId : data.countryId;
        if (!countryId) {
            toast({ variant: "destructive", title: "Error", description: "Se requiere un país para una ubicación raíz." });
            return;
        }

        let level = 1;
        if(parentLocation) {
            level = parentLocation.level + 1;
        }

        const newLocationData: Omit<Location, 'id'> = {
            name: data.name,
            levelName: data.levelName,
            level: level,
            parentId: parentLocation ? parentLocation.id : null,
            countryId: countryId,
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

  const deleteLocationAndChildren = async (locationId: string) => {
      const locationsToDelete: string[] = [locationId];
      const q: string[] = [locationId];

      while (q.length > 0) {
        const currentId = q.shift()!;
        const children = childMap.get(currentId) || [];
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


  const handleDeleteLocation = async (location: Location) => {
      try {
          await deleteLocationAndChildren(location.id);
          toast({ title: "Ubicación eliminada", description: `Se ha eliminado ${location.name} y todas sus sub-ubicaciones.`});
      } catch (error) {
          console.error("Error al eliminar la ubicación y sus hijos:", error);
          toast({ variant: "destructive", title: "Error", description: `No se pudo eliminar la ubicación.` });
      }
  };

  const handleDeleteLevel = async (levelId: string) => {
    try {
        await deleteDoc(doc(db, "locationLevels", levelId));
        toast({ title: "Nivel Eliminado" });
    } catch (error) {
        toast({ variant: "destructive", title: "Error", description: "No se pudo eliminar el nivel." });
    }
  };

  const handleToggleLocationActive = async (location: Location) => {
    await updateDoc(doc(db, "locations", location.id), { disabled: !location.disabled });
    toast({ title: `Ubicación ${!location.disabled ? "desactivada" : "activada"}` });
  };

  const handleToggleLevelActive = async (level: LocationLevel) => {
    await updateDoc(doc(db, "locationLevels", level.id), { disabled: !level.disabled });
    toast({ title: `Nivel ${!level.disabled ? "desactivado" : "activado"}` });
  };

  return (
    <div className="space-y-8">
      <div>
          <h1 className="text-3xl font-bold font-headline">Ubicaciones</h1>
          <p className="text-muted-foreground">Gestiona la jerarquía de ubicaciones y los niveles geográficos.</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Gestión de Niveles de Ubicación</CardTitle>
              <CardDescription>Crea y administra los nombres de los niveles (ej. Provincia, Cantón).</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Input
                placeholder="Filtrar por Nombre..."
                value={levelNameFilter}
                onChange={(e) => setLevelNameFilter(e.target.value)}
                className="max-w-sm"
              />
              <Button onClick={() => openLevelForm(null)}><PlusCircle className="mr-2"/>Añadir Nivel</Button>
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


      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Jerarquía de Ubicaciones</CardTitle>
            <CardDescription>Visualiza y gestiona la estructura de ubicaciones anidadas.</CardDescription>
          </div>
          <Button onClick={() => openLocationForm(null, null)}><PlusCircle className="mr-2"/>Añadir Ubicación Raíz</Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-40 w-full" />
          ) : countries.length === 0 ? (
            <div className="text-center text-muted-foreground py-10">
              <p>No hay países definidos.</p>
              <p>Para empezar, añade un país en la página de <Link href="/dashboard/countries" className="text-primary hover:underline">Países</Link>.</p>
            </div>
          ) : (
             <Accordion type="multiple" className="w-full">
                {countries.map(country => {
                  const countryRootLocations = rootLocationsByCountry.get(country.id) || [];
                  return (
                    <AccordionItem value={country.id} key={country.id}>
                        <AccordionTrigger className="text-lg font-medium">{country.commonName}</AccordionTrigger>
                        <AccordionContent>
                           <div className="border rounded-md p-4">
                            {countryRootLocations.length > 0 ? (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-[50px]">#</TableHead>
                                            <TableHead>Nombre</TableHead>
                                            <TableHead>Nivel</TableHead>
                                            <TableHead>Estado</TableHead>
                                            <TableHead className="text-right">Acciones</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        <LocationBranch 
                                            locations={countryRootLocations}
                                            childMap={childMap}
                                            expandedState={expandedState}
                                            onToggleExpand={onToggleExpand}
                                            onEdit={(loc) => openLocationForm(loc, locations.find(l => l.id === loc.parentId) || null)}
                                            onDelete={handleDeleteLocation}
                                            onAddSub={(loc) => openLocationForm(null, loc)}
                                            onToggleActive={handleToggleLocationActive}
                                            baseIndex={0}
                                        />
                                    </TableBody>
                                </Table>
                            ) : (
                                <p className="text-sm text-center text-muted-foreground py-4">No hay ubicaciones para este país. Comienza añadiendo una ubicación raíz.</p>
                            )}
                           </div>
                        </AccordionContent>
                    </AccordionItem>
                  )
                })}
             </Accordion>
          )}
        </CardContent>
      </Card>
      
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingLocation ? `Editando ${editingLocation.name}` : parentLocation ? `Añadiendo sub-ubicación a ${parentLocation.name}`: 'Añadir Ubicación Raíz'}</DialogTitle>
            <DialogDescription>
                Completa la información a continuación.
            </DialogDescription>
          </DialogHeader>
          <LocationForm
             form={form}
             onSubmit={handleLocationSubmit}
             onCancel={() => setIsFormOpen(false)}
             submitButtonText={editingLocation ? "Guardar Cambios" : "Añadir Ubicación"}
             parentLocation={parentLocation}
             editingLocation={editingLocation}
             locationLevels={locationLevels.filter(l => !l.disabled)}
             countries={countries}
          />
        </DialogContent>
      </Dialog>

       <Dialog open={isLevelFormOpen} onOpenChange={setIsLevelFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingLevel ? `Editando ${editingLevel.name}` : 'Añadir Nuevo Nivel'}</DialogTitle>
            <DialogDescription>Define un nuevo nivel geográfico para usar en tus ubicaciones.</DialogDescription>
          </DialogHeader>
           <Form {...levelForm}>
            <form onSubmit={levelForm.handleSubmit(handleLevelSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                    control={levelForm.control}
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
                <FormField control={levelForm.control} name="name" render={({ field }) => (
                    <FormItem>
                    <FormLabel>Nombre del Nivel</FormLabel>
                    <FormControl><Input {...field} placeholder="Ej: Provincia" /></FormControl>
                    <FormMessage />
                    </FormItem>
                )} />
              </div>
              <FormField control={levelForm.control} name="description" render={({ field }) => (
                <FormItem>
                  <FormLabel>Descripción (Opcional)</FormLabel>
                  <FormControl><Textarea {...field} placeholder="Describe este nivel geográfico." /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsLevelFormOpen(false)}>Cancelar</Button>
                <Button type="submit" disabled={levelForm.formState.isSubmitting}>Guardar</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
