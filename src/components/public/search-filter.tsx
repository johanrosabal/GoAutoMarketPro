
"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search } from "lucide-react";

export function SearchFilter() {
  return (
    <section id="search-filter-section" className="mb-12">
      <div className="bg-card p-6 rounded-lg shadow-sm border max-w-4xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div className="md:col-span-2">
            <label htmlFor="search-input" className="block text-sm font-medium text-foreground mb-1">
              ¿Qué estás buscando?
            </label>
            <div className="relative">
                <Input id="search-input" type="text" placeholder="Ej: Toyota Corolla, pastillas de freno..." />
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            </div>
          </div>
          <div>
            <label htmlFor="type-select" className="block text-sm font-medium text-foreground mb-1">
              Tipo
            </label>
            <Select>
              <SelectTrigger id="type-select">
                <SelectValue placeholder="Todos los Tipos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los Tipos</SelectItem>
                <SelectItem value="vehicles">Vehículos</SelectItem>
                <SelectItem value="parts">Repuestos</SelectItem>
                <SelectItem value="services">Servicios</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button className="w-full">
            Buscar
          </Button>
        </div>
      </div>
    </section>
  );
}

    