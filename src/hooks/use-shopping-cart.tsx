
"use client";

import { createContext, useContext, useState, ReactNode, useCallback } from 'react';

interface ShoppingCartContextType {
    cartItems: string[];
    addItem: (id: string) => void;
    removeItem: (id: string) => void;
    toggleItem: (id: string) => void;
    clearCart: () => void;
}

const ShoppingCartContext = createContext<ShoppingCartContextType | undefined>(undefined);

export function ShoppingCartProvider({ children }: { children: ReactNode }) {
    const [cartItems, setCartItems] = useState<string[]>([]);

    const addItem = useCallback((id: string) => {
        setCartItems(prev => [...new Set([...prev, id])]);
    }, []);

    const removeItem = useCallback((id: string) => {
        setCartItems(prev => prev.filter(itemId => itemId !== id));
    }, []);

    const toggleItem = useCallback((id: string) => {
        setCartItems(prev => {
            if (prev.includes(id)) {
                return prev.filter(itemId => itemId !== id);
            } else {
                return [...prev, id];
            }
        });
    }, []);

    const clearCart = useCallback(() => {
        setCartItems([]);
    }, []);


    return (
        <ShoppingCartContext.Provider value={{ cartItems, addItem, removeItem, toggleItem, clearCart }}>
            {children}
        </ShoppingCartContext.Provider>
    );
}

export function useShoppingCart() {
    const context = useContext(ShoppingCartContext);
    if (context === undefined) {
        throw new Error('useShoppingCart must be used within a ShoppingCartProvider');
    }
    return context;
}
