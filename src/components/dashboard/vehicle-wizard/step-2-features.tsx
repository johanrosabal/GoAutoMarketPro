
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
import type { VehicleFeature, AdditionalFeature, FeatureCategory } from "@/lib/types";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { FeatureFieldPreview } from "@/components/dashboard/feature-field-preview";


const featuresSchema = z.object({
  generalFeatures: z.record(z.any()),
  additionalFeatureIds: z.array(z.string()),
});

type FeaturesFormValues = z.infer<typeof featuresSchema>;

export function Step2Features() {
    const { listing, prevStep, nextStep, updateListing } = useVehicleWizard();
    const [generalFeatures, setGeneralFeatures] = useState<VehicleFeature[]>([]);
    const [allAdditionalFeatures, setAllAdditionalFeatures] = useState<AdditionalFeature[]>([]);
    const [featureCategories, setFeatureCategories] = useState<FeatureCategory[]>([]);
    const [loading, setLoading] = useState(true);

    const form = useForm<FeaturesFormValues>({
        resolver: zodResolver(featuresSchema),
        defaultValues: {
            generalFeatures: listing.generalFeatures || {},
            additionalFeatureIds: listing.additionalFeatureIds || [],
        },
    });

    useEffect(() => {
        // This function will be called when the component unmounts.
        // It saves the form data to the global state if the form is dirty.
        return () => {
            if (form.formState.isDirty) {
                updateListing(form.getValues());
            }
        };
    }, [form, updateListing]);

    useEffect(() => {
        setLoading(true);
        if (!listing.vehicleTypeId) {
            setLoading(false);
            return;
        }

        const generalQuery = query(
          collection(db, "vehicleFeatures"),
          where("applicableVehicleTypeIds", "array-contains", listing.vehicleTypeId)
        );

        const categoriesQuery = query(collection(db, "featureCategories"), where("disabled", "!=", true));
        const additionalFeaturesQuery = query(collection(db, "additionalFeatures"), where("disabled", "!=", true));

        const unsubGeneral = onSnapshot(generalQuery, (snapshot) => {
          const features = snapshot.docs.map(
            (doc) => ({ ...doc.data(), id: doc.id } as VehicleFeature)
          ).filter(f => !f.disabled);
          setGeneralFeatures(features);
        });

        const unsubCategories = onSnapshot(categoriesQuery, (snapshot) => {
            const cats = snapshot.docs.map(
              (doc) => ({ ...doc.data(), id: doc.id } as FeatureCategory)
            );
            setFeatureCategories(cats);
        });

        const unsubAdditional = onSnapshot(additionalFeaturesQuery, (snapshot) => {
            const features = snapshot.docs.map(
                (doc) => ({ ...doc.data(), id: doc.id } as AdditionalFeature)
            );
            setAllAdditionalFeatures(features);
        });
        
        // This is a simple way to wait for all listeners to likely have fired.
        // A more robust solution might involve Promise.all if fetching once,
        // but for realtime listeners, this is a pragmatic approach.
        const timer = setTimeout(() => setLoading(false), 1500); 

        return () => {
          unsubGeneral();
          unsubCategories();
          unsubAdditional();
          clearTimeout(timer);
        };
      }, [listing.vehicleTypeId]);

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


    const onSubmit = (data: FeaturesFormValues) => {
        updateListing(data);
        nextStep();
    }
    
    if (loading) {
        return (
            <div className="space-y-6">
                <div>
                    <Skeleton className="h-8 w-1/3 mb-4" />
                    <Skeleton className="h-20 w-full" />
                    <Skeleton className="h-20 w-full mt-4" />
                </div>
                 <div>
                    <Skeleton className="h-8 w-1/3 mb-4" />
                    <Skeleton className="h-12 w-full" />
                     <Skeleton className="h-12 w-full mt-2" />
                </div>
                <div className="flex justify-between">
                    <Skeleton className="h-10 w-32" />
                    <Skeleton className="h-10 w-32" />
                </div>
            </div>
        )
    }

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                <div>
                    <h3 className="text-xl font-semibold mb-4">Características Generales</h3>
                    <div className="space-y-6">
                        {generalFeatures.length > 0 ? generalFeatures.map(feature => (
                           <FormField
                                key={feature.id}
                                control={form.control}
                                name={`generalFeatures.${feature.id}`}
                                render={({ field }) => (
                                    <FormItem>
                                        <FeatureFieldPreview
                                            name={feature.name}
                                            fieldType={feature.fieldType}
                                            optionGroups={feature.optionGroups}
                                            icon={feature.icon}
                                            maskType={feature.maskType}
                                            form_field={field}
                                        />
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        )) : <p className="text-sm text-muted-foreground">No hay características generales para este tipo de vehículo.</p>}
                    </div>
                </div>
                
                <Separator />
                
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
                        Anterior: Información Básica
                    </Button>
                    <Button type="submit">
                        Siguiente: Galería
                    </Button>
                </div>
            </form>
        </Form>
    );
}
