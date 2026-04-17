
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
import { MoreHorizontal, PlusCircle, Loader2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import type { Country, Restaurant } from "@/lib/types";
import { db } from "@/lib/firebase";
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from "firebase/firestore";
import { Skeleton } from "@/components/ui/skeleton";

export function CountryTable() {
  const [countries, setCountries] = React.useState<Country[]>([]);
  const [allRestaurants, setAllRestaurants] = React.useState<Restaurant[]>([]);
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [isAlertOpen, setIsAlertOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [currentCountry, setCurrentCountry] = React.useState<Country | null>(null);
  const [loading, setLoading] = React.useState(true);
  const { toast } = useToast();

  const fetchData = React.useCallback(async () => {
    setLoading(true);
    try {
        const [countriesSnapshot, restaurantsSnapshot] = await Promise.all([
            getDocs(collection(db, "countries")),
            getDocs(collection(db, "restaurants")),
        ]);
        const fetchedCountries = countriesSnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })) as Country[];
        setCountries(fetchedCountries);

        const fetchedRestaurants = restaurantsSnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })) as Restaurant[];
        setAllRestaurants(fetchedRestaurants);
    } catch(e) {
        console.error("Failed to load data from Firestore", e);
        toast({ variant: "destructive", title: "Error", description: "Could not load country data." });
    } finally {
        setLoading(false);
    }
  }, [toast]);

  React.useEffect(() => {
    fetchData();
  }, [fetchData]);

  const restaurantsPerCountry = React.useMemo(() => {
    const counts: Record<string, number> = {};
    for (const restaurant of allRestaurants) {
        if(restaurant.countryId) {
            counts[restaurant.countryId] = (counts[restaurant.countryId] || 0) + 1;
        }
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

  const handleFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const status = formData.get("status") === 'on' ? 'active' : 'inactive';
    
    if (!name) {
      toast({ variant: 'destructive', title: 'Name is required' });
      setIsSubmitting(false);
      return;
    }

    try {
      if (currentCountry) {
        const countryRef = doc(db, "countries", currentCountry.id);
        await updateDoc(countryRef, { name, status });
        toast({ title: "Country Updated", description: `Successfully updated ${name}.` });
      } else {
        await addDoc(collection(db, "countries"), { name, status });
        toast({ title: "Country Created", description: `Successfully created ${name}.` });
      }
      fetchData();
      setIsFormOpen(false);
      setCurrentCountry(null);
    } catch (error) {
      console.error("Error saving country:", error);
      toast({ variant: "destructive", title: "Database Error", description: "Could not save country." });
    } finally {
        setIsSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (currentCountry) {
        try {
            await deleteDoc(doc(db, "countries", currentCountry.id));
            toast({ title: "Country Deleted", description: `Successfully deleted ${currentCountry.name}.` });
            fetchData();
        } catch (error) {
            console.error("Error deleting country:", error);
            toast({ variant: "destructive", title: "Database Error", description: "Could not delete country." });
        }
    }
    setIsAlertOpen(false);
    setCurrentCountry(null);
  };
  
  if (loading) {
    return (
        <div className="space-y-4">
            <div className="flex justify-end">
                <Skeleton className="h-10 w-36" />
            </div>
            <div className="rounded-lg border">
                <Skeleton className="h-64 w-full" />
            </div>
        </div>
    )
  }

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
                <Input id="name" name="name" defaultValue={currentCountry?.name} className="col-span-3" required />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="status" className="text-right">Status</Label>
                <Switch id="status" name="status" defaultChecked={currentCountry ? currentCountry.status === 'active' : true} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save changes
              </Button>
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
