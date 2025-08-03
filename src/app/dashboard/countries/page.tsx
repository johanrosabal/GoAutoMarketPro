
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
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


interface Country {
    id: string;
    commonName: string;
    officialName: string;
    region: string;
    isoCodeNumeric: string;
    isoCodeAlpha2: string;
    currencyName: string;
    currencySymbol: string;
    mainLanguage: string;
    disabled?: boolean;
}

const countryFormSchema = z.object({
  commonName: z.string().min(1, "Common name is required."),
  officialName: z.string().min(1, "Official name is required."),
  region: z.string().min(1, "Region is required."),
  isoCodeNumeric: z.string().min(1, "Numeric ISO code is required."),
  isoCodeAlpha2: z.string().min(2, "Alpha-2 ISO code must be 2 characters.").max(2, "Alpha-2 ISO code must be 2 characters."),
  currencyName: z.string().min(1, "Currency name is required."),
  currencySymbol: z.string().min(1, "Currency symbol is required."),
  mainLanguage: z.string().min(1, "Main language is required."),
  disabled: z.boolean().optional().default(false),
});

type CountryFormValues = z.infer<typeof countryFormSchema>;


export default function CountriesPage() {
  const [countries, setCountries] = useState<Country[]>([]);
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
      mainLanguage: "",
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
        console.error("Error fetching countries in real-time:", error);
        toast({ variant: "destructive", title: "Fetch Failed", description: "Could not fetch country data." });
        setLoading(false);
      }
    );
  
    // Cleanup subscription on component unmount
    return () => unsubscribe();
  }, [toast]);
  
  useEffect(() => {
      if (isEditDialogOpen && selectedCountry) {
          form.reset(selectedCountry);
      } else {
          form.reset({
              commonName: "",
              officialName: "",
              region: "",
              isoCodeNumeric: "",
              isoCodeAlpha2: "",
              currencyName: "",
              currencySymbol: "",
              mainLanguage: "",
              disabled: false,
          });
      }
  }, [isEditDialogOpen, selectedCountry, form]);

  const handleExport = () => {
    try {
      const headers = [
        "commonName", "officialName", "region", 
        "isoCodeNumeric", "isoCodeAlpha2", "currencyName", 
        "currencySymbol", "mainLanguage"
      ];
      
      const rows = countries.map(country => 
        [
          `"${country.commonName.replace(/"/g, '""')}"`,
          `"${country.officialName.replace(/"/g, '""')}"`,
          `"${country.region.replace(/"/g, '""')}"`,
          country.isoCodeNumeric,
          country.isoCodeAlpha2,
          `"${country.currencyName.replace(/"/g, '""')}"`,
          `"${country.currencySymbol.replace(/"/g, '""')}"`,
          `"${country.mainLanguage.replace(/"/g, '""')}"`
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

       toast({ title: "Export Successful", description: "Country data has been exported." });

    } catch (error) {
       console.error("Failed to export countries:", error);
       toast({ variant: "destructive", title: "Export Failed", description: "Could not export country data." });
    }
  };
  
  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      toast({ variant: "destructive", title: "Import Failed", description: "No file selected." });
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const text = e.target?.result as string;
            const lines = text.split('\n').filter(line => line.trim() !== '').slice(1); // Skip header row
            
            if (lines.length === 0) {
                 toast({ variant: "destructive", title: "Import Failed", description: "CSV file has no data rows." });
                 return;
            }

            // Strict mapping from CSV columns to Firestore fields
            const fieldMapping: (keyof Omit<Country, 'id' | 'disabled'>)[] = [
                'commonName', 'officialName', 'region', 'isoCodeNumeric', 
                'isoCodeAlpha2', 'currencyName', 'currencySymbol', 'mainLanguage'
            ];
            
            const importedData = lines.map((line) => {
                const values = line.split(',').map(v => v.trim().replace(/"/g, ''));
                const countryObject = fieldMapping.reduce((obj, fieldName, index) => {
                    if (values[index] !== undefined) {
                        (obj as any)[fieldName] = values[index];
                    }
                    return obj;
                }, {} as Omit<Country, 'id' | 'disabled'>);
                return countryObject;
            });
            
            const batch = writeBatch(db);
            importedData.forEach(countryData => {
              // Validate data before adding to batch
              const validation = countryFormSchema.safeParse(countryData);
              if (validation.success) {
                  const docRef = doc(countriesCollectionRef);
                  batch.set(docRef, validation.data);
              } else {
                  console.warn("Skipping invalid row:", countryData, validation.error.flatten().fieldErrors);
              }
            });
            await batch.commit();
            
            toast({ title: "Import Successful", description: `${importedData.length} countries processed.` });

        } catch (error) {
             console.error("Failed to parse or import CSV:", error);
             toast({ variant: "destructive", title: "Import Failed", description: "Could not import the CSV file." });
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
      toast({ title: "Country Added", description: `${data.commonName} has been added.` });
      setIsAddDialogOpen(false);
      form.reset();
    } catch(error) {
      console.error("Error adding country: ", error);
      toast({ variant: "destructive", title: "Add Failed", description: "Could not add the country." });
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
      await updateDoc(countryDocRef, data as any);
      toast({ title: "Country Updated", description: `${data.commonName} has been updated.` });
      setIsEditDialogOpen(false);
      setSelectedCountry(null);
    } catch (error) {
      console.error("Error updating country:", error);
      toast({ variant: "destructive", title: "Update Failed", description: "Could not update country." });
    }
  }


  async function handleDeleteCountry(countryId: string) {
    try {
        const countryDocRef = doc(db, "countries", countryId);
        await deleteDoc(countryDocRef);
        toast({ title: "Country Deleted", description: "The country has been removed." });
    } catch (error) {
        console.error("Error deleting country: ", error);
        toast({ variant: "destructive", title: "Delete Failed", description: "Could not delete the country." });
    }
  }

  const handleToggleActive = async (country: Country) => {
    const countryDocRef = doc(db, "countries", country.id);
    const newDisabledState = !country.disabled;
    try {
        await updateDoc(countryDocRef, { disabled: newDisabledState });
        toast({
            title: "Success",
            description: `Country has been ${newDisabledState ? 'deactivated' : 'activated'}.`
        });
    } catch (error) {
        console.error("Error updating country status:", error);
        toast({
            variant: "destructive",
            title: "Error",
            description: "Could not update country status."
        });
    }
  };
  
  async function handleDeleteAllCountries() {
    try {
      const querySnapshot = await getDocs(countriesCollectionRef);
      if (querySnapshot.empty) {
        toast({ title: "No Countries Found", description: "There are no countries to delete." });
        return;
      }
      
      const batch = writeBatch(db);
      querySnapshot.docs.forEach(doc => {
        batch.delete(doc.ref);
      });
      
      await batch.commit();
      
      toast({ title: "All Countries Deleted", description: "All country data has been removed." });
    } catch (error) {
      console.error("Error deleting all countries:", error);
      toast({ variant: "destructive", title: "Delete All Failed", description: "Could not delete all countries." });
    }
  }
  
  async function handleDeactivateAllCountries() {
    try {
      const querySnapshot = await getDocs(countriesCollectionRef);
      if (querySnapshot.empty) {
        toast({ title: "No Countries Found", description: "There are no countries to deactivate." });
        return;
      }
      
      const batch = writeBatch(db);
      querySnapshot.docs.forEach(doc => {
        batch.update(doc.ref, { disabled: true });
      });
      
      await batch.commit();
      
      toast({ title: "All Countries Deactivated", description: "All countries have been set to inactive." });
    } catch (error) {
      console.error("Error deactivating all countries:", error);
      toast({ variant: "destructive", title: "Deactivation Failed", description: "Could not deactivate all countries." });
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

  const CountryForm = ({ handleSubmit, onCancel, submitButtonText }: { handleSubmit: any, onCancel: () => void, submitButtonText: string }) => (
      <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField control={form.control} name="commonName" render={({ field }) => (
                      <FormItem>
                          <FormLabel>Common Name</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                          <FormMessage />
                      </FormItem>
                  )} />
                  <FormField control={form.control} name="officialName" render={({ field }) => (
                      <FormItem>
                          <FormLabel>Official Name</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                          <FormMessage />
                      </FormItem>
                  )} />
                  <FormField control={form.control} name="region" render={({ field }) => (
                      <FormItem>
                          <FormLabel>Region</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                          <FormMessage />
                      </FormItem>
                  )} />
                  <FormField control={form.control} name="mainLanguage" render={({ field }) => (
                      <FormItem>
                          <FormLabel>Main Language</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                          <FormMessage />
                      </FormItem>
                  )} />
                  <FormField control={form.control} name="isoCodeAlpha2" render={({ field }) => (
                      <FormItem>
                          <FormLabel>ISO Alpha-2</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                          <FormMessage />
                      </FormItem>
                  )} />
                  <FormField control={form.control} name="isoCodeNumeric" render={({ field }) => (
                      <FormItem>
                          <FormLabel>ISO Numeric</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                          <FormMessage />
                      </FormItem>
                  )} />
                  <FormField control={form.control} name="currencyName" render={({ field }) => (
                      <FormItem>
                          <FormLabel>Currency Name</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                          <FormMessage />
                      </FormItem>
                  )} />
                  <FormField control={form.control} name="currencySymbol" render={({ field }) => (
                      <FormItem>
                          <FormLabel>Currency Symbol</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                          <FormMessage />
                      </FormItem>
                  )} />
              </div>
              <DialogFooter>
                  <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
                  <Button type="submit">{submitButtonText}</Button>
              </DialogFooter>
          </form>
      </Form>
  );

  return (
    <div id="countries-page" className="space-y-8">
      <div id="countries-header" className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Manage Countries</h1>
          <p className="text-muted-foreground">
            View and manage country information.
          </p>
        </div>
        <div className="flex items-center gap-2">
            <Input id="import-file-input" type="file" ref={fileInputRef} className="hidden" accept=".csv" onChange={handleFileChange} />
            <Button id="import-countries-button" variant="outline" onClick={handleImportClick}>
                <Upload className="mr-2 h-4 w-4" /> Import
            </Button>
            <Button id="export-countries-button" variant="outline" onClick={handleExport}>
                <Download className="mr-2 h-4 w-4" /> Export
            </Button>
             <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button id="deactivate-all-countries-button" variant="outline">
                  <Ban className="mr-2 h-4 w-4" /> Deactivate All
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will set all countries to inactive. This action can be reversed individually later.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDeactivateAllCountries}
                  >
                    Continue
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button id="delete-all-countries-button" variant="destructive">
                  <Trash2 className="mr-2 h-4 w-4" /> Delete All
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete all
                    country data from the database.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-destructive hover:bg-destructive/90"
                    onClick={handleDeleteAllCountries}
                  >
                    Continue
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <Dialog open={isAddDialogOpen} onOpenChange={(isOpen) => { setIsAddDialogOpen(isOpen); if (!isOpen) setSelectedCountry(null); }}>
              <DialogTrigger asChild>
                <Button id="add-country-button" onClick={() => setSelectedCountry(null)}>
                  <PlusCircle className="mr-2 h-4 w-4" /> Add Country
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                  <DialogTitle>Add New Country</DialogTitle>
                  <DialogDescription>Enter the details for the new country.</DialogDescription>
                </DialogHeader>
                <CountryForm handleSubmit={onAddCountrySubmit} onCancel={() => setIsAddDialogOpen(false)} submitButtonText="Save Country" />
              </DialogContent>
            </Dialog>
        </div>
      </div>

      <Card id="country-list-card">
        <CardHeader>
            <div className="flex justify-between items-center">
                <div>
                    <CardTitle>Country Data</CardTitle>
                    <CardDescription>A list of countries and their relevant information.</CardDescription>
                </div>
                <div className="flex gap-2">
                    <Input 
                        placeholder="Filter by Country..." 
                        value={countryFilter}
                        onChange={(e) => setCountryFilter(e.target.value)}
                        className="max-w-sm"
                    />
                    <Select value={regionFilter} onValueChange={(value) => setRegionFilter(value === "all" ? "" : value)}>
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Filter by Region..." />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Regions</SelectItem>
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
                <TableHead>ISO (Alpha-2)</TableHead>
                <TableHead>Moneda</TableHead>
                <TableHead>Idioma</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
                {loading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-[20px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[200px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-6 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                    </TableRow>
                  ))
                ) : filteredCountries.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center">
                      No countries found. Add a new country to get started.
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
                    <TableCell>
                        <div className="flex flex-col">
                           <span>{country.isoCodeAlpha2}</span>
                           <span className="text-xs text-muted-foreground">{country.isoCodeNumeric}</span>
                        </div>
                    </TableCell>
                    <TableCell>
                         <div className="flex items-center gap-2">
                           <span className="text-2xl">{country.currencySymbol}</span>
                           <span>{country.currencyName}</span>
                        </div>
                    </TableCell>
                    <TableCell>{country.mainLanguage}</TableCell>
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
                            <p>{country.disabled ? 'Inactive' : 'Active'}</p>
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
                              <span className="sr-only">Toggle menu</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => handleDetailsCountryClick(country)}>
                                <Eye className="mr-2 h-4 w-4" /> Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleEditCountryClick(country)}>
                                <Pencil className="mr-2 h-4 w-4" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleToggleActive(country)}>
                                {country.disabled ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                                {country.disabled ? 'Activate' : 'Deactivate'}
                            </DropdownMenuItem>
                             <AlertDialogTrigger asChild>
                               <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}>
                                   <Trash2 className="mr-2 h-4 w-4" /> Delete
                               </DropdownMenuItem>
                            </AlertDialogTrigger>
                          </DropdownMenuContent>
                        </DropdownMenu>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This action cannot be undone. This will permanently delete the country
                                    <span className="font-bold"> {country.commonName}</span>.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDeleteCountry(country.id)}>Continue</AlertDialogAction>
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
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Edit Country</DialogTitle>
            <DialogDescription>Update the details for {selectedCountry?.commonName}.</DialogDescription>
          </DialogHeader>
          <CountryForm handleSubmit={onEditCountrySubmit} onCancel={() => setIsEditDialogOpen(false)} submitButtonText="Save Changes" />
        </DialogContent>
      </Dialog>
      
      <Dialog open={isDetailsDialogOpen} onOpenChange={(isOpen) => { setIsDetailsDialogOpen(isOpen); if (!isOpen) setSelectedCountry(null); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Country Details: {selectedCountry?.commonName}</DialogTitle>
            <DialogDescription>
              Viewing full details for {selectedCountry?.officialName}.
            </DialogDescription>
          </DialogHeader>
          {selectedCountry && (
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <p className="font-medium text-muted-foreground">Region</p>
                <p>{selectedCountry.region}</p>
                
                <p className="font-medium text-muted-foreground">Main Language</p>
                <p>{selectedCountry.mainLanguage}</p>

                <p className="font-medium text-muted-foreground">Currency Name</p>
                <p>{selectedCountry.currencyName}</p>

                <p className="font-medium text-muted-foreground">Currency Symbol</p>
                <p>{selectedCountry.currencySymbol}</p>

                <p className="font-medium text-muted-foreground">ISO Alpha-2</p>
                <p>{selectedCountry.isoCodeAlpha2}</p>

                <p className="font-medium text-muted-foreground">ISO Numeric</p>
                <p>{selectedCountry.isoCodeNumeric}</p>
                
                <p className="font-medium text-muted-foreground">Status</p>
                <p>{selectedCountry.disabled ? "Inactive" : "Active"}</p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDetailsDialogOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}

    