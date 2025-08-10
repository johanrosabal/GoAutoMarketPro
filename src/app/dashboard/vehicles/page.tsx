
"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { collection, onSnapshot, query, where, deleteDoc, doc, updateDoc } from "firebase/firestore";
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
  Ban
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
import type { NewVehicleListing, Country, SubscriptionPlan } from "@/lib/types";
import { deleteObject, ref } from "firebase/storage";
import { Separator } from "@/components/ui/separator";

interface Vehicle extends Partial<NewVehicleListing> {
    id: string;
}


export default function VehiclesPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [user, authLoading] = useAuthState(auth);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [subscriptionPlans, setSubscriptionPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [vehicleToDelete, setVehicleToDelete] = useState<Vehicle | null>(null);
  const [vehicleToToggle, setVehicleToToggle] = useState<Vehicle | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedVehicleDetails, setSelectedVehicleDetails] = useState<Vehicle | null>(null);


  useEffect(() => {
    if (authLoading) {
      setLoading(true);
      return;
    }
    if (!user) {
      router.push("/login");
      return;
    }

    setLoading(true);

    const vehiclesQuery = query(collection(db, "vehicles"), where("sellerId", "==", user.uid));
    const countriesQuery = collection(db, "countries");
    const plansQuery = collection(db, "subscriptionPlans");

    const unsubVehicles = onSnapshot(vehiclesQuery, (snapshot) => {
      const vehiclesList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Vehicle));
      setVehicles(vehiclesList);
       if (countries.length > 0 && subscriptionPlans.length > 0) setLoading(false);
    }, (error) => {
      console.error("Error fetching vehicles:", error);
      toast({ variant: "destructive", title: "Error de Carga", description: "No se pudieron obtener los datos de los vehículos." });
      setLoading(false);
    });

    const unsubCountries = onSnapshot(countriesQuery, (snapshot) => {
      const countriesList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Country));
      setCountries(countriesList);
       if (vehicles.length > 0 || snapshot.docs.length > 0) setLoading(false);
    });

    const unsubPlans = onSnapshot(plansQuery, (snapshot) => {
      const plansList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SubscriptionPlan));
      setSubscriptionPlans(plansList);
      if (countries.length > 0) setLoading(false);
    });
    
    // Fallback for loading state
    const timer = setTimeout(() => {
      if (loading) setLoading(false);
    }, 5000);


    return () => {
      unsubVehicles();
      unsubCountries();
      unsubPlans();
      clearTimeout(timer);
    };
  }, [user, authLoading, router, toast]);


  const countriesMap = useMemo(() => {
    return new Map(countries.map(country => [country.id, country]));
  }, [countries]);
  
  const plansMap = useMemo(() => {
    return new Map(subscriptionPlans.map(plan => [plan.id, plan.name]));
  }, [subscriptionPlans]);
  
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
        <Button id="add-vehicle-button" onClick={() => router.push('/dashboard/vehicles/new')}>
          <PlusCircle className="mr-2 h-4 w-4" /> Añadir Vehículo
        </Button>
      </div>

      <Card id="vehicle-listings-card">
        <CardHeader>
          <CardTitle>Listados de Vehículos</CardTitle>
          <CardDescription>Una lista de tus listados de vehículos actuales.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table id="vehicles-table">
            <TableHeader>
              <TableRow>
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
                    <TableCell colSpan={7} className="h-24 text-center">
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
                  const plan = vehicle.subscriptionPlanId ? plansMap.get(vehicle.subscriptionPlanId) : null;

                  return (
                <TableRow key={vehicle.id} id={`vehicle-row-${vehicle.id}`}>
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
                  <TableCell className="hidden md:table-cell">{plan || 'N/A'}</TableCell>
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

      <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{selectedVehicleDetails?.title}</DialogTitle>
            <DialogDescription>
                Detalles completos del anuncio.
            </DialogDescription>
          </DialogHeader>
          {selectedVehicleDetails && (
            <div className="max-h-[70vh] overflow-y-auto pr-4 space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                     {Object.entries(selectedVehicleDetails.gallery || {}).map(([key, url]) => (
                        <div key={key} className="relative aspect-video">
                            <Image src={url as string} alt={`Vista ${key}`} layout="fill" className="rounded-md object-cover" />
                        </div>
                    ))}
                </div>
                 <Separator />
                 <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                    <p className="font-semibold">Precio:</p><p>{countriesMap.get(selectedVehicleDetails.countryId || '')?.currencySymbol} {new Intl.NumberFormat('en-US').format(selectedVehicleDetails.price || 0)} {selectedVehicleDetails.negotiable ? '(Negociable)' : ''}</p>
                    <p className="font-semibold">Año:</p><p>{selectedVehicleDetails.year}</p>
                    <p className="font-semibold">Condición:</p><p>{selectedVehicleDetails.condition}</p>
                    <p className="font-semibold">Plan:</p><p>{plansMap.get(selectedVehicleDetails.subscriptionPlanId || '') || 'N/A'}</p>
                 </div>
                 <Separator />
                 <div>
                    <h4 className="font-semibold mb-2">Descripción del Vendedor</h4>
                    <p className="text-sm text-muted-foreground">{selectedVehicleDetails.sellerDescription || 'No hay descripción adicional.'}</p>
                 </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDetailsOpen(false)}>Cerrar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
