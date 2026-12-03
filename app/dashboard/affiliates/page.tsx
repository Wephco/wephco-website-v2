'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Building2,
  Calendar,
  ExternalLink,
  Globe2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { getAffiliates } from '@/actions/affiliates';
import { IAffiliate } from '@/interfaces/userInterface';
import { AFFILIATE_CATEGORIES } from '@/lib/affiliateForm';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const CATEGORY_BADGE_CLASS: Record<string, string> = {
  agent: 'bg-[#fef9e8] text-black border-[#cfb53b]/40',
  affiliate: 'bg-blue-50 text-black border-blue-200',
  referral: 'bg-purple-50 text-black border-purple-200',
};

/** Experience is a band such as "1–3 years", or a plain number on older applications. */
const formatExperience = (value: IAffiliate['experience']) => {
  if (value === undefined || value === null || value === '') return '';
  if (typeof value === 'number' || /^\d+$/.test(String(value))) {
    const years = Number(value);
    return `${years} ${years === 1 ? 'year' : 'years'}`;
  }
  return String(value);
};

const Detail = ({ label, value }: { label: string; value?: React.ReactNode }) => {
  if (value === undefined || value === null || value === '') return null;
  return (
    <div className="space-y-0.5">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
        {label}
      </p>
      <p className="text-sm text-black whitespace-pre-line break-words">{value}</p>
    </div>
  );
};

export default function DashboardAffiliatesPage() {
  const [affiliates, setAffiliates] = useState<IAffiliate[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const loadAffiliates = useCallback(async () => {
    setLoading(true);
    try {
      setAffiliates(await getAffiliates());
    } catch (error) {
      console.error('Error loading partner applications:', error);
      toast.error('We couldn’t load the partner applications. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAffiliates();
  }, [loadAffiliates]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return affiliates.filter((a) => {
      if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
      if (!query) return true;
      return [a.name, a.email, a.phone, a.location, a.company, a.currentBrokerage, a.position]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(query));
    });
  }, [affiliates, search, categoryFilter]);

  const countFor = (category: string) =>
    affiliates.filter((a) => a.category === category).length;

  return (
    <div className="space-y-6 text-black">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-3xl font-bold tracking-tight text-black">
            Partner Applications
          </h2>
          <p className="text-sm text-black">
            Applications submitted through the WEPHCO partner form on the
            Affiliates page.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={loadAffiliates}
          disabled={loading}
          className="gap-2 bg-white text-black border-gray-300 hover:bg-gray-100 self-start">
          <RefreshCw className={`size-4 text-black ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Applications', value: affiliates.length },
          ...AFFILIATE_CATEGORIES.map((c) => ({
            label: c.label,
            value: countFor(c.value),
          })),
        ].map((metric) => (
          <Card key={metric.label} className="bg-white text-black border-gray-200 shadow-xs">
            <CardContent className="p-5">
              <p className="text-xs font-medium text-black uppercase tracking-wider">
                {metric.label}
              </p>
              <p className="text-2xl font-bold text-black mt-1">{metric.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-3 items-start lg:items-center justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {[{ value: 'all', label: 'All' }, ...AFFILIATE_CATEGORIES].map((c) => (
            <button
              key={c.value}
              onClick={() => setCategoryFilter(c.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                categoryFilter === c.value
                  ? 'bg-[#fef9e8] text-black border border-[#cfb53b]/40'
                  : 'bg-white text-black border border-gray-200 hover:bg-gray-50'
              }`}>
              {c.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-black" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone, company..."
            className="pl-9 bg-white text-black placeholder:text-black/50 border-gray-300 focus-visible:ring-[#cfb53b]"
          />
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="py-16 text-center text-black text-sm">
          Loading partner applications...
        </div>
      ) : filtered.length === 0 ? (
        <Card className="bg-white text-black border-dashed border-gray-300">
          <CardContent className="py-14 text-center space-y-2">
            <Users className="size-10 text-black mx-auto" />
            <h3 className="text-lg font-semibold text-black">No Applications Found</h3>
            <p className="text-sm text-black">
              Applications submitted on the Affiliates page will appear here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filtered.map((a) => {
            const isAgent = a.category === 'agent';
            const company = a.company || a.currentBrokerage;
            const experience = formatExperience(a.experience);
            const motivation = a.motivation || a.message;

            return (
              <Card key={a.id} className="bg-white text-black border-gray-200">
                <CardContent className="p-6 space-y-5">
                  {/* Identity */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-black">{a.name}</h3>
                      <Badge
                        variant="outline"
                        className={
                          CATEGORY_BADGE_CLASS[a.category || ''] ||
                          'bg-gray-100 text-black border-gray-200'
                        }>
                        {a.categoryLabel || 'Partner (legacy form)'}
                      </Badge>
                      {a.position && (
                        <Badge variant="outline" className="bg-white text-black border-gray-300">
                          {a.position}
                        </Badge>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-black">
                      {a.email && (
                        <a href={`mailto:${a.email}`} className="inline-flex items-center gap-1 hover:underline">
                          <Mail className="size-3.5" />
                          {a.email}
                        </a>
                      )}
                      {a.phone && (
                        <a href={`tel:${a.phone}`} className="inline-flex items-center gap-1 hover:underline">
                          <Phone className="size-3.5" />
                          {a.phone}
                        </a>
                      )}
                      {a.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="size-3.5" />
                          {a.location}
                        </span>
                      )}
                      {company && (
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="size-3.5" />
                          {company}
                        </span>
                      )}
                      {experience && (
                        <span className="inline-flex items-center gap-1">
                          <Briefcase className="size-3.5" />
                          {experience}
                        </span>
                      )}
                      {a.createdAt && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="size-3.5" />
                          Applied {new Date(a.createdAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Motivation */}
                  {motivation && (
                    <div className="rounded-xl p-4 border border-gray-200 text-sm text-black whitespace-pre-line">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 mb-1">
                        Partnership motivation
                      </p>
                      {motivation}
                    </div>
                  )}

                  {/* Agent profile */}
                  {isAgent &&
                    (a.licenseDetails ||
                      a.operatingAreas ||
                      a.propertyCategories ||
                      a.clientNetworkSize) && (
                      <div className="rounded-xl border border-[#cfb53b]/30 bg-[#fef9e8]/60 p-4 space-y-3">
                        <p className="text-xs font-bold uppercase tracking-wider text-black">
                          Agent profile
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <Detail label="Licence / registration" value={a.licenseDetails} />
                          <Detail label="Active client network" value={a.clientNetworkSize} />
                          <Detail label="Areas of operation" value={a.operatingAreas} />
                          <Detail label="Property specialities" value={a.propertyCategories} />
                        </div>
                      </div>
                    )}

                  {/* Markets and services */}
                  {(a.primaryMarket || (a.services && a.services.length > 0) || a.heardAbout) && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Detail label="Primary market" value={a.primaryMarket} />
                        <Detail label="Heard about WEPHCO via" value={a.heardAbout} />
                      </div>
                      {a.services && a.services.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                            Services they can introduce clients to
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {a.services.map((service) => (
                              <Badge
                                key={service}
                                variant="outline"
                                className="bg-white text-black border-gray-300">
                                {service}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Links and consent */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {a.profileUrl ? (
                      <a
                        href={a.profileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-black bg-white border border-gray-300 px-3.5 py-2 rounded-lg hover:bg-gray-100">
                        <Globe2 className="size-3.5" />
                        Website / professional profile
                        <ExternalLink className="size-3" />
                      </a>
                    ) : (
                      <span />
                    )}
                    {a.consentProcessing && a.consentAccuracy && (
                      <span className="text-xs text-gray-500">
                        Privacy and accuracy declarations accepted
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
