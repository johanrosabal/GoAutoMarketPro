
"use client";

import * as React from "react";
import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { collection, onSnapshot, query, where, deleteDoc, doc, updateDoc, writeBatch } from "firebase/firestore";
import { useAuthState } from "react-firebase-hooks/auth";

import { db, auth, storage } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  MoreHorizontal,
  PlusCircle,
  Pencil,
  Trash2,
  Eye,
  CheckCircle,
  Ban,
  FileText,
  CreditCard,
  ShoppingCart
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import type { NewVehicleListing, Country, SubscriptionPlan, VehicleFeature, AdditionalFeature, Location, Brand, Model, VehicleType, VehicleCondition, GalleryView } from "@/lib/types";
import { deleteObject, ref } from "firebase/storage";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";


interface Vehicle extends Partial<NewVehicleListing> {
    id: string;
    locationIds?: string[];
}


export default function VehiclesPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [user, authLoading] = useAuthState(auth);

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [subscriptionPlans, setSubscriptionPlans] = useState<SubscriptionPlan[]>([]);
  const [vehicleFeatures, setVehicleFeatures] = useState<VehicleFeature[]>([]);
  const [additionalFeatures, setAdditionalFeatures] = useState<AdditionalFeature[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [models, setModels] = useState<Model[]>([]);
  const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([]);
  const [vehicleConditions, setVehicleConditions] = useState<VehicleCondition[]>([]);
  const [galleryViews, setGalleryViews] = useState<GalleryView[]>([]);
  const [selectedVehicleIds, setSelectedVehicleIds] = useState<string[]>([]);
  
  const [loading, setLoading] = useState(true);

  const [vehicleToDelete, setVehicleToDelete] = useState<Vehicle | null>(null);
  const [vehicleToToggle, setVehicleToToggle] = useState<Vehicle | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [selectedVehicleDetails, setSelectedVehicleDetails] = useState<Vehicle | null>(null);
  const [fullScreenImage, setFullScreenImage] = useState<{url: string, title: string} | null>(null);


   useEffect(() => {
    if (authLoading) {
      return;
    }
    if (!user) {
      router.push("/login");
      return;
    }
    
    setLoading(true);

    const collectionsToLoad: { name: string, setter: React.Dispatch<React.SetStateAction<any[]>>, queryFn?: () => any }[] = [
        { name: "vehicles", setter: setVehicles, queryFn: () => query(collection(db, "vehicles"), where("sellerId", "==", user.uid)) },
        { name: "countries", setter: setCountries },
        { name: "subscriptionPlans", setter: setSubscriptionPlans },
        { name: "vehicleFeatures", setter: setVehicleFeatures },
        { name: "additionalFeatures", setter: setAdditionalFeatures },
        { name: "locations", setter: setLocations },
        { name: "brands", setter: setBrands },
        { name: "models", setter: setModels },
        { name: "vehicleTypes", setter: setVehicleTypes },
        { name: "vehicleConditions", setter: setVehicleConditions },
        { name: "galleryViews", setter: setGalleryViews },
    ];

    const unsubs = collectionsToLoad.map(({ name, setter, queryFn }) => {
        const q = queryFn ? queryFn() : query(collection(db, name));
        return onSnapshot(q, 
            (snap) => {
                const list = snap.docs.map((d: any) => ({ ...d.data(), id: d.id }));
                setter(list);
            },
            (error) => {
                console.error(`Error fetching ${name}:`, error);
                toast({ variant: "destructive", title: `Error de Carga`, description: `No se pudieron obtener los datos de ${name}.` });
            }
        );
    });

    Promise.all(unsubs.map((_, index) => {
        const q = collectionsToLoad[index].queryFn ? collectionsToLoad[index].queryFn() : query(collection(db, collectionsToLoad[index].name));
        return new Promise(resolve => {
            const tempUnsub = onSnapshot(q, () => {
                resolve(true);
                tempUnsub();
            }, () => resolve(true));
        });
    })).then(() => {
        setLoading(false);
    });

    return () => unsubs.forEach(unsub => unsub());

  }, [user, authLoading, router, toast]);


  const countriesMap = useMemo(() => new Map(countries.map(country => [country.id, country])), [countries]);
  const plansMap = useMemo(() => new Map(subscriptionPlans.map(plan => [plan.id, plan])), [subscriptionPlans]);
  const vehicleFeaturesMap = useMemo(() => new Map(vehicleFeatures.map(f => [f.id, f])), [vehicleFeatures]);
  const additionalFeaturesMap = useMemo(() => {
      const map = new Map<string, { groupName: string; optionName: string }>();
      additionalFeatures.forEach(group => {
          (group.options || []).forEach(option => {
              map.set(`${group.id}::${option.value}`, { groupName: group.name, optionName: option.value });
          });
      });
      return map;
  }, [additionalFeatures]);
  const locationsMap = useMemo(() => new Map(locations.map(l => [l.id, l.name])), [locations]);
  const brandsMap = useMemo(() => new Map(brands.map(b => [b.id, b.name])), [brands]);
  const modelsMap = useMemo(() => new Map(models.map(m => [m.id, m.name])), [models]);
  const vehicleTypesMap = useMemo(() => new Map(vehicleTypes.map(vt => [vt.id, vt.name])), [vehicleTypes]);
  const vehicleConditionsMap = useMemo(() => new Map(vehicleConditions.map(vc => [vc.value, vc.name])), [vehicleConditions]);
  const galleryViewsMap = useMemo(() => new Map(galleryViews.map(view => [view.id, view.name])), [galleryViews]);
  
  const handleEditVehicle = (vehicleId: string) => {
    router.push(`/dashboard/vehicles/new?id=${vehicleId}`);
  };

  const handleDeleteVehicle = async () => {
    if (!vehicleToDelete) return;
    
    try {
        if (vehicleToDelete.gallery) {
            for (const viewId in vehicleToDelete.gallery) {
                const imageUrl = vehicleToDelete.gallery[viewId] as string;
                if(imageUrl && imageUrl.includes('firebasestorage.googleapis.com')) {
                    const imageRef = ref(storage, imageUrl);
                    await deleteObject(imageRef).catch(err => {
                        if (err.code === 'storage/object-not-found') {
                            console.warn(`Image not found, skipping deletion: ${imageUrl}`);
                        } else {
                            throw err;
                        }
                    });
                }
            }
        }

        await deleteDoc(doc(db, "vehicles", vehicleToDelete.id));

        toast({
            title: "Vehículo Eliminado",
            description: "El listado ha sido eliminado exitosamente.",
        });

    } catch(error) {
        console.error("Error deleting vehicle:", error);
        toast({
            variant: "destructive",
            title: "Error al Eliminar",
            description: "No se pudo eliminar el vehículo.",
        });
    } finally {
        setVehicleToDelete(null);
    }
  };
  
    const handleToggleActive = async () => {
    if (!vehicleToToggle) return;
    const currentStatus = vehicleToToggle.status;
    const newStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    
    try {
      await updateDoc(doc(db, "vehicles", vehicleToToggle.id), { status: newStatus });
      toast({
        title: "Estado Actualizado",
        description: `El vehículo ha sido marcado como ${newStatus === 'ACTIVE' ? 'Activo' : 'Inactivo'}.`,
      });
    } catch (error) {
      console.error("Error toggling vehicle status:", error);
      toast({
        variant: "destructive",
        title: "Error al Actualizar",
        description: "No se pudo cambiar el estado del vehículo.",
      });
    } finally {
      setVehicleToToggle(null);
    }
  };


  const getStatusVariant = (status: string) => {
    switch (status) {
        case "ACTIVE": return "default";
        case "DRAFT": return "secondary";
        case "PENDING_PAYMENT": return "destructive";
        case "INACTIVE": return "outline";
        case "SOLD": return "outline";
        default: return "outline";
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
        case "ACTIVE": return "Activo";
        case "DRAFT": return "Borrador";
        case "PENDING_PAYMENT": return "Pendiente de Pago";
        case "INACTIVE": return "Inactivo";
        case "SOLD": return "Vendido";
        default: return "Desconocido";
    }
  };

  const draftVehicles = useMemo(() => vehicles.filter(v => v.status === 'DRAFT'), [vehicles]);
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedVehicleIds(draftVehicles.map(v => v.id));
    } else {
      setSelectedVehicleIds([]);
    }
  };

  const selectedVehiclesForCheckout = useMemo(() => {
    return vehicles.filter(v => selectedVehicleIds.includes(v.id));
  }, [vehicles, selectedVehicleIds]);

  const checkoutSubtotal = useMemo(() => {
    return selectedVehiclesForCheckout.reduce((total, vehicle) => {
        const plan = vehicle.subscriptionPlanId ? plansMap.get(vehicle.subscriptionPlanId) : null;
        return total + (plan?.price || 0);
    }, 0);
  }, [selectedVehiclesForCheckout, plansMap]);

  const checkoutTaxes = useMemo(() => checkoutSubtotal * 0.13, [checkoutSubtotal]); // 13% tax simulation
  const checkoutTotal = useMemo(() => checkoutSubtotal + checkoutTaxes, [checkoutSubtotal, checkoutTaxes]);

  const handleConfirmPayment = async () => {
      const batch = writeBatch(db);
      selectedVehiclesForCheckout.forEach(vehicle => {
          const docRef = doc(db, "vehicles", vehicle.id);
          batch.update(docRef, { status: "ACTIVE" });
      });

      try {
        await batch.commit();
        toast({
            title: "¡Pago Exitoso!",
            description: `${selectedVehiclesForCheckout.length} anuncio(s) ha(n) sido publicado(s).`
        });
        setIsCheckoutOpen(false);
        setSelectedVehicleIds([]);
      } catch (error) {
           console.error("Error activating listings:", error);
           toast({
               variant: "destructive",
               title: "Error al Publicar",
               description: "No se pudieron activar los anuncios. Por favor, contacta a soporte."
           });
      }
  }

  return (
    <div id="vehicles-page" className="space-y-8">
       <div id="vehicles-header" className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Mis Vehículos</h1>
          <p className="text-muted-foreground">
            Gestiona tus listados de vehículos.
          </p>
        </div>
        <div className="flex items-center gap-2">
            {selectedVehicleIds.length > 0 && (
                 <Button onClick={() => setIsCheckoutOpen(true)}>
                    <ShoppingCart className="mr-2 h-4 w-4" />
                    Ir a Pagar ({selectedVehicleIds.length}) Anuncio(s)
                </Button>
            )}
            <Button id="add-vehicle-button" onClick={() => router.push('/dashboard/vehicles/new')}>
            <PlusCircle className="mr-2 h-4 w-4" /> Añadir Vehículo
            </Button>
        </div>
      </div>

      <Card id="vehicle-listings-card">
        <CardHeader>
          <CardTitle>Listados de Vehículos</CardTitle>
          <CardDescription>
            Aquí están tus anuncios. Selecciona los que están en 'Borrador' que deseas pagar y publicar.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table id="vehicles-table">
            <TableHeader>
              <TableRow>
                 <TableHead className="w-[50px]">
                    <Checkbox
                        checked={selectedVehicleIds.length > 0 && selectedVehicleIds.length === draftVehicles.length && draftVehicles.length > 0}
                        onCheckedChange={(checked) => handleSelectAll(!!checked)}
                        aria-label="Seleccionar todo"
                        disabled={draftVehicles.length === 0}
                    />
                 </TableHead>
                <TableHead className="hidden w-[100px] sm:table-cell">
                  <span className="sr-only">Imagen</span>
                </TableHead>
                <TableHead>Título</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="hidden md:table-cell">Precio</TableHead>
                <TableHead className="hidden md:table-cell">Plan</TableHead>
                <TableHead className="hidden md:table-cell">
                  Creado en
                </TableHead>
                <TableHead>
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({length: 3}).map((_, i) => (
                    <TableRow key={i}>
                         <TableCell><Skeleton className="h-4 w-4"/></TableCell>
                         <TableCell className="hidden sm:table-cell">
                            <Skeleton className="h-16 w-16 rounded-md" />
                         </TableCell>
                         <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                         <TableCell><Skeleton className="h-6 w-24 rounded-full" /></TableCell>
                         <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-24" /></TableCell>
                         <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-20" /></TableCell>
                         <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-28" /></TableCell>
                         <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                    </TableRow>
                ))
              ) : vehicles.length === 0 ? (
                <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center">
                        No has publicado ningún vehículo todavía.
                    </TableCell>
                </TableRow>
              ) : (
                vehicles.map(vehicle => {
                  const country = vehicle.countryId ? countriesMap.get(vehicle.countryId) : null;
                  
                   const formattedPrice = new Intl.NumberFormat('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    }).format(vehicle.price || 0);

                  const priceString = `${country?.currencySymbol || '$'}${formattedPrice}`;
                  const plan = vehicle.subscriptionPlanId ? plansMap.get(vehicle.subscriptionPlanId)?.name : 'N/A';
                  const isSelectable = vehicle.status === 'DRAFT';

                  return (
                <TableRow key={vehicle.id} id={`vehicle-row-${vehicle.id}`} data-state={selectedVehicleIds.includes(vehicle.id) && "selected"}>
                  <TableCell>
                    {isSelectable && (
                        <Checkbox
                             checked={selectedVehicleIds.includes(vehicle.id)}
                            onCheckedChange={(checked) => {
                                setSelectedVehicleIds(
                                checked
                                    ? [...selectedVehicleIds, vehicle.id]
                                    : selectedVehicleIds.filter((id) => id !== vehicle.id)
                                );
                            }}
                            aria-label={`Seleccionar ${vehicle.title}`}
                        />
                    )}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <Image
                      alt={vehicle.title || "Vehicle image"}
                      className="aspect-square rounded-md object-cover"
                      height="64"
                      src={Object.values(vehicle.gallery || {})[0] || 'https://placehold.co/64x64.png'}
                      width="64"
                      data-ai-hint="car"
                    />
                  </TableCell>
                  <TableCell className="font-medium">{vehicle.title}</TableCell>
                  <TableCell>
                    <Badge variant={getStatusVariant(vehicle.status || "") as any}>{getStatusLabel(vehicle.status || "")}</Badge>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">{priceString}</TableCell>
                  <TableCell className="hidden md:table-cell">{plan}</TableCell>
                  <TableCell className="hidden md:table-cell">
                    {vehicle.createdAt?.seconds ? new Date(vehicle.createdAt.seconds * 1000).toLocaleDateString() : 'N/A'}
                  </TableCell>
                  <TableCell>
                    <AlertDialog>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            id={`vehicle-actions-button-${vehicle.id}`}
                            aria-haspopup="true"
                            size="icon"
                            variant="ghost"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Menú</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                           <DropdownMenuItem onSelect={() => { setSelectedVehicleDetails(vehicle); setIsDetailsOpen(true); }}>
                                <Eye className="mr-2 h-4 w-4" />Detalles
                            </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => handleEditVehicle(vehicle.id)}><Pencil className="mr-2 h-4 w-4" />Editar</DropdownMenuItem>
                           <AlertDialogTrigger asChild>
                              <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setVehicleToToggle(vehicle); }}>
                                  {vehicle.status === 'ACTIVE' ? <Ban className="mr-2 h-4 w-4" /> : <CheckCircle className="mr-2 h-4 w-4" />}
                                  {vehicle.status === 'ACTIVE' ? 'Desactivar' : 'Activar'}
                              </DropdownMenuItem>
                          </AlertDialogTrigger>
                          <AlertDialogTrigger asChild>
                            <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setVehicleToDelete(vehicle); }} className="text-destructive">
                                <Trash2 className="mr-2 h-4 w-4" />Eliminar
                            </DropdownMenuItem>
                          </AlertDialogTrigger>
                        </DropdownMenuContent>
                      </DropdownMenu>
                       <AlertDialogContent>
                            {vehicleToDelete && (
                                <>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                    Esta acción no se puede deshacer. Esto eliminará permanentemente el anuncio para <span className="font-bold">{vehicleToDelete?.title}</span>.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel onClick={() => setVehicleToDelete(null)}>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction onClick={handleDeleteVehicle}>Continuar</AlertDialogAction>
                                </AlertDialogFooter>
                                </>
                            )}
                             {vehicleToToggle && (
                                <>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Confirmar Acción</AlertDialogTitle>
                                    <AlertDialogDescription>
                                    ¿Estás seguro de que quieres {vehicleToToggle.status === 'ACTIVE' ? 'desactivar' : 'activar'} el anuncio <span className="font-bold">{vehicleToToggle?.title}</span>?
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel onClick={() => setVehicleToToggle(null)}>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction onClick={handleToggleActive}>Confirmar</AlertDialogAction>
                                </AlertDialogFooter>
                                </>
                            )}
                        </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              )})
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={isCheckoutOpen} onOpenChange={setIsCheckoutOpen}>
        <DialogContent className="sm:max-w-lg">
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><ShoppingCart className="h-6 w-6"/> Carrito de Compras</DialogTitle>
                <DialogDescription>
                    Revisa tu pedido y procede al pago para publicar tus anuncios.
                </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
                <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                    <h4 className="font-semibold text-sm">Resumen del Pedido</h4>
                    {selectedVehiclesForCheckout.map(vehicle => {
                        const plan = vehicle.subscriptionPlanId ? plansMap.get(vehicle.subscriptionPlanId) : null;
                        return (
                            <div key={vehicle.id} className="flex justify-between items-center text-sm">
                                <span className="truncate pr-4">{vehicle.title}</span>
                                <span className="font-mono">{plan ? `$${plan.price.toFixed(2)}` : '$0.00'}</span>
                            </div>
                        )
                    })}
                </div>
                <Separator />
                <div className="space-y-1 text-sm">
                     <div className="flex justify-between"><span>Subtotal</span><span className="font-mono">${checkoutSubtotal.toFixed(2)}</span></div>
                     <div className="flex justify-between text-muted-foreground"><span>Impuestos (13%)</span><span className="font-mono">${checkoutTaxes.toFixed(2)}</span></div>
                </div>
                <Separator />
                <div className="flex justify-between items-center font-bold text-lg">
                    <span>Total a Pagar</span>
                    <span className="font-mono">${checkoutTotal.toFixed(2)}</span>
                </div>
                 <Separator />
                <div>
                     <h4 className="font-semibold text-sm mb-2">Método de Pago</h4>
                     <div className="flex items-center gap-4 p-3 border rounded-md bg-muted/50">
                        <CreditCard className="h-6 w-6 text-muted-foreground"/>
                        <p className="text-sm text-muted-foreground">La funcionalidad de pago se implementará próximamente.</p>
                     </div>
                </div>
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={() => setIsCheckoutOpen(false)}>Cancelar</Button>
                <Button onClick={handleConfirmPayment}>Finalizar Compra</Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{selectedVehicleDetails?.title}</DialogTitle>
            <DialogDescription>
                Detalles completos del anuncio.
            </DialogDescription>
          </DialogHeader>
          {selectedVehicleDetails && (
            <Tabs defaultValue="general" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger value="general">General</TabsTrigger>
                    <TabsTrigger value="gallery">Galería</TabsTrigger>
                    <TabsTrigger value="features">Características</TabsTrigger>
                    <TabsTrigger value="location">Ubicación</TabsTrigger>
                </TabsList>
                <div className="max-h-[60vh] overflow-y-auto pr-4 mt-4">
                    <TabsContent value="general" className="space-y-4">
                        <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                            <p className="font-semibold">Marca:</p><p>{brandsMap.get(selectedVehicleDetails.brandId || '') || 'N/A'}</p>
                            <p className="font-semibold">Modelo:</p><p>{modelsMap.get(selectedVehicleDetails.modelId || '') || 'N/A'}</p>
                            <p className="font-semibold">Tipo:</p><p>{vehicleTypesMap.get(selectedVehicleDetails.vehicleTypeId || '') || 'N/A'}</p>
                            <p className="font-semibold">Precio:</p><p>{countriesMap.get(selectedVehicleDetails.countryId || '')?.currencySymbol} {new Intl.NumberFormat('en-US').format(selectedVehicleDetails.price || 0)} {selectedVehicleDetails.negotiable ? '(Negociable)' : ''}</p>
                            <p className="font-semibold">Año:</p><p>{selectedVehicleDetails.year}</p>
                            <p className="font-semibold">Condición:</p><p>{vehicleConditionsMap.get(selectedVehicleDetails.condition || '') || selectedVehicleDetails.condition}</p>
                            <p className="font-semibold">Plan:</p><p>{plansMap.get(selectedVehicleDetails.subscriptionPlanId || '')?.name || 'N/A'}</p>
                        </div>
                        <Separator />
                        <div>
                            <h4 className="font-semibold mb-2">Descripción del Vendedor</h4>
                            <p className="text-sm text-muted-foreground">{selectedVehicleDetails.sellerDescription || 'No hay descripción adicional.'}</p>
                        </div>
                    </TabsContent>
                    <TabsContent value="gallery">
                         <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                            {Object.entries(selectedVehicleDetails.gallery || {}).map(([key, url]) => (
                                <div key={key} className="space-y-2">
                                    <button 
                                        onClick={() => setFullScreenImage({ url: url as string, title: galleryViewsMap.get(key) || 'Imagen' })}
                                        className="relative group aspect-video w-full block border rounded-md overflow-hidden"
                                    >
                                        <Image src={url as string} alt={`Vista ${galleryViewsMap.get(key) || key}`} fill className="object-cover group-hover:scale-105 transition-transform duration-300" />
                                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                            <p className="text-white font-semibold">Ver Completa</p>
                                        </div>
                                    </button>
                                    <p className="text-center text-sm font-medium">{galleryViewsMap.get(key) || 'Vista'}</p>
                                </div>
                            ))}
                        </div>
                    </TabsContent>
                    <TabsContent value="features" className="space-y-4">
                         <div>
                            <h4 className="font-semibold mb-2 text-base">Características Generales</h4>
                            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                                {selectedVehicleDetails.generalFeatures && Object.entries(selectedVehicleDetails.generalFeatures).map(([key, value]) => {
                                    const feature = vehicleFeaturesMap.get(key);
                                    if (!feature || value === false || !value) return null;
                                    return (
                                        <React.Fragment key={key}>
                                            <p className="font-medium text-muted-foreground">{feature.name}:</p>
                                            <p>{String(value)}</p>
                                        </React.Fragment>
                                    )
                                })}
                            </div>
                        </div>
                        <Separator />
                        <div>
                            <h4 className="font-semibold mb-2 text-base">Características Adicionales</h4>
                             <ul className="list-disc list-inside text-sm grid grid-cols-2 gap-x-4 gap-y-1">
                                {selectedVehicleDetails.additionalFeatureIds?.map(id => {
                                    const feature = additionalFeaturesMap.get(id);
                                    if(!feature) return null;
                                    return <li key={id}>{feature.optionName}</li>
                                })}
                            </ul>
                        </div>
                    </TabsContent>
                    <TabsContent value="location" className="space-y-4">
                         <div>
                            <h4 className="font-semibold mb-2 text-base">Ubicación</h4>
                            <p className="text-sm">{selectedVehicleDetails.locationIds?.map(id => locationsMap.get(id)).filter(Boolean).join(' - ')}</p>
                         </div>
                         {selectedVehicleDetails.locationDetails && (
                            <div>
                                <h4 className="font-semibold mb-2 text-base">Detalles Adicionales de Ubicación</h4>
                                <p className="text-sm text-muted-foreground">{selectedVehicleDetails.locationDetails}</p>
                            </div>
                         )}
                    </TabsContent>
                </div>
            </Tabs>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDetailsOpen(false)}>Cerrar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {fullScreenImage && (
        <Dialog open={!!fullScreenImage} onOpenChange={() => setFullScreenImage(null)}>
          <DialogContent className="sm:max-w-4xl w-full p-2 border-primary border-4">
             <DialogHeader className="sr-only">
                <DialogTitle>{fullScreenImage.title}</DialogTitle>
             </DialogHeader>
             <div className="relative aspect-video w-full">
                <Image src={fullScreenImage.url} alt={fullScreenImage.title} fill className="object-contain" />
             </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
