import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { userApi, gigApi, fileApi, buyerApi } from '@/services';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { AssetImage, Avatar, Badge, StarRating, Skeleton } from '@/components/ui/Misc';
import { Modal } from '@/components/ui/Modal';
import { FileUpload } from '@/components/ui/FileUpload';
import { createFallbackImage, formatCurrency, formatDate } from '@/lib/utils';
import {
  MapPin,
  Plus,
  Trash2,
  Edit3,
  ExternalLink,
  Camera,
  Briefcase,
  Building,
  Globe,
  FileText,
  Mail,
  Phone,
} from 'lucide-react';
import type { BuyerProfileRequest } from '@/types/api';

export function ProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const targetUserId = Number(userId);
  const { user: currentUser } = useAuthStore();
  const queryClient = useQueryClient();

  const isOwnProfile = currentUser?.id === targetUserId;

  const [freelancerModalOpen, setFreelancerModalOpen] = useState(false);
  const [buyerModalOpen, setBuyerModalOpen] = useState(false);
  const [portfolioModalOpen, setPortfolioModalOpen] = useState(false);
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);

  // Freelancer profile state
  const [profileForm, setProfileForm] = useState({
    headline: '',
    bio: '',
    city: '',
    state: '',
    skills: '',
    languages: '',
  });

  // Buyer profile state
  const [buyerForm, setBuyerForm] = useState<BuyerProfileRequest>({
    companyName: '',
    industry: '',
    website: '',
    description: '',
    city: '',
    state: '',
    country: '',
    gstNumber: '',
  });

  // Portfolio state
  const [portfolioForm, setPortfolioForm] = useState({
    title: '',
    description: '',
    projectUrl: '',
  });
  const [portfolioImageFile, setPortfolioImageFile] = useState<File | null>(null);
  const [portfolioImagePreview, setPortfolioImagePreview] = useState<string | null>(null);
  const [portfolioError, setPortfolioError] = useState('');

  // Avatar state
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState('');

  const { data: user, isLoading: userLoading } = useQuery({
    queryKey: ['user', targetUserId],
    queryFn: () => userApi.getById(targetUserId),
    enabled: !!targetUserId,
  });

  const { data: avatarAssets } = useQuery({
    queryKey: ['user-avatar', targetUserId],
    queryFn: () => fileApi.getForUser(targetUserId, 'AVATAR'),
    enabled: !!targetUserId,
  });

  // Freelancer profile (if user is FREELANCER)
  const { data: freelancerProfile, isLoading: freelancerProfileLoading } = useQuery({
    queryKey: ['freelancer-profile', targetUserId],
    queryFn: () => userApi.getProfile(targetUserId),
    enabled: !!targetUserId && user?.role === 'FREELANCER',
  });

  // Buyer profile (if user is CLIENT)
  const { data: buyerProfile, isLoading: buyerProfileLoading } = useQuery({
    queryKey: ['buyer-profile', targetUserId],
    queryFn: () => (isOwnProfile ? buyerApi.myProfile() : buyerApi.getProfile(targetUserId)),
    enabled: !!targetUserId && user?.role === 'CLIENT',
  });

  const { data: portfolio } = useQuery({
    queryKey: ['portfolio', targetUserId],
    queryFn: () => userApi.getPortfolio(targetUserId),
    enabled: !!targetUserId && user?.role === 'FREELANCER',
  });

  const { data: gigs } = useQuery({
    queryKey: ['seller-gigs', targetUserId],
    queryFn: () => gigApi.getBySeller(targetUserId),
    enabled: !!targetUserId && user?.role === 'FREELANCER',
  });

  const updateFreelancerMutation = useMutation({
    mutationFn: (data: Parameters<typeof userApi.updateProfile>[0]) => userApi.updateProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['freelancer-profile', targetUserId] });
      setFreelancerModalOpen(false);
    },
  });

  const updateBuyerMutation = useMutation({
    mutationFn: (data: BuyerProfileRequest) => buyerApi.updateProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['buyer-profile', targetUserId] });
      setBuyerModalOpen(false);
    },
  });

  const addPortfolioMutation = useMutation({
    mutationFn: async (data: { title: string; description?: string; projectUrl?: string }) => {
      let assetId: number | null = null;
      if (portfolioImageFile) {
        const asset = await fileApi.uploadUserFile('PORTFOLIO_IMAGE', portfolioImageFile);
        assetId = asset.id;
      }
      const item = await userApi.addPortfolioItem({
        title: data.title,
        description: data.description,
        projectUrl: data.projectUrl,
      });
      if (assetId) {
        await userApi.setPortfolioImage(item.id, assetId);
      }
      return item;
    },
    onError: (error) => {
      setPortfolioError(
        axios.isAxiosError(error)
          ? error.response?.data?.message ?? 'Work sample could not be saved. Please retry.'
          : 'Work sample could not be saved. Please retry.'
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portfolio', targetUserId] });
      setPortfolioModalOpen(false);
      setPortfolioForm({ title: '', description: '', projectUrl: '' });
      setPortfolioImageFile(null);
      setPortfolioImagePreview(null);
      setPortfolioError('');
    },
  });

  const deletePortfolioMutation = useMutation({
    mutationFn: (itemId: number) => userApi.deletePortfolioItem(itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portfolio', targetUserId] });
    },
  });

  const handleAvatarSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!avatarFile) return;
    setAvatarError('');
    try {
      setUploadingAvatar(true);
      await fileApi.uploadUserFile('AVATAR', avatarFile);
      queryClient.invalidateQueries({ queryKey: ['user-avatar', targetUserId] });
      queryClient.invalidateQueries({ queryKey: ['user', targetUserId] });
      setAvatarModalOpen(false);
      setAvatarFile(null);
      setAvatarPreview(null);
    } catch (error) {
      setAvatarError(
        axios.isAxiosError(error)
          ? error.response?.data?.message ?? 'Avatar upload failed. Please try again.'
          : 'Avatar upload failed. Please try again.'
      );
    } finally {
      setUploadingAvatar(false);
    }
  };

  const openFreelancerModal = () => {
    if (freelancerProfile) {
      setProfileForm({
        headline: freelancerProfile.headline || '',
        bio: freelancerProfile.bio || '',
        city: freelancerProfile.city || '',
        state: freelancerProfile.state || '',
        skills: freelancerProfile.skills?.join(', ') || '',
        languages: freelancerProfile.languages?.join(', ') || '',
      });
    }
    setFreelancerModalOpen(true);
  };

  const openBuyerModal = () => {
    if (buyerProfile) {
      setBuyerForm({
        companyName: buyerProfile.companyName || '',
        industry: buyerProfile.industry || '',
        website: buyerProfile.website || '',
        description: buyerProfile.description || '',
        city: buyerProfile.city || '',
        state: buyerProfile.state || '',
        country: buyerProfile.country || '',
        gstNumber: buyerProfile.gstNumber || '',
      });
    }
    setBuyerModalOpen(true);
  };

  if (userLoading || freelancerProfileLoading || buyerProfileLoading) {
    return (
      <div className="page-container py-8">
        <div className="surface-card p-6">
          <div className="flex items-center gap-4">
            <Skeleton className="h-16 w-16 rounded-full" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-3 w-64" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <div className="p-12 text-center text-xs text-neutral-500">User not found</div>;
  }

  const activeAvatarSrc =
    avatarAssets && avatarAssets.length > 0 ? avatarAssets[0].url : user.avatarUrl || createFallbackImage(user.fullName);
  const hasBuyerDetails = Boolean(
    buyerProfile?.companyName || buyerProfile?.industry || buyerProfile?.website ||
    buyerProfile?.description || buyerProfile?.city || buyerProfile?.state ||
    buyerProfile?.country || buyerProfile?.gstNumber
  );

  return (
    <div className="page-container marketplace-shell profile-page">
      {/* Profile Header Card */}
      <div className="surface-card p-6 mb-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="relative group shrink-0">
              <Avatar name={user.fullName} src={activeAvatarSrc} size="lg" />
              {isOwnProfile && (
                <button
                  type="button"
                  onClick={() => setAvatarModalOpen(true)}
                  className="absolute inset-0 rounded-full bg-neutral-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white cursor-pointer"
                  title="Upload avatar"
                >
                  <Camera size={16} />
                </button>
              )}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-neutral-900 tracking-tight">
                  {user.fullName}
                </h1>
                <span
                  className={
                    user.role === 'FREELANCER'
                      ? 'pill-badge bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'pill-badge bg-blue-50 text-blue-800 border-blue-200'
                  }
                >
                  {user.role === 'FREELANCER' ? 'Freelancer' : 'Buyer'}
                </span>
              </div>

              {/* Freelancer Headline */}
              {user.role === 'FREELANCER' && freelancerProfile?.headline && (
                <p className="text-xs font-medium text-neutral-700 mt-1">
                  {freelancerProfile.headline}
                </p>
              )}

              {/* Buyer Company / Industry */}
              {user.role === 'CLIENT' && buyerProfile?.companyName && (
                <p className="text-xs font-medium text-neutral-700 mt-1 flex items-center gap-1.5">
                  <Building size={12} className="text-neutral-500" />
                  <span>{buyerProfile.companyName}</span>
                  {buyerProfile.industry && (
                    <span className="text-neutral-400">· {buyerProfile.industry}</span>
                  )}
                </p>
              )}

              {/* Location & Stats */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-500 mt-2">
                {user.role === 'FREELANCER' && (freelancerProfile?.city || freelancerProfile?.state) && (
                  <span className="flex items-center gap-1">
                    <MapPin size={12} className="text-neutral-400" />
                    {[freelancerProfile.city, freelancerProfile.state].filter(Boolean).join(', ')}
                  </span>
                )}

                {user.role === 'CLIENT' && (buyerProfile?.city || buyerProfile?.state) && (
                  <span className="flex items-center gap-1">
                    <MapPin size={12} className="text-neutral-400" />
                    {[buyerProfile.city, buyerProfile.state, buyerProfile.country]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                )}

                {user.role === 'FREELANCER' && freelancerProfile && (
                  <>
                    <span className="flex items-center gap-1">
                      <StarRating value={freelancerProfile.avgRating} showValue />
                    </span>
                    <span>·</span>
                    <span className="font-medium text-neutral-700">
                      {freelancerProfile.completedOrders} orders completed
                    </span>
                  </>
                )}
              </div>
              {(user.email || user.phone) && (
                <div className="profile-contact">
                  {user.email && <a href={`mailto:${user.email}`}><Mail size={13} />{user.email}</a>}
                  {user.phone && <a href={`tel:${user.phone}`}><Phone size={13} />{user.phone}</a>}
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            {isOwnProfile && (
              <>
                <Button variant="outline" size="sm" onClick={() => setAvatarModalOpen(true)}>
                  <Camera size={12} />
                  Change Photo
                </Button>
                {user.role === 'FREELANCER' ? (
                  <Button variant="primary" size="sm" onClick={openFreelancerModal}>
                    <Edit3 size={12} />
                    Edit Profile
                  </Button>
                ) : (
                  <Button variant="primary" size="sm" onClick={openBuyerModal}>
                    <Edit3 size={12} />
                    Edit Buyer Details
                  </Button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Freelancer Bio */}
        {user.role === 'FREELANCER' && freelancerProfile?.bio && (
          <div className="mt-5 pt-5 border-t border-neutral-100">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-1.5">
              About
            </h2>
            <p className="text-xs text-neutral-700 leading-relaxed whitespace-pre-wrap">
              {freelancerProfile.bio}
            </p>
          </div>
        )}

        {/* Buyer Overview & Business Details */}
        {user.role === 'CLIENT' && buyerProfile && (
          <div className="mt-5 pt-5 border-t border-neutral-100">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-3">
              Buyer Information
            </h2>
            {!hasBuyerDetails && (
              <div className="profile-empty-state">
                <p>No company details have been added to this buyer profile.</p>
                {isOwnProfile && (
                  <Button variant="outline" size="sm" onClick={openBuyerModal}>
                    <Edit3 size={12} />
                    Add buyer details
                  </Button>
                )}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              {buyerProfile.companyName && (
                <div>
                  <span className="text-neutral-400 block mb-0.5">Company</span>
                  <span className="font-medium text-neutral-900">{buyerProfile.companyName}</span>
                </div>
              )}
              {buyerProfile.industry && (
                <div>
                  <span className="text-neutral-400 block mb-0.5">Industry</span>
                  <span className="font-medium text-neutral-900">{buyerProfile.industry}</span>
                </div>
              )}
              {buyerProfile.website && (
                <div>
                  <span className="text-neutral-400 block mb-0.5">Website</span>
                  <a
                    href={buyerProfile.website}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-neutral-900 hover:underline flex items-center gap-1"
                  >
                    {buyerProfile.website} <ExternalLink size={10} />
                  </a>
                </div>
              )}
              {buyerProfile.gstNumber && (
                <div>
                  <span className="text-neutral-400 block mb-0.5">GST / Tax ID</span>
                  <span className="font-mono text-neutral-900">{buyerProfile.gstNumber}</span>
                </div>
              )}
            </div>

            {buyerProfile.description && (
              <div className="mt-3 pt-3 border-t border-neutral-100">
                <span className="text-neutral-400 block text-xs mb-1">Company Overview</span>
                <p className="text-xs text-neutral-700 leading-relaxed whitespace-pre-wrap">
                  {buyerProfile.description}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Freelancer Skills & Languages (only if present) */}
        {user.role === 'FREELANCER' && (
          <div className="mt-5 pt-5 border-t border-neutral-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {freelancerProfile?.skills && freelancerProfile.skills.length > 0 && (
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-2">
                  Skills
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {freelancerProfile.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-xs text-neutral-700 font-medium"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {freelancerProfile?.languages && freelancerProfile.languages.length > 0 && (
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-2">
                  Languages
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {freelancerProfile.languages.map((lang) => (
                    <span
                      key={lang}
                      className="rounded border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-xs text-neutral-700"
                    >
                      {lang}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Freelancer Portfolio */}
      {user.role === 'FREELANCER' && (
        <div className="surface-card p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-neutral-900 tracking-tight">
                Work Samples
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">Projects and verified deliverables</p>
            </div>
            {isOwnProfile && (portfolio?.length ?? 0) < 6 && (
              <Button variant="outline" size="sm" onClick={() => setPortfolioModalOpen(true)}>
                <Plus size={12} />
                Add Item
              </Button>
            )}
          </div>

          {!portfolio || portfolio.length === 0 ? (
            <div className="rounded border border-dashed border-neutral-200 p-8 text-center text-xs text-neutral-400 bg-neutral-50/40">
              No portfolio items added yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {portfolio.map((item) => (
                <div
                  key={item.id}
                  className="rounded-md border border-neutral-200 bg-white overflow-hidden flex flex-col shadow-2xs"
                >
                  {item.imageUrl && (
                    <div className="aspect-video w-full bg-neutral-100 overflow-hidden border-b border-neutral-100">
                      <AssetImage
                        src={item.imageUrl}
                        alt={item.title}
                        fallbackLabel={item.title || user.fullName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <div className="p-3.5 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-xs font-semibold text-neutral-900 truncate">
                        {item.title}
                      </h3>
                      {item.description && (
                        <p className="text-xs text-neutral-600 mt-1 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between mt-3 pt-2 border-t border-neutral-100">
                      {item.projectUrl ? (
                        <a
                          href={item.projectUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] font-medium text-neutral-700 hover:text-neutral-900 flex items-center gap-1"
                        >
                          View Link <ExternalLink size={10} />
                        </a>
                      ) : (
                        <span />
                      )}
                      {isOwnProfile && (
                        <button
                          type="button"
                          onClick={() => deletePortfolioMutation.mutate(item.id)}
                          className="text-neutral-400 hover:text-red-600 transition-colors p-1"
                          title="Delete"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Freelancer Listed Gigs */}
      {user.role === 'FREELANCER' && gigs && gigs.length > 0 && (
        <div className="surface-card p-6">
          <h2 className="text-sm font-semibold text-neutral-900 tracking-tight mb-4">
            Services offered by {user.fullName}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {gigs
              .filter((g) => isOwnProfile || g.status === 'ACTIVE')
              .map((gig) => {
                const startPrice = Math.min(...gig.packages.map((p) => p.priceInr));
                return (
                  <Link
                    key={gig.id}
                    to={`/gigs/${gig.id}`}
                    className="gig-card group"
                  >
                    <div className="aspect-video bg-neutral-100 overflow-hidden relative">
                      {gig.thumbnailUrl ? (
                        <AssetImage
                          src={gig.thumbnailUrl}
                          alt={gig.title}
                          fallbackLabel={gig.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs text-neutral-400">
                          No cover
                        </div>
                      )}
                    </div>
                    <div className="p-3.5 flex-1 flex flex-col justify-between">
                      <div>
                        <span className="text-[10px] text-neutral-500 font-semibold uppercase tracking-wider">
                          {gig.categoryName}
                        </span>
                        <h3 className="text-xs font-medium text-neutral-900 mt-1 line-clamp-2 leading-snug">
                          {gig.title}
                        </h3>
                      </div>
                      <div className="mt-3 pt-2 border-t border-neutral-100 flex items-center justify-between text-xs">
                        <StarRating value={gig.avgRating} showValue count={gig.reviewCount} />
                        <span className="font-semibold text-neutral-900 font-mono">
                          From {formatCurrency(startPrice)}
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
          </div>
        </div>
      )}

      {/* Upload Avatar Modal */}
      <Modal open={avatarModalOpen} onClose={() => setAvatarModalOpen(false)} title="Upload Avatar Photo" size="sm">
        <form onSubmit={handleAvatarSubmit} className="flex flex-col gap-4">
          <FileUpload
            accept="image/*"
            value={avatarPreview}
            onFileSelect={(file) => {
              setAvatarFile(file);
              setAvatarPreview(URL.createObjectURL(file));
            }}
            onClear={() => {
              setAvatarFile(null);
              setAvatarPreview(null);
            }}
            hint="Square JPG or PNG, max 5 MB"
          />
          {avatarError && (
            <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {avatarError}
            </p>
          )}
          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setAvatarModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={uploadingAvatar} disabled={!avatarFile}>
              Save Avatar
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Buyer Profile Modal */}
      <Modal open={buyerModalOpen} onClose={() => setBuyerModalOpen(false)} title="Edit Buyer Details" size="md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateBuyerMutation.mutate(buyerForm);
          }}
          className="flex flex-col gap-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Company Name"
              value={buyerForm.companyName || ''}
              onChange={(e) => setBuyerForm((f) => ({ ...f, companyName: e.target.value }))}
              placeholder="e.g. Acme Technologies Pvt Ltd"
            />
            <Input
              label="Industry"
              value={buyerForm.industry || ''}
              onChange={(e) => setBuyerForm((f) => ({ ...f, industry: e.target.value }))}
              placeholder="e.g. FinTech / SaaS"
            />
          </div>

          <Input
            label="Company Website"
            type="url"
            value={buyerForm.website || ''}
            onChange={(e) => setBuyerForm((f) => ({ ...f, website: e.target.value }))}
            placeholder="https://company.com"
          />

          <Textarea
            label="About Company"
            value={buyerForm.description || ''}
            onChange={(e) => setBuyerForm((f) => ({ ...f, description: e.target.value }))}
            rows={3}
            placeholder="Brief overview of your company or purchasing requirements…"
          />

          <div className="grid grid-cols-3 gap-3">
            <Input
              label="City"
              value={buyerForm.city || ''}
              onChange={(e) => setBuyerForm((f) => ({ ...f, city: e.target.value }))}
              placeholder="Mumbai"
            />
            <Input
              label="State"
              value={buyerForm.state || ''}
              onChange={(e) => setBuyerForm((f) => ({ ...f, state: e.target.value }))}
              placeholder="Maharashtra"
            />
            <Input
              label="Country"
              value={buyerForm.country || ''}
              onChange={(e) => setBuyerForm((f) => ({ ...f, country: e.target.value }))}
              placeholder="India"
            />
          </div>

          <Input
            label="GST / Tax Identification (optional)"
            value={buyerForm.gstNumber || ''}
            onChange={(e) => setBuyerForm((f) => ({ ...f, gstNumber: e.target.value }))}
            placeholder="27AAAAA0000A1Z5"
          />

          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setBuyerModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={updateBuyerMutation.isPending}>
              Save Buyer Details
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Freelancer Profile Modal */}
      <Modal open={freelancerModalOpen} onClose={() => setFreelancerModalOpen(false)} title="Edit Professional Profile" size="md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateFreelancerMutation.mutate({
              headline: profileForm.headline.trim() || undefined,
              bio: profileForm.bio.trim() || undefined,
              city: profileForm.city.trim() || undefined,
              state: profileForm.state.trim() || undefined,
              skills: profileForm.skills
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
              languages: profileForm.languages
                .split(',')
                .map((l) => l.trim())
                .filter(Boolean),
            });
          }}
          className="flex flex-col gap-4"
        >
          {portfolioError && (
            <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {portfolioError}
            </p>
          )}
          <Input
            label="Professional Headline"
            value={profileForm.headline}
            onChange={(e) => setProfileForm((f) => ({ ...f, headline: e.target.value }))}
            placeholder="e.g. Full-Stack Engineer specializing in Spring Boot & React"
          />
          <Textarea
            label="Bio / Overview"
            value={profileForm.bio}
            onChange={(e) => setProfileForm((f) => ({ ...f, bio: e.target.value }))}
            rows={4}
            placeholder="Outline your background, domain specializations, and typical turnaround speed…"
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="City"
              value={profileForm.city}
              onChange={(e) => setProfileForm((f) => ({ ...f, city: e.target.value }))}
              placeholder="Bengaluru"
            />
            <Input
              label="State"
              value={profileForm.state}
              onChange={(e) => setProfileForm((f) => ({ ...f, state: e.target.value }))}
              placeholder="Karnataka"
            />
          </div>
          <Input
            label="Skills (comma separated)"
            value={profileForm.skills}
            onChange={(e) => setProfileForm((f) => ({ ...f, skills: e.target.value }))}
            placeholder="React, TypeScript, Spring Boot, PostgreSQL"
          />
          <Input
            label="Languages (comma separated)"
            value={profileForm.languages}
            onChange={(e) => setProfileForm((f) => ({ ...f, languages: e.target.value }))}
            placeholder="English, Hindi, Kannada"
          />
          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setFreelancerModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={updateFreelancerMutation.isPending}>
              Save Profile
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Portfolio Modal */}
      <Modal open={portfolioModalOpen} onClose={() => setPortfolioModalOpen(false)} title="Add Work Sample" size="md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!portfolioForm.title.trim()) return;
            addPortfolioMutation.mutate({
              title: portfolioForm.title.trim(),
              description: portfolioForm.description.trim() || undefined,
              projectUrl: portfolioForm.projectUrl.trim() || undefined,
            });
          }}
          className="flex flex-col gap-4"
        >
          <Input
            label="Project Title"
            value={portfolioForm.title}
            onChange={(e) => setPortfolioForm((f) => ({ ...f, title: e.target.value }))}
            required
            placeholder="e.g. FinTech Mobile Dashboard Redesign"
          />

          <FileUpload
            label="Project Screenshot / Preview Image"
            accept="image/*"
            value={portfolioImagePreview}
            onFileSelect={(file) => {
              setPortfolioImageFile(file);
              setPortfolioImagePreview(URL.createObjectURL(file));
            }}
            onClear={() => {
              setPortfolioImageFile(null);
              setPortfolioImagePreview(null);
            }}
            hint="Upload a preview screenshot of this work sample"
          />

          <Textarea
            label="Description"
            value={portfolioForm.description}
            onChange={(e) => setPortfolioForm((f) => ({ ...f, description: e.target.value }))}
            rows={3}
            placeholder="Describe the problem solved, tech stack, and deliverable highlights…"
          />

          <Input
            label="Project or Repository URL (optional)"
            type="url"
            value={portfolioForm.projectUrl}
            onChange={(e) => setPortfolioForm((f) => ({ ...f, projectUrl: e.target.value }))}
            placeholder="https://..."
          />

          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setPortfolioModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={addPortfolioMutation.isPending}>
              Add to Portfolio
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
