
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
import type { AdditionalFeature, FeatureCategory } from "@/lib/types";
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
    const [featureCategories, setFeatureCategories] = useState<FeatureCategory[]>([]);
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
        return () => {
            if (form.formState.isDirty) {
                updateListing(form.getValues());
            }
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        setLoading(true);
        const categoriesQuery = query(collection(db, "featureCategories"), where("disabled", "!=", true));
        const additionalFeaturesQuery = query(collection(db, "additionalFeatures"), where("disabled", "!=", true));

        let catLoaded = false;
        let featLoaded = false;

        const checkLoadingDone = () => {
            if (catLoaded && featLoaded) {
                setLoading(false);
            }
        }

        const unsubCategories = onSnapshot(categoriesQuery, (snapshot) => {
            const cats = snapshot.docs.map(
              (doc) => ({ ...doc.data(), id: doc.id } as FeatureCategory)
            );
            setFeatureCategories(cats);
            catLoaded = true;
            checkLoadingDone();
        });

        const unsubAdditional = onSnapshot(additionalFeaturesQuery, (snapshot) => {
            const features = snapshot.docs.map(
                (doc) => ({ ...doc.data(), id: doc.id } as AdditionalFeature)
            );
            setAllAdditionalFeatures(features);
            featLoaded = true;
            checkLoadingDone();
        });
        
        return () => {
          unsubCategories();
          unsubAdditional();
        };
      }, []);

      const additionalFeaturesByCategory = useMemo(() => {
        const grouped: Record<string, AdditionalFeature[]> = {};
        allAdditionalFeatures.forEach(feature => {
            if (!grouped[feature.categoryId]) {
                grouped[feature.categoryId] = [];
            }
            grouped[feature.categoryId].push(feature);
        });
        return grouped;
      }, [allAdditionalFeatures]);
      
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
                      <Accordion type="multiple" className="w-full">
                        {featureCategories.map(category => {
                            const featuresForCategory = additionalFeaturesByCategory[category.id] || [];
                            if (featuresForCategory.length === 0) return null;

                            return (
                                <AccordionItem value={category.id} key={category.id}>
                                    <AccordionTrigger>{category.name}</AccordionTrigger>
                                    <AccordionContent>
                                        <div className="grid grid-cols-2 gap-4 p-2">
                                            {featuresForCategory.map((feature) => (
                                                <FormField
                                                    key={feature.id}
                                                    control={form.control}
                                                    name="additionalFeatureIds"
                                                    render={({ field }) => (
                                                        <FormItem key={feature.id} className="flex flex-row items-start space-x-3 space-y-0">
                                                            <FormControl>
                                                                <Checkbox
                                                                    checked={field.value?.includes(feature.id)}
                                                                    onCheckedChange={(checked) => {
                                                                        return checked
                                                                        ? field.onChange([...(field.value || []), feature.id])
                                                                        : field.onChange(field.value?.filter((value) => value !== feature.id))
                                                                    }}
                                                                />
                                                            </FormControl>
                                                            <FormLabel className="font-normal">{feature.name}</FormLabel>
                                                        </FormItem>
                                                    )}
                                                />
                                            ))}
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                            );
                        })}
                      </Accordion>
                </div>

                <div className="flex justify-between pt-4">
                    <Button type="button" variant="outline" onClick={prevStep}>
                        Anterior: Características Generales
                    </Button>
                    <Button type="submit">
                        Siguiente: Galería
                    </Button>
                </div>
            </form>
        </Form>
    );
}
