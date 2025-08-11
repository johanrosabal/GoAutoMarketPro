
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
  CardFooter,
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
  ShoppingCart,
  Car,
  Calendar,
  Tag,
  Gauge,
  MapPin,
  Wrench,
  Sparkles,
  Info,
  icons as lucideIcons,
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
import type { NewVehicleListing, Country, SubscriptionPlan, VehicleFeature, AdditionalFeature, Location, Brand, Model, VehicleType, VehicleCondition, GalleryView, SpecialTag } from "@/lib/types";
import { deleteObject, ref } from "firebase/storage";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { useShoppingCart } from "@/hooks/use-shopping-cart";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

interface Vehicle extends Partial<NewVehicleListing> {
    id: string;
    locationIds?: string[];
}


export default function VehiclesPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [user, authLoading] = useAuthState(auth);
  const { cartItems, toggleItem, clearCart } = useShoppingCart();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [subscriptionPlans, setSubscriptionPlans] = useState<SubscriptionPlan[]>([]);
  const [vehicleFeatures, setVehicleFeatures] = useState<VehicleFeature[]>([]);
  const [featureCategories, setFeatureCategories] = useState<any[]>([]);
  const [additionalFeatures, setAdditionalFeatures] = useState<AdditionalFeature[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [models, setModels] = useState<Model[]>([]);
  const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([]);
  const [vehicleConditions, setVehicleConditions] = useState<VehicleCondition[]>([]);
  const [galleryViews, setGalleryViews] = useState<GalleryView[]>([]);
  const [specialTags, setSpecialTags] = useState<SpecialTag[]>([]);
  
  const [loading, setLoading] = useState(true);

  const [vehicleToDelete, setVehicleToDelete] = useState<Vehicle | null>(null);
  const [vehicleToToggle, setVehicleToToggle] = useState<Vehicle | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedVehicleDetails, setSelectedVehicleDetails] = useState<Vehicle | null>(null);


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
        { name: "featureCategories", setter: setFeatureCategories },
        { name: "additionalFeatures", setter: setAdditionalFeatures },
        { name: "locations", setter: setLocations },
        { name: "brands", setter: setBrands },
        { name: "models", setter: setModels },
        { name: "vehicleTypes", setter: setVehicleTypes },
        { name: "vehicleConditions", setter: setVehicleConditions },
        { name: "galleryViews", setter: setGalleryViews },
        { name: "specialTags", setter: setSpecialTags },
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
  
  const additionalFeaturesGroupsMap = useMemo(() => new Map(additionalFeatures.map(f => [f.id, f])), [additionalFeatures]);
  const featureCategoriesMap = useMemo(() => new Map(featureCategories.map(fc => [fc.id, fc.name])), [featureCategories]);
  const specialTagsMap = useMemo(() => new Map(specialTags.map(tag => [tag.id, tag])), [specialTags]);


  const groupedAdditionalFeatures = useMemo(() => {
    if (!selectedVehicleDetails?.additionalFeatureIds) return new Map<string, string[]>();
    
    const allFeatureGroups: AdditionalFeature[] = Array.from(additionalFeaturesGroupsMap.values());
    const grouped = new Map<string, string[]>();

    selectedVehicleDetails.additionalFeatureIds.forEach(featureId => {
      const [groupId, optionValue] = featureId.split('::');
      if (!groupId || !optionValue) return;

      const group = allFeatureGroups.find(g => g.id === groupId);
      if (!group) return;

      const categoryId = (group as any).categoryId; // Assuming categoryId is part of the data
      const categoryName = featureCategoriesMap.get(categoryId) || 'Otras Características';
      
      if (!grouped.has(categoryName)) {
        grouped.set(categoryName, []);
      }
      grouped.get(categoryName)?.push(optionValue);
    });
    
    return grouped;
  }, [selectedVehicleDetails?.additionalFeatureIds, additionalFeaturesGroupsMap, featureCategoriesMap]);


  const locationsMap = useMemo(() => new Map(locations.map(l => [l.id, l])), [locations]);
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
  
  const { drafts, published } = useMemo(() => {
    const drafts = vehicles.filter(v => v.status === 'DRAFT' || v.status === 'PENDING_PAYMENT');
    const published = vehicles.filter(v => v.status !== 'DRAFT' && v.status !== 'PENDING_PAYMENT');
    return { drafts, published };
  }, [vehicles]);
  
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      drafts.forEach(v => {
        if (!cartItems.includes(v.id)) {
          toggleItem(v.id);
        }
      });
    } else {
      clearCart();
    }
  };
  
  const handleGoToCheckout = () => {
      if(cartItems.length === 0) return;
      const query = new URLSearchParams({ ids: cartItems.join(',') });
      router.push(`/dashboard/checkout?${query.toString()}`);
  }
  
  const parseAndFormatPrice = (price: any) => {
    if (price === null || price === undefined) return '0.00';
    const num = parseFloat(String(price).replace(/,/g, ''));
    if (isNaN(num)) return '0.00';
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  };
  
  const formatCurrency = (amount: number, currencySymbol = '$') => {
    return `${currencySymbol}${new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount)}`;
  };
  
  const cartTotal = useMemo(() => {
    return cartItems.reduce((total, itemId) => {
      const vehicle = vehicles.find(v => v.id === itemId);
      if (!vehicle) return total;
      
      const plan = vehicle.subscriptionPlanId ? plansMap.get(vehicle.subscriptionPlanId) : null;
      const planPrice = plan ? Number(String(plan.price).replace(/,/g, '')) : 0;
      
      const tagsPrice = vehicle.specialTagIds?.reduce((tagTotal, tagId) => {
        const tag = specialTagsMap.get(tagId);
        return tagTotal + (tag ? Number(String(tag.price).replace(/,/g, '')) : 0);
      }, 0) || 0;
      
      return total + planPrice + tagsPrice;
    }, 0);
  }, [cartItems, vehicles, plansMap, specialTagsMap]);


  const VehicleTable = ({ vehicleList }: { vehicleList: Vehicle[] }) => (
    <Table>
      <TableHeader>
        <TableRow>
          {vehicleList.some(v => v.status === 'DRAFT' || v.status === 'PENDING_PAYMENT') && (
            <TableHead className="w-[50px]">
              <Checkbox
                  checked={cartItems.length > 0 && cartItems.length === drafts.length && drafts.length > 0}
                  onCheckedChange={(checked) => handleSelectAll(!!checked)}
                  aria-label="Seleccionar todo"
                  disabled={drafts.length === 0}
              />
            </TableHead>
          )}
          <TableHead className="hidden w-[100px] sm:table-cell"><span className="sr-only">Imagen</span></TableHead>
          <TableHead>Título</TableHead>
          <TableHead>Estado</TableHead>
          <TableHead className="hidden md:table-cell">Precio</TableHead>
          <TableHead className="hidden md:table-cell">Monto Total</TableHead>
          <TableHead className="hidden md:table-cell">Creado en</TableHead>
          <TableHead><span className="sr-only">Acciones</span></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {vehicleList.length === 0 ? (
          <TableRow><TableCell colSpan={8} className="h-24 text-center">No hay vehículos en esta sección.</TableCell></TableRow>
        ) : (
          vehicleList.map(vehicle => {
            const country = vehicle.countryId ? countriesMap.get(vehicle.countryId) : null;
            const priceString = `${country?.currencySymbol || '$'}${parseAndFormatPrice(vehicle.price)}`;
            const plan = vehicle.subscriptionPlanId ? plansMap.get(vehicle.subscriptionPlanId) : null;
            const planPrice = plan ? Number(String(plan.price).replace(/,/g, '')) : 0;
            const tagsPrice = vehicle.specialTagIds?.reduce((total, tagId) => {
                const tag = specialTagsMap.get(tagId);
                return total + (tag ? Number(String(tag.price).replace(/,/g, '')) : 0);
            }, 0) || 0;
            const totalPrice = planPrice + tagsPrice;

            const isSelectable = vehicle.status === 'DRAFT' || vehicle.status === 'PENDING_PAYMENT';
            
            return (
              <TableRow key={vehicle.id} id={`vehicle-row-${vehicle.id}`} data-state={cartItems.includes(vehicle.id) && "selected"}>
                {isSelectable && (
                  <TableCell>
                    <Checkbox
                      checked={cartItems.includes(vehicle.id)}
                      onCheckedChange={() => toggleItem(vehicle.id)}
                      aria-label={`Seleccionar ${vehicle.title}`}
                    />
                  </TableCell>
                )}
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
                <TableCell className="hidden md:table-cell font-mono">{formatCurrency(totalPrice, country?.currencySymbol)}</TableCell>
                <TableCell className="hidden md:table-cell">
                  {vehicle.createdAt?.seconds ? new Date(vehicle.createdAt.seconds * 1000).toLocaleDateString() : 'N/A'}
                </TableCell>
                <TableCell>
                  <AlertDialog>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button id={`vehicle-actions-button-${vehicle.id}`} aria-haspopup="true" size="icon" variant="ghost">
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
            )
          })
        )}
      </TableBody>
    </Table>
  );

  return (
    <div id="vehicles-page" className="space-y-8">
      <div id="vehicles-header" className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Mis Vehículos</h1>
          <p className="text-muted-foreground">Gestiona tus listados de vehículos.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button id="add-vehicle-button" onClick={() => router.push('/dashboard/vehicles/new')}>
            <PlusCircle className="mr-2 h-4 w-4" /> Añadir Vehículo
          </Button>
        </div>
      </div>

    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2">
           <Accordion type="multiple" defaultValue={["drafts", "published"]} className="w-full">
              <AccordionItem value="drafts">
                 <AccordionTrigger className="text-lg font-semibold">Borradores Pendientes de Pago ({drafts.length})</AccordionTrigger>
                 <AccordionContent>
                    <Card>
                       <CardContent className="p-0">
                           {loading ? <Skeleton className="h-40 w-full" /> : <VehicleTable vehicleList={drafts} />}
                       </CardContent>
                    </Card>
                 </AccordionContent>
              </AccordionItem>
              <AccordionItem value="published">
                 <AccordionTrigger className="text-lg font-semibold">Anuncios Publicados ({published.length})</AccordionTrigger>
                 <AccordionContent>
                     <Card>
                       <CardContent className="p-0">
                           {loading ? <Skeleton className="h-40 w-full" /> : <VehicleTable vehicleList={published} />}
                       </CardContent>
                    </Card>
                 </AccordionContent>
              </AccordionItem>
           </Accordion>
        </div>
        
        <div className="lg:col-span-1 lg:sticky top-24">
            {cartItems.length > 0 && (
                <Card className="bg-secondary">
                    <CardHeader>
                        <CardTitle>Resumen de Pago</CardTitle>
                        <CardDescription>Estos anuncios se publicarán una vez que se complete el pago.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <ul className="space-y-2 text-sm">
                          {cartItems.map(itemId => {
                             const vehicle = vehicles.find(v => v.id === itemId);
                             if(!vehicle) return null;
                             return <li key={itemId} className="flex justify-between">
                                 <span className="truncate pr-2">{vehicle.title}</span>
                                 <span className="font-mono whitespace-nowrap">{formatCurrency(vehicles.find(v => v.id === itemId)?.price || 0, countriesMap.get(vehicle.countryId || '')?.currencySymbol)}</span>
                             </li>
                          })}
                        </ul>
                        <Separator/>
                        <div className="flex justify-between font-bold">
                            <span>Total</span>
                            <span>{formatCurrency(cartTotal, countriesMap.get(vehicles.find(v => v.id === cartItems[0])?.countryId || '')?.currencySymbol)}</span>
                        </div>
                    </CardContent>
                    <CardFooter>
                       <Button className="w-full" onClick={handleGoToCheckout}>
                           <ShoppingCart className="mr-2 h-4 w-4" /> Ir a Pagar ({cartItems.length})
                       </Button>
                    </CardFooter>
                </Card>
            )}
        </div>
    </div>


      <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <DialogContent className="sm:max-w-3xl p-0">
          <DialogHeader className="p-6 pb-0">
            <DialogTitle className="text-2xl font-bold font-headline">{selectedVehicleDetails?.title}</DialogTitle>
            <DialogDescription>
                Detalles completos del anuncio.
            </DialogDescription>
          </DialogHeader>
          {selectedVehicleDetails && (
            <div className="max-h-[80vh] overflow-y-auto">
                 <div className="px-6">
                    <Carousel className="w-full max-w-full mx-auto">
                        <CarouselContent>
                            {Object.entries(selectedVehicleDetails.gallery || {}).map(([key, url]) => (
                                <CarouselItem key={key}>
                                    <div className="p-1">
                                        <Card className="overflow-hidden">
                                            <CardContent className="flex aspect-video items-center justify-center p-0 relative">
                                                <Image src={url as string} alt={`Vista ${galleryViewsMap.get(key) || key}`} fill className="object-cover" />
                                                <div className="absolute bottom-0 w-full p-2 bg-gradient-to-t from-black/80 to-transparent">
                                                    <p className="text-white font-semibold text-sm text-center">{galleryViewsMap.get(key) || 'Vista'}</p>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    </div>
                                </CarouselItem>
                            ))}
                        </CarouselContent>
                        <CarouselPrevious className="ml-12" />
                        <CarouselNext className="mr-12" />
                    </Carousel>
                </div>
                <div className="p-6 space-y-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <Card>
                            <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Info/> Información General</CardTitle></CardHeader>
                            <CardContent className="space-y-3 text-sm">
                                <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                                    <p className="font-medium text-muted-foreground">Marca:</p><p>{brandsMap.get(selectedVehicleDetails.brandId || '') || 'N/A'}</p>
                                    <p className="font-medium text-muted-foreground">Modelo:</p><p>{modelsMap.get(selectedVehicleDetails.modelId || '') || 'N/A'}</p>
                                    <p className="font-medium text-muted-foreground">Tipo:</p><p>{vehicleTypesMap.get(selectedVehicleDetails.vehicleTypeId || '') || 'N/A'}</p>
                                    <p className="font-medium text-muted-foreground">Precio:</p><p className="font-semibold text-base text-primary">{countriesMap.get(selectedVehicleDetails.countryId || '')?.currencySymbol} {parseAndFormatPrice(selectedVehicleDetails.price)} {selectedVehicleDetails.negotiable ? <span className="text-xs font-normal text-muted-foreground">(Negociable)</span> : ''}</p>
                                    <p className="font-medium text-muted-foreground">Año:</p><p>{selectedVehicleDetails.year}</p>
                                    <p className="font-medium text-muted-foreground">Condición:</p><p>{vehicleConditionsMap.get(selectedVehicleDetails.condition || '') || selectedVehicleDetails.condition}</p>
                                    <p className="font-medium text-muted-foreground">Plan:</p><p>{plansMap.get(selectedVehicleDetails.subscriptionPlanId || '')?.name || 'N/A'}</p>
                                </div>
                                 {selectedVehicleDetails.sellerDescription && (
                                    <>
                                        <Separator className="my-3" />
                                        <div>
                                            <h4 className="font-medium mb-1 text-muted-foreground">Descripción del Vendedor</h4>
                                            <p className="text-sm">{selectedVehicleDetails.sellerDescription}</p>
                                        </div>
                                    </>
                                 )}
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader><CardTitle className="flex items-center gap-2 text-base"><MapPin/> Ubicación</CardTitle></CardHeader>
                            <CardContent className="space-y-3 text-sm">
                                <div className="space-y-2">
                                    <div className="grid grid-cols-[100px,1fr] gap-x-2 gap-y-1">
                                        {selectedVehicleDetails.locationIds?.map(id => {
                                            const location = locationsMap.get(id);
                                            if (!location) return null;
                                            return (
                                                <React.Fragment key={id}>
                                                    <p className="font-medium text-muted-foreground">{location.levelName}:</p>
                                                    <p>{location.name}</p>
                                                </React.Fragment>
                                            );
                                        })}
                                    </div>
                                </div>
                                {selectedVehicleDetails.locationDetails && (
                                    <>
                                        <Separator className="my-2"/>
                                        <div>
                                            <h4 className="font-medium text-muted-foreground">Detalles Adicionales</h4>
                                            <p className="text-sm">{selectedVehicleDetails.locationDetails}</p>
                                        </div>
                                    </>
                                )}
                                {selectedVehicleDetails.geolocation && selectedVehicleDetails.showGeolocation && (
                                    <div className="flex gap-2 pt-4">
                                        <Button size="sm" variant="outline" asChild><a href={`https://www.google.com/maps/search/?api=1&query=${selectedVehicleDetails.geolocation.latitude},${selectedVehicleDetails.geolocation.longitude}`} target="_blank" rel="noopener noreferrer">Google Maps</a></Button>
                                        <Button size="sm" variant="outline" asChild><a href={`https://waze.com/ul?ll=${selectedVehicleDetails.geolocation.latitude},${selectedVehicleDetails.geolocation.longitude}&navigate=yes`} target="_blank" rel="noopener noreferrer">Waze</a></Button>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    <Card className="lg:col-span-2">
                        <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Wrench/> Características Generales</CardTitle></CardHeader>
                        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                            {selectedVehicleDetails.generalFeatures && Object.keys(selectedVehicleDetails.generalFeatures).length > 0 ? Object.entries(selectedVehicleDetails.generalFeatures).map(([key, value]) => {
                                const feature = vehicleFeaturesMap.get(key);
                                if (!feature || value === false || !value) return null;
                                return (
                                    <div key={key} className="flex items-center justify-between py-1 border-b">
                                        <div className="flex items-center gap-2">
                                            {feature.icon && lucideIcons[feature.icon as keyof typeof lucideIcons] && React.createElement(lucideIcons[feature.icon as keyof typeof lucideIcons], {className: "h-4 w-4 text-muted-foreground"})}
                                            <span className="font-medium">{feature.name}:</span>
                                        </div>
                                        <span className="text-muted-foreground font-mono">{String(value)}</span>
                                    </div>
                                )
                            }) : (
                                <p className="text-sm text-muted-foreground md:col-span-2">No se especificaron características generales.</p>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="lg:col-span-2">
                        <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Sparkles/> Características Adicionales</CardTitle></CardHeader>
                        <CardContent className="space-y-3">
                            {Array.from(groupedAdditionalFeatures.entries()).length > 0 ? Array.from(groupedAdditionalFeatures.entries()).map(([categoryName, features], catIndex) => (
                                <div key={`${categoryName}-${catIndex}`}>
                                    <h5 className="font-semibold text-sm mb-1">{categoryName}</h5>
                                    <ul className="list-disc list-inside text-sm grid grid-cols-2 gap-x-4 gap-y-1 pl-2">
                                        {features.map((featureName, featureIndex) => (
                                            <li key={`${categoryName}-${featureName}-${featureIndex}`}>{featureName}</li>
                                        ))}
                                    </ul>
                                </div>
                            )) : (
                                <p className="text-sm text-muted-foreground">No hay características adicionales para este vehículo.</p>
                            )}
                        </CardContent>
                    </Card>

                </div>
            </div>
          )}
          <DialogFooter className="p-6 pt-0 border-t mt-6">
            <Button variant="outline" onClick={() => setIsDetailsOpen(false)}>Cerrar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

    