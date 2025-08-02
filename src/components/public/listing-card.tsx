import Image from "next/image";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Listing } from "@/lib/types";
import { MapPin } from "lucide-react";

export function ListingCard(props: Listing) {
  const { title, price, imageUrl, imageHint, tags, location, year } = props;

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <Card className="flex flex-col overflow-hidden hover:shadow-lg transition-shadow duration-300">
      <CardHeader className="p-0 relative">
        <div className="aspect-video relative">
          <Image
            src={imageUrl}
            alt={title}
            fill
            className="object-cover"
            data-ai-hint={imageHint}
          />
        </div>
        <div className="absolute top-2 right-2 flex gap-2">
          {tags.includes("New") && (
            <Badge style={{backgroundColor: '#007aff'}} className="text-white">New</Badge>
          )}
          {tags.includes("Offer") && (
            <Badge style={{backgroundColor: '#dc1212'}} className="text-white">Offer</Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-4 flex-grow">
        <CardTitle className="text-lg font-headline mb-2 leading-tight">
          {title}
        </CardTitle>
        <CardDescription className="flex items-center text-sm">
          <MapPin className="w-4 h-4 mr-1.5" />
          {location}
        </CardDescription>
      </CardContent>
      <CardFooter className="p-4 pt-0 flex justify-between items-center">
        <p className="text-xl font-bold text-primary">{formatPrice(price)}</p>
        {year && <p className="text-sm text-muted-foreground">{year}</p>}
      </CardFooter>
    </Card>
  );
}
