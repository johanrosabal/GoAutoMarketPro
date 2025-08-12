
"use client";

import { useEffect, useMemo, useState, useRef, memo } from "react";
import Image from "next/image";
import { useForm, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, writeBatch, getDocs } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { db, storage } from "@/lib/firebase";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { MoreHorizontal, PlusCircle, Pencil, Trash2, UploadCloud, Replace, Ban, CheckCircle, Copy, Eye } from "lucide-react";
import { Combobox } from "@/components/ui/combobox";

// Types and Schemas
interface Country {
  id: string;
  commonName: string;
}

interface Brand {
  id: string;
  name: string;
  logoUrl: string;
  countryId: string;
  disabled?: boolean;
}

const brandFormSchema = z.object({
  name: z.string().min(1, "El nombre de la marca es requerido."),
  countryId: z.string().min(1, "El país es requerido."),
  logo: z.any().optional(),
});

type BrandFormValues = z.infer<typeof brandFormSchema>;

interface BrandFormProps {
    form: UseFormReturn<BrandFormValues>;
    onSubmit: (data: BrandFormValues) => void;
    setIsFormDialogOpen: (isOpen: boolean) => void;
    countries: Country[];
    logoPreview: string | null;
    handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    handleRemoveLogo: () => void;
    fileInputRef: React.RefObject<HTMLInputElement>;
}

const BrandForm = memo(({ form, onSubmit, setIsFormDialogOpen, countries, logoPreview, handleFileChange, handleRemoveLogo, fileInputRef }: BrandFormProps) => (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="space-y-4">
            <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem>
                    <FormLabel>Nombre de la Marca</FormLabel>
                    <FormControl><Input {...field} placeholder="Ej: Toyota, Ford" /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
            <FormField control={form.control} name="countryId" render={({ field }) => (
                <FormItem>
                    <FormLabel>País de Origen</FormLabel>
                    <Combobox
                        options={countries.map(c => ({ value: c.id, label: c.commonName }))}
                        value={field.value}
                        onChange={field.onChange}
                        placeholder="Selecciona un país"
                        searchPlaceholder="Buscar país..."
                        emptyMessage="No se encontró el país."
                    />
                    <FormMessage />
                </FormItem>
            )} />
            <FormItem>
                <FormLabel>Logo de la Marca</FormLabel>
                <FormControl>
                    <div>
                        <Input 
                            id="logo-upload" 
                            type="file" 
                            ref={fileInputRef} 
                            className="hidden" 
                            accept="image/*" 
                            onChange={handleFileChange} 
                        />
                        {logoPreview ? (
                            <div className="group relative w-48 h-48">
                                <Image
                                    src={logoPreview}
                                    alt="Vista previa del logo"
                                    width={192}
                                    height={192}
                                    className="h-48 w-48 rounded-lg object-contain border"
                                />
                                <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black bg-opacity-60 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg">
                                    <Button
                                        type="button"
                                        size="icon"
                                        variant="outline"
                                        onClick={() => fileInputRef.current?.click()}
                                    >
                                        <Replace className="h-5 w-5" />
                                        <span className="sr-only">Reemplazar</span>
                                    </Button>
                                    <Button
                                        type="button"
                                        size="icon"
                                        variant="destructive"
                                        onClick={handleRemoveLogo}
                                    >
                                        <Trash2 className="h-5 w-5" />
                                        <span className="sr-only">Eliminar</span>
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <div
                                className="flex flex-col items-center justify-center w-48 h-48 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted"
                                onClick={() => fileInputRef.current?.click()}
                            >
                                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                    <UploadCloud className="w-10 h-10 mb-3 text-muted-foreground" />
                                    <p className="mb-2 text-sm text-muted-foreground">
                                        <span className="font-semibold">Haz clic para subir</span>
                                    </p>
                                    <p className="text-xs text-muted-foreground">SVG, PNG, JPG o GIF</p>
                                </div>
                            </div>
                        )}
                        <p className="text-xs text-muted-foreground mt-2">
                           Tamaño recomendado: 256x256px. Máx 2MB.
                        </p>
                    </div>
                </FormControl>
                <FormMessage />
            </FormItem>
        </div>
        <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsFormDialogOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isDirty || logoPreview ? 'Guardar Cambios' : 'Añadir Marca'}</Button>
        </DialogFooter>
      </form>
    </Form>
));
BrandForm.displayName = "BrandForm";


export default function BrandsPage() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [selectedBrand, setSelectedBrand] = useState<Brand | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [brandFilter, setBrandFilter] = useState("");
  const [countryFilter, setCountryFilter] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const form = useForm<BrandFormValues>({
    resolver: zodResolver(brandFormSchema),
    defaultValues: { name: "", countryId: "" },
  });

  // Fetch countries for the dropdown
  useEffect(() => {
    const countriesCollectionRef = collection(db, "countries");
    const unsubscribe = onSnapshot(countriesCollectionRef, (snapshot) => {
      const countryList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Country));
      setCountries(countryList);
    });
    return () => unsubscribe();
  }, []);

  // Fetch brands in real-time
  useEffect(() => {
    setLoading(true);
    const brandsCollectionRef = collection(db, "brands");
    const unsubscribe = onSnapshot(brandsCollectionRef, (snapshot) => {
      const brandsList = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Brand));
      setBrands(brandsList);
      setLoading(false);
    }, (error) => {
      console.error("Error al obtener marcas:", error);
      toast({ variant: "destructive", title: "Error de Carga", description: "No se pudieron obtener los datos de las marcas." });
      setLoading(false);
    });
    return () => unsubscribe();
  }, [toast]);
  

  // Reset form and states when dialog closes or selection changes
  useEffect(() => {
    if (!isFormDialogOpen) {
      if(!isDetailsDialogOpen) setSelectedBrand(null);
      form.reset({ name: "", countryId: "" });
      setLogoFile(null);
      setLogoPreview(null);
    } else if (selectedBrand) {
      form.reset({
        name: selectedBrand.name,
        countryId: selectedBrand.countryId,
      });
      setLogoPreview(selectedBrand.logoUrl);
    } else {
      form.reset({ name: "", countryId: "" });
      setLogoPreview(null);
    }
  }, [isFormDialogOpen, isDetailsDialogOpen, selectedBrand, form]);

  const countriesMap = useMemo(() => new Map(countries.map(c => [c.id, c.commonName])), [countries]);
  
  const filteredBrands = useMemo(() => {
    return brands.filter(brand => {
      const brandNameMatch = brand.name.toLowerCase().includes(brandFilter.toLowerCase());
      const countryMatch = countryFilter ? brand.countryId === countryFilter : true;
      return brandNameMatch && countryMatch;
    });
  }, [brands, brandFilter, countryFilter]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLogoFile(file);
      setLogoPreview(URL.createObjectURL(file));
      form.setValue("logo", file, { shouldDirty: true });
    }
  };

  const handleRemoveLogo = () => {
    setLogoFile(null);
    setLogoPreview(null);
    form.setValue("logo", null, { shouldDirty: true });
    if(fileInputRef.current) {
        fileInputRef.current.value = "";
    }
  }

  async function onSubmit(data: BrandFormValues) {
    const isEditing = !!selectedBrand;
    try {
      let logoUrl = selectedBrand?.logoUrl || "";
      
      // If logo is removed
      if (form.formState.dirtyFields.logo && !logoFile) {
        if(selectedBrand?.logoUrl) {
            const oldLogoRef = ref(storage, selectedBrand.logoUrl);
            await deleteObject(oldLogoRef).catch(err => console.error("La eliminación del logo anterior falló, puede que no exista.", err));
        }
        logoUrl = "";
      }

      if (logoFile) {
        if (isEditing && selectedBrand?.logoUrl && selectedBrand.logoUrl.includes("firebasestorage")) {
             const oldLogoRef = ref(storage, selectedBrand.logoUrl);
             await deleteObject(oldLogoRef).catch(err => console.warn("No se pudo eliminar el logo anterior, puede que no exista.", err));
        }
        const storageRef = ref(storage, `brand-logos/${Date.now()}-${logoFile.name}`);
        await uploadBytes(storageRef, logoFile);
        logoUrl = await getDownloadURL(storageRef);
      }

      const brandData = {
        name: data.name,
        countryId: data.countryId,
        logoUrl: logoUrl,
        disabled: isEditing ? selectedBrand.disabled : false,
      };

      if (isEditing) {
        const brandDocRef = doc(db, "brands", selectedBrand.id);
        await updateDoc(brandDocRef, brandData);
        toast({ title: "Marca Actualizada", description: `${data.name} ha sido actualizada.` });
      } else {
        await addDoc(collection(db, "brands"), brandData);
        toast({ title: "Marca Añadida", description: `${data.name} ha sido añadida.` });
      }

      setIsFormDialogOpen(false);
    } catch (error) {
      console.error("Error al guardar la marca:", error);
      toast({ variant: "destructive", title: "Error al Guardar", description: "No se pudo guardar la marca." });
    }
  }

  async function handleDeleteBrand(brand: Brand) {
    try {
      // Delete Firestore document
      await deleteDoc(doc(db, "brands", brand.id));

      // Delete logo from Storage if it's not a placeholder or empty
      if (brand.logoUrl && !brand.logoUrl.includes("placehold.co")) {
        const logoRef = ref(storage, brand.logoUrl);
        await deleteObject(logoRef).catch(error => {
            // It's okay if the file doesn't exist, maybe it was already deleted.
            if (error.code !== 'storage/object-not-found') {
                throw error;
            }
            console.warn("Archivo de logo no encontrado, puede que ya haya sido eliminado:", brand.logoUrl);
        });
      }
      
      toast({ title: "Marca Eliminada", description: "La marca ha sido eliminada." });
    } catch (error) {
      console.error("Error al eliminar la marca:", error);
      toast({ variant: "destructive", title: "Error al Eliminar", description: "No se pudo eliminar la marca." });
    }
  }

  async function handleToggleActive(brand: Brand) {
    const brandDocRef = doc(db, "brands", brand.id);
    const newDisabledState = !brand.disabled;
    try {
      await updateDoc(brandDocRef, { disabled: newDisabledState });
      toast({
        title: "Éxito",
        description: `La marca ha sido ${newDisabledState ? 'desactivada' : 'activada'}.`
      });
    } catch (error) {
      console.error("Error al actualizar el estado de la marca:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo actualizar el estado de la marca."
      });
    }
  }

  async function handleBulkToggleActive(activate: boolean) {
    const actionText = activate ? 'activar' : 'desactivar';
    const actionTextPast = activate ? 'activadas' : 'desactivadas';

    try {
        const brandsCollectionRef = collection(db, "brands");
        const querySnapshot = await getDocs(brandsCollectionRef);
        if (querySnapshot.empty) {
            toast({ title: `No se Encontraron Marcas`, description: `No hay marcas para ${actionText}.` });
            return;
        }
        
        const batch = writeBatch(db);
        querySnapshot.docs.forEach(doc => {
            batch.update(doc.ref, { disabled: !activate });
        });
        
        await batch.commit();
        
        toast({ title: `Todas las Marcas ${actionTextPast}`, description: `Todas las marcas han sido marcadas como ${activate ? 'activas' : 'inactivas'}.` });
    } catch (error) {
        console.error(`Error al ${actionText} todas las marcas:`, error);
        toast({ variant: "destructive", title: `Error en ${actionText}`, description: `No se pudieron ${actionText} todas las marcas.` });
    }
  }
  
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copiado", description: "ID de la marca copiado al portapapeles." });
  }

  return (
    <div id="brands-page" className="space-y-8">
      <div id="brands-header" className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Gestionar Marcas</h1>
          <p className="text-muted-foreground">Añade, edita y gestiona las marcas de vehículos.</p>
        </div>
        <div className="flex items-center gap-2">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button id="activate-all-brands-button" variant="outline">
                  <CheckCircle className="mr-2 h-4 w-4" /> Activar Todas
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>¿Estás absolutamente seguro?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esto marcará todas las marcas como activas.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={() => handleBulkToggleActive(true)}>Continuar</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button id="deactivate-all-brands-button" variant="outline">
                  <Ban className="mr-2 h-4 w-4" /> Desactivar Todas
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>¿Estás absolutamente seguro?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esto marcará todas las marcas como inactivas.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={() => handleBulkToggleActive(false)}>Continuar</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <Dialog open={isFormDialogOpen} onOpenChange={setIsFormDialogOpen}>
                <DialogTrigger asChild>
                    <Button id="add-brand-button" onClick={() => { setSelectedBrand(null); form.reset(); }}>
                      <PlusCircle /> Añadir Marca
                    </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>{selectedBrand ? 'Editar Marca' : 'Añadir Nueva Marca'}</DialogTitle>
                        <DialogDescription>
                           {selectedBrand ? 'Actualiza los detalles de esta marca.' : 'Introduce los detalles para la nueva marca.'}
                        </DialogDescription>
                    </DialogHeader>
                    <BrandForm 
                        form={form} 
                        onSubmit={onSubmit} 
                        setIsFormDialogOpen={setIsFormDialogOpen} 
                        countries={countries}
                        logoPreview={logoPreview}
                        handleFileChange={handleFileChange}
                        handleRemoveLogo={handleRemoveLogo}
                        fileInputRef={fileInputRef}
                    />
                </DialogContent>
            </Dialog>
        </div>
      </div>

      <Card id="brand-list-card">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Lista de Marcas</CardTitle>
              <CardDescription>Una lista de todas las marcas registradas.</CardDescription>
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Filtrar por Nombre de Marca..."
                value={brandFilter}
                onChange={(e) => setBrandFilter(e.target.value)}
                className="max-w-sm"
              />
              <Select value={countryFilter} onValueChange={(value) => setCountryFilter(value === "all" ? "" : value)}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filtrar por País..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los Países</SelectItem>
                  {countries.map(country => (
                    <SelectItem key={country.id} value={country.id}>{country.commonName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table id="brands-table">
            <TableHeader>
              <TableRow>
                <TableHead className="w-[50px]">#</TableHead>
                <TableHead className="w-[100px]">Logo</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>País</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-[30px]" /></TableCell>
                    <TableCell><Skeleton className="h-12 w-12 rounded-md" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[120px]" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-6 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                  </TableRow>
                ))
              ) : filteredBrands.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">No se encontraron marcas.</TableCell>
                </TableRow>
              ) : (
                filteredBrands.map((brand, index) => (
                  <TableRow key={brand.id} id={`brand-row-${brand.id}`}>
                    <TableCell className="font-medium">{index + 1}</TableCell>
                    <TableCell>
                      <Image
                        src={brand.logoUrl || 'https://placehold.co/128x128.png?text=No+Logo'}
                        alt={`${brand.name} logo`}
                        width={48}
                        height={48}
                        className="h-12 w-12 rounded-md object-contain border"
                      />
                    </TableCell>
                    <TableCell className="font-medium">{brand.name}</TableCell>
                    <TableCell>{countriesMap.get(brand.countryId) || 'N/A'}</TableCell>
                    <TableCell>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            {brand.disabled ? (
                              <Ban className="h-5 w-5 text-destructive" />
                            ) : (
                              <CheckCircle className="h-5 w-5 text-green-500" />
                            )}
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{brand.disabled ? 'Inactiva' : 'Activa'}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </TableCell>
                    <TableCell>
                      <AlertDialog>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button id={`brand-actions-button-${brand.id}`} aria-haspopup="true" size="icon" variant="ghost">
                              <MoreHorizontal />
                              <span className="sr-only">Menú</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                             <DropdownMenuItem onClick={() => { setSelectedBrand(brand); setIsDetailsDialogOpen(true); }}>
                                <Eye className="mr-2 h-4 w-4" /> Ver Detalles
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => { setSelectedBrand(brand); setIsFormDialogOpen(true); }}>
                              <Pencil className="mr-2 h-4 w-4" /> Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleToggleActive(brand)}>
                              {brand.disabled ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                              {brand.disabled ? 'Activar' : 'Desactivar'}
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
                              Esta acción no se puede deshacer. Esto eliminará permanentemente la marca <span className="font-bold">{brand.name}</span>.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteBrand(brand)}>Continuar</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
          <DialogContent>
            <DialogHeader>
                <DialogTitle>Detalles de {selectedBrand?.name}</DialogTitle>
                <DialogDescription>Viendo los detalles completos para {selectedBrand?.name}.</DialogDescription>
            </DialogHeader>
            {selectedBrand && (
                <div className="space-y-4 text-sm">
                    <div className="flex items-center justify-center">
                        <Image
                            src={selectedBrand.logoUrl || 'https://placehold.co/128x128.png'}
                            alt={`${selectedBrand.name} logo`}
                            width={128}
                            height={128}
                            className="h-32 w-32 rounded-lg object-contain border"
                        />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                        <p className="font-medium text-muted-foreground col-span-1">Nombre</p>
                        <p className="col-span-2">{selectedBrand.name}</p>

                        <p className="font-medium text-muted-foreground col-span-1">País</p>
                        <p className="col-span-2">{countriesMap.get(selectedBrand.countryId) || 'N/A'}</p>

                        <p className="font-medium text-muted-foreground col-span-1">Estado</p>
                        <p className="col-span-2">{selectedBrand.disabled ? 'Inactiva' : 'Activa'}</p>

                        <p className="font-medium text-muted-foreground col-span-1">ID</p>
                        <div className="col-span-2 flex items-center gap-2">
                            <p className="font-mono text-xs break-all">{selectedBrand.id}</p>
                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => copyToClipboard(selectedBrand.id)}>
                                <Copy className="h-4 w-4"/>
                            </Button>
                        </div>
                    </div>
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
