export type Listing = {
  id: string;
  type: "Vehicle" | "Part" | "Service";
  title: string;
  price: number;
  imageUrl: string;
  imageHint: string;
  tags: ("New" | "Offer" | "Used")[];
  location: string;
  year?: number;
};
