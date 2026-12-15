import React from 'react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { ShieldCheck, TrendingUp, LayoutGrid, Clock } from 'lucide-react';
import { supabaseAdmin } from '@/utils/supabase/admin';
import { requireAdminAccess } from '@/app/dash/admin/_lib/role-guard';

export default async function ContentPage() {
  await requireAdminAccess();

  const [{ data: items }, { count: publishedCount }, { count: totalCount }] = await Promise.all([
    supabaseAdmin
      .from('ai_generated_content')
      .select('id, title, subject, status, updated_at')
      .order('updated_at', { ascending: false })
      .limit(12),
    supabaseAdmin
      .from('ai_generated_content')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'PUBLISHED'),
    supabaseAdmin
      .from('ai_generated_content')
      .select('*', { count: 'exact', head: true }),
  ]);

  const rows = items ?? [];

  return (
    <div className="max-w-[1680px] mx-auto animate-in fade-in duration-500 space-y-10 p-6 sm:p-8 pb-24">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-edvoura-navy rounded-2xl p-8 text-white shadow-md">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
            <LayoutGrid className="text-edvoura-gold w-8 h-8" /> Content Oversight
          </h1>
          <p className="mt-2 text-slate-300 text-sm">Live curriculum notes, quizzes, and published materials across the platform.</p>
        </div>
        <div className="mt-6 md:mt-0 flex gap-3">
          <Link href="/dash/admin/ai" className="inline-flex items-center justify-center rounded-md bg-edvoura-gold px-4 py-2 text-sm font-bold text-edvoura-navy-dark transition-colors hover:bg-yellow-400">
            Open AI Control Center
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="rounded-2xl shadow-sm border-slate-200">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><TrendingUp className="w-6 h-6" /></div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Total Items</p>
              <p className="text-2xl font-black text-slate-800">{totalCount ?? 0}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-2xl shadow-sm border-slate-200">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-green-50 text-green-600 flex items-center justify-center"><ShieldCheck className="w-6 h-6" /></div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Published Live</p>
              <p className="text-2xl font-black text-slate-800">{publishedCount ?? 0}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-2xl shadow-sm border-slate-200">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center"><Clock className="w-6 h-6" /></div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Latest Update</p>
              <p className="text-base font-bold text-slate-800">
                {rows[0]?.updated_at ? new Date(rows[0].updated_at).toLocaleDateString() : 'None yet'}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-2xl shadow-sm border-slate-200 overflow-hidden">
        <CardHeader className="bg-slate-50 border-b border-slate-100 p-6 flex flex-row justify-between items-center">
          <CardTitle className="text-lg text-slate-800">Recent Content Activity</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {rows.length > 0 ? (
            <table className="w-full text-left text-sm text-slate-600 border-collapse">
              <thead className="bg-white border-b border-slate-100 text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                <tr>
                  <th className="px-6 py-4">Title</th>
                  <th className="px-6 py-4">Subject</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {rows.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-800">{item.title || 'Untitled'}</td>
                    <td className="px-6 py-4">{item.subject || 'General'}</td>
                    <td className="px-6 py-4">
                      <span className="bg-slate-100 text-slate-700 text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded">
                        {item.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right text-slate-500">
                      {new Date(item.updated_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="p-10 text-center text-sm font-semibold text-slate-500">
              No published or draft content records in the database yet.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
