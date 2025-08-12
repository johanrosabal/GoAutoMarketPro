
"use client";

import { useEffect, useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { collection, onSnapshot, query, where, doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useVehicleWizard } from "@/hooks/use-vehicle-wizard";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import type { SubscriptionPlan, SpecialTag, Country } from "@/lib/types";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { AnimatedBadge } from "@/components/ui/animated-badge";
import { Separator } from "@/components/ui/separator";
import { Bot, Loader2, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { autocompleteVehicleStep } from "@/ai/flows/autocomplete-vehicle-flow";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { cn } from "@/lib/utils";

const upgradesSchema = z.object({
  subscriptionPlanId: z.string().min(1, "Debes seleccionar un plan de suscripción."),
  specialTagIds: z.array(z.string()).optional(),
});

type UpgradesFormValues = z.infer<typeof upgradesSchema>;

const formatCurrency = (amount: number, currencyCode: string) => {
    return new Intl.NumberFormat("es-CR", { 
        style: "currency", 
        currency: currencyCode,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount);
};


export function Step6Upgrades() {
    const { listing, prevStep, saveListing, isSaving, isEditing, exchangeRate, showAutocomplete } = useVehicleWizard();
    const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
    const [tags, setTags] = useState<SpecialTag[]>([]);
    const [country, setCountry] = useState<Country | null>(null);
    const [loadingData, setLoadingData] = useState(true);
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
        if (!listing.countryId) {
             setLoadingData(false);
             return;
        }
        const countryDocRef = doc(db, "countries", listing.countryId);
        const unsubCountry = onSnapshot(countryDocRef, (docSnap) => {
            if (docSnap.exists()) {
                setCountry(docSnap.data() as Country);
            }
        });
        
        return () => {
            unsubCountry();
        };
    }, [listing.countryId]);

    useEffect(() => {
        if (!listing.vehicleTypeId) {
            setLoadingData(false);
            return;
        }
        setLoadingData(true);

        const plansQuery = query(
            collection(db, "subscriptionPlans"),
            where("applicableVehicleTypeIds", "array-contains", listing.vehicleTypeId)
        );
        const tagsQuery = query(collection(db, "specialTags"));

        const unsubPlans = onSnapshot(plansQuery, (snapshot) => {
            const planList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as SubscriptionPlan))
                .filter(p => !p.disabled);
            setPlans(planList);
            
            const defaultPlan = planList.find(p => p.isDefault);
            if (!form.getValues("subscriptionPlanId") && defaultPlan) {
                form.setValue("subscriptionPlanId", defaultPlan.id);
            }
        });

        const unsubTags = onSnapshot(tagsQuery, (snapshot) => {
            const tagList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as SpecialTag))
                .filter(t => !t.disabled);
            setTags(tagList);
        });
        
        Promise.all([
            new Promise(resolve => onSnapshot(plansQuery, () => resolve(true), () => resolve(true))),
            new Promise(resolve => onSnapshot(tagsQuery, () => resolve(true), () => resolve(true))),
        ]).then(() => {
            setLoadingData(false);
        });


        return () => {
            unsubPlans();
            unsubTags();
        };
    }, [listing.vehicleTypeId, form]);

    const watchedPlanId = form.watch("subscriptionPlanId");
    const watchedTagIds = form.watch("specialTagIds");

    const { subtotal, taxAmount, total } = useMemo(() => {
        console.log("--- INICIANDO CÁLCULO DE COSTOS (PASO 6) ---");
        console.log("1. Datos recibidos: ", { country, exchangeRate });
        
        if (!country || !exchangeRate) {
            console.log("Cálculo detenido: Faltan datos de país o tasa de cambio.");
            return { subtotal: 0, taxAmount: 0, total: 0 };
        }
        
        const conversionRate = exchangeRate.usdToLocalRate;
        console.log(`2. Tasa de Conversión (usdToLocalRate): ${conversionRate}`);

        const selectedPlan = plans.find(p => p.id === watchedPlanId);
        console.log("3. Plan de Suscripción Seleccionado: ", selectedPlan?.name);
        
        const planBasePriceUSD = selectedPlan ? Number(String(selectedPlan.price).replace(/,/g, '')) : 0;
        console.log(`   - Precio Base Plan (USD): $${planBasePriceUSD}`);
        const planBasePriceLocal = planBasePriceUSD * conversionRate;
        console.log(`   - Precio Base Plan (Convertido): ${planBasePriceLocal}`);

        const planFeaturesPriceUSD = selectedPlan?.features?.reduce((acc, feature) => acc + ((Number(String(feature.price).replace(/,/g, '')) || 0)), 0) || 0;
        console.log(`   - Precio Features Plan (USD): $${planFeaturesPriceUSD}`);
        const planFeaturesPriceLocal = planFeaturesPriceUSD * conversionRate;
        console.log(`   - Precio Features Plan (Convertido): ${planFeaturesPriceLocal}`);

        const totalPlanPrice = planBasePriceLocal + planFeaturesPriceLocal;
        console.log(`   - PRECIO TOTAL PLAN (Local): ${totalPlanPrice}`);

        const tagsPrice = watchedTagIds?.reduce((acc, tagId) => {
            const tag = tags.find(t => t.id === tagId);
            const priceUSD = tag ? (Number(String(tag.price).replace(/,/g, '')) || 0) : 0;
            const priceLocal = priceUSD * conversionRate;
            console.log(`4. Etiqueta Especial: ${tag?.name}, Precio USD: $${priceUSD}, Precio Convertido: ${priceLocal}`);
            return acc + priceLocal;
        }, 0) || 0;
        console.log(`   - PRECIO TOTAL ETIQUETAS (Local): ${tagsPrice}`);

        const subtotal = totalPlanPrice + tagsPrice;
        console.log(`5. SUBTOTAL (Local): ${subtotal}`);
        
        const taxRate = (country?.vatRate || 0) / 100;
        console.log(`6. Tasa de Impuesto: ${taxRate * 100}%`);
        
        const taxAmount = subtotal * taxRate;
        console.log(`   - Monto del Impuesto (Local): ${taxAmount}`);
        
        const total = subtotal + taxAmount;
        console.log(`7. TOTAL A PAGAR (Local): ${total}`);
        console.log("--- FIN CÁLCULO DE COSTOS (PASO 6) ---");

        return { subtotal, taxAmount, total };
    }, [watchedPlanId, watchedTagIds, plans, tags, country, exchangeRate]);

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
        await saveListing({ ...listing, ...data });
    };

    const isLoading = loadingData || !exchangeRate || !country;

    if (isLoading) {
        return (
            <div className="space-y-6">
                <p className="text-center text-muted-foreground">Cargando datos de precios y conversión...</p>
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

    const currencyCode = country?.currencyCode || 'USD';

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
                                    value={field.value}
                                    defaultValue={field.value}
                                    className="grid grid-cols-1 md:grid-cols-2 gap-4"
                                >
                                {plans.length > 0 ? plans.map(plan => {
                                    const conversionRate = exchangeRate?.usdToLocalRate || 1;
                                    const basePriceLocal = (Number(String(plan.price).replace(/,/g, '')) || 0) * conversionRate;
                                    const featuresPriceLocal = plan.features?.reduce((acc, feature) => acc + ((Number(String(feature.price).replace(/,/g, '')) || 0) * conversionRate), 0) || 0;
                                    const totalPlanPriceLocal = basePriceLocal + featuresPriceLocal;
                                    
                                    return (
                                     <FormItem key={plan.id}>
                                         <FormControl>
                                            <RadioGroupItem value={plan.id} id={plan.id} className="sr-only" />
                                         </FormControl>
                                         <FormLabel htmlFor={plan.id} className="cursor-pointer font-normal">
                                            <Card className={cn("hover:border-primary", field.value === plan.id && 'border-primary ring-2 ring-primary')}>
                                                <CardHeader>
                                                    <CardTitle className="text-lg">{plan.name}</CardTitle>
                                                    <CardDescription>{plan.description}</CardDescription>
                                                </CardHeader>
                                                 <CardContent>
                                                    <Accordion type="single" collapsible className="w-full">
                                                        <AccordionItem value="item-1" className="border-none">
                                                            <AccordionTrigger className="text-sm py-2 hover:no-underline">Ver Detalles</AccordionTrigger>
                                                            <AccordionContent className="text-xs space-y-2">
                                                                <ul className="space-y-1">
                                                                    <li className="flex justify-between"><span>Precio Base:</span><span>{formatCurrency(basePriceLocal, currencyCode)}</span></li>
                                                                    {plan.features?.map((feature, idx) => (
                                                                        <li key={idx} className="flex justify-between">
                                                                            <span>{feature.name}:</span>
                                                                            <span>{formatCurrency((Number(String(feature.price).replace(/,/g, '')) || 0) * conversionRate, currencyCode)}</span>
                                                                        </li>
                                                                    ))}
                                                                </ul>
                                                                {plan.informationalItems && plan.informationalItems.length > 0 && (
                                                                    <>
                                                                        <Separator className="my-2"/>
                                                                        <ul className="list-disc pl-4 space-y-1">
                                                                            {plan.informationalItems.map((item, idx) => <li key={idx}>{item}</li>)}
                                                                        </ul>
                                                                    </>
                                                                )}
                                                            </AccordionContent>
                                                        </AccordionItem>
                                                    </Accordion>
                                                 </CardContent>
                                                 <Separator />
                                                 <CardFooter className="p-4 flex justify-between items-center">
                                                    <span className="font-semibold">Precio Total</span>
                                                    <span className="text-lg font-bold text-primary">{formatCurrency(totalPlanPriceLocal, currencyCode)}</span>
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
                                            <p className="font-semibold">{formatCurrency((Number(String(tag.price).replace(/,/g, '')) || 0) * (exchangeRate?.usdToLocalRate || 1), currencyCode)}</p>
                                        </div>
                                    </FormItem>
                                )
                                }}
                            />
                        )) : <p className="text-sm text-muted-foreground">No hay etiquetas especiales disponibles.</p>}
                     </div>
                </div>

                <Card className="bg-muted/50">
                    <CardHeader>
                        <CardTitle>Resumen del Costo de Publicación</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">Subtotal (Plan + Mejoras)</span>
                            <span>{formatCurrency(subtotal, currencyCode)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">Impuesto ({country?.vatRate || 0}%)</span>
                            <span>{formatCurrency(taxAmount, currencyCode)}</span>
                        </div>
                        <Separator className="my-2 bg-muted-foreground/20" />
                        <div className="flex justify-between font-bold text-lg">
                            <span>Total de Publicación</span>
                            <span>{formatCurrency(total, currencyCode)}</span>
                        </div>
                    </CardContent>
                </Card>

                <div className="flex flex-col md:flex-row gap-2 md:justify-between pt-4">
                    <Button type="button" variant="outline" onClick={prevStep} disabled={isSaving} className="w-full md:w-auto">
                        Anterior: Ubicación
                    </Button>
                    <Button type="submit" disabled={isSaving} className="w-full md:w-auto">
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                        {isEditing ? 'Actualizar Anuncio' : 'Guardar Borrador'}
                    </Button>
                </div>
            </form>
        </Form>
    );
}
