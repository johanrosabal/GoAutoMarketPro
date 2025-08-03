
export type Listing = {
  id: string;
  type: "Vehículo" | "Repuesto" | "Servicio";
  title: string;
  price: number;
  imageUrl: string;
  imageHint: string;
  tags: ("Nuevo" | "Oferta" | "Usado")[];
  location: string;
  year?: number;
};
