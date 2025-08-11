
"use client";

import Image from "next/image";
import type { Country, NewVehicleListing, SubscriptionPlan, SpecialTag, ExchangeRate } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { MoreHorizontal, Pencil, Trash2, Eye, CheckCircle, Ban } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { AnimatedBadge } from "@/components/ui/animated-badge";
import { useMemo } from "react";


interface VehicleCardProps {
    vehicle: Partial<NewVehicleListing> & { id: string };
    country?: Country;
    brandName?: string;
    modelName?: string;
    vehicleTypeName?: string;
    plan?: SubscriptionPlan;
    tags?: SpecialTag[];
    exchangeRate?: ExchangeRate | null;
    isSelected: boolean;
    onToggleSelection: (id: string) => void;
    onEdit: (id: string) => void;
    onDelete: (vehicle: Partial<NewVehicleListing> & { id: string }) => void;
    onToggleActive: (vehicle: Partial<NewVehicleListing> & { id: string }) => void;
    onViewDetails: (vehicle: Partial<NewVehicleListing> & { id: string }) => void;
}

const formatCurrency = (amount: number, currencySymbol = '$') => {
    return `${currencySymbol}${new Intl.NumberFormat('es-CR', { // Use a locale that uses comma for thousands, like es-CR
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount)}`;
};

const parseAndFormatPrice = (price: any, currencySymbol = '₡') => {
    if (price === null || price === undefined) return `${currencySymbol}0.00`;
    const num = parseFloat(String(price).replace(/,/g, ''));
    if (isNaN(num)) return `${currencySymbol}0.00`;
    return formatCurrency(num, currencySymbol);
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

export function VehicleCard({
    vehicle,
    country,
    brandName,
    modelName,
    vehicleTypeName,
    plan,
    tags,
    exchangeRate,
    isSelected,
    onToggleSelection,
    onEdit,
    onDelete,
    onToggleActive,
    onViewDetails,
}: VehicleCardProps) {
    
    const isSelectable = vehicle.status === 'DRAFT' || vehicle.status === 'PENDING_PAYMENT';
    const currencySymbol = country?.currencySymbol || '₡';

    const { subtotal, taxAmount, total, totalPlanPrice, tagsWithLocalPrice } = useMemo(() => {
        const conversionRate = exchangeRate?.usdToLocalRate || 1;

        const planBasePrice = plan ? Number(String(plan.price).replace(/,/g, '')) * conversionRate : 0;
        const planFeaturesPrice = plan?.features?.reduce((acc, feature) => acc + ((Number(feature.price) || 0) * conversionRate), 0) || 0;
        const totalPlanPrice = planBasePrice + planFeaturesPrice;

        const tagsWithLocalPrice: {name: string, price: number, id: string}[] = (tags || []).map(tag => ({
             ...tag,
             price: (Number(String(tag.price).replace(/,/g, '')) || 0) * conversionRate
        }));

        const tagsPrice = tagsWithLocalPrice.reduce((acc, tag) => acc + tag.price, 0);

        const subtotal = totalPlanPrice + tagsPrice;
        const taxRate = (country?.vatRate || 0) / 100;
        const taxAmount = subtotal * taxRate;
        const total = subtotal + taxAmount;

        return { subtotal, taxAmount, total, totalPlanPrice, tagsWithLocalPrice };
    }, [plan, tags, country, exchangeRate]);


    return (
        <Card className="overflow-hidden">
            <CardContent className="p-4 flex flex-col md:flex-row gap-4">
                <div className="flex-shrink-0 flex items-center gap-4">
                    {isSelectable && (
                        <div className="flex flex-col items-center justify-center h-full">
                           <Checkbox
                                checked={isSelected}
                                onCheckedChange={() => onToggleSelection(vehicle.id)}
                                aria-label={`Seleccionar ${vehicle.title}`}
                                className="h-6 w-6"
                            />
                            <label className="text-xs mt-1">Pagar</label>
                        </div>
                    )}
                    <Image
                        src={Object.values(vehicle.gallery || {})[0] || 'https://placehold.co/400x300.png'}
                        alt={vehicle.title || "Vehicle image"}
                        width={200}
                        height={150}
                        className="rounded-md object-cover w-full md:w-48 h-32 md:h-auto"
                        data-ai-hint="car"
                    />
                </div>
                <div className="flex-grow">
                    <div className="flex justify-between items-start">
                         <div>
                            <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                                {vehicleTypeName} &bull; {brandName} &bull; {modelName} &bull; {vehicle.year}
                            </p>
                            <h3 className="font-bold text-lg">{vehicle.title}</h3>
                         </div>
                         <AlertDialog>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button size="icon" variant="ghost"><MoreHorizontal /></Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                                    <DropdownMenuItem onSelect={() => onViewDetails(vehicle)}><Eye className="mr-2 h-4 w-4" />Detalles</DropdownMenuItem>
                                    <DropdownMenuItem onSelect={() => onEdit(vehicle.id)}><Pencil className="mr-2 h-4 w-4" />Editar</DropdownMenuItem>
                                    <AlertDialogTrigger asChild>
                                        <DropdownMenuItem onSelect={(e) => { e.preventDefault(); onToggleActive(vehicle); }}>
                                            {vehicle.status === 'ACTIVE' ? <Ban className="mr-2 h-4 w-4" /> : <CheckCircle className="mr-2 h-4 w-4" />}
                                            {vehicle.status === 'ACTIVE' ? 'Desactivar' : 'Activar'}
                                        </DropdownMenuItem>
                                    </AlertDialogTrigger>
                                    <AlertDialogTrigger asChild>
                                        <DropdownMenuItem onSelect={(e) => { e.preventDefault(); onDelete(vehicle) }} className="text-destructive">
                                            <Trash2 className="mr-2 h-4 w-4" />Eliminar
                                        </DropdownMenuItem>
                                    </AlertDialogTrigger>
                                </DropdownMenuContent>
                            </DropdownMenu>
                         </AlertDialog>
                    </div>

                    <p className="text-xl font-bold text-primary mt-1">{parseAndFormatPrice(vehicle.price, currencySymbol)}</p>
                    
                    <Separator className="my-3"/>
                    
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                             <p className="font-semibold">Detalle del Anuncio</p>
                             <div className="text-muted-foreground space-y-1 mt-1">
                                 <p className="flex justify-between"><span>Precio de Plan:</span> <span className="font-mono">{formatCurrency(totalPlanPrice, currencySymbol)}</span></p>
                                 {tagsWithLocalPrice.map(tag => (
                                     <p key={tag.id} className="flex justify-between"><span>({tag.name}):</span> <span className="font-mono">{formatCurrency(tag.price, currencySymbol)}</span></p>
                                 ))}
                                 <p className="flex justify-between"><span>Impuesto ({(country?.vatRate || 0)}%):</span> <span className="font-mono">{formatCurrency(taxAmount, currencySymbol)}</span></p>
                             </div>
                        </div>
                         <div className="flex flex-col items-center justify-center bg-muted/30 p-2 rounded-md">
                             <p className="text-sm font-semibold text-muted-foreground">Total a Pagar</p>
                             <p className="text-3xl font-bold font-headline text-primary">{formatCurrency(total, currencySymbol)}</p>
                         </div>
                    </div>
                </div>
            </CardContent>
            <div className="bg-muted/50 px-4 py-2 border-t flex flex-col sm:flex-row justify-between sm:items-center text-xs gap-2">
                <div className="flex items-center gap-2 self-start sm:self-center">
                    <Badge variant={getStatusVariant(vehicle.status || "")}>{getStatusLabel(vehicle.status || "")}</Badge>
                    <p>ID: <span className="font-mono">{vehicle.id.substring(0, 8).toUpperCase()}</span></p>
                    <Separator orientation="vertical" className="h-4"/>
                    <p className="font-semibold text-primary">{plan?.name || "N/A"}</p>
                </div>
                <div className="flex items-center gap-4 self-end sm:self-center">
                    {tags?.map(tag => (
                    <AnimatedBadge
                        key={tag.id}
                        baseText={tag.name}
                        animatedMessages={tag.animatedMessages}
                        bgColor={tag.bgColor}
                        textColor={tag.textColor}
                    />
                    ))}
                </div>
            </div>
        </Card>
    )
}
