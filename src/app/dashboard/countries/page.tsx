
"use client";

import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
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
import { MoreHorizontal, PlusCircle, Upload, Download } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";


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

const initialCountries: Country[] = [
    {
        id: "1",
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
        id: "2",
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
        id: "3",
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
        id: "4",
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
  const [countries, setCountries] = useState<Country[]>(initialCountries);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    reader.onload = (e) => {
        try {
            const text = e.target?.result as string;
            const lines = text.split('\n').filter(line => line.trim() !== '');
            if (lines.length < 2) {
                 toast({ variant: "destructive", title: "Import Failed", description: "CSV file is empty or has no data." });
                 return;
            }
            
            const headers = lines[0].split(',').map(h => h.trim());
            const importedData: Country[] = lines.slice(1).map((line, index) => {
                const values = line.split(',');
                const countryObject = headers.reduce((obj, header, index) => {
                    const value = values[index];
                    (obj as any)[header] = value ? value.trim().replace(/"/g, '') : '';
                    return obj;
                }, {} as any);
                countryObject.id = `imported-${Date.now()}-${index}`;
                return countryObject as Country;
            });

            setCountries(prev => [...prev, ...importedData]);
            
            toast({ title: "Import Successful", description: `${importedData.length} countries imported.` });

        } catch (error) {
             console.error("Failed to parse CSV:", error);
             toast({ variant: "destructive", title: "Import Failed", description: "Could not parse the CSV file." });
        } finally {
            if(fileInputRef.current) {
                fileInputRef.current.value = "";
            }
        }
    };
    reader.readAsText(file);
  };

  function onAddCountrySubmit(data: CountryFormValues) {
    const newCountry: Country = {
        id: `manual-${Date.now()}`,
        ...data,
    };
    setCountries(prev => [...prev, newCountry]);
    toast({ title: "Country Added", description: `${data.commonName} has been added.` });
    setIsAddDialogOpen(false);
    form.reset();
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
                {countries.map(country => (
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
                          <DropdownMenuItem className="text-destructive">Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
