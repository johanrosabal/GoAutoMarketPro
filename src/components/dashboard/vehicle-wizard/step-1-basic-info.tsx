
"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useVehicleWizard } from "@/hooks/use-vehicle-wizard";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Combobox } from "@/components/ui/combobox";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Brand, Model, VehicleType, Country, NewVehicleListing, ListingType, VehicleCondition } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { generateTitle, GenerateTitleInput } from "@/ai/flows/generate-title-flow";
import { Sparkles, Loader2, Bot } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { autocompleteVehicleStep, AutocompleteInput } from "@/ai/flows/autocomplete-vehicle-flow";

const basicInfoSchema = z.object({
  countryId: z.string().min(1, "El país es requerido."),
  title: z.string().min(10, "El título debe tener al menos 10 caracteres.").max(100, "El título no puede exceder los 100 caracteres."),
  sellerDescription: z.string().optional(),
  listingType: z.string().min(1, "El tipo de anuncio es requerido."),
  condition: z.string().min(1, "La condición es requerida."),
  brandId: z.string().min(1, "La marca es requerida."),
  modelId: z.string().min(1, "El modelo es requerida."),
  vehicleTypeId: z.string().min(1, "El tipo de vehículo es requerido."),
  year: z.preprocess(
    (val) => (val === "" || val === null || val === undefined || isNaN(Number(val)) ? undefined : Number(val)),
    z.number({ required_error: "El año es requerido." }).int().optional()
  ),
  price: z.preprocess(
    (val) => (val ? String(val).replace(/,/g, '') : undefined),
    z.coerce.number({invalid_type_error: "El precio debe ser un número."}).positive("El precio debe ser un número positivo.")
  ),
  negotiable: z.boolean().default(false),
});

type BasicInfoFormValues = z.infer<typeof basicInfoSchema>;


const formatCurrencyInput = (value: string): string => {
    if (!value) return "";
    let num = value.replace(/[^\d.]/g, '');
    const parts = num.split('.');
    let integerPart = parts[0];
    let decimalPart = parts.length > 1 ? '.' + parts[1].slice(0, 2) : '';

    if (integerPart.length > 12) {
      integerPart = integerPart.slice(0, 12);
    }

    integerPart = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    
    return integerPart + decimalPart;
};

export function Step1BasicInfo() {
    const { listing, updateListing, nextStep, showAutocomplete, isEditing } = useVehicleWizard();
    const [countries, setCountries] = useState<Country[]>([]);
    const [allVehicleTypes, setAllVehicleTypes] = useState<VehicleType[]>([]);
    const [listingTypes, setListingTypes] = useState<ListingType[]>([]);
    const [vehicleConditions, setVehicleConditions] = useState<VehicleCondition[]>([]);
    const [brands, setBrands] = useState<Brand[]>([]);
    const [models, setModels] = useState<Model[]>([]);
    const [selectedCountry, setSelectedCountry] = useState<Country | null>(null);
    const [isGeneratingTitle, setIsGeneratingTitle] = useState(false);
    const [isAutocompleting, setIsAutocompleting] = useState(false);
    const { toast } = useToast();
  
    const form = useForm<BasicInfoFormValues>({
        resolver: zodResolver(basicInfoSchema),
        defaultValues: listing as BasicInfoFormValues,
    });
    
    useEffect(() => {
        if(listing) {
            form.reset(listing as BasicInfoFormValues);
        }
    }, [listing, form]);

    useEffect(() => {
        return () => {
            if (form.formState.isDirty) {
                updateListing(form.getValues());
            }
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        const unsubCountries = onSnapshot(collection(db, "countries"), (snap) => {
            setCountries(snap.docs.map(d => ({...d.data(), id: d.id } as Country)).filter(c => !c.disabled));
        });
        const unsubTypes = onSnapshot(collection(db, "vehicleTypes"), (snap) => {
            setAllVehicleTypes(snap.docs.map(d => ({...d.data(), id: d.id } as VehicleType)).filter(vt => !vt.disabled));
        });
         const unsubListingTypes = onSnapshot(collection(db, "listingTypes"), (snap) => {
            setListingTypes(snap.docs.map(d => ({...d.data(), id: d.id } as ListingType)).filter(lt => !lt.disabled).sort((a,b) => (a.order ?? 99) - (b.order ?? 99)));
        });
        const unsubConditions = onSnapshot(collection(db, "vehicleConditions"), (snap) => {
            setVehicleConditions(snap.docs.map(d => ({...d.data(), id: d.id } as VehicleCondition)).filter(vc => !vc.disabled));
        });
        const unsubBrands = onSnapshot(collection(db, "brands"), (snap) => {
            setBrands(snap.docs.map(d => ({...d.data(), id: d.id } as Brand)).filter(b => !b.disabled));
        });
        const unsubModels = onSnapshot(collection(db, "models"), (snap) => {
            setModels(snap.docs.map(d => ({...d.data(), id: d.id } as Model)).filter(m => !m.disabled));
        });
        return () => {
            unsubCountries();
            unsubTypes();
            unsubListingTypes();
            unsubConditions();
            unsubBrands();
            unsubModels();
        }
    }, []);
    
    const selectedCountryId = form.watch("countryId");
    const selectedBrandId = form.watch("brandId");
    const selectedModelId = form.watch("modelId");

    const filteredModels = useMemo(() => {
        if (!selectedBrandId) return [];
        return models.filter(model => model.brandId === selectedBrandId);
    }, [models, selectedBrandId]);

    const selectedModel = useMemo(() => {
      if (!selectedModelId) return null;
      return models.find(m => m.id === selectedModelId);
    }, [models, selectedModelId]);
    
    const availableVehicleTypes = useMemo(() => {
        if (!selectedModel) return [];
        return allVehicleTypes.filter(type => selectedModel.vehicleTypeIds.includes(type.id));
    }, [selectedModel, allVehicleTypes]);

    useEffect(() => {
        if (!selectedModelId) return; // Don't do anything if no model is selected
    
        const currentVehicleTypeId = form.getValues("vehicleTypeId");
    
        // Check if the currently selected vehicle type is still valid for the new model.
        const isCurrentTypeValid = availableVehicleTypes.some(vt => vt.id === currentVehicleTypeId);
    
        // If we are editing, we prioritize the loaded listing data.
        if (isEditing) {
            // If the loaded vehicle type from the listing is valid, make sure it's set.
            const listingVehicleTypeId = listing.vehicleTypeId;
            if (listingVehicleTypeId && availableVehicleTypes.some(vt => vt.id === listingVehicleTypeId)) {
                if (form.getValues("vehicleTypeId") !== listingVehicleTypeId) {
                     form.setValue("vehicleTypeId", listingVehicleTypeId, { shouldValidate: true });
                }
            } else if (!isCurrentTypeValid) {
                 // If the loaded or current one is no longer valid, reset it.
                 form.setValue("vehicleTypeId", "", { shouldValidate: true });
            }
        } else { // This is for creating a new vehicle
            // If current type is no longer valid, reset it
            if (currentVehicleTypeId && !isCurrentTypeValid) {
                form.setValue("vehicleTypeId", "", { shouldValidate: true });
            } 
            // If no type is selected and there's only one option, auto-select it.
            else if (!currentVehicleTypeId && availableVehicleTypes.length === 1) {
                form.setValue("vehicleTypeId", availableVehicleTypes[0].id, { shouldValidate: true });
            }
        }
    
    }, [selectedModelId, availableVehicleTypes, form, isEditing, listing.vehicleTypeId]);

    const yearOptions = useMemo(() => {
        if (!selectedModel) return [];
        const start = selectedModel.startYear;
        const end = selectedModel.endYear || new Date().getFullYear();
        const years = [];
        for (let i = end; i >= start; i--) {
            years.push({ value: i.toString(), label: i.toString() });
        }
        return years;
    }, [selectedModel]);
    
    useEffect(() => {
        if (selectedCountryId) {
            const country = countries.find(c => c.id === selectedCountryId);
            setSelectedCountry(country || null);
        } else {
            setSelectedCountry(null);
        }
    }, [selectedCountryId, countries]);

    const handleGenerateTitle = async () => {
        const { brandId, modelId, year, condition } = form.getValues();
        if (!brandId || !modelId || !year || !condition) {
            toast({
                variant: 'destructive',
                title: 'Información Incompleta',
                description: 'Por favor, selecciona marca, modelo, año y condición antes de generar un título.',
            });
            return;
        }

        setIsGeneratingTitle(true);
        try {
            const brandName = brands.find(b => b.id === brandId)?.name || '';
            const modelName = models.find(m => m.id === modelId)?.name || '';
            
            const input: GenerateTitleInput = {
                brandName,
                modelName,
                year,
                condition,
            };

            const result = await generateTitle(input);
            if (result.title) {
                form.setValue('title', result.title, { shouldValidate: true, shouldDirty: true });
                toast({
                    title: 'Título Generado',
                    description: 'Se ha generado un nuevo título para tu anuncio.',
                });
            }
        } catch (error) {
            console.error('Error generating title:', error);
            toast({
                variant: 'destructive',
                title: 'Error del Asistente',
                description: 'No se pudo generar un título. Por favor, inténtalo de nuevo.',
            });
        } finally {
            setIsGeneratingTitle(false);
        }
    };
    
    const handleAutocomplete = async () => {
        const { brandId, modelId, year, condition, countryId } = form.getValues();
        
        setIsAutocompleting(true);
        try {
            const input: AutocompleteInput = {
                step: 1,
                listing: { ...listing, ...form.getValues() },
                brandId,
                modelId,
                year,
                condition,
                countryId,
            }
            const result = await autocompleteVehicleStep(input);

            if (result.title) form.setValue('title', result.title, { shouldDirty: true, shouldValidate: true });
            if (result.sellerDescription) form.setValue('sellerDescription', result.sellerDescription, { shouldDirty: true, shouldValidate: true });
            if (result.price) form.setValue('price', result.price, { shouldDirty: true, shouldValidate: true });

            toast({
                title: "Campos Autocompletados",
                description: "Se han rellenado los campos sugeridos.",
            });

        } catch (error) {
            console.error("Error autocompleting fields:", error);
            toast({
                variant: "destructive",
                title: "Error al Autocompletar",
                description: "No se pudieron obtener sugerencias. Inténtalo de nuevo.",
            });
        } finally {
            setIsAutocompleting(false);
        }
    };

    const onSubmit = (data: BasicInfoFormValues) => {
        updateListing(data as Partial<NewVehicleListing>);
        nextStep();
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {showAutocomplete && (
                    <div className="flex justify-end">
                        <Button type="button" variant="outline" onClick={handleAutocomplete} disabled={isAutocompleting}>
                            {isAutocompleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Bot className="mr-2 h-4 w-4" />}
                            Autocompletar
                        </Button>
                    </div>
                )}
                 <FormField
                    control={form.control}
                    name="countryId"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>País de Publicación</FormLabel>
                            <Combobox
                                options={countries.map(c => ({ value: c.id, label: c.commonName }))}
                                value={field.value}
                                onChange={(value) => {
                                    field.onChange(value);
                                    form.setValue("brandId", "");
                                    form.setValue("modelId", "");
                                    form.setValue("year", undefined);
                                    form.setValue("vehicleTypeId", "");
                                }}
                                placeholder="Selecciona un país..."
                                searchPlaceholder="Buscar país..."
                                emptyMessage="No se encontró el país."
                            />
                            <FormMessage />
                        </FormItem>
                    )}
                />
                 
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                     <FormField
                        control={form.control}
                        name="brandId"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Marca</FormLabel>
                                <Combobox
                                    options={brands.map(b => ({ value: b.id, label: b.name }))}
                                    value={field.value}
                                    onChange={(value) => {
                                        field.onChange(value);
                                        form.setValue("modelId", "");
                                        form.setValue("year", undefined);
                                        form.setValue("vehicleTypeId", "");
                                    }}
                                    placeholder="Selecciona una marca..."
                                    searchPlaceholder="Buscar marca..."
                                    emptyMessage="No se encontró la marca."
                                    disabled={!selectedCountryId}
                                />
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                     <FormField
                        control={form.control}
                        name="modelId"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Modelo</FormLabel>
                                <Combobox
                                    options={filteredModels.map(m => ({ value: m.id, label: m.name }))}
                                    value={field.value}
                                    onChange={(value) => {
                                        field.onChange(value);
                                        form.setValue("year", undefined);
                                        form.setValue("vehicleTypeId", "");
                                    }}
                                    placeholder="Selecciona un modelo..."
                                    searchPlaceholder="Buscar modelo..."
                                    emptyMessage="No se encontró el modelo."
                                    disabled={!selectedBrandId}
                                />
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="vehicleTypeId"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Tipo de Vehículo</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value} disabled={!selectedModelId || availableVehicleTypes.length === 0}>
                                    <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Seleccione un tipo" />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {availableVehicleTypes.map((type) => (
                                          <SelectItem key={type.id} value={type.id}>{type.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                     <FormField
                        control={form.control}
                        name="year"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Año</FormLabel>
                                <Combobox
                                    options={yearOptions}
                                    value={field.value ? String(field.value) : undefined}
                                    onChange={(value) => field.onChange(value ? parseInt(value, 10) : undefined)}
                                    placeholder="Seleccionar Año"
                                    searchPlaceholder="Buscar año..."
                                    emptyMessage="No se encontró el año."
                                    disabled={!selectedModelId}
                                />
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <FormField
                        control={form.control}
                        name="listingType"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Tipo de Anuncio</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                                    <FormControl>
                                        <SelectTrigger><SelectValue placeholder="Selecciona un tipo" /></SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {listingTypes.map((type) => (
                                          <SelectItem key={type.id} value={type.value}>{type.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                     <FormField
                        control={form.control}
                        name="condition"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Condición</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                                    <FormControl>
                                        <SelectTrigger><SelectValue placeholder="Selecciona una condición" /></SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {vehicleConditions.map((condition) => (
                                          <SelectItem key={condition.id} value={condition.value}>{condition.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>

                 <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                    <FormField
                        control={form.control}
                        name="price"
                        render={({ field }) => (
                            <FormItem className="md:col-span-2">
                                <FormLabel>Precio ({selectedCountry?.currencySymbol || 'Moneda Local'})</FormLabel>
                                <FormControl>
                                    <Input 
                                        type="text" 
                                        placeholder="Ej: 12,500,000.00" 
                                        {...field}
                                        value={field.value ? formatCurrencyInput(String(field.value)) : ""}
                                        onChange={(e) => {
                                            const formattedValue = formatCurrencyInput(e.target.value);
                                            field.onChange(formattedValue);
                                        }}
                                        disabled={!selectedCountryId}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="negotiable"
                        render={({ field }) => (
                            <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-3 h-10">
                                <FormControl>
                                    <Checkbox
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                    />
                                </FormControl>
                                <div className="space-y-1 leading-none">
                                    <FormLabel>
                                        Precio es Negociable
                                    </FormLabel>
                                </div>
                            </FormItem>
                        )}
                    />
                 </div>

                <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Título del Anuncio</FormLabel>
                            <div className="relative">
                                <FormControl>
                                    <Input {...field} placeholder="Ej: Toyota Corolla 2022 en excelente estado" />
                                </FormControl>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8"
                                    onClick={handleGenerateTitle}
                                    disabled={isGeneratingTitle}
                                >
                                    {isGeneratingTitle ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <Sparkles className="h-4 w-4 text-primary" />
                                    )}
                                    <span className="sr-only">Generar Título</span>
                                </Button>
                            </div>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FormField
                    control={form.control}
                    name="sellerDescription"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Descripción del Vendedor (Opcional)</FormLabel>
                            <FormControl><Textarea {...field} placeholder="Menciona detalles adicionales, extras, o el estado general del vehículo." /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                
                 <div className="flex flex-col md:flex-row gap-2 md:justify-end pt-4">
                    <Button type="submit" className="w-full md:w-auto">Siguiente: Características</Button>
                </div>
            </form>
        </Form>
    );
}

    