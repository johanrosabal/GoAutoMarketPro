
"use client";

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
import { MoreHorizontal, PlusCircle } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const mockVehicles = [
  {
    id: "1",
    name: "2021 Urban Explorer Crossover",
    status: "Activo",
    price: 28500,
    totalSales: 25,
    createdAt: "2023-10-21",
    imageUrl: "https://placehold.co/64x64",
    imageHint: "suv car"
  },
  {
    id: "2",
    name: "2019 Downtown Commuter Sedan",
    status: "Borrador",
    price: 17200,
    totalSales: 0,
    createdAt: "2023-11-05",
    imageUrl: "https://placehold.co/64x64",
    imageHint: "sedan car"
  },
  {
    id: "3",
    name: "2022 Electric Velocity Hatchback",
    status: "Activo",
    price: 35000,
    totalSales: 52,
    createdAt: "2023-09-01",
    imageUrl: "https://placehold.co/64x64",
    imageHint: "electric car"
  },
   {
    id: "4",
    name: "2023 Family Voyager Minivan",
    status: "Pendiente de Pago",
    price: 42000,
    totalSales: 0,
    createdAt: "2023-12-01",
    imageUrl: "https://placehold.co/64x64",
    imageHint: "minivan"
  },
];


export default function VehiclesPage() {
  const router = useRouter();

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat("es-CR", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    }).format(amount);
  };
  
  const getStatusVariant = (status: string) => {
    switch (status) {
        case "Activo": return "default";
        case "Borrador": return "secondary";
        case "Pendiente de Pago": return "destructive";
        default: return "outline";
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
                <TableHead>Nombre</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="hidden md:table-cell">Precio</TableHead>
                <TableHead className="hidden md:table-cell">
                  Ventas Totales
                </TableHead>
                <TableHead className="hidden md:table-cell">
                  Creado en
                </TableHead>
                <TableHead>
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockVehicles.map(vehicle => (
                <TableRow key={vehicle.id} id={`vehicle-row-${vehicle.id}`}>
                  <TableCell className="hidden sm:table-cell">
                    <Image
                      alt={vehicle.name}
                      className="aspect-square rounded-md object-cover"
                      height="64"
                      src={vehicle.imageUrl}
                      width="64"
                      data-ai-hint={vehicle.imageHint}
                    />
                  </TableCell>
                  <TableCell className="font-medium">{vehicle.name}</TableCell>
                  <TableCell>
                    <Badge variant={getStatusVariant(vehicle.status) as any}>{vehicle.status}</Badge>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">{formatPrice(vehicle.price)}</TableCell>
                  <TableCell className="hidden md:table-cell">
                    {vehicle.totalSales}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {vehicle.createdAt}
                  </TableCell>
                  <TableCell>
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
                        <DropdownMenuItem>Editar</DropdownMenuItem>
                        <DropdownMenuItem>Eliminar</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
