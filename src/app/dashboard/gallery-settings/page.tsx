
"use client";

import { useEffect, useState, useMemo } from "react";
import { collection, onSnapshot, arrayUnion, arrayRemove, writeBatch, doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { Combobox } from "@/components/ui/combobox";

// Types and Schemas
interface VehicleType {
  id: string;
  name: string;
  disabled?: boolean;
}

interface GalleryView {
    id: string;
    name: string;
    applicableVehicleTypeIds: string[];
    disabled?: boolean;
}

export default function GallerySettingsPage() {
  const [galleryViews, setGalleryViews] = useState<GalleryView[]>([]);
  const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([]);
  const [loading, setLoading] = useState(true);
  const [vehicleTypeFilter, setVehicleTypeFilter] = useState("");
  const { toast } = useToast();
  
  useEffect(() => {
    const typesUnsub = onSnapshot(collection(db, "vehicleTypes"), (snapshot) => {
      const typesList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as VehicleType));
      setVehicleTypes(typesList);
    });

    const viewsUnsub = onSnapshot(collection(db, "galleryViews"), (snapshot) => {
        const viewsList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as GalleryView)).sort((a, b) => (a as any).order - (b as any).order);
        setGalleryViews(viewsList);
        setLoading(false);
    }, (error) => {
        console.error("Error al obtener las vistas de galería:", error);
        toast({ variant: "destructive", title: "Error de Carga", description: "No se pudieron obtener los datos de configuración de la galería." });
        setLoading(false);
    });

    return () => {
      typesUnsub();
      viewsUnsub();
    };
  }, [toast]);

  async function handleRelationChange(viewId: string, typeId: string, shouldExist: boolean) {
    const viewDocRef = doc(db, "galleryViews", viewId);
    try {
        if (shouldExist) {
            await updateDoc(viewDocRef, { applicableVehicleTypeIds: arrayUnion(typeId) });
        } else {
            await updateDoc(viewDocRef, { applicableVehicleTypeIds: arrayRemove(typeId) });
        }
    } catch (error) {
        console.error("Error al actualizar la relación:", error);
        toast({
            variant: "destructive",
            title: "Error de Actualización",
            description: "No se pudo actualizar la relación."
        });
    }
  }
  
  const handleSelectAllForRow = async (typeId: string, shouldSelect: boolean) => {
    const batch = writeBatch(db);
    const activeViews = galleryViews.filter(v => !v.disabled);

    activeViews.forEach(view => {
      const viewDocRef = doc(db, "galleryViews", view.id);
      if (shouldSelect) {
        batch.update(viewDocRef, { applicableVehicleTypeIds: arrayUnion(typeId) });
      } else {
        batch.update(viewDocRef, { applicableVehicleTypeIds: arrayRemove(typeId) });
      }
    });

    try {
      await batch.commit();
      toast({
        title: "Actualización Masiva Completa",
        description: `Todas las vistas para el tipo de vehículo han sido ${shouldSelect ? 'seleccionadas' : 'deseleccionadas'}.`,
      });
    } catch (error) {
      console.error("Error al actualizar la fila:", error);
      toast({
        variant: "destructive",
        title: "Error en la Actualización Masiva",
        description: "No se pudieron actualizar todas las vistas para esta fila.",
      });
    }
  };
  
  const filteredVehicleTypes = useMemo(() => {
      return vehicleTypes
        .filter(t => !t.disabled)
        .filter(t => !vehicleTypeFilter || t.id === vehicleTypeFilter);
  }, [vehicleTypes, vehicleTypeFilter]);


  return (
    <div id="gallery-settings-page" className="space-y-8">
      <div id="gallery-settings-header" className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Asignación de Vistas de Galería</h1>
          <p className="text-muted-foreground">Asigna las vistas de imágenes requeridas para cada tipo de vehículo.</p>
        </div>
      </div>
      
      <Card id="view-assignment-card" className="w-full">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Asignación de Vistas a Tipos de Vehículo</CardTitle>
              <CardDescription>Marca las casillas para asignar una vista a un tipo de vehículo.</CardDescription>
            </div>
            <div className="w-full max-w-sm">
              <Combobox
                  options={vehicleTypes.filter(t => !t.disabled).map(t => ({value: t.id, label: t.name}))}
                  value={vehicleTypeFilter}
                  onChange={setVehicleTypeFilter}
                  placeholder="Filtrar por Tipo de Vehículo..."
                  searchPlaceholder="Buscar tipo..."
                  emptyMessage="No se encontró el tipo."
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-x-auto">
            <Table id="assignment-table">
                <TableHeader>
                <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead className="sticky left-0 bg-background/95 z-10 min-w-[150px]">Tipo de Vehículo</TableHead>
                    <TableHead className="text-center">Seleccionar Todo</TableHead>
                    {galleryViews.filter(v => !v.disabled).map(view => (
                        <TableHead key={view.id} className="text-center">{view.name}</TableHead>
                    ))}
                </TableRow>
                </TableHeader>
                <TableBody>
                {loading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                    <TableRow key={i}>
                        <TableCell><Skeleton className="h-4 w-[30px]" /></TableCell>
                        <TableCell className="sticky left-0 bg-background/95 z-10 min-w-[150px]"><Skeleton className="h-4 w-[120px]" /></TableCell>
                        <TableCell className="text-center"><Skeleton className="h-5 w-5 mx-auto" /></TableCell>
                        {galleryViews.filter(v => !v.disabled).map(view => (
                            <TableCell key={view.id} className="text-center"><Skeleton className="h-5 w-5 mx-auto" /></TableCell>
                        ))}
                    </TableRow>
                    ))
                ) : filteredVehicleTypes.length === 0 ? (
                    <TableRow>
                        <TableCell colSpan={galleryViews.length + 3} className="h-24 text-center">No hay tipos de vehículo activos para asignar.</TableCell>
                    </TableRow>
                ) : (
                    filteredVehicleTypes.map((type, index) => {
                      const activeViews = galleryViews.filter(v => !v.disabled);
                      const allChecked = activeViews.every(view => view.applicableVehicleTypeIds.includes(type.id));
                      
                      return (
                        <TableRow key={type.id}>
                            <TableCell className="font-medium">{index + 1}</TableCell>
                            <TableCell className="font-medium sticky left-0 bg-background/95 z-10 min-w-[150px]">{type.name}</TableCell>
                            <TableCell className="text-center">
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Checkbox
                                        id={`select-all-${type.id}`}
                                        checked={allChecked}
                                        onCheckedChange={(checked) => {
                                            handleSelectAllForRow(type.id, !!checked);
                                        }}
                                      />
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      <p>Seleccionar todas las vistas para <span className="font-semibold">{type.name}</span></p>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                            </TableCell>
                            {activeViews.map(view => (
                                <TableCell key={view.id} className="text-center">
                                    <TooltipProvider>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Checkbox
                                                    id={`check-${type.id}-${view.id}`}
                                                    checked={view.applicableVehicleTypeIds.includes(type.id)}
                                                    onCheckedChange={(checked) => {
                                                        handleRelationChange(view.id, type.id, !!checked);
                                                    }}
                                                />
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p>Asignar <span className="font-semibold">{view.name}</span> a <span className="font-semibold">{type.name}</span></p>
                                            </TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                </TableCell>
                            ))}
                        </TableRow>
                      )
                    })
                )}
                </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
