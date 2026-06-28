"use client";
import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClients';
import { useAuth } from '@/components/AuthProvider';
import Link from 'next/link';

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<'settings' | 'address' | 'orders' | 'payments'>('orders');
  
  const [orders, setOrders] = useState<any[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<any[]>([]);
  const [address, setAddress] = useState({ street: '', city: '', postal_code: '' });
  const [credentials, setCredentials] = useState({ email: '', password: '' });
  
  const [saving, setSaving] = useState(false);
  const [isAddingCard, setIsAddingCard] = useState(false);
  const [newCard, setNewCard] = useState({ number: '', expMonth: '', expYear: '' });

  useEffect(() => {
    if (!user) return;
    async function load() {
      const { data: profile } = await supabase.from('profiles').select('street, city, postal_code').eq('id', user!.id).single();
      if (profile) setAddress({ street: profile.street || '', city: profile.city || '', postal_code: profile.postal_code || '' });

      const { data: ords } = await supabase.from('orders').select('*').eq('user_id', user!.id).order('created_at', { ascending: false });
      if (ords) setOrders(ords);

      const { data: pmts } = await supabase.from('payment_methods').select('*').eq('user_id', user!.id).order('created_at', { ascending: false });
      if (pmts) setPaymentMethods(pmts);

      setCredentials(prev => ({ ...prev, email: user!.email || '' }));
    }
    load();
  }, [user]);

  const updateSecurity = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const updates: { email?: string; password?: string } = {};
    if (credentials.email !== user?.email) updates.email = credentials.email;
    if (credentials.password) updates.password = credentials.password;

    if (Object.keys(updates).length > 0) {
      const { error } = await supabase.auth.updateUser(updates);
      if (error) alert(error.message);
      else alert("Security settings updated successfully!");
    }
    setSaving(false);
  };

  const updateAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const { error } = await supabase.from('profiles').update({
      street: address.street,
      city: address.city,
      postal_code: address.postal_code
    }).eq('id', user?.id);
    if (error) alert(error.message);
    else alert("Address updated!");
    setSaving(false);
  };

  const handleAddCard = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const lastFour = newCard.number.slice(-4);
    const brand = newCard.number.startsWith('4') ? 'VISA' : 'MASTERCARD';
    const { data, error } = await supabase.from('payment_methods').insert([{
      user_id: user?.id, card_brand: brand, last_four: lastFour, exp_month: newCard.expMonth, exp_year: newCard.expYear
    }]).select().single();

    if (error) alert(error.message);
    else {
      setPaymentMethods([data, ...paymentMethods]);
      setIsAddingCard(false);
      setNewCard({ number: '', expMonth: '', expYear: '' });
    }
    setSaving(false);
  };

  const deletePayment = async (id: string) => {
    const { error } = await supabase.from('payment_methods').delete().eq('id', id);
    if (!error) setPaymentMethods(prev => prev.filter(p => p.id !== id));
  };

  if (authLoading) return <div className="p-12 text-center text-gray-500 animate-pulse">Loading secure dashboard...</div>;
  if (!user) return (
    <div className="max-w-md mx-auto my-20 p-8 text-center bg-white rounded-2xl border border-gray-100 shadow-sm">
      <h2 className="text-xl font-bold mb-2">Please Sign In</h2>
      <Link href="/login" className="bg-purple-950 text-white px-6 py-2 rounded-xl font-semibold text-sm hover:bg-purple-900 inline-block">Sign In</Link>
    </div>
  );

  const tabs = [
    { id: 'orders', label: 'Order History' },
    { id: 'settings', label: 'Credentials' },
    { id: 'address', label: 'Delivery Address' },
    { id: 'payments', label: 'Payment Options' }
  ] as const;

  return (
    <div className="max-w-5xl mx-auto px-4 py-12 flex-1 w-full flex flex-col md:flex-row gap-8">
      <aside className="w-full md:w-64 space-y-1">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)} className={`w-full text-left px-4 py-3 rounded-xl font-bold flex items-center gap-3 transition-all cursor-pointer ${activeTab === t.id ? 'bg-purple-950 text-white shadow-md' : 'hover:bg-purple-50 text-gray-700'}`}>
            {t.label}
          </button>
        ))}
      </aside>

      <main className="flex-1 bg-white rounded-2xl border border-gray-100 p-6 sm:p-8 shadow-sm">
        {activeTab === 'orders' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-black text-gray-900">Order History</h1>
            <div className="space-y-4">
              {orders.length === 0 ? <p className="text-gray-500 text-sm">You have no orders yet.</p> : (
                orders.map(o => (
                  <div key={o.id} className="border border-gray-100 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-sm text-gray-900">ID: {o.id.split('-')[0]}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">Processing</span>
                      </div>
                      <p className="text-xs text-gray-500">Ordered {new Date(o.created_at).toLocaleDateString()} • {o.items_count} items</p>
                    </div>
                    <span className="font-black text-lg text-purple-950">R{o.total.toFixed(2)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="max-w-md space-y-6">
            <div>
              <h1 className="text-2xl font-black text-gray-900">Personal Settings</h1>
              <p className="text-xs text-gray-500 mt-1">Update email and password. Email changes require verification.</p>
            </div>
            <form onSubmit={updateSecurity} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Email Address</label>
                <input required type="email" value={credentials.email} onChange={e => setCredentials({...credentials, email: e.target.value})} className="w-full p-3 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 focus:border-purple-950 focus:ring-1 focus:ring-purple-950 outline-none" />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">New Password</label>
                <input type="password" placeholder="••••••••" value={credentials.password} onChange={e => setCredentials({...credentials, password: e.target.value})} className="w-full p-3 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 focus:border-purple-950 focus:ring-1 focus:ring-purple-950 outline-none placeholder-gray-400" />
              </div>
              <button type="submit" disabled={saving} className="bg-purple-950 text-white font-bold py-3 px-6 rounded-xl text-sm hover:bg-purple-900 w-full transition-colors cursor-pointer shadow-sm">{saving ? 'Updating...' : 'Update Settings'}</button>
            </form>
          </div>
        )}

        {activeTab === 'address' && (
          <div className="max-w-md space-y-6">
            <div>
              <h1 className="text-2xl font-black text-gray-900">Address Book</h1>
              <p className="text-xs text-gray-500 mt-1">Manage your delivery address details for future checkouts.</p>
            </div>
            <form onSubmit={updateAddress} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Street Address</label>
                <input required type="text" placeholder="123 Wellness Way" value={address.street} onChange={e => setAddress({...address, street: e.target.value})} className="w-full p-3 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 focus:border-purple-950 focus:ring-1 focus:ring-purple-950 outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">City</label>
                  <input required type="text" placeholder="Cape Town" value={address.city} onChange={e => setAddress({...address, city: e.target.value})} className="w-full p-3 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 focus:border-purple-950 focus:ring-1 focus:ring-purple-950 outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Postal Code</label>
                  <input required type="text" placeholder="8001" value={address.postal_code} onChange={e => setAddress({...address, postal_code: e.target.value})} className="w-full p-3 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 focus:border-purple-950 focus:ring-1 focus:ring-purple-950 outline-none" />
                </div>
              </div>
              <button type="submit" disabled={saving} className="bg-purple-950 text-white font-bold py-3 px-6 rounded-xl text-sm hover:bg-purple-900 w-full transition-colors cursor-pointer shadow-sm">{saving ? 'Saving...' : 'Save Address'}</button>
            </form>
          </div>
        )}

        {activeTab === 'payments' && (
          <div className="max-w-md space-y-6">
            <div>
              <h1 className="text-2xl font-black text-gray-900">Payment Options</h1>
              <p className="text-xs text-gray-500 mt-1">Manage saved options securely. Card data is masked instantly.</p>
            </div>
            <div className="space-y-3">
              {paymentMethods.map(p => (
                <div key={p.id} className="border border-gray-200 rounded-xl p-4 flex justify-between items-center bg-gray-50/50">
                  <div className="flex items-center gap-3">
                    <span className="bg-white border border-gray-200 rounded px-2 py-0.5 text-[10px] font-bold text-gray-700">{p.card_brand}</span>
                    <span className="font-semibold text-sm text-gray-900">•••• {p.last_four}</span>
                  </div>
                  <button onClick={() => deletePayment(p.id)} className="text-xs text-red-500 hover:underline font-semibold cursor-pointer">Remove</button>
                </div>
              ))}
              
              {isAddingCard ? (
                <form onSubmit={handleAddCard} className="border border-gray-200 p-4 rounded-xl space-y-3 bg-gray-50/50 animate-in slide-in-from-top-4 duration-200">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Card Number</label>
                    <input required type="text" maxLength={16} minLength={16} placeholder="4000123456789010" value={newCard.number} onChange={e => setNewCard({...newCard, number: e.target.value.replace(/\D/g, '')})} className="w-full p-2.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-900 focus:border-purple-950 focus:ring-1 focus:ring-purple-950 outline-none" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">Expiry Month</label>
                      <input required type="text" maxLength={2} placeholder="MM" value={newCard.expMonth} onChange={e => setNewCard({...newCard, expMonth: e.target.value})} className="w-full p-2.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-900 focus:border-purple-950 focus:ring-1 focus:ring-purple-950 outline-none" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">Expiry Year</label>
                      <input required type="text" maxLength={2} placeholder="YY" value={newCard.expYear} onChange={e => setNewCard({...newCard, expYear: e.target.value})} className="w-full p-2.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-900 focus:border-purple-950 focus:ring-1 focus:ring-purple-950 outline-none" />
                    </div>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button type="submit" className="bg-purple-950 text-white font-bold py-2 px-4 rounded-lg text-xs flex-1 cursor-pointer">Save</button>
                    <button type="button" onClick={() => setIsAddingCard(false)} className="bg-gray-200 text-gray-700 font-bold py-2 px-4 rounded-lg text-xs flex-1 cursor-pointer">Cancel</button>
                  </div>
                </form>
              ) : (
                <button onClick={() => setIsAddingCard(true)} className="w-full border border-dashed border-gray-300 text-gray-600 font-bold py-3 rounded-xl hover:border-purple-950 hover:text-purple-950 transition-all text-xs cursor-pointer flex items-center justify-center gap-2">Add Saved Option</button>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}