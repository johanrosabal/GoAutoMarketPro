
"use client";

import { useEffect, useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { collection, onSnapshot, query, where, doc, getDoc } from "firebase/firestore";
import { db, auth } from "@/lib/firebase";
import { useVehicleWizard } from "@/hooks/use-vehicle-wizard";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { Combobox } from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Country } from "@/lib/types";
import { Textarea } from "@/components/ui/textarea";
import { LocateFixed } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Switch } from "@/components/ui/switch";
import { useAuthState } from "react-firebase-hooks/auth";
import { Checkbox } from "@/components/ui/checkbox";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";


interface Location {
  id: string;
  name: string;
  level: number;
  levelName: string;
  parentId?: string | null;
}

interface UserProfile {
    locationIds?: string[];
    locationDetails?: string;
    geolocation?: { latitude: number; longitude: number };
    showGeolocation?: boolean;
}

const locationSchema = z.object({
  locationIds: z.array(z.string()).min(1, "Debes seleccionar al menos la primera ubicación."),
  locationDetails: z.string().optional(),
  geolocation: z.object({
    latitude: z.coerce.number({invalid_type_error: "Latitud inválida."}),
    longitude: z.coerce.number({invalid_type_error: "Longitud inválida."}),
  }).optional(),
  showGeolocation: z.boolean().default(false).optional(),
});

type LocationFormValues = z.infer<typeof locationSchema>;

export function Step5Location() {
    const { listing, prevStep, nextStep, updateListing } = useVehicleWizard();
    const [locations, setLocations] = useState<Location[]>([]);
    const [countries, setCountries] = useState<Country[]>([]);
    const [sellerProfile, setSellerProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [isFetchingLocation, setIsFetchingLocation] = useState(false);
    const { toast } = useToast();
    const [user] = useAuthState(auth);

    const form = useForm<LocationFormValues>({
        resolver: zodResolver(locationSchema),
        defaultValues: {
            locationIds: listing.locationIds || [],
            locationDetails: listing.locationDetails || "",
            geolocation: listing.geolocation,
            showGeolocation: listing.showGeolocation || false,
        },
    });

    useEffect(() => {
        form.reset({
            locationIds: listing.locationIds || [],
            locationDetails: listing.locationDetails || "",
            geolocation: listing.geolocation,
            showGeolocation: listing.showGeolocation || false,
        });
    }, [listing.locationIds, listing.locationDetails, listing.geolocation, listing.showGeolocation, form]);


    useEffect(() => {
        return () => {
            if (form.formState.isDirty) {
                updateListing(form.getValues());
            }
        };
    }, [form, updateListing]);
    
     useEffect(() => {
        if (user) {
            const userDocRef = doc(db, "users", user.uid);
            getDoc(userDocRef).then(docSnap => {
                if (docSnap.exists()) {
                    setSellerProfile(docSnap.data() as UserProfile);
                }
            });
        }
    }, [user]);

    useEffect(() => {
        const unsubCountries = onSnapshot(collection(db, "countries"), (snapshot) => {
            setCountries(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Country)));
        });

        if (!listing.countryId) {
            setLoading(false);
            return () => {
                unsubCountries();
            };
        }

        const q = query(collection(db, "locations"), where("countryId", "==", listing.countryId));
        const unsubLocations = onSnapshot(q, (snapshot) => {
            const fetchedLocations = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Location));
            setLocations(fetchedLocations);
            setLoading(false);
        });

        return () => {
            unsubCountries();
            unsubLocations();
        }
    }, [listing.countryId]);

    const locationHierarchy = useMemo(() => {
        const hierarchy = new Map<string | null, Location[]>();
        locations.forEach(loc => {
            const parentId = loc.parentId || null;
            if (!hierarchy.has(parentId)) {
                hierarchy.set(parentId, []);
            }
            hierarchy.get(parentId)?.push(loc);
        });
        // Sort each level alphabetically
        hierarchy.forEach((value) => value.sort((a, b) => a.name.localeCompare(b.name)));
        return hierarchy;
    }, [locations]);
    
    const selectedCountry = useMemo(() => {
        return countries.find(c => c.id === listing.countryId);
    }, [countries, listing.countryId]);

    const selectedLocationIds = form.watch("locationIds");
    const capturedGeolocation = form.watch("geolocation");

    const handleGetCurrentLocation = () => {
        if (!navigator.geolocation) {
            toast({ variant: "destructive", title: "Navegador no compatible", description: "Tu navegador no soporta la geolocalización." });
            return;
        }
        setIsFetchingLocation(true);
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                form.setValue('geolocation', { latitude, longitude }, { shouldDirty: true });
                setIsFetchingLocation(false);
                toast({ title: "Ubicación Obtenida", description: "Se han capturado las coordenadas del vehículo." });
            },
            (error) => {
                setIsFetchingLocation(false);
                toast({ variant: "destructive", title: "Error de Ubicación", description: "No se pudo obtener la ubicación. Asegúrate de haber concedido los permisos." });
                console.error("Error getting location:", error);
            }
        );
    };
    
    const handleUseSellerLocation = (checked: boolean) => {
        if (checked && sellerProfile) {
            form.setValue("locationIds", sellerProfile.locationIds || [], { shouldDirty: true, shouldValidate: true });
            form.setValue("locationDetails", sellerProfile.locationDetails || "", { shouldDirty: true });
            form.setValue("geolocation", sellerProfile.geolocation, { shouldDirty: true });
            form.setValue("showGeolocation", sellerProfile.showGeolocation || false, { shouldDirty: true });
            toast({ title: "Ubicación del Perfil Aplicada", description: "Los campos de ubicación se han rellenado con tu información." });
        }
    };

    const renderLocationSelectors = () => {
        const selectors = [];
        let parentId: string | null = null;

        for (let i = 0; i < 6; i++) { // Max level of 6
            const levelLocations = locationHierarchy.get(parentId);
            if (!levelLocations || levelLocations.length === 0) break;

            const levelName = levelLocations[0].levelName || `Nivel ${'levelLocations[0].level'}`;
            
            selectors.push(
                <FormField
                    key={`level-${i}`}
                    control={form.control}
                    name={`locationIds.${i}`}
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{levelName}</FormLabel>
                             <Combobox
                                options={levelLocations.map(l => ({ value: l.id, label: l.name }))}
                                value={field.value}
                                onChange={(value) => {
                                    const newLocationIds = [...selectedLocationIds.slice(0, i), value];
                                    form.setValue("locationIds", newLocationIds, {shouldValidate: true, shouldDirty: true });
                                }}
                                placeholder={`Selecciona un(a) ${levelName.toLowerCase()}...`}
                                searchPlaceholder="Buscar..."
                                emptyMessage="No se encontró."
                            />
                            <FormMessage />
                        </FormItem>
                    )}
                />
            );
            
            parentId = selectedLocationIds[i];
            if (!parentId) break;
        }

        return selectors;
    };
    
    const onSubmit = (data: LocationFormValues) => {
        updateListing(data);
        nextStep();
    }

    if (loading) {
        return (
             <div className="space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
             </div>
        );
    }

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                <div className="space-y-4">
                     <div className="flex items-center space-x-2 p-3 border rounded-md bg-muted/50">
                        <Checkbox id="use-seller-location" onCheckedChange={handleUseSellerLocation} disabled={!sellerProfile?.locationIds} />
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <label
                                    htmlFor="use-seller-location"
                                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                                    >
                                    Usar la ubicación de mi perfil
                                    </label>
                                </TooltipTrigger>
                                { !sellerProfile?.locationIds && (
                                     <TooltipContent>
                                        <p>Debes guardar una ubicación en tu perfil primero.</p>
                                    </TooltipContent>
                                )}
                            </Tooltip>
                        </TooltipProvider>
                    </div>
                    {selectedCountry && (
                        <div>
                            <Label>País</Label>
                            <Input value={selectedCountry.commonName} disabled />
                        </div>
                    )}
                    {renderLocationSelectors()}
                     <FormField
                        control={form.control}
                        name="locationDetails"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Mas Detalles de Ubicacion (Opcional)</FormLabel>
                                <FormControl>
                                    <Textarea
                                        placeholder="Ej: Señas, punto de referencia, instrucciones especiales..."
                                        {...field}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <div className="pt-2 space-y-4">
                        <div>
                            <Label>Ubicación Exacta (Opcional)</Label>
                            <p className="text-sm text-muted-foreground pb-2">Captura las coordenadas GPS para mostrar el vehículo en un mapa.</p>
                             <FormField
                                control={form.control}
                                name="showGeolocation"
                                render={({ field }) => (
                                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm mb-4">
                                    <div className="space-y-0.5">
                                        <FormLabel>Mostrar ubicación exacta en el mapa</FormLabel>
                                        <FormDescription>
                                        Permite que otros vean la ubicación precisa de este vehículo.
                                        </FormDescription>
                                    </div>
                                    <FormControl>
                                        <Switch
                                        checked={field.value}
                                        onCheckedChange={field.onChange}
                                        />
                                    </FormControl>
                                    </FormItem>
                                )}
                                />
                            <Button type="button" variant="outline" onClick={handleGetCurrentLocation} disabled={isFetchingLocation}>
                                <LocateFixed className="mr-2 h-4 w-4"/> {isFetchingLocation ? 'Obteniendo...' : 'Obtener Ubicación Actual del Vehículo'}
                            </Button>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="geolocation.latitude"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Latitud</FormLabel>
                                        <FormControl><Input type="number" step="any" {...field} value={field.value ?? ''} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="geolocation.longitude"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Longitud</FormLabel>
                                        <FormControl><Input type="number" step="any" {...field} value={field.value ?? ''} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                    </div>
                </div>
                <div className="flex flex-col md:flex-row gap-2 md:justify-between pt-4">
                    <Button type="button" variant="outline" onClick={prevStep} className="w-full md:w-auto">
                        Anterior: Galería
                    </Button>
                    <Button type="submit" className="w-full md:w-auto">
                        Siguiente: Plan y Mejoras
                    </Button>
                </div>
            </form>
        </Form>
    );
}

    

    
