
"use client";

import { useEffect, useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useVehicleWizard } from "@/hooks/use-vehicle-wizard";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { Combobox } from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Country } from "@/lib/types";


interface Location {
  id: string;
  name: string;
  level: number;
  levelName: string;
  parentId?: string | null;
}

interface LocationLevel {
    id: string;
    level: number;
    name: string;
}

const locationSchema = z.object({
  locationIds: z.array(z.string()).min(1, "Debes seleccionar al menos la primera ubicación."),
});

type LocationFormValues = z.infer<typeof locationSchema>;

export function Step5Location() {
    const { listing, prevStep, nextStep, updateListing } = useVehicleWizard();
    const [locations, setLocations] = useState<Location[]>([]);
    const [locationLevels, setLocationLevels] = useState<LocationLevel[]>([]);
    const [countries, setCountries] = useState<Country[]>([]);
    const [loading, setLoading] = useState(true);

    const form = useForm<LocationFormValues>({
        resolver: zodResolver(locationSchema),
        defaultValues: {
            locationIds: listing.locationIds || [],
        },
    });

    useEffect(() => {
        form.reset({ locationIds: listing.locationIds || [] });
    }, [listing.locationIds, form]);


    useEffect(() => {
        return () => {
            if (form.formState.isDirty) {
                updateListing(form.getValues());
            }
        };
    }, [form, updateListing]);

    useEffect(() => {
        const unsubCountries = onSnapshot(collection(db, "countries"), (snapshot) => {
            setCountries(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Country)));
        });
        
        const unsubLevels = onSnapshot(collection(db, "locationLevels"), (snapshot) => {
            const fetchedLevels = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as LocationLevel));
            setLocationLevels(fetchedLevels);
        });

        if (!listing.countryId) {
            setLoading(false);
            return () => {
                unsubCountries();
                unsubLevels();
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
            unsubLevels();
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
    
    const levelNamesMap = useMemo(() => {
        return new Map(locationLevels.map(l => [l.level, l.name]));
    }, [locationLevels]);
    
    const selectedCountry = useMemo(() => {
        return countries.find(c => c.id === listing.countryId);
    }, [countries, listing.countryId]);

    const selectedLocationIds = form.watch("locationIds");

    const renderLocationSelectors = () => {
        const selectors = [];
        let parentId: string | null = null;
        let currentLevel = 1;

        for (let i = 0; i < 6; i++) { // Max level of 6
            const levelLocations = locationHierarchy.get(parentId);
            if (!levelLocations || levelLocations.length === 0) break;

            const levelName = levelNamesMap.get(currentLevel) || `Nivel ${currentLevel}`;
            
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
            currentLevel++;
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
                    {selectedCountry && (
                        <div>
                            <Label>País</Label>
                            <Input value={selectedCountry.commonName} disabled />
                        </div>
                    )}
                    {renderLocationSelectors()}
                </div>
                <div className="flex justify-between pt-4">
                    <Button type="button" variant="outline" onClick={prevStep}>
                        Anterior: Galería
                    </Button>
                    <Button type="submit">
                        Siguiente: Plan y Mejoras
                    </Button>
                </div>
            </form>
        </Form>
    );
}
