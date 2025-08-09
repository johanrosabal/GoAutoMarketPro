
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
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { AnimatedBadge } from "@/components/ui/animated-badge";
import { Separator } from "@/components/ui/separator";
import { Bot } from "lucide-react";

const upgradesSchema = z.object({
  subscriptionPlanId: z.string().min(1, "Debes seleccionar un plan de suscripción."),
  specialTagIds: z.array(z.string()).optional(),
});

type UpgradesFormValues = z.infer<typeof upgradesSchema>;

const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
};

export function Step5Upgrades() {
    const { listing, prevStep, nextStep, updateListing, showAutocomplete } = useVehicleWizard();
    const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
    const [tags, setTags] = useState<SpecialTag[]>([]);
    const [loading, setLoading] = useState(true);

    const form = useForm<UpgradesFormValues>({
        resolver: zodResolver(upgradesSchema),
        defaultValues: {
            subscriptionPlanId: listing.subscriptionPlanId || "",
            specialTagIds: listing.specialTagIds || [],
        },
    });
    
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

        const unsubPlans = onSnapshot(plansQuery, (snapshot) => {
            const planList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as SubscriptionPlan))
                .filter(p => !p.disabled);
            setPlans(planList);
            
            // Set default plan if not already set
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

        // A simple check to stop loading
        const timer = setTimeout(() => setLoading(false), 1000);

        return () => {
            unsubPlans();
            unsubTags();
            clearTimeout(timer);
        };
    }, [listing.vehicleTypeId, form]);

    const onSubmit = (data: UpgradesFormValues) => {
        updateListing(data);
        // This would be the last step before summary/payment, so for now we can just log it
        console.log("Final Listing Data:", { ...listing, ...data });
        // nextStep(); 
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
                        <Button type="button" variant="outline">
                            <Bot className="mr-2 h-4 w-4" />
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
                                {plans.length > 0 ? plans.map(plan => (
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
                                                        <p className="text-lg font-bold text-primary">{formatCurrency(plan.price)}</p>
                                                    </div>
                                                </CardHeader>
                                            </Card>
                                         </FormLabel>
                                     </FormItem>
                                )) : <p className="text-sm text-muted-foreground">No hay planes de suscripción para este tipo de vehículo.</p>}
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
                    <Button type="button" variant="outline" onClick={prevStep}>
                        Anterior: Galería
                    </Button>
                    <Button type="submit">
                        Siguiente: Resumen
                    </Button>
                </div>
            </form>
        </Form>
    );
}
