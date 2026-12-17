import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  Search,
  X,
} from 'lucide-react';
import { AppPage, GSTNewsItem } from '../types/gst';
import { GST_NEWS_ITEMS, GST_TUTORIALS } from '../data/seedData';

interface ResourcesPageProps {
  onNavigate: (page: AppPage) => void;
}

type NewsCategory = 'ALL' | 'RETURNS' | 'APPEALS' | 'REGISTRATION' | 'E-WAY BILL' | 'OTHERS';

export const ResourcesPage: React.FC<ResourcesPageProps> = ({ onNavigate }) => {
  const [category, setCategory] = useState<NewsCategory>('ALL');
  const [search, setSearch] = useState('');
  const [selectedNews, setSelectedNews] = useState<GSTNewsItem | null>(null);

  // Support contact form
  const [supportName, setSupportName] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [supportTopic, setSupportTopic] = useState('ITC Offset & GSTR-3B Query');
  const [supportMessage, setSupportMessage] = useState('');
  const [supportSent, setSupportSent] = useState(false);

  const filteredNews = useMemo(() => {
    return GST_NEWS_ITEMS.filter((item) => {
      const catMatch = category === 'ALL' || item.category === category;
      const q = search.trim().toLowerCase();
      const textMatch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [category, search]);

  const handleSupportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportName.trim() || !supportEmail.trim() || !supportMessage.trim()) return;
    setSupportSent(true);
    setSupportMessage('');
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 space-y-12">
      {/* News & Updates Feed */}
      <section className="space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#071A34] sm:text-3xl">
              GST News, Updates & Circular Digests
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Filter advisories by return category and click any card to read learner takeaways.
            </p>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search advisories..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            ['ALL', 'RETURNS', 'APPEALS', 'REGISTRATION', 'E-WAY BILL', 'OTHERS'] as NewsCategory[]
          ).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                category === cat
                  ? 'bg-[#071A34] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredNews.length === 0 ? (
            <div className="col-span-full card-elevated rounded-xl p-10 text-center text-sm text-slate-500">
              No updates match your search or category filter.
            </div>
          ) : (
            filteredNews.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedNews(item)}
                className="card-elevated flex flex-col justify-between rounded-xl p-5 text-left transition-all hover:-translate-y-0.5 hover:border-blue-300"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                    <span className="font-semibold text-[#1D4ED8]">{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.date}</span>
                  </div>
                  <h2 className="mt-2 font-display text-base font-bold text-[#071A34]">
                    {item.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.summary}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8]">
                  Read Full Summary
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </button>
            ))
          )}
        </div>
      </section>

      {/* Step-by-Step GST Tutorials */}
      <section className="border-t border-slate-200 pt-10 space-y-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#071A34]">
            Step-by-Step GST Practice Tutorials
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Follow these guided lab exercises and launch each module directly to test your skills.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {GST_TUTORIALS.map((tut) => (
            <div
              key={tut.id}
              className="card-elevated rounded-xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <BookOpen className="h-3.5 w-3.5 text-[#1D4ED8]" />
                  <span>{tut.level}</span>
                  <span aria-hidden="true">·</span>
                  <span>{tut.duration}</span>
                </div>
                <h3 className="mt-2 font-display text-lg font-bold text-[#071A34]">
                  {tut.title}
                </h3>
                <p className="mt-1.5 text-sm text-slate-600">{tut.summary}</p>

                <ol className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-700">
                  {tut.steps.map((s, idx) => (
                    <li key={s} className="flex items-start gap-2">
                      <span className="font-mono font-bold text-[#1D4ED8]">{idx + 1}.</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => onNavigate(tut.moduleTarget)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#071A34] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2D56]"
                >
                  Practice This Module
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Support Contact Section */}
      <section className="border-t border-slate-200 pt-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5 rounded-xl border border-[#0F2D56] bg-gradient-to-br from-[#071A34] via-[#0B2344] to-[#0F2D56] p-6 text-white space-y-5 shadow-lg">
            <div>
              <h2 className="font-display text-xl font-bold">Learner & Institute Support</h2>
              <p className="mt-2 text-sm text-slate-300">
                Have questions about a GST calculation, Rule 88A ITC set-off, or coaching batch
                onboarding? Reach our indirect tax practice desk.
              </p>
            </div>
            <div className="space-y-3 text-sm text-slate-200 pt-2">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-blue-300 shrink-0" />
                <span>support@gstseekhlo.in</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-blue-300 shrink-0" />
                <span className="font-mono">+91 141-400-8820 (Mon–Sat, 9:30–18:30 IST)</span>
              </div>
              <div className="flex items-center gap-3">
                <MapPin className="h-4 w-4 text-blue-300 shrink-0" />
                <span>Tonk Road Learning Hub, Jaipur & FC Road Desk, Pune</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 card-elevated rounded-xl p-6">
            <h3 className="font-display text-lg font-bold text-[#071A34]">Send a Query</h3>
            {supportSent ? (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  <span>Query Logged Successfully</span>
                </div>
                <p className="text-xs text-emerald-800">
                  Thank you, {supportName}. Our mentor desk has logged your question on{' '}
                  <strong>{supportTopic}</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => setSupportSent(false)}
                  className="rounded-lg bg-[#071A34] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2D56]"
                >
                  Send Another Question
                </button>
              </div>
            ) : (
              <form onSubmit={handleSupportSubmit} className="mt-4 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Your Name *</label>
                    <input
                      type="text"
                      required
                      value={supportName}
                      onChange={(e) => setSupportName(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Email *</label>
                    <input
                      type="email"
                      required
                      value={supportEmail}
                      onChange={(e) => setSupportEmail(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Topic</label>
                  <select
                    value={supportTopic}
                    onChange={(e) => setSupportTopic(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="ITC Offset & GSTR-3B Query">ITC Offset & GSTR-3B Query</option>
                    <option value="GSTR-1 & Place of Supply">GSTR-1 & Place of Supply</option>
                    <option value="Challan PMT-06 / E-Way Bill">Challan PMT-06 / E-Way Bill</option>
                    <option value="Institute / Coaching Batch Setup">Institute / Coaching Batch Setup</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Message *</label>
                  <textarea
                    rows={3}
                    required
                    value={supportMessage}
                    onChange={(e) => setSupportMessage(e.target.value)}
                    placeholder="Describe your GST practice question..."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF]"
                >
                  Submit Support Query
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* News Full-Summary Modal */}
      {selectedNews && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-semibold text-[#1D4ED8]">
                  {selectedNews.category} · {selectedNews.date}
                </p>
                <h3 className="mt-1 font-display text-lg font-bold text-[#071A34]">
                  {selectedNews.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNews(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-700">
              <p>{selectedNews.fullText}</p>
              <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-4">
                <p className="text-xs font-semibold text-[#071A34]">Simulator Practice Takeaway</p>
                <p className="mt-1 text-xs text-slate-700">{selectedNews.learnerTakeaway}</p>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedNews(null);
                  onNavigate('portal');
                }}
                className="rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white"
              >
                Practice in Simulator
              </button>
              <button
                type="button"
                onClick={() => setSelectedNews(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
