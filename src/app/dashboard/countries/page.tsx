
"use client";

import { useRef } from "react";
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

const mockCountries: Country[] = [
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

export default function CountriesPage() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);


  const handleExport = () => {
    try {
      const headers = [
        "id", "commonName", "officialName", "region", 
        "isoCodeNumeric", "isoCodeAlpha2", "currencyName", 
        "currencySymbol", "mainLanguage"
      ];
      
      const rows = mockCountries.map(country => 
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
            const data = lines.slice(1).map(line => {
                const values = line.split(',');
                return headers.reduce((obj, header, index) => {
                    const value = values[index];
                    (obj as any)[header] = value ? value.trim().replace(/"/g, '') : '';
                    return obj;
                }, {});
            });

            console.log("Imported data:", data); // For now, just log it
            // Here you would typically update the state: setMockCountries(prev => [...prev, ...newData]);
            
            toast({ title: "Import Successful", description: `${data.length} countries imported.` });

        } catch (error) {
             console.error("Failed to parse CSV:", error);
             toast({ variant: "destructive", title: "Import Failed", description: "Could not parse the CSV file." });
        } finally {
            // Reset file input so the same file can be selected again
            if(fileInputRef.current) {
                fileInputRef.current.value = "";
            }
        }
    };
    reader.readAsText(file);
  };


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
            <Button id="add-country-button">
            <PlusCircle className="mr-2 h-4 w-4" /> Add Country
            </Button>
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
                {mockCountries.map(country => (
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
