
"use client";

import * as React from "react";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MoreHorizontal, PlusCircle } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import type { Country, Restaurant } from "@/lib/types";
import { countries as initialCountries, restaurants as initialRestaurants } from "@/lib/data";

export function CountryTable() {
  const [countries, setCountries] = React.useState<Country[]>([]);
  const [allRestaurants, setAllRestaurants] = React.useState<Restaurant[]>([]);
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [isAlertOpen, setIsAlertOpen] = React.useState(false);
  const [currentCountry, setCurrentCountry] = React.useState<Country | null>(null);
  const { toast } = useToast();

  React.useEffect(() => {
    try {
        const storedCountries = localStorage.getItem('countries');
        if (storedCountries) {
            setCountries(JSON.parse(storedCountries));
        } else {
            setCountries(initialCountries);
            localStorage.setItem('countries', JSON.stringify(initialCountries));
        }
    } catch(e) {
        console.error("Failed to load countries from local storage", e);
        setCountries(initialCountries);
    }

    try {
        const storedRestaurants = localStorage.getItem('restaurants');
        if (storedRestaurants) {
            setAllRestaurants(JSON.parse(storedRestaurants));
        } else {
            setAllRestaurants(initialRestaurants);
            localStorage.setItem('restaurants', JSON.stringify(initialRestaurants));
        }
    } catch(e) {
        console.error("Failed to load restaurants from local storage", e);
        setAllRestaurants(initialRestaurants);
    }
  }, []);

  const updateLocalStorage = (data: Country[]) => {
    localStorage.setItem('countries', JSON.stringify(data));
  };

  const restaurantsPerCountry = React.useMemo(() => {
    const counts: Record<string, number> = {};
    for (const restaurant of allRestaurants) {
        counts[restaurant.countryId] = (counts[restaurant.countryId] || 0) + 1;
    }
    return counts;
  }, [allRestaurants]);

  const handleEdit = (country: Country) => {
    setCurrentCountry(country);
    setIsFormOpen(true);
  };

  const handleCreate = () => {
    setCurrentCountry(null);
    setIsFormOpen(true);
  };
  
  const handleDelete = (country: Country) => {
    setCurrentCountry(country);
    setIsAlertOpen(true);
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const status = formData.get("status") === 'on' ? 'active' : 'inactive';
    let updatedCountries: Country[];

    if (currentCountry) {
      updatedCountries = countries.map(c => c.id === currentCountry.id ? { ...c, name, status } : c);
      toast({ title: "Country Updated", description: `Successfully updated ${name}.` });
    } else {
      const newCountry: Country = { id: `country-${Date.now()}`, name, status };
      updatedCountries = [...countries, newCountry];
      toast({ title: "Country Created", description: `Successfully created ${name}.` });
    }
    setCountries(updatedCountries);
    updateLocalStorage(updatedCountries);
    setIsFormOpen(false);
    setCurrentCountry(null);
  };

  const confirmDelete = () => {
    if (currentCountry) {
        const updatedCountries = countries.filter(c => c.id !== currentCountry.id);
        setCountries(updatedCountries);
        updateLocalStorage(updatedCountries);
        toast({ title: "Country Deleted", description: `Successfully deleted ${currentCountry.name}.` });
    }
    setIsAlertOpen(false);
    setCurrentCountry(null);
  };

  return (
    <>
      <div className="flex justify-end mb-4">
        <Button onClick={handleCreate}>
          <PlusCircle className="mr-2 h-4 w-4" /> Add Country
        </Button>
      </div>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Country Name</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Restaurants</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {countries.map((country) => (
              <TableRow key={country.id}>
                <TableCell className="font-medium">{country.name}</TableCell>
                <TableCell>
                  <Badge variant={country.status === "active" ? "default" : "secondary"}>
                    {country.status}
                  </Badge>
                </TableCell>
                <TableCell>{restaurantsPerCountry[country.id] || 0}</TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button aria-haspopup="true" size="icon" variant="ghost">
                        <MoreHorizontal className="h-4 w-4" />
                        <span className="sr-only">Toggle menu</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuItem onClick={() => handleEdit(country)}>Edit</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleDelete(country)} className="text-destructive">Delete</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{currentCountry ? "Edit Country" : "Create Country"}</DialogTitle>
            <DialogDescription>
              {currentCountry ? "Update the details of the country." : "Add a new country to the system."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleFormSubmit}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="name" className="text-right">Name</Label>
                <Input id="name" name="name" defaultValue={currentCountry?.name} className="col-span-3" />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="status" className="text-right">Status</Label>
                <Switch id="status" name="status" defaultChecked={currentCountry?.status === 'active'} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>Cancel</Button>
              <Button type="submit">Save changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      
      <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete the country
                    and all associated data.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={confirmDelete} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
