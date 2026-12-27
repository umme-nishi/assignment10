"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { useSession } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const { data: session } = useSession();
  const [dark, setDark] = useState(false);
  const [cart, setCart] = useState([]);
  const [compare, setCompare] = useState([]);
  const [wishlistIds, setWishlistIds] = useState([]);

  useEffect(() => {
    const savedTheme = localStorage.getItem("pm_theme");
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const isDark = savedTheme ? savedTheme === "dark" : prefersDark;
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);

    try {
      setCart(JSON.parse(localStorage.getItem("pm_cart") || "[]"));
      setCompare(JSON.parse(localStorage.getItem("pm_compare") || "[]"));
    } catch {}
  }, []);

  useEffect(() => {
    if (session?.user) {
      apiFetch("/api/users/wishlist")
        .then((r) => setWishlistIds(r.ids || []))
        .catch(() => {});
    } else {
      setWishlistIds([]);
    }
  }, [session]);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    localStorage.setItem("pm_theme", next ? "dark" : "light");
    document.documentElement.classList.toggle("dark", next);
  };

  const addToCart = (product) => {
    setCart((prev) => {
      if (prev.some((p) => p._id === product._id)) {
        toast.info("Already in your cart.");
        return prev;
      }
      const next = [...prev, product];
      localStorage.setItem("pm_cart", JSON.stringify(next));
      toast.success("Added to cart!");
      return next;
    });
  };

  const removeFromCart = (id) => {
    setCart((prev) => {
      const next = prev.filter((p) => p._id !== id);
      localStorage.setItem("pm_cart", JSON.stringify(next));
      return next;
    });
  };

  const clearCart = () => {
    setCart([]);
    localStorage.removeItem("pm_cart");
  };

  const toggleCompare = (product) => {
    setCompare((prev) => {
      if (prev.some((p) => p._id === product._id)) {
        const next = prev.filter((p) => p._id !== product._id);
        localStorage.setItem("pm_compare", JSON.stringify(next));
        toast.info("Removed from comparison.");
        return next;
      }
      if (prev.length >= 3) {
        toast.error("You can compare up to 3 products at a time.");
        return prev;
      }
      const next = [...prev, product];
      localStorage.setItem("pm_compare", JSON.stringify(next));
      toast.success("Added to comparison!");
      return next;
    });
  };

  const toggleWishlist = async (productId) => {
    if (!session?.user) {
      toast.info("Please login to save products to your wishlist.");
      return;
    }
    try {
      const res = await apiFetch("/api/users/wishlist/toggle", {
        method: "POST",
        body: JSON.stringify({ productId }),
      });
      setWishlistIds((prev) => (res.saved ? [...new Set([...prev, productId])] : prev.filter((id) => id !== productId)));
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <AppContext.Provider
      value={{
        dark,
        toggleTheme,
        cart,
        addToCart,
        removeFromCart,
        clearCart,
        compare,
        toggleCompare,
        wishlistIds,
        toggleWishlist,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
