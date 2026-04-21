
"use client";

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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
import { ShoppingCart, Plus, Minus, UtensilsCrossed, Clock, Loader2, Info, CheckCircle, Check } from 'lucide-react';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import type { Restaurant, MenuCategory, MenuItem, Order, OrderType, OrderStatus, OrderItem } from '@/lib/types';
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

type Screen = 'loading' | 'setup' | 'menu' | 'status';

const statusDisplay: Record<OrderStatus, { text: string; icon: React.ReactNode }> = {
    new: { text: "Order Placed", icon: <Clock className="h-5 w-5" /> },
    accepted: { text: "Order Accepted", icon: <Check className="h-5 w-5" /> },
    preparing: { text: "Preparing", icon: <Loader2 className="h-5 w-5 animate-spin" /> },
    ready: { text: "Ready for Pickup", icon: <UtensilsCrossed className="h-5 w-5" /> },
    completed: { text: "Completed", icon: <CheckCircle className="h-5 w-5" /> },
    cancelled: { text: "Cancelled", icon: <Info className="h-5 w-5" /> },
}

export function OrderUI({ restaurant, tableId }: OrderUIProps) {
  const [screen, setScreen] = useState<Screen>('loading');
  const [sessionOrders, setSessionOrders] = useState<Order[]>([]);
  const [lastCompletedOrder, setLastCompletedOrder] = useState<Order | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [pax, setPax] = useState(1);
  const [orderType, setOrderType] = useState<OrderType>('dine-in');
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const heroImage = PlaceHolderImages.find(img => img.id === 'hero-image');
  
  const startNewOrder = useCallback(() => {
    setSessionOrders([]);
    setLastCompletedOrder(null);
    setCart([]);
    setPax(1);
    setOrderType('dine-in');
    setScreen('setup');
  }, []);

  const fetchMenu = useCallback(async () => {
    setLoadingMenu(true);
    try {
      const menuQuery = query(collection(db, 'menus'), where('restaurantId', '==', restaurant.id));
      const menuSnapshot = await getDocs(menuQuery);
      if (menuSnapshot.empty) {
        console.warn("Menu not found for restaurant:", restaurant.id);
        setCategories([]);
        setItems([]);
        return;
      };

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
      } else {
        setItems([]);
      }
    } catch (error) {
      console.error("Error fetching menu:", error);
      toast({ variant: 'destructive', title: 'Error', description: 'Could not load the menu. Please try again later.' });
    } finally {
      setLoadingMenu(false);
    }
  }, [restaurant.id, toast]);
  
  useEffect(() => {
    fetchMenu();
  }, [fetchMenu]);

  useEffect(() => {
    const q = query(
      collection(db, 'orders'),
      where('restaurantId', '==', restaurant.id),
      where('tableId', '==', tableId)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      try {
        const allOrdersForTable = snapshot.docs.map(doc => ({
          ...doc.data(),
          id: doc.id,
          createdAt: firebaseToDate(doc.data().createdAt)
        })) as Order[];
        allOrdersForTable.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  
        const activeOrders = allOrdersForTable.filter(o => ['new', 'accepted', 'preparing', 'ready'].includes(o.status));
        const isSessionTrulyActive = activeOrders.length > 0;

        if (isSessionTrulyActive) {
            // A session is active. It started when the first active order was placed.
            const sessionStartTime = activeOrders.reduce((earliest, o) => o.createdAt.getTime() < earliest ? o.createdAt.getTime() : earliest, Infinity);
            
            // The orders for this session are all non-completed orders since the session started.
            const currentSessionOrders = allOrdersForTable.filter(o => o.createdAt.getTime() >= sessionStartTime && o.status !== 'completed');
            setSessionOrders(currentSessionOrders);
            setLastCompletedOrder(null); // Clear any previous "thank you" message state

            if (screen === 'loading') {
                setScreen('status');
            }

            const referenceOrder = currentSessionOrders.find(o => o.status !== 'cancelled') || currentSessionOrders[0];
            if(referenceOrder) {
                setPax(referenceOrder.pax);
                setOrderType(referenceOrder.orderType);
            }
        } else {
          // Session is NOT active.
          if (screen === 'loading') {
            // On initial load with no active session, go to setup.
            setScreen('setup');
          } else if (['setup', 'menu'].includes(screen)) {
            // User is creating a new order, so don't force them back.
            // Clear out any old session data to be safe, especially if a session just ended.
            const hasJustEnded = sessionOrders.length > 0;
            if (hasJustEnded) {
              setSessionOrders([]);
            }
          } else {
            // User is not in an active ordering flow, so show them the final state of their last session.
            const lastOrder = allOrdersForTable.length > 0 ? allOrdersForTable[allOrdersForTable.length - 1] : null;

            if (lastOrder) {
                // Find all non-completed orders. In an inactive session, these will be the cancelled orders.
                const lastSessionOrders = allOrdersForTable.filter(o => o.status !== 'completed');
                setSessionOrders(lastSessionOrders);

                // Find the last completed order if it exists
                const lastCompleted = allOrdersForTable.filter(o => o.status === 'completed').pop();
                
                if (lastSessionOrders.length === 0 && lastCompleted) {
                    setLastCompletedOrder(lastCompleted);
                } else {
                    setLastCompletedOrder(null);
                }
              
              if (screen !== 'status') {
                setScreen('status');
              }
            } else {
              // No orders ever for this table. Go to setup.
              startNewOrder();
            }
          }
        }
      } catch (error) {
        console.error("Error processing order snapshot:", error);
        toast({ variant: 'destructive', title: 'Error', description: 'Could not process order update.' });
      }
    }, (error) => {
        console.error("Order listener error:", error);
        toast({ variant: 'destructive', title: 'Error', description: 'Could not sync order status.' });
    });

    return () => unsubscribe();
  }, [restaurant.id, tableId, toast, screen, startNewOrder, sessionOrders.length]);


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
    if(isSubmitting) return;
    setIsSubmitting(true);

    try {
        const orderItems = cart.map(item => ({ name: item.name, quantity: item.quantity, price: item.price, station: item.station }));
        
        const hasActiveOrders = sessionOrders.some(o => o.status !== 'cancelled');

        const newOrderPayload = {
            restaurantId: restaurant.id,
            tableId,
            items: orderItems,
            totalAmount: totalPrice,
            status: 'new' as OrderStatus,
            paymentStatus: 'paid' as const,
            createdAt: serverTimestamp(),
            pax: hasActiveOrders ? sessionOrders.find(o=>o.status !== 'cancelled')!.pax : pax,
            orderType: hasActiveOrders ? sessionOrders.find(o=>o.status !== 'cancelled')!.orderType : orderType,
        };
        await addDoc(collection(db, 'orders'), newOrderPayload);
        toast({ title: hasActiveOrders ? "Order Updated" : "Order Placed", description: "Your items have been sent to the kitchen." });
        setCart([]);
        setScreen('status');
    } catch (e) {
        console.error("Could not save order to Firestore.", e);
        toast({ variant: 'destructive', title: 'Error', description: 'Could not place order.' });
    } finally {
        setIsSubmitting(false);
    }
  };

  const renderContent = () => {
    if (screen === 'loading' || loadingMenu) {
        return <div className="text-center p-8"><Loader2 className="mx-auto h-8 w-8 animate-spin" /></div>
    }
    switch(screen) {
        case 'setup':
            return (
                <div className="flex flex-col items-center justify-center min-h-[calc(100vh-250px)] bg-background p-4 md:p-8">
                    <Card className="w-full max-w-md">
                        <CardContent className="p-6 space-y-6">
                            <h2 className="text-2xl font-bold text-center">Welcome!</h2>
                            <div className="space-y-2">
                                <Label htmlFor="pax">How many people?</Label>
                                <Input id="pax" type="number" min="1" value={pax} onChange={(e) => setPax(parseInt(e.target.value, 10) || 1)} />
                            </div>
                            <div className="space-y-2">
                                <Label id="order-type-label">Order Type</Label>
                                <RadioGroup aria-labelledby='order-type-label' defaultValue="dine-in" value={orderType} onValueChange={(value: OrderType) => setOrderType(value)}>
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
        case 'status': {
            const hasSessionOrders = sessionOrders.length > 0;
            const activeOrders = sessionOrders.filter(o => ['new', 'accepted', 'preparing', 'ready'].includes(o.status));

            if (!hasSessionOrders) {
                if (!lastCompletedOrder) return <div className="text-center p-8"><Loader2 className="mx-auto h-8 w-8 animate-spin" /></div>;

                return (
                    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-250px)] bg-background p-4 md:p-8 text-center">
                        <Card className="w-full max-w-md">
                            <CardHeader>
                                <CardTitle>Your order is complete!</CardTitle>
                                <CardDescription>
                                    Thank you for your visit.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <p className="text-muted-foreground">We hope to see you again soon.</p>
                                    <Button className="w-full" onClick={startNewOrder}>Start New Order</Button>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                );
            }

            const grandTotal = sessionOrders.reduce((sum, o) => o.status !== 'cancelled' ? sum + o.totalAmount : sum, 0);

            return (
                <div className="flex flex-col items-center justify-center min-h-[calc(100vh-250px)] bg-background p-4 md:p-8">
                    <Card className="w-full max-w-lg">
                         <CardHeader className="text-center">
                            <CardTitle>Your Table's Bill</CardTitle>
                            <CardDescription>
                                Ordering for {sessionOrders[0]?.tableId.replace('-', ' ')}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <ScrollArea className="h-64 pr-4">
                                <div className="space-y-4">
                                    {sessionOrders.map(order => (
                                        <div key={order.id} className={cn("border rounded-lg p-3", order.status === 'cancelled' && "border-destructive bg-destructive/10")}>
                                            <div className="flex justify-between items-center mb-2">
                                                <h4 className="font-semibold">Order #{order.id.slice(-6)}</h4>
                                                <div className="flex items-center gap-2 text-sm font-medium text-primary">
                                                    {statusDisplay[order.status].icon}
                                                    <span>{statusDisplay[order.status].text}</span>
                                                </div>
                                            </div>
                                            <ul className="text-sm space-y-1">
                                                {order.items.map((item, index) => (
                                                    <li key={index} className={cn("flex justify-between items-start", order.status === 'cancelled' && "line-through text-muted-foreground")}>
                                                        <div>
                                                            <span className="font-semibold">{item.quantity}x</span> {item.name}
                                                            {item.quantity > 1 && (
                                                                <div className="text-xs text-muted-foreground">
                                                                    @ ${item.price.toFixed(2)} each
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className="font-semibold">${(item.price * item.quantity).toFixed(2)}</div>
                                                    </li>
                                                ))}
                                            </ul>
                                            {order.status === 'cancelled' && <p className="text-xs text-destructive mt-2 font-medium">This order was cancelled.</p>}
                                        </div>
                                    ))}
                                </div>
                            </ScrollArea>
                            
                            <Separator/>
                            
                            <div className="flex justify-between font-bold text-lg">
                                <span>Grand Total</span>
                                <span>${grandTotal.toFixed(2)}</span>
                            </div>

                            {activeOrders.length > 0 ? (
                                <Button className="w-full" onClick={() => setScreen('menu')}>Add More Items</Button>
                            ) : (
                                <div className="space-y-2 text-center">
                                    <p className="text-muted-foreground">All active orders for this session have been resolved.</p>
                                    <Button className="w-full" onClick={startNewOrder}>Start New Session</Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            )
        }
        case 'menu':
            return (
                <>
                {categories.length === 0 && <p className="text-muted-foreground text-center">The menu is currently unavailable.</p>}
                {categories.sort((a,b)=>a.sortOrder-b.sortOrder).map((category) => (
                  <section key={category.id} className="mb-8">
                    <h2 className="text-2xl font-bold mb-4">{category.name}</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {items.filter((item) => item.categoryId === category.id).map((item) => (
                        <Card key={item.id} className={cn("overflow-hidden flex flex-col", !item.available && "opacity-50 pointer-events-none")}>
                            <div className="flex-1 p-4">
                                <div className="flex gap-4">
                                    <div className="flex-1 space-y-1">
                                        <h3 className="font-semibold text-lg">{item.name}</h3>
                                        <p className="text-sm text-muted-foreground flex-1 min-h-10">{item.description}</p>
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
                              {item.available ? 'Add to Cart' : 'Unavailable'}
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

  const hasActiveOrders = sessionOrders.some(o => o.status !== 'cancelled' && o.status !== 'completed');
  const cartButtonText = hasActiveOrders ? 'Add to Order' : 'Place Order';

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
                priority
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
                    <SheetTitle>Your New Items</SheetTitle>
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
                            <span>Subtotal</span>
                            <span>${totalPrice.toFixed(2)}</span>
                        </div>
                        <Button size="lg" className="w-full" onClick={handlePlaceOrUpdateOrder} disabled={isSubmitting}>
                            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {cartButtonText}
                        </Button>
                    </div>
                </SheetFooter>
            </SheetContent>
        </Sheet>
      )}
    </div>
  );
}
