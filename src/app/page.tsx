import React from 'react';
import { supabase } from '@/lib/supabaseClients';
import AddToCartButton from '@/components/AddToCartButton';
import Link from 'next/link';

export default async function StorefrontPage({ searchParams }: { searchParams: Promise<{ query?: string }> }) {
  const query = (await searchParams).query || '';
  let dbQuery = supabase.from('products').select('*').order('created_at', { ascending: false });
  if (query) dbQuery = dbQuery.ilike('name', `%${query}%`);
  const { data: products } = await dbQuery;

  return (
    <div className="flex-1 bg-gray-50/50">
      {/* Hero Section */}
      <section className="relative bg-purple-950 text-white overflow-hidden py-20 px-4">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(120,119,198,0.15),transparent_50%)]"></div>
        <div className="max-w-4xl mx-auto text-center relative z-10 space-y-5">
          <span className="text-[10px] font-bold tracking-[0.2em] text-purple-300 uppercase bg-purple-900/40 px-3.5 py-1.5 rounded-full border border-purple-800/40">Welcome to AMARA</span>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight">Elevate your daily routine.</h1>
          <p className="text-base sm:text-lg text-purple-200 font-light max-w-xl mx-auto">Premium, science-backed formulas designed to nourish, protect, and enhance your vitality with complete transparency.</p>
          <div className="pt-2"><Link href="#essentials" className="bg-white text-purple-950 font-bold px-6 py-3 rounded-xl hover:bg-purple-100 transition-all text-sm inline-block shadow-lg cursor-pointer">Explore Essentials</Link></div>
        </div>
      </section>

      {/* Catalog */}
      <main id="essentials" className="max-w-6xl mx-auto px-4 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10 border-b border-gray-100 pb-6">
          <div>
            <h2 className="text-2xl font-extrabold text-gray-900">Featured Essentials</h2>
            <p className="text-xs text-gray-500 mt-1">Curated, high-potency products tailored for exceptional wellness.</p>
          </div>
          <form action="/" method="GET" className="flex items-center gap-2 w-full md:w-auto max-w-md">
            <div className="relative flex-1 md:w-64">
              <input type="text" name="query" defaultValue={query} placeholder="Search products..." className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-xs outline-none focus:border-purple-950 focus:ring-1 focus:ring-purple-950 text-gray-900" />
              <svg className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            </div>
            <button type="submit" className="bg-purple-950 text-white px-4 py-2 rounded-xl text-xs font-semibold hover:bg-purple-900 transition-colors cursor-pointer">Search</button>
            {query && <Link href="/" className="text-xs text-purple-950 hover:underline font-semibold px-1">Clear</Link>}
          </form>
        </div>

        {products && products.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {products.map((product) => (
              <div key={product.id} className="group flex flex-col bg-white rounded-2xl overflow-hidden hover:shadow-lg transition-all duration-300 border border-gray-100">
                <div className="aspect-[4/3] bg-gradient-to-br from-purple-50 to-purple-100 flex flex-col items-center justify-center text-purple-950/25 font-black text-2xl tracking-widest relative select-none">
                  <span>AMARA</span>
                  <span className="text-[9px] tracking-normal font-bold text-purple-950/30 uppercase mt-1">Science-Backed</span>
                  <div className="absolute top-3 right-3 bg-white/70 backdrop-blur-xs text-[9px] text-purple-950 font-extrabold px-2 py-0.5 rounded-full border border-purple-100/40">PREMIUM</div>
                </div>
                <div className="p-5 flex flex-col flex-1">
                  <div className="mb-4 flex-1">
                    <h3 className="text-lg font-bold text-gray-900 group-hover:text-purple-950 transition-colors">{product.name}</h3>
                    <p className="text-xs text-gray-500 line-clamp-2 mt-1">{product.description}</p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-gray-50">
                    <span className="text-xl font-extrabold text-purple-950">R{product.price.toFixed(2)}</span>
                    <AddToCartButton productId={product.id} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-200">
            <h3 className="text-base font-bold text-gray-900 mb-1">No products found</h3>
            <p className="text-xs text-gray-500 mb-3">We couldn't find anything matching your search query.</p>
            <Link href="/" className="bg-purple-950 text-white px-4 py-1.5 rounded-xl text-xs font-semibold hover:bg-purple-900 transition-colors inline-block">View All Products</Link>
          </div>
        )}
      </main>
    </div>
  );
}