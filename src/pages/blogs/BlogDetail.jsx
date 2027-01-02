import { lazy, Suspense, memo, useMemo, useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';

import LazySection from '../../components/common/LazySection';
import Container from '../../components/common/Container';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Image from '../../components/common/Image';
import Icon from '../../components/common/Icon';
import Fields from '../../components/forms/Fields';
import Badge from '../../components/common/Badge';
import Skeleton from '../../components/common/Skeleton';
import Banner from '../../components/layout/generic/Banner';
import SEO from '../../seo/seoConfig';
import { useBlogs, useVendorConfig } from '../../feature';
import { carpetPatchBanner, formatDate, matchesVendorRef, resolveImagePath, slugify } from '../../utils';

const FilterSection = lazy(() => import('./sections/FilterSection'));
const PatchSection = lazy(() => import('../home/sections/PatchSection'));

const VENDOR_MOBILE = String(import.meta.env.VITE_VENDOR || '').trim();
const SHARE_PLATFORMS = ['Facebook', 'WhatsApp', 'Instagram'];
const PATCH_STYLE = {
  backgroundImage: `linear-gradient(90deg, rgba(10, 15, 25, 0.94) 0%, rgba(10, 15, 25, 0.82) 50%, rgba(10, 15, 25, 0.45) 100%), url(${carpetPatchBanner})`,
  backgroundPosition: 'center',
  backgroundSize: 'cover',
  backgroundRepeat: 'no-repeat',
  backgroundAttachment: 'fixed',
};

const BlogDetail = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { flags } = useVendorConfig();
  const isSkeleton = flags.SKELETON;
  const { blogs, loading, lastFetchedAt: blogsLastFetchedAt, getBlogs, getBlogById } = useBlogs();

  const [fetchedBlog, setFetchedBlog] = useState(null);
  const [isMobileCategoryOpen, setIsMobileCategoryOpen] = useState(false);

  const blogParam = id || searchParams.get('id') || searchParams.get('slug');

  const syncBlogDetail = useCallback((force = false) => {
    if (force || !blogs?.length || !blogsLastFetchedAt) {
      getBlogs({ limit: 100, isDeleted: false, isActive: true, website: true, ...(VENDOR_MOBILE && { vendorMobile: VENDOR_MOBILE }) }).catch(() => {});
    }
    if (blogParam) {
      getBlogById?.(blogParam)
        .then((res) => {
          const item = res?.blog || res?.data || res;
          if (item && (item._id || item.id)) setFetchedBlog(item);
        })
        .catch(() => {});
    }
  }, [blogParam, blogs?.length, blogsLastFetchedAt, getBlogs, getBlogById]);

  useEffect(() => {
    syncBlogDetail(false);
  }, [syncBlogDetail]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onRealtime = (e) => {
      const entityType = e?.detail?.entityType;
      if (!entityType || ['Blog', 'BlogCategory', 'User'].includes(entityType)) syncBlogDetail(true);
    };
    window.addEventListener('realtime-entity-updated', onRealtime);
    return () => window.removeEventListener('realtime-entity-updated', onRealtime);
  }, [syncBlogDetail]);

  const activeBlogs = useMemo(
    () => (blogs || []).filter((b) => b && !b.isDeleted && b.isActive !== false && matchesVendorRef(b, null, VENDOR_MOBILE)),
    [blogs]
  );

  const currentBlog = useMemo(() => {
    const liveMatched = blogParam
      ? activeBlogs.find(
          (b) =>
            String(b.id) === String(blogParam) ||
            String(b._id) === String(blogParam) ||
            b.slug === blogParam ||
            slugify(b.blogName || b.title || b.name || '') === blogParam
        )
      : null;
    if (liveMatched && fetchedBlog) {
      return new Date(fetchedBlog.updatedAt || 0) > new Date(liveMatched.updatedAt || 0)
        ? { ...liveMatched, ...fetchedBlog }
        : { ...fetchedBlog, ...liveMatched };
    }
    return liveMatched || fetchedBlog || location.state?.blog || activeBlogs[0] || null;
  }, [location.state, blogParam, activeBlogs, fetchedBlog]);

  const blogTitle = currentBlog?.blogName || currentBlog?.title || currentBlog?.name || 'Engineering Insights';
  const tags = Array.isArray(currentBlog?.badges) && currentBlog.badges.length
    ? currentBlog.badges
    : Array.isArray(currentBlog?.tags)
      ? currentBlog.tags
      : [];
  const comments = Array.isArray(currentBlog?.reviews) ? currentBlog.reviews : [];
  const slug = slugify(blogTitle) || currentBlog?.slug || '';
  const path = slug ? `/blog-detail/${slug}` : '/blog-detail';
  const siteName = import.meta.env.VITE_SITE_NAME || 'Jubilant Metal And Alloys';
  const description = currentBlog?.shortDesc || currentBlog?.excerpt || currentBlog?.content?.slice(0, 160) || `Technical insights from ${siteName}.`;

  const breadcrumbs = useMemo(() => [
    { label: 'Home', path: '/' },
    { label: 'Blog', path: '/blog' },
    { label: blogTitle, path },
  ], [blogTitle, path]);

  const handleBlogClick = useCallback((post) => {
    setIsMobileCategoryOpen(false);
    const nextSlug = slugify(post.blogName || post.title || '') || post.slug || String(post._id || post.id);
    navigate(`/blog-detail/${nextSlug}`, { state: { blog: post } });
  }, [navigate]);

  const handleShare = useCallback((platform) => {
    const shareUrl = `${window.location.origin}${path}`;
    if (platform === 'Facebook') {
      window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`, '_blank', 'noopener,noreferrer');
    } else if (platform === 'WhatsApp') {
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(`${blogTitle} - ${shareUrl}`)}`, '_blank', 'noopener,noreferrer');
    } else if (platform === 'Instagram') {
      if (navigator.share) navigator.share({ title: blogTitle, url: shareUrl }).catch(() => {});
      else {
        navigator.clipboard?.writeText(shareUrl).catch(() => {});
        window.open('https://www.instagram.com', '_blank', 'noopener,noreferrer');
      }
    }
  }, [blogTitle, path]);

  const sidebarNode = (
    <Suspense fallback={<div className="w-full h-300" />}>
      <FilterSection sidebarOnly excludeBlogId={currentBlog?.id || currentBlog?._id} onBlogClick={handleBlogClick} />
    </Suspense>
  );

  return (
    <>
      <SEO
        page="blogDetail"
        title={`${blogTitle} | ${siteName}`}
        description={description}
        image={currentBlog?.image}
        path={path}
        type="article"
        article={{
          title: blogTitle,
          description,
          image: currentBlog?.image,
          datePublished: currentBlog?.createdAt || currentBlog?.date,
          author: currentBlog?.createdBy?.fullname || currentBlog?.author || 'Admin',
        }}
        breadcrumbs={breadcrumbs}
      />
      <Banner title="Blog Detail" desc={currentBlog?.category || 'Blog Details'} bgImage={currentBlog?.image} breadcrumbs={breadcrumbs} />

      <Container>
        <div className="py-60">
          {isSkeleton || (loading && !currentBlog) ? (
            <Skeleton variant="blog-detail" />
          ) : currentBlog ? (
            <>
              <div className="hidden sm-flex items-center justify-between mb-20">
                <Button
                  onClick={() => setIsMobileCategoryOpen(true)}
                  icon="Filter"
                  text="Categories & Articles"
                  iconWidth="11"
                  iconHeight="11"
                  version="v2"
                  variant="outline"
                  color="dark"
                  bg="tertiary"
                  className="rounded-30 font-500"
                />
              </div>

              <div className="flex sm-grid-cols-1 items-start gap-12 w-full">
                <div className="w-70 sm-w-full pr-10 sm-pr-1">
                  <Image
                    src={resolveImagePath(currentBlog.image)}
                    alt={blogTitle}
                    className="flex rounded-10 h-450 sm-h-300 w-full object-cover"
                  />

                  <div className="flex items-center flex-wrap gap-12 mt-20">
                    <div className="flex items-center gap-6">
                      <Icon name="Customers" width="15" height="15" stroke="var(--gray)" />
                      <p className="small-text text-gray font-400">
                        By {currentBlog.createdBy?.fullname || currentBlog.author || currentBlog.creatorName || 'Admin'}
                      </p>
                    </div>
                    <div className="flex items-center gap-6 ml-10">
                      <Icon name="Box" width="15" height="15" stroke="var(--gray)" />
                      <p className="small-text text-gray font-400">
                        {formatDate(currentBlog.createdAt || currentBlog.date, 'short') || currentBlog.date || 'Recent'}
                      </p>
                    </div>
                    {currentBlog.readTime && (
                      <div className="flex items-center gap-6">
                        <Icon name="Clock" width="15" height="15" stroke="var(--gray)" />
                        <p className="small-text text-gray font-400">{currentBlog.readTime}</p>
                      </div>
                    )}
                  </div>

                  <h3 className="text-dark font-600 head-text uppercase mt-16">{blogTitle}</h3>
                  <p className="text-gray font-400 para-text mt-14" style={{ whiteSpace: 'pre-line' }}>
                    {currentBlog.content || currentBlog.description}
                  </p>

                  {currentBlog.quote && (
                    <div className="rounded-5 p-20 relative mt-16 bg-light-warning">
                      <p className="para-text font-500 text-dark">&ldquo;{currentBlog.quote}&rdquo;</p>
                    </div>
                  )}

                  {(currentBlog.shortDesc || currentBlog.excerpt) && (
                    <p className="text-gray font-400 para-text mt-16">{currentBlog.shortDesc || currentBlog.excerpt}</p>
                  )}

                  <div className="flex sm-grid-cols-1 sm-gap-12 justify-between items-center py-20">
                    <div className="flex gap-8 items-center flex-wrap">
                      {tags.map((tag, idx) => (
                        <Badge
                          key={idx}
                          text={typeof tag === 'object' ? (tag.text || tag.name) : tag}
                          color="gray"
                          size="md"
                          shape="pill"
                          className="font-500"
                        />
                      ))}
                    </div>
                    <div className="flex gap-10 items-center">
                      {SHARE_PLATFORMS.map((iconName) => (
                        <div
                          key={iconName}
                          onClick={() => handleShare(iconName)}
                          className="cursor-pointer hover:opacity-80 flex items-center justify-center p-4 transition-all"
                          title={`Share on ${iconName}`}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => e.key === 'Enter' && handleShare(iconName)}
                        >
                          <Icon name={iconName} width="16" height="16" />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-20">
                    <h3 className="text-dark uppercase mid-text font-600">
                      Reviews & Comments <span className="font-400 headmini-text">({String(comments.length).padStart(2, '0')})</span>
                    </h3>
                    {comments.length > 0 ? (
                      <div className="grid-cols-1 gap-12">
                        {comments.map((c, idx) => (
                          <div key={c.id || c._id || idx} className="flex gap-12 items-start py-30 bordb w-85 sm-w-full">
                            <div className="w-15 sm-w-30">
                              <Image src={resolveImagePath(c.avatar || c.image)} alt={c.name} width="100" height="100" className="object-cover flex rounded-full mx-auto" />
                            </div>
                            <div className="w-85 sm-w-70">
                              <h5 className="text-dark mid-text font-600 uppercase">{c.name}</h5>
                              <Fields type="rating" value={c.rating || 5} disabled size={15} gap={2} className="mt-6" />
                              <p className="small-text text-gray font-400 mt-12">{c.text}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-14 bg-forth border-ec rounded-10 p-30 text-center">
                        <div
                          className="mx-auto rounded-full flex items-center justify-center"
                          style={{ width: '56px', height: '56px', background: '#fdecee' }}
                        >
                          <Icon name="Smile" width="24" height="24" stroke="var(--primary)" />
                        </div>
                        <h4 className="mid-text font-600 text-dark mt-12">No reviews or comments yet</h4>
                        <p className="small-text text-gray mt-4">
                          Have feedback or questions about this article? Share your thoughts with our team.
                        </p>
                        <Button
                          text="Share Feedback"
                          version="v2"
                          bg="primary"
                          color="white"
                          className="rounded-30 mt-14 mx-auto"
                          onClick={() => navigate('/connect')}
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="w-30 sm-hidden pl-10 overflow-auto h-550 sticky" style={{ top: '19%' }}>
                  {sidebarNode}
                </div>
              </div>

              <Modal
                type="sidebar"
                placement="left"
                size="sm"
                title="Categories & Articles"
                isOpen={isMobileCategoryOpen}
                onClose={() => setIsMobileCategoryOpen(false)}
                footer={null}
              >
                <div className="py-10">{sidebarNode}</div>
              </Modal>
            </>
          ) : (
            <div className="bg-forth rounded-10 p-40 text-center">
              <h3 className="mid-text font-600 text-dark">Article not found</h3>
              <Button text="Back to Blog" version="v2" bg="primary" color="white" className="rounded-30 mt-16 mx-auto" onClick={() => navigate('/blog')} />
            </div>
          )}
        </div>
      </Container>

      <LazySection placeholderHeight="300px" placeholder={<div className="w-full" style={{ minHeight: '300px' }} />}>
        <Suspense fallback={<div className="w-full" style={{ minHeight: '300px' }} />}>
          <Container className="relative z-10" style={PATCH_STYLE}>
            <PatchSection />
          </Container>
        </Suspense>
      </LazySection>
    </>
  );
};

export default memo(BlogDetail);
