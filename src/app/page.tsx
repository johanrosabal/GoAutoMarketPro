
import { PublicHeader } from "@/components/public/header";
import { PublicFooter } from "@/components/public/footer";
import { SearchFilter } from "@/components/public/search-filter";
import { ListingCard } from "@/components/public/listing-card";
import type { Listing } from "@/lib/types";

const mockListings: Listing[] = [
  {
    id: "1",
    type: "Vehículo",
    title: "2021 Urban Explorer Crossover",
    price: 28500,
    imageUrl: "https://placehold.co/600x400",
    imageHint: "suv car",
    tags: ["Nuevo", "Oferta"],
    location: "San José, CR",
    year: 2021,
  },
  {
    id: "2",
    type: "Vehículo",
    title: "2019 Downtown Commuter Sedan",
    price: 17200,
    imageUrl: "https://placehold.co/600x400",
    imageHint: "sedan car",
    tags: ["Usado"],
    location: "Heredia, CR",
    year: 2019,
  },
  {
    id: "3",
    type: "Repuesto",
    title: "Bloque de Motor V8 de Alto Rendimiento",
    price: 4500,
    imageUrl: "https://placehold.co/600x400",
    imageHint: "engine block",
    tags: ["Nuevo"],
    location: "Alajuela, CR",
  },
  {
    id: "4",
    type: "Servicio",
    title: "Detallado Automotriz Completo",
    price: 250,
    imageUrl: "https://placehold.co/600x400",
    imageHint: "car detailing",
    tags: [],
    location: "Cartago, CR",
  },
  {
    id: "5",
    type: "Vehículo",
    title: "2022 Electric Velocity Hatchback",
    price: 35000,
    imageUrl: "https://placehold.co/600x400",
    imageHint: "electric car",
    tags: ["Nuevo"],
    location: "Guanacaste, CR",
    year: 2022,
  },
  {
    id: "6",
    type: "Repuesto",
    title: "Neumáticos Todoterreno (Juego de 4)",
    price: 800,
    imageUrl: "https://placehold.co/600x400",
    imageHint: "tires",
    tags: ["Oferta"],
    location: "Puntarenas, CR",
  },
  {
    id: "7",
    type: "Servicio",
    title: "Reparación Experta de Transmisiones",
    price: 1500,
    imageUrl: "https://placehold.co/600x400",
    imageHint: "mechanic garage",
    tags: [],
    location: "Limón, CR",
  },
  {
    id: "8",
    type: "Vehículo",
    title: "Muscle Car Clásico de 1969",
    price: 55000,
    imageUrl: "https://placehold.co/600x400",
    imageHint: "classic car",
    tags: ["Usado"],
    location: "San José, CR",
    year: 1969,
  },
];

export default function Home() {
  return (
    <div id="home-page" className="flex flex-col min-h-screen bg-background">
      <PublicHeader />
      <main className="flex-grow">
        <div id="home-container" className="container mx-auto px-4 py-8 md:py-16">
          <section id="hero-section" className="text-center mb-12">
            <h1 className="font-headline text-4xl md:text-6xl font-bold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-primary to-foreground/80">
              Encuentra tu Próximo Vehículo
            </h1>
            <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
              El mercado definitivo para vehículos, repuestos y servicios. Compra,
              vende y conéctate con confianza en Go AutoMarket Pro.
            </p>
          </section>

          <SearchFilter />

          <div id="listings-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 mt-8">
            {mockListings.map((listing) => (
              <ListingCard key={listing.id} {...listing} />
            ))}
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
