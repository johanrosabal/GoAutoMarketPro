
"use client";

import { useEffect, useState, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { collection, onSnapshot, query, where, getDocs, writeBatch, doc } from "firebase/firestore";
import { useAuthState } from "react-firebase-hooks/auth";
import { db, auth } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import type { NewVehicleListing, SubscriptionPlan } from "@/lib/types";
import { CreditCard, ArrowLeft } from "lucide-react";
import { Separator } from "@/components/ui/separator";

interface Vehicle extends Partial<NewVehicleListing> {
    id: string;
}

function CheckoutPageContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { toast } = useToast();
    const [user] = useAuthState(auth);

    const [selectedVehicles, setSelectedVehicles] = useState<Vehicle[]>([]);
    const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
    const [loading, setLoading] = useState(true);

    const vehicleIds = useMemo(() => searchParams.get('ids')?.split(',') || [], [searchParams]);

    useEffect(() => {
        if (!user || vehicleIds.length === 0) {
            setLoading(false);
            return;
        }

        const fetchCheckoutData = async () => {
            try {
                const vehiclesQuery = query(collection(db, "vehicles"), where("sellerId", "==", user.uid), where("__name__", "in", vehicleIds));
                const plansQuery = query(collection(db, "subscriptionPlans"));

                const [vehiclesSnapshot, plansSnapshot] = await Promise.all([
                    getDocs(vehiclesQuery),
                    getDocs(plansQuery)
                ]);

                const fetchedVehicles = vehiclesSnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Vehicle));
                const fetchedPlans = plansSnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as SubscriptionPlan));

                setSelectedVehicles(fetchedVehicles);
                setPlans(fetchedPlans);
            } catch (error) {
                console.error("Error fetching checkout data:", error);
                toast({ variant: "destructive", title: "Error", description: "No se pudieron cargar los datos para el pago." });
                router.push('/dashboard/vehicles');
            } finally {
                setLoading(false);
            }
        };

        fetchCheckoutData();

    }, [user, vehicleIds, router, toast]);

    const plansMap = useMemo(() => new Map(plans.map(plan => [plan.id, plan])), [plans]);

    const checkoutSubtotal = useMemo(() => {
        return selectedVehicles.reduce((total, vehicle) => {
            const plan = vehicle.subscriptionPlanId ? plansMap.get(vehicle.subscriptionPlanId) : null;
            return total + (plan?.price || 0);
        }, 0);
    }, [selectedVehicles, plansMap]);

    const checkoutTaxes = useMemo(() => checkoutSubtotal * 0.13, [checkoutSubtotal]); // 13% tax simulation
    const checkoutTotal = useMemo(() => checkoutSubtotal + checkoutTaxes, [checkoutSubtotal, checkoutTaxes]);
    
    const handleConfirmPayment = async () => {
      const batch = writeBatch(db);
      selectedVehicles.forEach(vehicle => {
          const docRef = doc(db, "vehicles", vehicle.id);
          batch.update(docRef, { status: "ACTIVE" });
      });

      try {
        await batch.commit();
        toast({
            title: "¡Pago Exitoso!",
            description: `${selectedVehicles.length} anuncio(s) ha(n) sido publicado(s).`
        });
        router.push('/dashboard/vehicles');
      } catch (error) {
           console.error("Error activating listings:", error);
           toast({
               variant: "destructive",
               title: "Error al Publicar",
               description: "No se pudieron activar los anuncios. Por favor, contacta a soporte."
           });
      }
    };
    
    if (loading) {
        return <div className="space-y-4">
            <Skeleton className="h-8 w-1/4"/>
            <Skeleton className="h-40 w-full"/>
            <Skeleton className="h-40 w-full"/>
        </div>
    }

    return (
        <div className="max-w-4xl mx-auto">
             <Button variant="ghost" onClick={() => router.push('/dashboard/vehicles')} className="mb-4">
                <ArrowLeft className="mr-2 h-4 w-4"/>
                Volver a Mis Vehículos
            </Button>
            <div className="grid md:grid-cols-3 gap-8">
                <div className="md:col-span-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>Resumen del Pedido</CardTitle>
                            <CardDescription>Estos anuncios se publicarán una vez que se complete el pago.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                           {selectedVehicles.map(vehicle => {
                                const plan = vehicle.subscriptionPlanId ? plansMap.get(vehicle.subscriptionPlanId) : null;
                                return (
                                    <div key={vehicle.id} className="flex justify-between items-center p-3 border rounded-md">
                                        <div>
                                            <p className="font-medium">{vehicle.title}</p>
                                            <p className="text-sm text-muted-foreground">{plan?.name || 'Plan no encontrado'}</p>
                                        </div>
                                        <p className="font-mono text-lg">{plan ? `$${plan.price.toFixed(2)}` : '$0.00'}</p>
                                    </div>
                                )
                           })}
                        </CardContent>
                    </Card>
                </div>

                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Total a Pagar</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                             <div className="space-y-1 text-sm">
                                <div className="flex justify-between"><span>Subtotal</span><span className="font-mono">${checkoutSubtotal.toFixed(2)}</span></div>
                                <div className="flex justify-between text-muted-foreground"><span>Impuestos (13%)</span><span className="font-mono">${checkoutTaxes.toFixed(2)}</span></div>
                            </div>
                            <Separator />
                            <div className="flex justify-between items-center font-bold text-lg">
                                <span>Total</span>
                                <span className="font-mono">${checkoutTotal.toFixed(2)}</span>
                            </div>
                        </CardContent>
                    </Card>

                     <Card>
                        <CardHeader>
                            <CardTitle>Método de Pago</CardTitle>
                        </CardHeader>
                        <CardContent>
                             <div className="flex items-center gap-4 p-3 border rounded-md bg-muted/50">
                                <CreditCard className="h-6 w-6 text-muted-foreground"/>
                                <p className="text-sm text-muted-foreground">La funcionalidad de pago se implementará próximamente.</p>
                             </div>
                        </CardContent>
                    </Card>
                    
                    <Button onClick={handleConfirmPayment} className="w-full text-lg h-12">Finalizar Compra</Button>
                </div>
            </div>
        </div>
    )
}

export default function CheckoutPage() {
    return (
        <Suspense fallback={<div>Cargando Carrito...</div>}>
            <CheckoutPageContent />
        </Suspense>
    )
}

