
"use client";

import { useEffect, useState, memo } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db, storage } from "@/lib/firebase";
import { useVehicleWizard } from "@/hooks/use-vehicle-wizard";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import type { GalleryView } from "@/lib/types";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { UploadCloud, Trash2 } from "lucide-react";
import Image from "next/image";
import { Input } from "@/components/ui/input";

const gallerySchema = z.object({
  gallery: z.record(z.instanceof(File)),
}).refine(data => Object.values(data.gallery).every(file => file instanceof File), {
    message: "Todas las vistas requeridas deben tener una imagen.",
    path: ["gallery"],
});

type GalleryFormValues = z.infer<typeof gallerySchema>;

interface ImageUploaderProps {
    view: GalleryView;
    control: any;
    name: string;
}

const ImageUploader = memo(({ view, control, name }: ImageUploaderProps) => {
    return (
        <FormField
            control={control}
            name={name}
            render={({ field: { onChange, value } }) => {
                const previewUrl = useMemo(() => {
                    if (value instanceof File) {
                        return URL.createObjectURL(value);
                    }
                    // This case won't be hit with the current logic, but is good for future-proofing
                    if (typeof value === 'string' && value.startsWith('http')) {
                        return value;
                    }
                    return null;
                }, [value]);

                useEffect(() => {
                    // Cleanup the object URL to avoid memory leaks
                    return () => {
                        if (previewUrl && previewUrl.startsWith('blob:')) {
                            URL.revokeObjectURL(previewUrl);
                        }
                    };
                }, [previewUrl]);

                return (
                    <FormItem>
                        <CardHeader className="p-0 mb-2 min-h-[90px]">
                            <CardTitle className="text-base">{view.name}</CardTitle>
                            <CardDescription>{view.description}</CardDescription>
                        </CardHeader>
                        <FormControl>
                            <div
                                className="relative flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted"
                                onClick={() => document.getElementById(`file-input-${view.id}`)?.click()}
                            >
                                <Input
                                    id={`file-input-${view.id}`}
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        onChange(file || null);
                                    }}
                                />
                                {previewUrl ? (
                                    <>
                                        <Image
                                            src={previewUrl}
                                            alt={`Vista previa de ${view.name}`}
                                            fill
                                            className="object-contain rounded-lg p-2"
                                        />
                                        <Button
                                            type="button"
                                            variant="destructive"
                                            size="icon"
                                            className="absolute top-2 right-2 z-10 h-7 w-7"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onChange(null);
                                                const input = document.getElementById(`file-input-${view.id}`) as HTMLInputElement;
                                                if (input) input.value = "";
                                            }}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </>
                                ) : (
                                    <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center">
                                        <UploadCloud className="w-10 h-10 mb-3 text-muted-foreground" />
                                        <p className="mb-2 text-sm text-muted-foreground">
                                            <span className="font-semibold">Haz clic para subir</span>
                                        </p>
                                        <p className="text-xs text-muted-foreground">PNG, JPG, GIF</p>
                                    </div>
                                )}
                            </div>
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )
            }}
        />
    );
});
ImageUploader.displayName = "ImageUploader";

export function Step3Gallery() {
    const { listing, prevStep, nextStep, updateListing } = useVehicleWizard();
    const [requiredViews, setRequiredViews] = useState<GalleryView[]>([]);
    const [loading, setLoading] = useState(true);

    const form = useForm<GalleryFormValues>({
        // The resolver will be built dynamically based on fetched views
    });

    useEffect(() => {
        if (!listing.vehicleTypeId) {
            setLoading(false);
            return;
        }

        const q = query(
            collection(db, "galleryViews"),
            where("applicableVehicleTypeIds", "array-contains", listing.vehicleTypeId)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const views = snapshot.docs
                .map(doc => ({ ...doc.data(), id: doc.id } as GalleryView))
                .filter(v => !v.disabled)
                .sort((a, b) => a.order - b.order);
            
            setRequiredViews(views);

            // Dynamically build the validation schema
            const dynamicSchema = z.object({
                gallery: z.object(
                    views.reduce((acc, view) => {
                        acc[view.id] = z.any().refine(file => file instanceof File, { message: `La imagen para ${view.name} es requerida.` });
                        return acc;
                    }, {} as Record<string, z.ZodTypeAny>)
                ),
            });
            
            // @ts-ignore
            form.resolver = zodResolver(dynamicSchema);
            
            // Set default values from context if they exist
            const defaultValues: Record<string, any> = {};
            views.forEach(view => {
                if(listing.gallery && listing.gallery[view.id]) {
                    defaultValues[view.id] = listing.gallery[view.id];
                }
            });
            form.reset({ gallery: defaultValues });

            setLoading(false);
        });

        return () => unsubscribe();
    }, [listing.vehicleTypeId, form]);


    const onSubmit = (data: GalleryFormValues) => {
        // We only pass the File objects to the context
        updateListing({ gallery: data.gallery as any });
        nextStep();
    }

    if (loading) {
        return (
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="space-y-2">
                        <Skeleton className="h-6 w-2/3" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-48 w-full" />
                    </div>
                ))}
            </div>
        )
    }

    return (
         <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                {requiredViews.length === 0 ? (
                    <p className="text-center text-muted-foreground py-10">No hay vistas de galería requeridas para este tipo de vehículo.</p>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {requiredViews.map(view => (
                            <ImageUploader 
                                key={view.id} 
                                view={view} 
                                control={form.control} 
                                name={`gallery.${view.id}`}
                            />
                        ))}
                    </div>
                )}
                
                <div className="flex justify-between pt-4">
                    <Button type="button" variant="outline" onClick={prevStep}>
                        Anterior: Características
                    </Button>
                    <Button type="submit" disabled={requiredViews.length === 0}>
                        Siguiente: Plan y Mejoras
                    </Button>
                </div>
            </form>
        </Form>
    );
}
