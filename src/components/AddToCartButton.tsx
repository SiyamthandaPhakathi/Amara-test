"use client";
import React, { useState } from 'react';
import { supabase } from '@/lib/supabaseClients';

export default function AddToCartButton({ productId }: { productId: string }) {
  const [loading, setLoading] = useState(false);
  const [added, setAdded] = useState(false);

  const handleAddToCart = async () => {
    setLoading(true);

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      window.location.href = '/login?message=Please sign in to add items to your cart.';
      return;
    }

    // Check if item exists in cart for this user
    const { data: existingCart } = await supabase
      .from('cart_items')
      .select('id, quantity')
      .eq('user_id', session.user.id)
      .eq('product_id', productId);

    let error = null;

    if (existingCart && existingCart.length > 0) {
      // Update quantity if exists
      const { error: updateError } = await supabase
        .from('cart_items')
        .update({ quantity: existingCart[0].quantity + 1 })
        .eq('id', existingCart[0].id);
      error = updateError;
    } else {
      // Insert new row if it doesn't exist
      const { error: insertError } = await supabase
        .from('cart_items')
        .insert([{ user_id: session.user.id, product_id: productId, quantity: 1 }]);
      error = insertError;
    }

    if (error) {
      console.error("Error adding to cart:", error);
      alert("Something went wrong. Please try again.");
    } else {
      setAdded(true);
      window.dispatchEvent(new Event('cart-updated'));
      setTimeout(() => setAdded(false), 2000);
    }

    setLoading(false);
  };

  return (
    <button
      onClick={handleAddToCart}
      disabled={loading || added}
      className={`px-5 py-2.5 rounded-xl text-sm font-bold active:scale-95 transition-all disabled:cursor-not-allowed shadow-sm ${
        added
          ? 'bg-emerald-600 text-white hover:bg-emerald-700 font-semibold'
          : 'bg-purple-950 text-white hover:bg-purple-900 cursor-pointer'
      }`}
    >
      {loading ? 'Adding...' : added ? 'Added ✓' : 'Add to Cart'}
    </button>
  );
}