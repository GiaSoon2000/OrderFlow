"use client";

import { useState } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { ShoppingCart, Plus, Minus, UtensilsCrossed, CheckCircle } from 'lucide-react';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import type { Restaurant, MenuCategory, MenuItem, Order } from '@/lib/types';
import { cn } from '@/lib/utils';

interface OrderUIProps {
  restaurant: Restaurant;
  categories: MenuCategory[];
  items: MenuItem[];
  tableId: string;
}

interface CartItem extends MenuItem {
  quantity: number;
}

export function OrderUI({ restaurant, categories, items, tableId }: OrderUIProps) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const { toast } = useToast();

  const heroImage = PlaceHolderImages.find(img => img.id === 'hero-image');

  const addToCart = (item: MenuItem) => {
    setCart((currentCart) => {
      const existingItem = currentCart.find((cartItem) => cartItem.id === item.id);
      if (existingItem) {
        return currentCart.map((cartItem) =>
          cartItem.id === item.id ? { ...cartItem, quantity: cartItem.quantity + 1 } : cartItem
        );
      }
      return [...currentCart, { ...item, quantity: 1 }];
    });
    toast({ title: "Added to cart", description: `1 x ${item.name}` });
  };

  const removeFromCart = (itemId: string) => {
    setCart((currentCart) => {
      const existingItem = currentCart.find((cartItem) => cartItem.id === itemId);
      if (existingItem && existingItem.quantity > 1) {
        return currentCart.map((cartItem) =>
          cartItem.id === itemId ? { ...cartItem, quantity: cartItem.quantity - 1 } : cartItem
        );
      }
      return currentCart.filter((cartItem) => cartItem.id !== itemId);
    });
  };

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handleCheckout = () => {
    const newOrder: Order = {
        id: `order-${Date.now()}`,
        restaurantId: restaurant.id,
        tableId: tableId,
        items: cart.map(item => ({
            name: item.name,
            quantity: item.quantity,
            price: item.price,
            station: item.station,
        })),
        totalAmount: totalPrice,
        status: 'new',
        paymentStatus: 'paid', // Assume payment is successful
        createdAt: new Date(),
    };

    try {
        // Store in local storage to be picked up by the dashboard
        const existingOrders = JSON.parse(localStorage.getItem('orders') || '[]');
        localStorage.setItem('orders', JSON.stringify([newOrder, ...existingOrders]));
        
        // Dispatch a storage event to notify other tabs (the dashboard)
        window.dispatchEvent(new Event('storage'));
    } catch (e) {
        console.error("Could not save order to local storage.", e);
    }


    setOrderPlaced(true);
  };
  
  if (orderPlaced) {
    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-background p-8 text-center">
            <CheckCircle className="h-24 w-24 text-green-500 mb-4" />
            <h1 className="text-4xl font-bold font-headline mb-2">Thank You!</h1>
            <p className="text-xl text-muted-foreground mb-1">Your order has been placed.</p>
            <p className="text-lg text-muted-foreground">It will be served at <span className="font-bold text-primary">{tableId.replace('-', ' ')}</span> shortly.</p>
        </div>
    );
  }


  return (
    <div className="min-h-screen bg-background">
      <header className="relative h-48 md:h-64">
        {heroImage && (
            <Image
                src={heroImage.imageUrl}
                alt={restaurant.name}
                fill
                className="object-cover"
                data-ai-hint={heroImage.imageHint}
            />
        )}
        <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center text-white p-4">
            <div className="bg-white/20 backdrop-blur-sm p-3 rounded-full mb-2">
                <UtensilsCrossed className="h-8 w-8 text-white"/>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-center font-headline shadow-lg">{restaurant.name}</h1>
            <p className="text-lg text-center shadow-md">Ordering for {tableId.replace('-', ' ')}</p>
        </div>
      </header>

      <main className="p-4 md:p-8 max-w-6xl mx-auto">
        {categories.sort((a,b)=>a.sortOrder-b.sortOrder).map((category) => (
          <section key={category.id} className="mb-8">
            <h2 className="text-2xl font-bold mb-4">{category.name}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {items.filter((item) => item.categoryId === category.id && item.available).map((item) => (
                <Card key={item.id} className={cn("overflow-hidden flex flex-col", !item.available && "opacity-50")}>
                    <div className="flex-1 p-4">
                        <div className="flex gap-4">
                            <div className="flex-1 space-y-1">
                                <h3 className="font-semibold text-lg">{item.name}</h3>
                                <p className="text-sm text-muted-foreground">{item.description}</p>
                            </div>
                             <Image
                                alt={item.name}
                                className="aspect-square w-24 rounded-md object-cover"
                                height="100"
                                src={item.imageUrl}
                                width="100"
                                data-ai-hint={item.imageHint}
                            />
                        </div>
                    </div>
                  <div className="p-4 pt-0 flex justify-between items-center">
                    <p className="font-bold text-lg">${item.price.toFixed(2)}</p>
                    <Button onClick={() => addToCart(item)} disabled={!item.available}>
                      Add to Cart
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        ))}
      </main>

      {totalItems > 0 && (
        <Sheet>
            <SheetTrigger asChild>
                <div className="fixed bottom-4 right-4 z-50">
                    <Button size="lg" className="rounded-full shadow-lg h-16 w-auto px-6">
                        <ShoppingCart className="mr-3 h-6 w-6" />
                        View Cart ({totalItems}) - ${totalPrice.toFixed(2)}
                    </Button>
                </div>
            </SheetTrigger>
            <SheetContent>
                <SheetHeader>
                    <SheetTitle>Your Order</SheetTitle>
                </SheetHeader>
                <ScrollArea className="h-[calc(100%-160px)] pr-4">
                    <div className="py-4 space-y-4">
                    {cart.map(item => (
                        <div key={item.id} className="flex items-center gap-4">
                            <Image src={item.imageUrl} alt={item.name} width={64} height={64} className="rounded-md aspect-square object-cover" data-ai-hint={item.imageHint} />
                            <div className="flex-1">
                                <p className="font-semibold">{item.name}</p>
                                <p className="text-muted-foreground">${item.price.toFixed(2)}</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <Button size="icon" variant="outline" onClick={() => removeFromCart(item.id)}><Minus className="h-4 w-4"/></Button>
                                <span className="font-bold w-4 text-center">{item.quantity}</span>
                                <Button size="icon" variant="outline" onClick={() => addToCart(item)}><Plus className="h-4 w-4"/></Button>
                            </div>
                        </div>
                    ))}
                    </div>
                </ScrollArea>
                <SheetFooter>
                    <div className="w-full space-y-4">
                        <Separator />
                        <div className="flex justify-between font-bold text-xl">
                            <span>Total</span>
                            <span>${totalPrice.toFixed(2)}</span>
                        </div>
                        <Button size="lg" className="w-full" onClick={handleCheckout}>
                            Checkout & Pay
                        </Button>
                    </div>
                </SheetFooter>
            </SheetContent>
        </Sheet>
      )}
    </div>
  );
}
