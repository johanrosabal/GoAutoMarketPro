
"use client";

import { useEffect, useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useVehicleWizard } from "@/hooks/use-vehicle-wizard";
import { Button } from "@/components/ui/button";
import { Form, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import type { VehicleFeature } from "@/lib/types";
import { FeatureFieldPreview } from "@/components/dashboard/feature-field-preview";
import { Bot, Loader2 } from "lucide-react";
import { autocompleteVehicleStep } from "@/ai/flows/autocomplete-vehicle-flow";
import { useToast } from "@/hooks/use-toast";


type FeaturesFormValues = z.infer<z.ZodObject<{
    generalFeatures: z.ZodObject<any, any, any>;
}>>;

export function Step2GeneralFeatures() {
    const { listing, prevStep, nextStep, updateListing, showAutocomplete } = useVehicleWizard();
    const [generalFeatures, setGeneralFeatures] = useState<VehicleFeature[]>([]);
    const [loading, setLoading] = useState(true);
    const [isAutocompleting, setIsAutocompleting] = useState(false);
    const { toast } = useToast();

    const dynamicSchema = useMemo(() => {
        const shape = generalFeatures.reduce((acc, feature) => {
            let fieldSchema: z.ZodTypeAny;
            switch(feature.fieldType) {
                case 'CHECKBOX':
                    fieldSchema = z.boolean().optional();
                    break;
                case 'TEXT':
                case 'SELECT_SIMPLE':
                case 'SELECT_GROUPED':
                case 'RADIO':
                    fieldSchema = z.string({ required_error: `${feature.name} es requerido.`}).min(1, `${feature.name} es requerido.`);
                    break;
                default:
                    fieldSchema = z.any().optional();
            }
            acc[feature.id] = fieldSchema;
            return acc;
        }, {} as Record<string, z.ZodTypeAny>);

        return z.object({
            generalFeatures: z.object(shape),
        });
    }, [generalFeatures]);


    const form = useForm<FeaturesFormValues>({
        resolver: zodResolver(dynamicSchema),
        defaultValues: {
            generalFeatures: listing.generalFeatures || {},
        },
    });

    useEffect(() => {
        form.reset({ generalFeatures: listing.generalFeatures || {} });
    }, [listing.generalFeatures, form, generalFeatures]);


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

        const generalQuery = query(
          collection(db, "vehicleFeatures"),
          where("applicableVehicleTypeIds", "array-contains", listing.vehicleTypeId)
        );

        const unsubGeneral = onSnapshot(generalQuery, (snapshot) => {
          const features = snapshot.docs.map(
            (doc) => ({ ...doc.data(), id: doc.id } as VehicleFeature)
          ).filter(f => !f.disabled);
          setGeneralFeatures(features);
          setLoading(false);
        });

        return () => {
          unsubGeneral();
        };
      }, [listing.vehicleTypeId]);

    const handleAutocomplete = async () => {
        setIsAutocompleting(true);
        try {
            const currentData = { ...listing, ...form.getValues() };
            const result = await autocompleteVehicleStep({ step: 2, listing: currentData });

            if (result) {
                // The result keys might be like "generalFeatures.featureId"
                for (const key in result) {
                    if (Object.prototype.hasOwnProperty.call(result, key)) {
                         form.setValue(key as any, result[key], { shouldDirty: true, shouldValidate: true });
                    }
                }
                toast({
                    title: "Campos Autocompletados",
                    description: "Se han rellenado las características generales sugeridas.",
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
                    <Skeleton className="h-20 w-full" />
                    <Skeleton className="h-20 w-full mt-4" />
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
                {showAutocomplete && (
                    <div className="flex justify-end">
                        <Button type="button" variant="outline" onClick={handleAutocomplete} disabled={isAutocompleting}>
                            {isAutocompleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Bot className="mr-2 h-4 w-4" />}
                            Autocompletar
                        </Button>
                    </div>
                )}
                <div>
                    <h3 className="text-xl font-semibold mb-4">Características Generales</h3>
                    <p className="text-sm text-muted-foreground mb-4">Todos los campos aqui son requeridos.</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                        )) : <p className="text-sm text-muted-foreground md:col-span-2">No hay características generales para este tipo de vehículo.</p>}
                    </div>
                </div>
                
                <div className="flex justify-between pt-4">
                    <Button type="button" variant="outline" onClick={prevStep}>
                        Anterior: Información Básica
                    </Button>
                    <Button type="submit">
                        Siguiente: Características Adicionales
                    </Button>
                </div>
            </form>
        </Form>
    );
}
