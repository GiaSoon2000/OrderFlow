
"use client";

import { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
  } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { PlusCircle, Edit, Sparkles, Loader2 } from 'lucide-react';
import { menuCategories as initialCategories, menuItems as initialItems, menus } from '@/lib/data';
import type { MenuCategory, MenuItem } from '@/lib/types';
import { generateMenuItemDescription } from '@/ai/flows/menu-item-description-generator';
import { useAuth } from '@/components/auth/auth-provider';

export function MenuEditor() {
    const { user } = useAuth();
    const [categories, setCategories] = useState<MenuCategory[]>([]);
    const [items, setItems] = useState<MenuItem[]>([]);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [currentItem, setCurrentItem] = useState<MenuItem | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [itemNameForGen, setItemNameForGen] = useState('');
    const [itemDescForGen, setItemDescForGen] = useState('');
    const { toast } = useToast();

    useEffect(() => {
        if (user?.restaurantId) {
            const menu = menus.find(m => m.restaurantId === user.restaurantId);
            const menuId = menu?.id || '';
            const restaurantCategories = initialCategories.filter(c => c.menuId === menuId);
            setCategories(restaurantCategories);
            
            const categoryIds = restaurantCategories.map(c => c.id);
            try {
                const storageKey = `menu_items_${user.restaurantId}`;
                const storedItems: MenuItem[] = JSON.parse(localStorage.getItem(storageKey) || '[]');
                if (storedItems.length > 0) {
                    setItems(storedItems);
                } else {
                    const restaurantItems = initialItems.filter(i => categoryIds.includes(i.categoryId));
                    setItems(restaurantItems);
                    localStorage.setItem(storageKey, JSON.stringify(restaurantItems));
                }
            } catch (e) {
                console.error("Failed to load menu items from local storage", e);
                const restaurantItems = initialItems.filter(i => categoryIds.includes(i.categoryId));
                setItems(restaurantItems);
            }
        }
    }, [user]);

    const updateLocalStorage = (data: MenuItem[]) => {
        if (user?.restaurantId) {
            localStorage.setItem(`menu_items_${user.restaurantId}`, JSON.stringify(data));
        }
    };

    const handleEdit = (item: MenuItem) => {
        setCurrentItem(item);
        setItemNameForGen(item.name);
        setItemDescForGen(item.description);
        setIsFormOpen(true);
    };

    const handleCreate = (categoryId: string) => {
        setCurrentItem({ 
            id: '', categoryId, name: '', description: '', price: 0, imageUrl: '', imageHint: '', available: true, station: 'kitchen'
        });
        setItemNameForGen('');
        setItemDescForGen('');
        setIsFormOpen(true);
    };

    const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const name = formData.get("name") as string;
        const description = formData.get("description") as string;
        const price = parseFloat(formData.get("price") as string);
        const available = formData.get("available") === 'on';

        if (currentItem) {
            let updatedItems;
            if (currentItem.id) { // Edit
                updatedItems = items.map(i => i.id === currentItem.id ? { ...i, name, description, price, available } : i);
                toast({ title: "Item Updated", description: `Successfully updated ${name}.` });
            } else { // Create
                const newItem: MenuItem = { 
                    ...currentItem, 
                    id: `item-${Date.now()}`, 
                    name, 
                    description, 
                    price, 
                    available, 
                    imageUrl: 'https://picsum.photos/seed/newitem/600/400',
                    imageHint: 'food'
                };
                updatedItems = [...items, newItem];
                toast({ title: "Item Created", description: `Successfully created ${name}.` });
            }
            setItems(updatedItems);
            updateLocalStorage(updatedItems);
        }
        setIsFormOpen(false);
        setCurrentItem(null);
    };

    const handleGenerateDescription = async () => {
        if (!itemNameForGen) {
            toast({ variant: 'destructive', title: 'Error', description: 'Please enter an item name first.' });
            return;
        }
        setIsGenerating(true);
        try {
            const result = await generateMenuItemDescription({ name: itemNameForGen, characteristics: itemDescForGen });
            const form = document.getElementById('menu-item-form') as HTMLFormElement;
            if (form) {
                (form.elements.namedItem('description') as HTMLTextAreaElement).value = result.description;
            }
        } catch (error) {
            toast({ variant: 'destructive', title: 'AI Error', description: 'Failed to generate description.' });
        } finally {
            setIsGenerating(false);
        }
    };

  if (!user) return <p>Loading menu...</p>;

  return (
    <>
      <Accordion type="multiple" defaultValue={categories.map(c => c.id)} className="w-full">
        {categories.sort((a,b) => a.sortOrder - b.sortOrder).map(category => (
            <AccordionItem key={category.id} value={category.id}>
                <AccordionTrigger className="text-xl font-bold">{category.name}</AccordionTrigger>
                <AccordionContent>
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {items.filter(item => item.categoryId === category.id).map(item => (
                            <Card key={item.id}>
                                <CardHeader className="p-0">
                                    <Image
                                        alt={item.name}
                                        className="aspect-video w-full rounded-t-lg object-cover"
                                        height="225"
                                        src={item.imageUrl}
                                        width="400"
                                        data-ai-hint={item.imageHint}
                                    />
                                </CardHeader>
                                <CardContent className="p-4 space-y-2">
                                    <div className="flex justify-between items-start">
                                        <CardTitle className="text-lg">{item.name}</CardTitle>
                                        <Badge variant={item.available ? "default" : "secondary"}>
                                            {item.available ? "Available" : "Unavailable"}
                                        </Badge>
                                    </div>
                                    <p className="text-sm text-muted-foreground h-10">{item.description}</p>
                                    <p className="font-semibold text-lg">${item.price.toFixed(2)}</p>
                                </CardContent>
                                <CardFooter>
                                    <Button variant="outline" className="w-full" onClick={() => handleEdit(item)}>
                                        <Edit className="mr-2 h-4 w-4"/> Edit Item
                                    </Button>
                                </CardFooter>
                            </Card>
                        ))}
                         <Button variant="outline" className="h-full min-h-60 border-dashed border-2" onClick={() => handleCreate(category.id)}>
                            <div className="flex flex-col items-center justify-center gap-2">
                                <PlusCircle className="h-8 w-8 text-muted-foreground" />
                                <span className="text-muted-foreground">Add New Item</span>
                            </div>
                        </Button>
                    </div>
                </AccordionContent>
            </AccordionItem>
        ))}
      </Accordion>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{currentItem?.id ? "Edit Menu Item" : "Create Menu Item"}</DialogTitle>
            <DialogDescription>
              Fill in the details for your menu item. Use the AI assistant to generate a catchy description.
            </DialogDescription>
          </DialogHeader>
          <form id="menu-item-form" onSubmit={handleFormSubmit}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="name" className="text-right">Name</Label>
                <Input id="name" name="name" defaultValue={currentItem?.name} onChange={(e) => setItemNameForGen(e.target.value)} className="col-span-3" />
              </div>
              <div className="grid grid-cols-4 items-start gap-4">
                <Label htmlFor="description" className="text-right pt-2">Description</Label>
                <div className="col-span-3">
                    <Textarea id="description" name="description" defaultValue={currentItem?.description} onChange={(e) => setItemDescForGen(e.target.value)} className="min-h-24" />
                    <Button type="button" size="sm" variant="outline" className="mt-2" onClick={handleGenerateDescription} disabled={isGenerating}>
                        {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                        AI Generate Description
                    </Button>
                </div>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="price" className="text-right">Price</Label>
                <Input id="price" name="price" type="number" step="0.01" defaultValue={currentItem?.price} className="col-span-3" />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="available" className="text-right">Available</Label>
                <Switch id="available" name="available" defaultChecked={currentItem?.available} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>Cancel</Button>
              <Button type="submit">Save Changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
