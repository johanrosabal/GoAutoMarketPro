

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, type UseFormReturn, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { collection, getDocs, addDoc, doc, deleteDoc, writeBatch, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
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
import { MoreHorizontal, PlusCircle, Upload, Download, Trash2, Pencil, CheckCircle, Ban, Eye } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { Country, Brand } from "@/lib/types";
import { Separator } from "@/components/ui/separator";


const countryFormSchema = z.object({
  commonName: z.string().min(1, "El nombre común es requerido."),
  officialName: z.string().min(1, "El nombre oficial es requerido."),
  region: z.string().min(1, "La región es requerida."),
  isoCodeNumeric: z.string().min(1, "El código ISO numérico es requerido."),
  isoCodeAlpha2: z.string().length(2, "El código ISO Alpha-2 debe tener 2 caracteres."),
  currencyName: z.string().min(1, "El nombre de la moneda es requerido."),
  currencySymbol: z.string().min(1, "El símbolo de la moneda es requerido."),
  currencyCode: z.string().max(3, "El código de moneda no puede tener más de 3 caracteres.").optional(),
  mainLanguage: z.string().min(1, "El idioma principal es requerido."),
  vatRate: z.coerce.number({invalid_type_error: "Debe ser un número."}).nonnegative("El impuesto no puede ser negativo.").optional(),
  internationalFormat: z.string().optional(),
  disabled: z.boolean().optional().default(false),
});

type CountryFormValues = z.infer<typeof countryFormSchema>;

interface CountryFormProps {
    form: UseFormReturn<CountryFormValues>;
    handleSubmit: (data: CountryFormValues) => void;
    onCancel: () => void;
    submitButtonText: string;
}

const CountryForm = ({ form, handleSubmit, onCancel, submitButtonText }: CountryFormProps) => {
    
    const watchedLanguage = useWatch({ control: form.control, name: 'mainLanguage'});
    const watchedIsoAlpha2 = useWatch({ control: form.control, name: 'isoCodeAlpha2'});

    useEffect(() => {
        const getLangCode = (lang: string) => {
            if (!lang) return '';
            const lowerLang = lang.toLowerCase();
            if (lowerLang.startsWith('español')) return 'es';
            if (lowerLang.startsWith('english')) return 'en';
            // Add more language mappings as needed
            return lowerLang.substring(0, 2);
        };
        
        if(watchedLanguage && watchedIsoAlpha2) {
            const langCode = getLangCode(watchedLanguage);
            const format = `${langCode}-${watchedIsoAlpha2.toUpperCase()}`;
            form.setValue('internationalFormat', format);
        }

    }, [watchedLanguage, watchedIsoAlpha2, form]);
    
    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6 max-h-[75vh] overflow-y-auto pr-4">
                {/* Main Info */}
                <div className="space-y-4">
                    <h4 className="text-sm font-medium">Información Principal</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField control={form.control} name="commonName" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Nombre Común</FormLabel>
                                <FormControl><Input {...field} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />
                        <FormField control={form.control} name="officialName" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Nombre Oficial</FormLabel>
                                <FormControl><Input {...field} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />
                    </div>
                </div>

                <Separator />
                
                {/* Regional & Currency Details */}
                <div className="space-y-4">
                    <h4 className="text-sm font-medium">Detalles Regionales y Monetarios</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                         <FormField control={form.control} name="region" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Región</FormLabel>
                                <FormControl><Input {...field} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />
                        <FormField control={form.control} name="mainLanguage" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Idioma Principal</FormLabel>
                                <FormControl><Input {...field} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />
                        <FormField control={form.control} name="currencyName" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Nombre de la Moneda</FormLabel>
                                <FormControl><Input {...field} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />
                        <FormField control={form.control} name="currencySymbol" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Símbolo de la Moneda</FormLabel>
                                <FormControl><Input {...field} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />
                        <FormField control={form.control} name="currencyCode" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Código de Moneda (ISO)</FormLabel>
                                <FormControl>
                                    <Input 
                                        {...field} 
                                        value={field.value ?? ''}
                                        placeholder="ej. USD, CRC" 
                                        maxLength={3}
                                        onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />
                         <FormField control={form.control} name="vatRate" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Imp. V/A</FormLabel>
                                <FormControl>
                                    <Input
                                        type="number"
                                        {...field}
                                        value={field.value ?? ''}
                                        onChange={e => field.onChange(e.target.value === '' ? undefined : Number(e.target.value))}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />
                    </div>
                </div>

                <Separator />

                {/* Standard Codes */}
                <div className="space-y-4">
                    <h4 className="text-sm font-medium">Códigos Estándar</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <FormField control={form.control} name="isoCodeAlpha2" render={({ field }) => (
                            <FormItem>
                                <FormLabel>ISO Alpha-2</FormLabel>
                                <FormControl><Input {...field} maxLength={2} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />
                        <FormField control={form.control} name="isoCodeNumeric" render={({ field }) => (
                            <FormItem>
                                <FormLabel>ISO Numérico</FormLabel>
                                <FormControl><Input {...field} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />
                        <FormField control={form.control} name="internationalFormat" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Formato Moneda Internacional</FormLabel>
                                <FormControl><Input {...field} readOnly className="font-mono bg-muted"/></FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />
                    </div>
                </div>

                <DialogFooter className="pt-4">
                    <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
                    <Button type="submit" disabled={form.formState.isSubmitting}>{submitButtonText}</Button>
                </DialogFooter>
            </form>
        </Form>
    );
}

export default function CountriesPage() {
  const [countries, setCountries] = useState<Country[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState<Country | null>(null);
  const [countryFilter, setCountryFilter] = useState("");
  const [regionFilter, setRegionFilter] = useState("");
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const countriesCollectionRef = collection(db, "countries");

  const form = useForm<CountryFormValues>({
    resolver: zodResolver(countryFormSchema),
    defaultValues: {
      commonName: "",
      officialName: "",
      region: "",
      isoCodeNumeric: "",
      isoCodeAlpha2: "",
      currencyName: "",
      currencySymbol: "",
      currencyCode: "",
      mainLanguage: "",
      vatRate: undefined,
      internationalFormat: "",
      disabled: false,
    },
  });

  useEffect(() => {
    setLoading(true);
    const unsubscribe = onSnapshot(countriesCollectionRef, 
      (querySnapshot) => {
        const countriesList = querySnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Country));
        setCountries(countriesList);
        setLoading(false);
      }, 
      (error) => {
        console.error("Error al obtener países en tiempo real:", error);
        toast({ variant: "destructive", title: "Error de Carga", description: "No se pudieron obtener los datos de los países." });
        setLoading(false);
      }
    );
  
    // Cleanup subscription on component unmount
    return () => unsubscribe();
  }, [toast]);
  
  useEffect(() => {
    const brandsCollectionRef = collection(db, "brands");
    const unsubscribe = onSnapshot(brandsCollectionRef, (snapshot) => {
        const brandsList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Brand));
        setBrands(brandsList);
    });
    return () => unsubscribe();
  }, []);
  
  const brandCountByCountry = useMemo(() => {
    const counts = new Map<string, number>();
    brands.forEach(brand => {
        counts.set(brand.countryId, (counts.get(brand.countryId) || 0) + 1);
    });
    return counts;
  }, [brands]);

  useEffect(() => {
    if (isEditDialogOpen && selectedCountry) {
        form.reset({
            commonName: selectedCountry.commonName || "",
            officialName: selectedCountry.officialName || "",
            region: selectedCountry.region || "",
            isoCodeNumeric: selectedCountry.isoCodeNumeric || "",
            isoCodeAlpha2: selectedCountry.isoCodeAlpha2 || "",
            currencyName: selectedCountry.currencyName || "",
            currencySymbol: selectedCountry.currencySymbol || "",
            currencyCode: selectedCountry.currencyCode || "",
            mainLanguage: selectedCountry.mainLanguage || "",
            vatRate: selectedCountry.vatRate ?? undefined,
            internationalFormat: selectedCountry.internationalFormat || "",
            disabled: selectedCountry.disabled ?? false,
        });
    } else {
        form.reset({
            commonName: "",
            officialName: "",
            region: "",
            isoCodeNumeric: "",
            isoCodeAlpha2: "",
            currencyName: "",
            currencySymbol: "",
            currencyCode: "",
            mainLanguage: "",
            vatRate: undefined,
            internationalFormat: "",
            disabled: false,
        });
    }
  }, [isEditDialogOpen, selectedCountry, form]);

  const handleExport = () => {
    try {
      const headers = [
        "commonName", "officialName", "region", 
        "isoCodeNumeric", "isoCodeAlpha2", "currencyName", 
        "currencySymbol", "currencyCode", "mainLanguage", "vatRate"
      ];
      
      const safeString = (val: string | undefined | null) => {
        if (val === null || val === undefined) return '""';
        return `"${String(val).replace(/"/g, '""')}"`;
      };


      const rows = countries.map(country => 
        [
          safeString(country.commonName),
          safeString(country.officialName),
          safeString(country.region),
          country.isoCodeNumeric,
          country.isoCodeAlpha2,
          safeString(country.currencyName),
          safeString(country.currencySymbol),
          safeString(country.currencyCode),
          safeString(country.mainLanguage),
          country.vatRate || 0
        ].join(',')
      );

      const csvContent = [headers.join(','), ...rows].join('\n');
      
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", "countries.csv");
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

       toast({ title: "Exportación Exitosa", description: "Los datos de los países han sido exportados." });

    } catch (error) {
       console.error("Fallo al exportar países:", error);
       toast({ variant: "destructive", title: "Exportación Fallida", description: "No se pudieron exportar los datos de los países." });
    }
  };
  
  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      toast({ variant: "destructive", title: "Importación Fallida", description: "No se seleccionó ningún archivo." });
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const text = e.target?.result as string;
            const lines = text.split('\n').filter(line => line.trim() !== '').slice(1); // Skip header row
            
            if (lines.length === 0) {
                 toast({ variant: "destructive", title: "Importación Fallida", description: "El archivo CSV no tiene filas de datos." });
                 return;
            }

            const fieldMapping: (keyof Omit<Country, 'id' | 'disabled'>)[] = [
                'commonName', 'officialName', 'region', 'isoCodeNumeric', 
                'isoCodeAlpha2', 'currencyName', 'currencySymbol', 'currencyCode', 'mainLanguage', 'vatRate'
            ];
            
            const importedData = lines.map((line) => {
                const values = line.split(',').map(v => v.trim().replace(/"/g, ''));
                const countryObject = fieldMapping.reduce((obj, fieldName, index) => {
                    if (values[index] !== undefined) {
                        (obj as any)[fieldName] = fieldName === 'vatRate' ? parseFloat(values[index]) : values[index];
                    }
                    return obj;
                }, {} as Omit<Country, 'id' | 'disabled'>);
                return countryObject;
            });
            
            const batch = writeBatch(db);
            importedData.forEach(countryData => {
              const validation = countryFormSchema.safeParse(countryData);
              if (validation.success) {
                  const docRef = doc(countriesCollectionRef);
                  batch.set(docRef, validation.data);
              } else {
                  console.warn("Omitiendo fila inválida:", countryData, validation.error.flatten().fieldErrors);
              }
            });
            await batch.commit();
            
            toast({ title: "Importación Exitosa", description: `${importedData.length} países procesados.` });

        } catch (error) {
             console.error("Fallo al analizar o importar CSV:", error);
             toast({ variant: "destructive", title: "Importación Fallida", description: "No se pudo importar el archivo CSV." });
        } finally {
            if(fileInputRef.current) {
                fileInputRef.current.value = "";
            }
        }
    };
    reader.readAsText(file);
  };

  async function onAddCountrySubmit(data: CountryFormValues) {
    try {
      await addDoc(countriesCollectionRef, data);
      toast({ title: "País Añadido", description: `${data.commonName} ha sido añadido.` });
      setIsAddDialogOpen(false);
      form.reset();
    } catch(error) {
      console.error("Error al añadir país: ", error);
      toast({ variant: "destructive", title: "Error al Añadir", description: "No se pudo añadir el país." });
    }
  }

  const handleDetailsCountryClick = (country: Country) => {
    setSelectedCountry(country);
    setIsDetailsDialogOpen(true);
  };
  
  const handleEditCountryClick = (country: Country) => {
    setSelectedCountry(country);
    setIsEditDialogOpen(true);
  };

  async function onEditCountrySubmit(data: CountryFormValues) {
    if (!selectedCountry) return;
    try {
      const countryDocRef = doc(db, "countries", selectedCountry.id);
      // Ensure optional fields that are empty are sent as null
      const dataToSave = {
        ...data,
        vatRate: data.vatRate === undefined ? null : data.vatRate,
        currencyCode: data.currencyCode === undefined ? null : data.currencyCode,
      };
      await updateDoc(countryDocRef, dataToSave as any);
      toast({ title: "País Actualizado", description: `${data.commonName} ha sido actualizado.` });
      setIsEditDialogOpen(false);
      setSelectedCountry(null);
    } catch (error) {
      console.error("Error al actualizar país:", error);
      toast({ variant: "destructive", title: "Actualización Fallida", description: "No se pudo actualizar el país." });
    }
  }


  async function handleDeleteCountry(countryId: string) {
    try {
        const countryDocRef = doc(db, "countries", countryId);
        await deleteDoc(countryDocRef);
        toast({ title: "País Eliminado", description: "El país ha sido eliminado." });
    } catch (error) {
        console.error("Error al eliminar país: ", error);
        toast({ variant: "destructive", title: "Eliminación Fallida", description: "No se pudo eliminar el país." });
    }
  }

  const handleToggleActive = async (country: Country) => {
    const countryDocRef = doc(db, "countries", country.id);
    const newDisabledState = !country.disabled;
    try {
        await updateDoc(countryDocRef, { disabled: newDisabledState });
        toast({
            title: "Éxito",
            description: `El país ha sido ${newDisabledState ? 'desactivado' : 'activado'}.`
        });
    } catch (error) {
        console.error("Error al actualizar estado del país:", error);
        toast({
            variant: "destructive",
            title: "Error",
            description: "No se pudo actualizar el estado del país."
        });
    }
  };
  
  async function handleDeleteAllCountries() {
    try {
      const querySnapshot = await getDocs(countriesCollectionRef);
      if (querySnapshot.empty) {
        toast({ title: "No se Encontraron Países", description: "No hay países para eliminar." });
        return;
      }
      
      const batch = writeBatch(db);
      querySnapshot.docs.forEach(doc => {
        batch.delete(doc.ref);
      });
      
      await batch.commit();
      
      toast({ title: "Todos los Países Eliminados", description: "Todos los datos de los países han sido eliminados." });
    } catch (error) {
      console.error("Error al eliminar todos los países:", error);
      toast({ variant: "destructive", title: "Eliminación Fallida", description: "No se pudieron eliminar todos los países." });
    }
  }
  
  async function handleDeactivateAllCountries() {
    try {
      const querySnapshot = await getDocs(countriesCollectionRef);
      if (querySnapshot.empty) {
        toast({ title: "No se Encontraron Países", description: "No hay países para desactivar." });
        return;
      }
      
      const batch = writeBatch(db);
      querySnapshot.docs.forEach(doc => {
        batch.update(doc.ref, { disabled: true });
      });
      
      await batch.commit();
      
      toast({ title: "Todos los Países Desactivados", description: "Todos los países han sido marcados como inactivos." });
    } catch (error) {
      console.error("Error al desactivar todos los países:", error);
      toast({ variant: "destructive", title: "Desactivación Fallida", description: "No se pudieron desactivar todos los países." });
    }
  }

  const uniqueRegions = useMemo(() => {
    const regions = new Set(countries.map(c => c.region));
    return Array.from(regions).sort();
  }, [countries]);


  const filteredCountries = countries.filter(country => {
    const countryMatch = country.commonName.toLowerCase().includes(countryFilter.toLowerCase());
    const regionMatch = regionFilter ? country.region === regionFilter : true;
    return countryMatch && regionMatch;
  });

  return (
    <div id="countries-page" className="space-y-8">
      <div id="countries-header" className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Gestionar Países</h1>
          <p className="text-muted-foreground">
            Ver y gestionar la información de los países.
          </p>
        </div>
        <div className="flex items-center gap-2">
            <Input id="import-file-input" type="file" ref={fileInputRef} className="hidden" accept=".csv" onChange={handleFileChange} />
            <Button id="import-countries-button" variant="outline" onClick={handleImportClick}>
                <Upload className="mr-2 h-4 w-4" /> Importar
            </Button>
            <Button id="export-countries-button" variant="outline" onClick={handleExport}>
                <Download className="mr-2 h-4 w-4" /> Exportar
            </Button>
             <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button id="deactivate-all-countries-button" variant="outline">
                  <Ban className="mr-2 h-4 w-4" /> Desactivar Todos
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>¿Estás absolutamente seguro?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esto marcará todos los países como inactivos. Esta acción se puede revertir individualmente más tarde.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDeactivateAllCountries}
                  >
                    Continuar
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button id="delete-all-countries-button" variant="destructive">
                  <Trash2 className="mr-2 h-4 w-4" /> Eliminar Todos
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>¿Estás absolutamente seguro?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta acción no se puede deshacer. Esto eliminará permanentemente todos
                    los datos de países de la base de datos.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-destructive hover:bg-destructive/90"
                    onClick={handleDeleteAllCountries}
                  >
                    Continuar
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <Dialog open={isAddDialogOpen} onOpenChange={(isOpen) => { setIsAddDialogOpen(isOpen); if (!isOpen) setSelectedCountry(null); }}>
              <DialogTrigger asChild>
                <Button id="add-country-button" onClick={() => setSelectedCountry(null)}>
                  <PlusCircle className="mr-2 h-4 w-4" /> Añadir País
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-3xl">
                <DialogHeader>
                  <DialogTitle>Añadir Nuevo País</DialogTitle>
                  <DialogDescription>Introduce los detalles para el nuevo país.</DialogDescription>
                </DialogHeader>
                <CountryForm form={form} handleSubmit={onAddCountrySubmit} onCancel={() => setIsAddDialogOpen(false)} submitButtonText="Guardar País" />
              </DialogContent>
            </Dialog>
        </div>
      </div>

      <Card id="country-list-card">
        <CardHeader>
            <div className="flex justify-between items-center">
                <div>
                    <CardTitle>Datos de Países</CardTitle>
                    <CardDescription>Una lista de países y su información relevante.</CardDescription>
                </div>
                <div className="flex gap-2">
                    <Input 
                        placeholder="Filtrar por País..." 
                        value={countryFilter}
                        onChange={(e) => setCountryFilter(e.target.value)}
                        className="max-w-sm"
                    />
                    <Select value={regionFilter} onValueChange={(value) => setRegionFilter(value === "all" ? "" : value)}>
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Filtrar por Región..." />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Todas las Regiones</SelectItem>
                            {uniqueRegions.map(region => (
                                <SelectItem key={region} value={region}>{region}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>
        </CardHeader>
        <CardContent>
          <Table id="countries-table">
            <TableHeader>
              <TableRow>
                <TableHead className="w-[50px]">#</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>Región</TableHead>
                <TableHead>Formato Intl.</TableHead>
                <TableHead>Nº de Marcas</TableHead>
                <TableHead>Moneda</TableHead>
                <TableHead>IVA (%)</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
                {loading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-[30px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[200px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-6 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                    </TableRow>
                  ))
                ) : filteredCountries.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-24 text-center">
                      No se encontraron países. Añade un nuevo país para empezar.
                    </TableCell>
                  </TableRow>
                ) : filteredCountries.map((country, index) => (
                  <TableRow key={country.id} id={`country-row-${country.id}`}>
                    <TableCell className="font-medium">{index + 1}</TableCell>
                    <TableCell>
                        <p className="font-medium">{country.commonName}</p>
                        <p className="text-sm text-muted-foreground">{country.officialName}</p>
                    </TableCell>
                    <TableCell>{country.region}</TableCell>
                    <TableCell className="font-mono">{country.internationalFormat || 'N/A'}</TableCell>
                    <TableCell className="text-center">{brandCountByCountry.get(country.id) || 0}</TableCell>
                    <TableCell>
                         <div className="flex items-center gap-2">
                           <span className="text-2xl">{country.currencySymbol}</span>
                           <span>{country.currencyName} ({country.currencyCode})</span>
                        </div>
                    </TableCell>
                    <TableCell>{country.vatRate || 0}%</TableCell>
                    <TableCell>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            {country.disabled ? (
                              <Ban className="h-5 w-5 text-destructive" />
                            ) : (
                              <CheckCircle className="h-5 w-5 text-green-500" />
                            )}
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{country.disabled ? 'Inactivo' : 'Activo'}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </TableCell>
                    <TableCell>
                      <AlertDialog>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              id={`country-actions-button-${country.id}`}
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
                            <DropdownMenuItem onClick={() => handleDetailsCountryClick(country)}>
                                <Eye className="mr-2 h-4 w-4" /> Detalles
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleEditCountryClick(country)}>
                                <Pencil className="mr-2 h-4 w-4" /> Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleToggleActive(country)}>
                                {country.disabled ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                                {country.disabled ? 'Activar' : 'Desactivar'}
                            </DropdownMenuItem>
                             <AlertDialogTrigger asChild>
                               <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}>
                                   <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                               </DropdownMenuItem>
                            </AlertDialogTrigger>
                          </DropdownMenuContent>
                        </DropdownMenu>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    Esta acción no se puede deshacer. Esto eliminará permanentemente el país
                                    <span className="font-bold"> {country.commonName}</span>.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDeleteCountry(country.id)}>Continuar</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={isEditDialogOpen} onOpenChange={(isOpen) => { setIsEditDialogOpen(isOpen); if (!isOpen) setSelectedCountry(null); }}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Editar País</DialogTitle>
            <DialogDescription>Actualiza los detalles de {selectedCountry?.commonName}.</DialogDescription>
          </DialogHeader>
          <CountryForm form={form} handleSubmit={onEditCountrySubmit} onCancel={() => setIsEditDialogOpen(false)} submitButtonText="Guardar Cambios" />
        </DialogContent>
      </Dialog>
      
      <Dialog open={isDetailsDialogOpen} onOpenChange={(isOpen) => { setIsDetailsDialogOpen(isOpen); if (!isOpen) setSelectedCountry(null); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Detalles del País: {selectedCountry?.commonName}</DialogTitle>
            <DialogDescription>
              Viendo los detalles completos de {selectedCountry?.officialName}.
            </DialogDescription>
          </DialogHeader>
          {selectedCountry && (
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <p className="font-medium text-muted-foreground">Región</p>
                <p>{selectedCountry.region}</p>
                
                <p className="font-medium text-muted-foreground">Idioma Principal</p>
                <p>{selectedCountry.mainLanguage}</p>

                <p className="font-medium text-muted-foreground">Nombre de la Moneda</p>
                <p>{selectedCountry.currencyName}</p>

                <p className="font-medium text-muted-foreground">Símbolo de la Moneda</p>
                <p>{selectedCountry.currencySymbol}</p>

                <p className="font-medium text-muted-foreground">Código de Moneda</p>
                <p>{selectedCountry.currencyCode}</p>

                 <p className="font-medium text-muted-foreground">Imp. V/A</p>
                <p>{selectedCountry.vatRate || 0}%</p>

                <p className="font-medium text-muted-foreground">ISO Alpha-2</p>
                <p>{selectedCountry.isoCodeAlpha2}</p>

                <p className="font-medium text-muted-foreground">ISO Numérico</p>
                <p>{selectedCountry.isoCodeNumeric}</p>
                
                <p className="font-medium text-muted-foreground">Formato Internacional</p>
                <p>{selectedCountry.internationalFormat || 'N/A'}</p>
                
                <p className="font-medium text-muted-foreground">Estado</p>
                <p>{selectedCountry.disabled ? "Inactivo" : "Activo"}</p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDetailsDialogOpen(false)}>Cerrar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}
