"use client";
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClients';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function SuccessPage() {
  const router = useRouter();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    async function processOrder() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          setStatus('error');
          setErrorMsg('No active session found.');
          return;
        }

        const user = session.user;

        // 1. Fetch current cart items
        const { data: cartItems, error: cartError } = await supabase
          .from('cart_items')
          .select('quantity, products (price)')
          .eq('user_id', user.id);

        if (cartError) throw cartError;
        if (!cartItems || cartItems.length === 0) {
          setStatus('success');
          setTimeout(() => router.push('/'), 2500);
          return;
        }

        // 2. Calculate values
        const totalItemsCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
        const subtotal = cartItems.reduce((sum, item: any) => {
          const prod = Array.isArray(item.products) ? item.products[0] : item.products;
          return sum + ((prod?.price || 0) * item.quantity);
        }, 0);
        const totalAmount = subtotal + 50.00; // SA flat rate shipping

        // 3. Create order
        const { error: orderError } = await supabase
          .from('orders')
          .insert([{
            user_id: user.id,
            status: 'Processing',
            items_count: totalItemsCount,
            total: totalAmount
          }]);

        if (orderError) throw orderError;

        // 4. Clear cart
        const { error: clearError } = await supabase
          .from('cart_items')
          .delete()
          .eq('user_id', user.id);

        if (clearError) throw clearError;

        // 5. Notify navigation header
        window.dispatchEvent(new Event('cart-updated'));

        setStatus('success');
        setTimeout(() => router.push('/'), 3000);
      } catch (err: any) {
        console.error("Order processing error:", err);
        setStatus('error');
        setErrorMsg(err.message || 'An unexpected error occurred.');
      }
    }

    processOrder();
  }, [router]);

  return (
    <main className="min-h-[80vh] flex flex-col items-center justify-center p-4 bg-gray-50/50">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 border border-gray-100 text-center space-y-6">
        {status === 'loading' && (
          <div className="space-y-4">
            <div className="w-16 h-16 border-4 border-purple-950 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <h2 className="text-2xl font-extrabold text-gray-900">Confirming Payment...</h2>
            <p className="text-gray-500 text-sm">Please do not close or refresh this page. We are securing your premium wellness order.</p>
          </div>
        )}

        {status === 'success' && (
          <div className="space-y-4 animate-in fade-in zoom-in duration-300">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto text-3xl font-bold">✓</div>
            <h2 className="text-2xl font-extrabold text-gray-900">Payment Successful!</h2>
            <p className="text-purple-950 font-bold text-sm">Thank you for your AMARA purchase.</p>
            <p className="text-gray-500 text-xs">Your order has been logged to your order history. Redirecting you home in 3 seconds...</p>
            <div className="pt-2">
              <Link href="/" className="bg-purple-950 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-purple-900 inline-block transition-all shadow-sm">Go Home Now</Link>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-4 animate-in fade-in duration-300">
            <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto text-3xl font-bold">!</div>
            <h2 className="text-2xl font-extrabold text-gray-900">Something Went Wrong</h2>
            <p className="text-red-500 text-sm">{errorMsg || 'Could not verify payment.'}</p>
            <p className="text-gray-500 text-xs">Don't worry, your payment is secure. If you believe this is an error, please contact AMARA support.</p>
            <div className="pt-2 flex gap-3 justify-center">
              <button onClick={() => window.location.reload()} className="bg-purple-950 text-white px-5 py-2 rounded-xl text-xs font-semibold hover:bg-purple-900">Retry Verification</button>
              <Link href="/" className="bg-gray-200 text-gray-700 px-5 py-2 rounded-xl text-xs font-semibold hover:bg-gray-300">Go Home</Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}