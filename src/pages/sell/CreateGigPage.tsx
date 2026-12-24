import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { categoryApi, gigApi, fileApi } from '@/services';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { FileUpload } from '@/components/ui/FileUpload';
import { Plus, Trash2, ArrowLeft, Eye, ShieldCheck, Check } from 'lucide-react';
import { cn, formatCurrency } from '@/lib/utils';
import axios from 'axios';

type PackageTier = 'BASIC' | 'STANDARD' | 'PREMIUM';

interface PkgForm {
  tier: PackageTier;
  title: string;
  description: string;
  priceInr: string;
  deliveryDays: string;
  revisions: string;
}

const DEFAULT_PKG = (tier: PackageTier): PkgForm => ({
  tier,
  title: '',
  description: '',
  priceInr: '',
  deliveryDays: '',
  revisions: '',
});

const TIER_LABELS: Record<PackageTier, string> = {
  BASIC: 'Basic',
  STANDARD: 'Standard',
  PREMIUM: 'Premium',
};

export function CreateGigPage() {
  const { id } = useParams<{ id?: string }>();
  const editGigId = id ? Number(id) : null;
  const isEditMode = editGigId !== null && Number.isFinite(editGigId);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [tags, setTags] = useState('');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null);
  const [packages, setPackages] = useState<PkgForm[]>([DEFAULT_PKG('BASIC')]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: categoryApi.getAll,
    staleTime: 60_000,
  });

  const { data: existingGig } = useQuery({
    queryKey: ['gig', editGigId],
    queryFn: () => gigApi.getById(editGigId!),
    enabled: isEditMode,
  });

  useEffect(() => {
    if (!existingGig) return;
    setTitle(existingGig.title);
    setDescription(existingGig.description || '');
    setCategoryId(String(existingGig.categoryId));
    setTags(existingGig.tags?.join(', ') || '');
    if (existingGig.thumbnailUrl) {
      setCoverPreviewUrl(existingGig.thumbnailUrl);
    }
    if (existingGig.packages?.length) {
      const order: PackageTier[] = ['BASIC', 'STANDARD', 'PREMIUM'];
      setPackages(
        [...existingGig.packages]
          .sort((a, b) => order.indexOf(a.tier) - order.indexOf(b.tier))
          .map((p) => ({
            tier: p.tier,
            title: p.title,
            description: p.description || '',
            priceInr: String(p.priceInr),
            deliveryDays: String(p.deliveryDays),
            revisions: String(p.revisions),
          }))
      );
    }
  }, [existingGig]);

  const enabledTiers: PackageTier[] = packages.map((p) => p.tier);

  const toggleTier = (tier: PackageTier) => {
    if (enabledTiers.includes(tier)) {
      if (packages.length === 1) return; // Must have at least 1 tier
      setPackages(packages.filter((p) => p.tier !== tier));
    } else {
      const order: PackageTier[] = ['BASIC', 'STANDARD', 'PREMIUM'];
      const newPkgs = [...packages, DEFAULT_PKG(tier)].sort(
        (a, b) => order.indexOf(a.tier) - order.indexOf(b.tier)
      );
      setPackages(newPkgs);
    }
  };

  const updatePkg = (tier: PackageTier, field: keyof PkgForm, value: string) => {
    setPackages(packages.map((p) => (p.tier === tier ? { ...p, [field]: value } : p)));
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!title.trim()) errs.title = 'Title is required';
    else if (title.trim().length < 10) errs.title = 'Title should be at least 10 characters';
    if (!categoryId) errs.categoryId = 'Category is required';
    packages.forEach((p) => {
      if (!p.title.trim()) errs[`pkg_${p.tier}_title`] = 'Package name required';
      if (!p.priceInr || Number(p.priceInr) <= 0) errs[`pkg_${p.tier}_price`] = 'Price must be > 0';
      if (!p.deliveryDays || Number(p.deliveryDays) <= 0) errs[`pkg_${p.tier}_days`] = 'Required';
    });
    return errs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setApiError('');
    setSubmitting(true);

    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || undefined,
        categoryId: Number(categoryId),
        tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
        packages: packages.map((p) => ({
          tier: p.tier,
          title: p.title.trim(),
          description: p.description.trim() || undefined,
          priceInr: Number(p.priceInr),
          deliveryDays: Number(p.deliveryDays),
          revisions: Number(p.revisions || 0),
        })),
      };

      // 1. Create or Update Gig
      const savedGig = isEditMode
        ? await gigApi.update(editGigId!, payload)
        : await gigApi.create(payload);

      // 2. If image file was provided, upload it to the gig image endpoint
      if (coverFile) {
        try {
          await fileApi.uploadGigImage(savedGig.id, coverFile);
        } catch {
          navigate(`/gigs/${savedGig.id}`, {
            state: { notice: isEditMode ? 'Service updated, but the cover image did not upload. Use Add Photo to retry.' : 'Service created, but the cover image did not upload. Use Add Photo to retry.' },
          });
          return;
        }
      }

      if (isEditMode) {
        queryClient.invalidateQueries({ queryKey: ['gig', editGigId] });
        queryClient.invalidateQueries({ queryKey: ['my-gigs'] });
      }
      navigate(`/gigs/${savedGig.id}`);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setApiError(err.response?.data?.message ?? (isEditMode ? 'Failed to update gig' : 'Failed to create gig'));
      } else {
        setApiError('An unexpected error occurred');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const selectedCategoryName = categories?.find((c) => String(c.id) === categoryId)?.name || 'Category';
  const minPrice = Math.min(...packages.map((p) => Number(p.priceInr) || 0));

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="rounded-md border border-neutral-200 bg-white p-2 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50 transition-colors"
          title="Go back"
        >
          <ArrowLeft size={14} />
        </button>
        <div>
          <h1 className="text-lg font-semibold text-neutral-900 tracking-tight">
            {isEditMode ? 'Edit Service' : 'Create a New Service'}
          </h1>
          <p className="text-xs text-neutral-500">
            {isEditMode ? 'Update your service deliverables, pricing tiers, or cover image' : 'Define your service deliverables, upload cover imagery, and set package tiers'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form Container */}
        <form onSubmit={handleSubmit} className="lg:col-span-2 flex flex-col gap-6">
          {apiError && (
            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {apiError}
            </div>
          )}

          {/* Section 1: Overview */}
          <div className="rounded-lg border border-neutral-200 bg-white p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-4">
              1. General Information
            </h2>
            <div className="flex flex-col gap-4">
              <Input
                label="Gig Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                error={errors.title}
                placeholder="e.g. I will design a modern brand identity & design system"
                hint="Start with 'I will...' for standard marketplace clarity"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-neutral-700">Category</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className={cn(
                      'h-9 w-full rounded-md border bg-white px-3 text-xs text-neutral-900 outline-none focus:ring-1 focus:ring-neutral-900 focus:border-neutral-900 transition-colors',
                      errors.categoryId ? 'border-red-400' : 'border-neutral-300'
                    )}
                  >
                    <option value="">Select a category</option>
                    {categories?.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  {errors.categoryId && <p className="text-xs text-red-600">{errors.categoryId}</p>}
                </div>

                <Input
                  label="Search Tags (comma separated)"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="branding, logo, figma, design"
                  hint="Up to 5 relevant keyword tags"
                />
              </div>

              <Textarea
                label="Service Description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={5}
                placeholder="Detail the scope of work, technical workflow, software tools, and why clients should choose you…"
              />
            </div>
          </div>

          {/* Section 2: Media Upload */}
          <div className="rounded-lg border border-neutral-200 bg-white p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  2. Cover Image
                </h2>
                <p className="text-xs text-neutral-400 mt-0.5">Upload a clean banner showing your work</p>
              </div>
            </div>

            <FileUpload
              accept="image/*"
              value={coverPreviewUrl}
              onFileSelect={(file) => {
                setCoverFile(file);
                setCoverPreviewUrl(URL.createObjectURL(file));
              }}
              onClear={() => {
                setCoverFile(null);
                setCoverPreviewUrl(null);
              }}
              hint="Max 5 MB. Recommended 16:9 ratio (PNG or JPG)"
            />
          </div>

          {/* Section 3: Tiered Packages */}
          <div className="rounded-lg border border-neutral-200 bg-white p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  3. Pricing & Packages
                </h2>
                <p className="text-xs text-neutral-400 mt-0.5">Offer up to 3 tiers to match client scopes</p>
              </div>

              <div className="flex items-center gap-1 rounded-md border border-neutral-200 bg-neutral-50 p-1">
                {(['BASIC', 'STANDARD', 'PREMIUM'] as PackageTier[]).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => toggleTier(tier)}
                    className={cn(
                      'rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                      enabledTiers.includes(tier)
                        ? 'bg-neutral-900 text-white shadow-xs'
                        : 'text-neutral-500 hover:text-neutral-800'
                    )}
                  >
                    {TIER_LABELS[tier]}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-4">
              {packages.map((pkg) => (
                <div key={pkg.tier} className="rounded-md border border-neutral-200 bg-neutral-50/50 p-4">
                  <div className="flex items-center justify-between mb-3 border-b border-neutral-200/80 pb-2">
                    <span className="text-xs font-semibold text-neutral-900 uppercase tracking-wide">
                      {TIER_LABELS[pkg.tier]} Package
                    </span>
                    {packages.length > 1 && (
                      <button
                        type="button"
                        onClick={() => toggleTier(pkg.tier)}
                        className="text-neutral-400 hover:text-red-600 transition-colors p-1"
                        title="Remove package tier"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <Input
                        label="Package Name"
                        value={pkg.title}
                        onChange={(e) => updatePkg(pkg.tier, 'title', e.target.value)}
                        error={errors[`pkg_${pkg.tier}_title`]}
                        placeholder={`e.g. ${TIER_LABELS[pkg.tier]} Starter`}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <Textarea
                        label="Deliverables Description"
                        value={pkg.description}
                        onChange={(e) => updatePkg(pkg.tier, 'description', e.target.value)}
                        rows={2}
                        placeholder="e.g. 2 Logo Concepts, Vector SVG files, High-res export"
                      />
                    </div>
                    <Input
                      label="Price (INR ₹)"
                      type="number"
                      min="1"
                      value={pkg.priceInr}
                      onChange={(e) => updatePkg(pkg.tier, 'priceInr', e.target.value)}
                      error={errors[`pkg_${pkg.tier}_price`]}
                      placeholder="1000"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        label="Delivery (Days)"
                        type="number"
                        min="1"
                        value={pkg.deliveryDays}
                        onChange={(e) => updatePkg(pkg.tier, 'deliveryDays', e.target.value)}
                        error={errors[`pkg_${pkg.tier}_days`]}
                        placeholder="3"
                      />
                      <Input
                        label="Revisions"
                        type="number"
                        min="0"
                        value={pkg.revisions}
                        onChange={(e) => updatePkg(pkg.tier, 'revisions', e.target.value)}
                        placeholder="1"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action Row */}
          <div className="flex items-center justify-between border-t border-neutral-200 pt-4">
            <Button type="button" variant="outline" onClick={() => navigate(-1)}>
              Discard
            </Button>
            <Button type="submit" loading={submitting}>
              <Check size={13} />
              {isEditMode ? 'Save Changes' : 'Publish Service'}
            </Button>
          </div>
        </form>

        {/* Live Preview Sidebar */}
        <div className="hidden lg:block">
          <div className="sticky top-20 flex flex-col gap-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-500">
              <Eye size={13} />
              Buyer Card Preview
            </div>

            <div className="rounded-lg border border-neutral-200 bg-white overflow-hidden shadow-xs">
              <div className="aspect-video bg-neutral-100 overflow-hidden relative">
                {coverPreviewUrl ? (
                  <img src={coverPreviewUrl} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-neutral-400 p-4 text-center">
                    <span className="text-xs">No cover image uploaded</span>
                    <span className="text-[10px] text-neutral-400 mt-1">Upload in step 2</span>
                  </div>
                )}
              </div>
              <div className="p-4 flex flex-col gap-2">
                <span className="text-[10px] uppercase font-semibold text-neutral-500">
                  {selectedCategoryName}
                </span>
                <p className="text-xs font-medium text-neutral-900 line-clamp-2 leading-snug">
                  {title || 'Your service title will appear here…'}
                </p>
                <div className="mt-2 pt-2 border-t border-neutral-100 flex items-center justify-between text-xs">
                  <span className="text-neutral-500">Starting at</span>
                  <span className="font-semibold text-neutral-900">
                    {formatCurrency(minPrice || 0)}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-md border border-neutral-200 bg-neutral-50 p-3 text-xs text-neutral-600 leading-relaxed">
              <p className="font-medium text-neutral-800 mb-1 flex items-center gap-1.5">
                <ShieldCheck size={13} className="text-neutral-800" />
                Quality Assurance
              </p>
              Your gig will be published as Active immediately and discoverable in the marketplace search catalog.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
