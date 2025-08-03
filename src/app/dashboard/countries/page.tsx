
"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { collection, getDocs, addDoc, doc, deleteDoc, writeBatch, onSnapshot } from "firebase/firestore";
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
import { MoreHorizontal, PlusCircle, Upload, Download, Trash2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";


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
}

const initialCountries: Omit<Country, 'id'>[] = [
    {
        commonName: "Costa Rica",
        officialName: "República de Costa Rica",
        region: "América Central",
        isoCodeNumeric: "188",
        isoCodeAlpha2: "CR",
        currencyName: "Colón Costarricense",
        currencySymbol: "₡",
        mainLanguage: "Español",
    },
    {
        commonName: "Estados Unidos",
        officialName: "Estados Unidos de América",
        region: "América del Norte",
        isoCodeNumeric: "840",
        isoCodeAlpha2: "US",
        currencyName: "Dólar estadounidense",
        currencySymbol: "$",
        mainLanguage: "Inglés",
    },
    {
        commonName: "España",
        officialName: "Reino de España",
        region: "Europa",
        isoCodeNumeric: "724",
        isoCodeAlpha2: "ES",
        currencyName: "Euro",
        currencySymbol: "€",
        mainLanguage: "Español",
    },
     {
        commonName: "Japón",
        officialName: "Estado de Japón",
        region: "Asia Oriental",
        isoCodeNumeric: "392",
        isoCodeAlpha2: "JP",
        currencyName: "Yen",
        currencySymbol: "¥",
        mainLanguage: "Japonés",
    },
];

const countryFormSchema = z.object({
  commonName: z.string().min(1, "Common name is required."),
  officialName: z.string().min(1, "Official name is required."),
  region: z.string().min(1, "Region is required."),
  isoCodeNumeric: z.string().min(1, "Numeric ISO code is required."),
  isoCodeAlpha2: z.string().min(2, "Alpha-2 ISO code must be 2 characters.").max(2, "Alpha-2 ISO code must be 2 characters."),
  currencyName: z.string().min(1, "Currency name is required."),
  currencySymbol: z.string().min(1, "Currency symbol is required."),
  mainLanguage: z.string().min(1, "Main language is required."),
});

type CountryFormValues = z.infer<typeof countryFormSchema>;


export default function CountriesPage() {
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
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
    },
  });

  const seedInitialData = async () => {
    try {
      const batch = writeBatch(db);
      initialCountries.forEach(countryData => {
        const docRef = doc(countriesCollectionRef);
        batch.set(docRef, countryData);
      });
      await batch.commit();
      console.log("Initial country data seeded.");
    } catch (error) {
      console.error("Error seeding initial data:", error);
      toast({ variant: "destructive", title: "Seeding Failed", description: "Could not seed initial country data." });
    }
  };


  useEffect(() => {
    setLoading(true);
    const unsubscribe = onSnapshot(countriesCollectionRef, 
      (querySnapshot) => {
        if (querySnapshot.empty) {
          // If the collection is empty, seed initial data.
          // The listener will automatically pick up the newly added data.
          seedInitialData();
        } else {
          const countriesList = querySnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Country));
          setCountries(countriesList);
        }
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
  }, []);

  const handleExport = () => {
    try {
      const headers = [
        "id", "commonName", "officialName", "region", 
        "isoCodeNumeric", "isoCodeAlpha2", "currencyName", 
        "currencySymbol", "mainLanguage"
      ];
      
      const rows = countries.map(country => 
        [
          country.id,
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
            const lines = text.split('\n').filter(line => line.trim() !== '');
            if (lines.length < 2) {
                 toast({ variant: "destructive", title: "Import Failed", description: "CSV file is empty or has no data." });
                 return;
            }
            
            const headers = lines[0].split(',').map(h => h.trim());
            const importedData: Omit<Country, 'id'>[] = lines.slice(1).map((line) => {
                const values = line.split(',');
                const countryObject = headers.reduce((obj, header, index) => {
                    const value = values[index];
                    if (header !== 'id') { // Don't import the ID from CSV
                      (obj as any)[header] = value ? value.trim().replace(/"/g, '') : '';
                    }
                    return obj;
                }, {} as any);
                return countryObject as Omit<Country, 'id'>;
            });
            
            const batch = writeBatch(db);
            importedData.forEach(countryData => {
              const docRef = doc(countriesCollectionRef);
              batch.set(docRef, countryData);
            });
            await batch.commit();
            
            toast({ title: "Import Successful", description: `${importedData.length} countries imported.` });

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
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button id="add-country-button">
                  <PlusCircle className="mr-2 h-4 w-4" /> Add Country
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                  <DialogTitle>Add New Country</DialogTitle>
                  <DialogDescription>Enter the details for the new country.</DialogDescription>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onAddCountrySubmit)} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField control={form.control} name="commonName" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Common Name</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}/>
                      <FormField control={form.control} name="officialName" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Official Name</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}/>
                      <FormField control={form.control} name="region" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Region</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}/>
                       <FormField control={form.control} name="mainLanguage" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Main Language</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}/>
                      <FormField control={form.control} name="isoCodeAlpha2" render={({ field }) => (
                        <FormItem>
                          <FormLabel>ISO Alpha-2</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}/>
                      <FormField control={form.control} name="isoCodeNumeric" render={({ field }) => (
                        <FormItem>
                          <FormLabel>ISO Numeric</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}/>
                      <FormField control={form.control} name="currencyName" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Currency Name</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}/>
                      <FormField control={form.control} name="currencySymbol" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Currency Symbol</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}/>
                    </div>
                    <DialogFooter>
                      <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>Cancel</Button>
                      <Button type="submit">Save Country</Button>
                    </DialogFooter>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
        </div>
      </div>

      <Card id="country-list-card">
        <CardHeader>
          <CardTitle>Country Data</CardTitle>
          <CardDescription>A list of countries and their relevant information.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table id="countries-table">
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Región</TableHead>
                <TableHead>ISO (Alpha-2)</TableHead>
                <TableHead>Moneda</TableHead>
                <TableHead>Idioma</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
                {loading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-[200px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                    </TableRow>
                  ))
                ) : countries.map(country => (
                  <TableRow key={country.id} id={`country-row-${country.id}`}>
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
                            <DropdownMenuItem>Edit</DropdownMenuItem>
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
    </div>
  );

      

    