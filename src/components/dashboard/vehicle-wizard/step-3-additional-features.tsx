
"use client";

import { useEffect, useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useVehicleWizard } from "@/hooks/use-vehicle-wizard";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import type { AdditionalFeature } from "@/lib/types";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Checkbox } from "@/components/ui/checkbox";
import { Bot, Loader2 } from "lucide-react";
import { autocompleteVehicleStep } from "@/ai/flows/autocomplete-vehicle-flow";
import { useToast } from "@/hooks/use-toast";

const featuresSchema = z.object({
  additionalFeatureIds: z.array(z.string()),
});

type FeaturesFormValues = z.infer<typeof featuresSchema>;

export function Step3AdditionalFeatures() {
    const { listing, prevStep, nextStep, updateListing, showAutocomplete } = useVehicleWizard();
    const [allAdditionalFeatures, setAllAdditionalFeatures] = useState<AdditionalFeature[]>([]);
    const [loading, setLoading] = useState(true);
    const [isAutocompleting, setIsAutocompleting] = useState(false);
    const { toast } = useToast();

    const form = useForm<FeaturesFormValues>({
        resolver: zodResolver(featuresSchema),
        defaultValues: {
            additionalFeatureIds: listing.additionalFeatureIds || [],
        },
    });

    useEffect(() => {
        form.reset({ additionalFeatureIds: listing.additionalFeatureIds || [] });
    }, [listing.additionalFeatureIds, form]);

    useEffect(() => {
        return () => {
            if (form.formState.isDirty) {
                updateListing(form.getValues());
            }
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        setLoading(true);
        if (!listing.vehicleTypeId) {
            setLoading(false);
            return;
        }
        
        const q = query(collection(db, "additionalFeatures"), where("applicableVehicleTypeIds", "array-contains", listing.vehicleTypeId));

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const features = snapshot.docs.map(
                (doc) => ({ ...doc.data(), id: doc.id } as AdditionalFeature)
            ).filter(f => !f.disabled);
            setAllAdditionalFeatures(features);
            setLoading(false);
        });
        
        return () => unsubscribe();
      }, [listing.vehicleTypeId]);

      
      const handleAutocomplete = async () => {
        setIsAutocompleting(true);
        try {
            const currentData = { ...listing, ...form.getValues() };
            const result = await autocompleteVehicleStep({ step: 3, listing: currentData });

            if (result && result.additionalFeatureIds) {
                form.setValue(`additionalFeatureIds`, result.additionalFeatureIds, { shouldDirty: true });
                toast({
                    title: "Campos Autocompletados",
                    description: "Se han seleccionado las características adicionales sugeridas.",
                });
            } else {
                 toast({
                    title: "Sin Sugerencias",
                    description: "El asistente no encontró sugerencias para este paso.",
                });
            }

        } catch (error) {
            console.error("Error autocompleting fields:", error);
            toast({
                variant: "destructive",
                title: "Error al Autocompletar",
                description: "No se pudieron obtener sugerencias. Inténtalo de nuevo.",
            });
        } finally {
            setIsAutocompleting(false);
        }
    };


    const onSubmit = (data: FeaturesFormValues) => {
        updateListing(data);
        nextStep();
    }
    
    const defaultOpenAccordionItems = useMemo(() => {
        return allAdditionalFeatures.map(fg => fg.id);
    }, [allAdditionalFeatures]);

    if (loading) {
        return (
            <div className="space-y-6">
                 <div>
                    <Skeleton className="h-8 w-1/3 mb-4" />
                    <Skeleton className="h-12 w-full" />
                     <Skeleton className="h-12 w-full mt-2" />
                </div>
                <div className="flex justify-between">
                    <Skeleton className="h-10 w-48" />
                    <Skeleton className="h-10 w-32" />
                </div>
            </div>
        )
    }

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                 {showAutocomplete && (
                    <div className="flex justify-end">
                        <Button type="button" variant="outline" onClick={handleAutocomplete} disabled={isAutocompleting}>
                            {isAutocompleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Bot className="mr-2 h-4 w-4" />}
                            Autocompletar
                        </Button>
                    </div>
                )}
                <div>
                     <h3 className="text-xl font-semibold mb-4">Características Adicionales</h3>
                      <Accordion type="multiple" className="w-full" defaultValue={defaultOpenAccordionItems}>
                        {allAdditionalFeatures.map(featureGroup => {
                            if (!featureGroup.options || featureGroup.options.length === 0) return null;

                            return (
                                <AccordionItem value={featureGroup.id} key={featureGroup.id}>
                                    <AccordionTrigger>{featureGroup.name}</AccordionTrigger>
                                    <AccordionContent>
                                        <div className="grid grid-cols-2 gap-4 p-2">
                                            {featureGroup.options.map((option) => {
                                                if (!option || !option.value) return null;
                                                const featureId = `${featureGroup.id}::${option.value}`;
                                                return (
                                                    <FormField
                                                        key={featureId}
                                                        control={form.control}
                                                        name="additionalFeatureIds"
                                                        render={({ field }) => (
                                                            <FormItem key={featureId} className="flex flex-row items-start space-x-3 space-y-0">
                                                                <FormControl>
                                                                    <Checkbox
                                                                        checked={field.value?.includes(featureId)}
                                                                        onCheckedChange={(checked) => {
                                                                            return checked
                                                                            ? field.onChange([...(field.value || []), featureId])
                                                                            : field.onChange(field.value?.filter((value) => value !== featureId))
                                                                        }}
                                                                    />
                                                                </FormControl>
                                                                <FormLabel className="font-normal">{option.value}</FormLabel>
                                                            </FormItem>
                                                        )}
                                                    />
                                                )
                                            })}
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                            );
                        })}
                      </Accordion>
                </div>

                <div className="flex flex-col md:flex-row gap-2 md:justify-between pt-4">
                    <Button type="button" variant="outline" onClick={prevStep} className="w-full md:w-auto">
                        Anterior: Características Generales
                    </Button>
                    <Button type="submit" className="w-full md:w-auto">
                        Siguiente: Galería
                    </Button>
                </div>
            </form>
        </Form>
    );
}

    