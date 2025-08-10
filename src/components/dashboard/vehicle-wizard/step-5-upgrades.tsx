
"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useVehicleWizard } from "@/hooks/use-vehicle-wizard";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import type { SubscriptionPlan, SpecialTag } from "@/lib/types";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { AnimatedBadge } from "@/components/ui/animated-badge";
import { Separator } from "@/components/ui/separator";
import { Bot, Loader2, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { autocompleteVehicleStep } from "@/ai/flows/autocomplete-vehicle-flow";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const upgradesSchema = z.object({
  subscriptionPlanId: z.string().min(1, "Debes seleccionar un plan de suscripción."),
  specialTagIds: z.array(z.string()).optional(),
});

type UpgradesFormValues = z.infer<typeof upgradesSchema>;

const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
};

export function Step5Upgrades() {
    const { listing, prevStep, updateListing, showAutocomplete, saveListing, isSaving, isEditing } = useVehicleWizard();
    const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
    const [tags, setTags] = useState<SpecialTag[]>([]);
    const [loading, setLoading] = useState(true);
    const [isAutocompleting, setIsAutocompleting] = useState(false);
    const { toast } = useToast();

    const form = useForm<UpgradesFormValues>({
        resolver: zodResolver(upgradesSchema),
        defaultValues: {
            subscriptionPlanId: listing.subscriptionPlanId || "",
            specialTagIds: listing.specialTagIds || [],
        },
    });
    
    useEffect(() => {
        form.reset({
            subscriptionPlanId: listing.subscriptionPlanId || "",
            specialTagIds: listing.specialTagIds || [],
        });
    }, [listing.subscriptionPlanId, listing.specialTagIds, form]);

    useEffect(() => {
        if (!listing.vehicleTypeId) {
            setLoading(false);
            return;
        }

        const plansQuery = query(
            collection(db, "subscriptionPlans"),
            where("applicableVehicleTypeIds", "array-contains", listing.vehicleTypeId)
        );
        const tagsQuery = query(collection(db, "specialTags"));

        let plansLoaded = false;
        let tagsLoaded = false;

        const checkLoadingDone = () => {
            if (plansLoaded && tagsLoaded) {
                setLoading(false);
            }
        };

        const unsubPlans = onSnapshot(plansQuery, (snapshot) => {
            const planList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as SubscriptionPlan))
                .filter(p => !p.disabled);
            setPlans(planList);
            
            const defaultPlan = planList.find(p => p.isDefault);
            if (!form.getValues("subscriptionPlanId") && defaultPlan) {
                form.setValue("subscriptionPlanId", defaultPlan.id);
            }
            plansLoaded = true;
            checkLoadingDone();
        });

        const unsubTags = onSnapshot(tagsQuery, (snapshot) => {
            const tagList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as SpecialTag))
                .filter(t => !t.disabled);
            setTags(tagList);
            tagsLoaded = true;
            checkLoadingDone();
        });

        return () => {
            unsubPlans();
            unsubTags();
        };
    }, [listing.vehicleTypeId, form]);

    const handleAutocomplete = async () => {
        setIsAutocompleting(true);
        try {
            const currentData = { ...listing, ...form.getValues() };
            const result = await autocompleteVehicleStep({ step: 5, listing: currentData });

            if (result) {
                if (result.subscriptionPlanId) form.setValue('subscriptionPlanId', result.subscriptionPlanId, { shouldDirty: true });
                if (result.specialTagIds) form.setValue('specialTagIds', result.specialTagIds, { shouldDirty: true });
                
                toast({
                    title: "Campos Autocompletados",
                    description: "Se han seleccionado el plan y las mejoras sugeridas.",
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

    const onSubmit = async (data: UpgradesFormValues) => {
        await updateListing(data);
        await saveListing();
    };

    if (loading) {
        return (
            <div className="space-y-6">
                <Skeleton className="h-10 w-1/3" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-10 w-1/3" />
                <Skeleton className="h-24 w-full" />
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
                    <h3 className="text-xl font-semibold mb-4">Plan de Suscripción</h3>
                     <FormField
                        control={form.control}
                        name="subscriptionPlanId"
                        render={({ field }) => (
                            <FormItem className="space-y-3">
                            <FormControl>
                                <RadioGroup
                                    onValueChange={field.onChange}
                                    defaultValue={field.value}
                                    className="grid grid-cols-1 md:grid-cols-2 gap-4"
                                >
                                {plans.length > 0 ? plans.map(plan => {
                                    const featuresPrice = plan.features?.reduce((acc, feature) => acc + (Number(feature.price) || 0), 0) || 0;
                                    const totalPrice = (Number(plan.price) || 0) + featuresPrice;
                                    
                                    return (
                                     <FormItem key={plan.id}>
                                         <FormControl>
                                            <RadioGroupItem value={plan.id} className="sr-only" />
                                         </FormControl>
                                         <FormLabel>
                                            <Card className={`cursor-pointer ${field.value === plan.id ? 'border-primary ring-2 ring-primary' : ''}`}>
                                                <CardHeader>
                                                    <div className="flex justify-between items-start">
                                                        <div>
                                                            <CardTitle className="text-lg">{plan.name}</CardTitle>
                                                            <CardDescription>{plan.duration} {plan.period.toLowerCase()}{plan.duration > 1 ? 's' : ''}</CardDescription>
                                                        </div>
                                                        <p className="text-2xl font-bold text-primary">{formatCurrency(totalPrice)}</p>
                                                    </div>
                                                </CardHeader>
                                                 <CardContent>
                                                    <Accordion type="single" collapsible className="w-full" defaultValue="item-1">
                                                        <AccordionItem value="item-1" className="border-none">
                                                            <AccordionTrigger className="text-sm py-2">Mostrar Desglose</AccordionTrigger>
                                                            <AccordionContent className="text-xs space-y-2">
                                                                <div className="flex justify-between">
                                                                    <span>Precio Base:</span>
                                                                    <span className="font-mono">{formatCurrency(Number(plan.price) || 0)}</span>
                                                                </div>
                                                                {plan.features?.map((feature, index) => (
                                                                     <div key={index} className="flex justify-between">
                                                                        <span className="max-w-[80%] truncate">{feature.name}:</span>
                                                                        <span className="font-mono">{formatCurrency(Number(feature.price) || 0)}</span>
                                                                    </div>
                                                                ))}
                                                                {plan.informationalItems && plan.informationalItems.length > 0 && (
                                                                    <>
                                                                        <Separator className="my-2"/>
                                                                        <ul className="list-disc pl-4">
                                                                            {plan.informationalItems.map((item, idx) => <li key={idx}>{item}</li>)}
                                                                        </ul>
                                                                    </>
                                                                )}
                                                            </AccordionContent>
                                                        </AccordionItem>
                                                    </Accordion>
                                                 </CardContent>
                                                 <Separator />
                                                 <CardFooter className="pt-4">
                                                    <div className="flex justify-between w-full font-bold">
                                                        <span>Precio Total</span>
                                                        <span>{formatCurrency(totalPrice)}</span>
                                                    </div>
                                                 </CardFooter>
                                            </Card>
                                         </FormLabel>
                                     </FormItem>
                                    )
                                }) : <p className="text-sm text-muted-foreground">No hay planes de suscripción para este tipo de vehículo.</p>}
                                </RadioGroup>
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>
                
                <Separator />
                
                 <div>
                    <h3 className="text-xl font-semibold mb-4">Mejoras de Visibilidad (Opcional)</h3>
                     <div className="space-y-2">
                        {tags.length > 0 ? tags.map(tag => (
                            <FormField
                                key={tag.id}
                                control={form.control}
                                name="specialTagIds"
                                render={({ field }) => {
                                return (
                                    <FormItem
                                    key={tag.id}
                                    className="flex flex-row items-center justify-between rounded-lg border p-3"
                                    >
                                        <div className="flex items-center gap-4">
                                             <FormControl>
                                                <Checkbox
                                                    checked={field.value?.includes(tag.id)}
                                                    onCheckedChange={(checked) => {
                                                        return checked
                                                        ? field.onChange([...(field.value || []), tag.id])
                                                        : field.onChange(field.value?.filter((value) => value !== tag.id))
                                                    }}
                                                />
                                            </FormControl>
                                            <AnimatedBadge 
                                                baseText={tag.name}
                                                animatedMessages={tag.animatedMessages}
                                                bgColor={tag.bgColor}
                                                textColor={tag.textColor}
                                            />
                                        </div>
                                        <div className="text-right">
                                            <p className="font-semibold">{formatCurrency(tag.price)}</p>
                                        </div>
                                    </FormItem>
                                )
                                }}
                            />
                        )) : <p className="text-sm text-muted-foreground">No hay etiquetas especiales disponibles.</p>}
                     </div>
                </div>

                <div className="flex justify-between pt-4">
                    <Button type="button" variant="outline" onClick={prevStep} disabled={isSaving}>
                        Anterior: Ubicación
                    </Button>
                    <Button type="submit" disabled={isSaving}>
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                        {isEditing ? 'Actualizar Anuncio' : 'Guardar Borrador'}
                    </Button>
                </div>
            </form>
        </Form>
    );
}
