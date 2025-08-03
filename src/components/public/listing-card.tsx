
import Image from "next/image";
import { Button } from "@/components/ui/button";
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

export function ListingCard(listing: Listing) {
    const formatPrice = (amount: number) => {
        return new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: "USD",
        }).format(amount);
    };

    return (
        <Card id={`listing-${listing.id}`} className="overflow-hidden flex flex-col">
          <CardHeader className="p-0 relative">
            <Image
              src={listing.imageUrl}
              alt={listing.title}
              width={600}
              height={400}
              className="w-full h-48 object-cover"
              data-ai-hint={listing.imageHint}
            />
            <div className="absolute top-2 left-2 flex gap-2">
              {listing.tags.map((tag, index) => (
                <Badge
                  key={index}
                  variant={tag === "New" ? "default" : "secondary"}
                  className={tag === "Offer" ? "bg-destructive text-destructive-foreground" : ""}
                >
                  {tag}
                </Badge>
              ))}
            </div>
          </CardHeader>
          <CardContent className="p-4 flex-grow">
            <p className="text-xs text-muted-foreground">{listing.type} {listing.year && `• ${listing.year}`}</p>
            <CardTitle className="text-lg mt-1 truncate">{listing.title}</CardTitle>
            <CardDescription className="text-sm mt-1">{listing.location}</CardDescription>
          </CardContent>
          <CardFooter className="p-4 pt-0 flex-col items-start gap-4">
             <div className="w-full">
                <p className="text-2xl font-bold text-right w-full">{formatPrice(listing.price)}</p>
            </div>
            <div className="w-full">
                <Button className="w-full">Contactar Vendedor</Button>
            </div>
          </CardFooter>
        </Card>
    )
}
