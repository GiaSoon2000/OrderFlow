
"use client";

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ShoppingCart, Plus, Minus, UtensilsCrossed, Clock, Loader2, Info } from 'lucide-react';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import type { Restaurant, MenuCategory, MenuItem, Order, OrderType, OrderStatus } from '@/lib/types';
import { cn, firebaseToDate } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, onSnapshot, doc, addDoc, updateDoc, serverTimestamp } from 'firebase/firestore';

interface OrderUIProps {
  restaurant: Restaurant;
  tableId: string;
}

interface CartItem extends MenuItem {
  quantity: number;
}

type Screen = 'setup' | 'menu' | 'status';

const statusDisplay: Record<OrderStatus, { text: string; icon: React.ReactNode }> = {
    new: { text: "Order Placed", icon: <Clock className="h-5 w-5" /> },
    accepted: { text: "Preparing", icon: <Loader2 className="h-5 w-5 animate-spin" /> },
    preparing: { text: "Preparing", icon: <Loader2 className="h-5 w-5 animate-spin" /> },
    ready: { text: "Ready for Pickup", icon: <UtensilsCrossed className="h-5 w-5" /> },
    completed: { text: "Completed", icon: <Info className="h-5 w-5" /> },
    cancelled: { text: "Cancelled", icon: <Info className="h-5 w-5" /> },
}

export function OrderUI({ restaurant, tableId }: OrderUIProps) {
  const [screen, setScreen] = useState<Screen>('setup');
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [pax, setPax] = useState(1);
  const [orderType, setOrderType] = useState<OrderType>('dine-in');
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const { toast } = useToast();

  const heroImage = PlaceHolderImages.find(img => img.id === 'hero-image');

  useEffect(() => {
    const fetchMenu = async () => {
      setLoadingMenu(true);
      try {
        const menuQuery = query(collection(db, 'menus'), where('restaurantId', '==', restaurant.id));
        const menuSnapshot = await getDocs(menuQuery);
        if (menuSnapshot.empty) throw new Error("Menu not found");

        const menuId = menuSnapshot.docs[0].id;
        const catQuery = query(collection(db, 'menuCategories'), where('menuId', '==', menuId));
        const catSnapshot = await getDocs(catQuery);
        const fetchedCategories = catSnapshot.docs.map(d => ({ ...d.data(), id: d.id })) as MenuCategory[];
        setCategories(fetchedCategories);

        const catIds = fetchedCategories.map(c => c.id);
        if (catIds.length > 0) {
          const itemsQuery = query(collection(db, 'menuItems'), where('categoryId', 'in', catIds));
          const itemsSnapshot = await getDocs(itemsQuery);
          const fetchedItems = itemsSnapshot.docs.map(d => ({ ...d.data(), id: d.id })) as MenuItem[];
          setItems(fetchedItems);
        }
      } catch (error) {
        console.error("Error fetching menu:", error);
        toast({ variant: 'destructive', title: 'Could not load menu' });
      } finally {
        setLoadingMenu(false);
      }
    };
    fetchMenu();
  }, [restaurant.id, toast]);

  useEffect(() => {
    // Listen for active order for this table
    const q = query(
      collection(db, 'orders'),
      where('restaurantId', '==', restaurant.id),
      where('tableId', '==', tableId),
      where('status', 'in', ['new', 'accepted', 'preparing', 'ready', 'completed', 'cancelled'])
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const orderDoc = snapshot.docs[0];
        const orderData = { ...orderDoc.data(), id: orderDoc.id, createdAt: firebaseToDate(orderDoc.data().createdAt) } as Order;
        
        if (orderData.status === 'completed' || orderData.status === 'cancelled') {
             // If the order is finished, we want to allow a new order.
             // We show the final status, but provide a button to start over.
            setActiveOrder(orderData);
            setScreen('status');
        } else {
            // This is an active, ongoing order.
            setActiveOrder(orderData);
            const cartItemsFromOrder: CartItem[] = orderData.items.map(item => {
                const menuItem = items.find(mi => mi.name === item.name);
                return { ...menuItem!, ...item };
            }).filter(Boolean);
            setCart(cartItemsFromOrder);
            setPax(orderData.pax);
            setOrderType(orderData.orderType);
            setScreen('status');
        }

      } else {
        // No active order, reset state for a new one
        setActiveOrder(null);
        setScreen(s => s === 'status' ? 'setup' : s); // Only go to setup if we were on status screen
        setCart([]);
      }
    });

    return () => unsubscribe();
  }, [restaurant.id, tableId, items]);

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

  const handlePlaceOrUpdateOrder = async () => {
    if (cart.length === 0) {
        toast({ variant: 'destructive', title: "Your cart is empty!" });
        return;
    }

    try {
        const orderItems = cart.map(item => ({ name: item.name, quantity: item.quantity, price: item.price, station: item.station }));

        if (activeOrder && activeOrder.status !== 'completed' && activeOrder.status !== 'cancelled') { // Update existing order (add-on)
            const orderRef = doc(db, 'orders', activeOrder.id);
            await updateDoc(orderRef, {
                items: orderItems,
                totalAmount: totalPrice,
                pax,
                orderType
            });
            toast({ title: "Order Updated", description: "Your new items have been added." });
        } else { // Create new order
            const newOrderPayload = {
                restaurantId: restaurant.id,
                tableId,
                items: orderItems,
                totalAmount: totalPrice,
                status: 'new' as OrderStatus,
                paymentStatus: 'paid' as const, // Assume payment is successful
                createdAt: serverTimestamp(),
                pax,
                orderType,
            };
            await addDoc(collection(db, 'orders'), newOrderPayload);
            toast({ title: "Order Placed!", description: "Your order has been sent to the kitchen." });
        }
        setScreen('status');
    } catch (e) {
        console.error("Could not save order to Firestore.", e);
        toast({ variant: 'destructive', title: 'Error placing order.' });
    }
  };
  
  const startNewOrder = useCallback(() => {
    setActiveOrder(null);
    setCart([]);
    setPax(1);
    setOrderType('dine-in');
    setScreen('setup');
  }, []);

  const renderContent = () => {
    if (loadingMenu) {
        return <div className="text-center p-8"><Loader2 className="mx-auto h-8 w-8 animate-spin" /></div>
    }
    switch(screen) {
        case 'setup':
            return (
                <div className="flex flex-col items-center justify-center min-h-[calc(100vh-250px)] bg-background p-8">
                    <Card className="w-full max-w-md">
                        <CardContent className="p-6 space-y-6">
                            <h2 className="text-2xl font-bold text-center">Welcome!</h2>
                            <div className="space-y-2">
                                <Label htmlFor="pax">How many people?</Label>
                                <Input id="pax" type="number" min="1" value={pax} onChange={(e) => setPax(parseInt(e.target.value, 10) || 1)} />
                            </div>
                            <div className="space-y-2">
                                <Label>Order Type</Label>
                                <RadioGroup defaultValue="dine-in" value={orderType} onValueChange={(value: OrderType) => setOrderType(value)}>
                                    <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="dine-in" id="dine-in" />
                                        <Label htmlFor="dine-in">Dine-In</Label>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="take-away" id="take-away" />
                                        <Label htmlFor="take-away">Take Away</Label>
                                    </div>
                                </RadioGroup>
                            </div>
                            <Button size="lg" className="w-full" onClick={() => setScreen('menu')}>Start Ordering</Button>
                        </CardContent>
                    </Card>
                </div>
            );
        case 'status':
            if (!activeOrder) return null; // Should be handled by useEffect redirecting to setup
            const isFinished = activeOrder.status === 'completed' || activeOrder.status === 'cancelled';
            return (
                <div className="flex flex-col items-center justify-center min-h-[calc(100vh-250px)] bg-background p-8 text-center">
                    <Card className="w-full max-w-md">
                         <CardHeader>
                            <CardTitle className="flex justify-between items-center">
                                <span>Your Order</span>
                                <Badge variant="outline">#{activeOrder.id.slice(-6)}</Badge>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-center gap-3 text-xl font-semibold text-primary">
                                {statusDisplay[activeOrder.status].icon}
                                <span>{statusDisplay[activeOrder.status].text}</span>
                            </div>
                            <ScrollArea className="h-40">
                                <ul className="text-sm text-left space-y-1">
                                    {activeOrder.items.map((item, index) => (
                                        <li key={index}>
                                            <span className="font-bold">{item.quantity}x</span> {item.name}
                                        </li>
                                    ))}
                                </ul>
                            </ScrollArea>
                            <Separator/>
                            <div className="flex justify-between font-bold text-lg">
                                <span>Total</span>
                                <span>${activeOrder.totalAmount.toFixed(2)}</span>
                            </div>

                            {isFinished ? (
                                <div className="space-y-2">
                                    <p className="text-muted-foreground">{activeOrder.status === 'completed' ? 'Thank you for your order!' : 'This order was cancelled.'}</p>
                                    <Button className="w-full" onClick={startNewOrder}>Start New Order</Button>
                                </div>
                            ) : (
                                <Button className="w-full" onClick={() => setScreen('menu')}>Add More Items</Button>
                            )}
                        </CardContent>
                    </Card>
                </div>
            )
        case 'menu':
            return (
                <>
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
                                        <p className="text-sm text-muted-foreground h-10">{item.description}</p>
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
              </>
            );
        default:
            return null;
    }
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
        {renderContent()}
      </main>

      {totalItems > 0 && screen === 'menu' && (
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
                        <Button size="lg" className="w-full" onClick={handlePlaceOrUpdateOrder}>
                            {activeOrder ? 'Update Order' : 'Place Order'}
                        </Button>
                    </div>
                </SheetFooter>
            </SheetContent>
        </Sheet>
      )}
    </div>
  );
}
