import React from 'react';
import { useNavigate } from 'react-router-dom';

import Button from '../../../components/common/Button';
import Modal from '../../../components/common/Modal';
import Image from '../../../components/common/Image';
import Skeleton from '../../../components/common/Skeleton';
import Fields from '../../../components/forms/Fields';
import CardLayout from '../../../components/layout/sections/CardLayout';
import { getUsersApi } from '../../../api';
import { useBlogs, useBlogCategories, useUsers, normalizeUser, useVendorConfig } from '../../../feature';
import { findVendorByMobile, formatDate, matchesVendorRef, resolveImagePath, slugify, unwrapUserList } from '../../../utils';

const VENDOR_MOBILE = String(import.meta.env.VITE_VENDOR || '').trim();

const SidebarContent = React.memo(({
  categories,
  recentPosts,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onSelectCategory,
  onBlogClick,
}) => (
  <aside className="w-full pb-50 sm-pb-5">
    <div className="mb-25 bg-forth rounded-10 p-15">
      <Fields
        type="input"
        placeholder="Search articles & guides..."
        value={searchQuery}
        onChange={onSearchChange}
        icon="Search"
        iconPosition="right"
      />
    </div>

    <div className="mb-25">
      <h4 className="text-dark mid-text font-600">Categories</h4>
      <div className="grid-cols-1 gap-10 mt-15">
        {categories.map((cat) => {
          const isSelected = selectedCategory?.toLowerCase() === cat.name.toLowerCase();
          return (
            <div
              key={cat.name}
              onClick={() => onSelectCategory(isSelected ? null : cat.name)}
              className={`rounded-5 p-15 flex justify-between items-center cursor-pointer transition-colors ${
                isSelected ? 'bg-primary text-white' : 'bg-forth text-dark hover:bg-white'
              }`}
            >
              <h5 className={`headmini-text font-500 ${isSelected ? 'text-white' : 'text-dark'}`}>{cat.name}</h5>
              <p className={`mini-text font-500 ${isSelected ? 'text-white' : 'text-light'}`}>({cat.count})</p>
            </div>
          );
        })}
      </div>
    </div>

    {recentPosts.length > 0 && (
      <div className="mb-25">
        <h4 className="text-dark mid-text font-600">Recent Articles</h4>
        <div className="mt-15 grid-cols-1 gap-12">
          {recentPosts.map((post) => {
            const title = post.blogName || post.title || '';
            return (
              <div
                key={post.id || post._id || title}
                onClick={() => onBlogClick(post)}
                className="flex items-center gap-12 mb-10 cursor-pointer group"
              >
                <div className="w-35 h-100px rounded-5 overflow-hidden flex-shrink-0 bg-forth">
                  <Image
                    src={resolveImagePath(post.image)}
                    alt={title}
                    className="w-full h-full object-cover flex transition-transform group-hover:scale-105"
                  />
                </div>
                <div className="w-65">
                  <p className="text-primary mini-text font-600 mb-3">
                    {formatDate(post.createdAt || post.date, 'short') || post.date || 'Recent'}
                  </p>
                  <h5 className="text-dark mid-text font-600 line-clamp1">{title}</h5>
                  <p className="text-gray mt-4 small-text font-400 line-clamp2">
                    {post.shortDesc || post.excerpt || post.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    )}
  </aside>
));
SidebarContent.displayName = 'BlogSidebarContent';

const FilterSection = React.memo(({ sidebarOnly = false, excludeBlogId, onBlogClick: externalBlogClick }) => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = React.useState('');
  const [selectedCategory, setSelectedCategory] = React.useState(null);
  const [isMobileCategoryOpen, setIsMobileCategoryOpen] = React.useState(false);
  const [apiVendorUser, setApiVendorUser] = React.useState(null);

  const { users } = useUsers();
  const { flags } = useVendorConfig();
  const isSkeleton = flags.SKELETON;
  const { blogs, loading, lastFetchedAt: blogsLastFetchedAt, getBlogs } = useBlogs();
  const { blogCategories, lastFetchedAt: blogCatsLastFetchedAt, getBlogCategories } = useBlogCategories();

  const fetchBlogData = React.useCallback((force = false) => {
    const baseParams = { limit: 100, isDeleted: false, isActive: true, website: true };
    if (force || !blogs?.length || !blogsLastFetchedAt) getBlogs({ ...baseParams, ...(VENDOR_MOBILE && { vendorMobile: VENDOR_MOBILE }) }).catch(() => {});
    if (force || !blogCategories?.length || !blogCatsLastFetchedAt) getBlogCategories({ ...baseParams, ...(VENDOR_MOBILE && { vendorMobile: VENDOR_MOBILE }) }).catch(() => {});
    if (VENDOR_MOBILE && (force || !users?.length)) {
      getUsersApi({ ...baseParams, mobile: VENDOR_MOBILE })
        .then((res) => {
          const found = findVendorByMobile(unwrapUserList(res).map(normalizeUser), VENDOR_MOBILE);
          if (found) setApiVendorUser(found);
        })
        .catch(() => {});
    }
  }, [getBlogs, getBlogCategories, blogs?.length, blogsLastFetchedAt, blogCategories?.length, blogCatsLastFetchedAt, users?.length]);

  React.useEffect(() => {
    fetchBlogData(false);
  }, [fetchBlogData]);

  React.useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onRealtime = (e) => {
      const entityType = e?.detail?.entityType;
      if (!entityType || ['Blog', 'BlogCategory', 'User'].includes(entityType)) fetchBlogData(true);
    };
    window.addEventListener('realtime-entity-updated', onRealtime);
    return () => window.removeEventListener('realtime-entity-updated', onRealtime);
  }, [fetchBlogData]);

  const vendorUser = React.useMemo(
    () => (VENDOR_MOBILE ? findVendorByMobile([...(apiVendorUser ? [apiVendorUser] : []), ...(users || [])], VENDOR_MOBILE) : null),
    [apiVendorUser, users]
  );

  const activeBlogs = React.useMemo(
    () => (blogs || []).filter((b) => b && !b.isDeleted && b.isActive !== false && matchesVendorRef(b, vendorUser, VENDOR_MOBILE)),
    [blogs, vendorUser]
  );

  const categories = React.useMemo(() => {
    const counts = {};
    (blogCategories || [])
      .filter((c) => c && !c.isDeleted && c.isActive !== false && matchesVendorRef(c, vendorUser, VENDOR_MOBILE))
      .forEach((c) => {
        const name = c.categoryName || c.name || c.title;
        if (name) counts[name] = counts[name] || 0;
      });
    activeBlogs.forEach((b) => {
      if (b.category) counts[b.category] = (counts[b.category] || 0) + 1;
    });
    return Object.entries(counts).map(([name, count]) => ({
      name,
      count: String(count).padStart(2, '0'),
    }));
  }, [blogCategories, activeBlogs, vendorUser]);

  const recentPosts = React.useMemo(
    () => activeBlogs.filter((b) => !excludeBlogId || String(b.id || b._id) !== String(excludeBlogId)).slice(0, 3),
    [activeBlogs, excludeBlogId]
  );

  const filteredPosts = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const cat = selectedCategory?.toLowerCase();
    return activeBlogs.filter((post) => {
      const title = String(post.blogName || post.title || '').toLowerCase();
      const desc = String(post.shortDesc || post.excerpt || post.description || '').toLowerCase();
      const matchesQ = !q || title.includes(q) || desc.includes(q) || String(post.category || '').toLowerCase().includes(q);
      const matchesCat = !cat || String(post.category || '').toLowerCase() === cat;
      return matchesQ && matchesCat;
    });
  }, [activeBlogs, searchQuery, selectedCategory]);

  const handleBlogClick = React.useCallback((post) => {
    setIsMobileCategoryOpen(false);
    if (externalBlogClick) return externalBlogClick(post);
    const slug = slugify(post.blogName || post.title || '') || post.slug || String(post._id || post.id);
    navigate(`/blog-detail/${slug}`, { state: { blog: post } });
  }, [externalBlogClick, navigate]);

  const handleSelectCategory = React.useCallback((cat) => {
    setSelectedCategory(cat);
    setIsMobileCategoryOpen(false);
    if (sidebarOnly) navigate('/blog');
  }, [sidebarOnly, navigate]);

  const handleSearch = React.useCallback((val) => {
    setSearchQuery(val);
    if (sidebarOnly) navigate('/blog');
  }, [sidebarOnly, navigate]);

  const sidebarEl = (
    <SidebarContent
      categories={categories}
      recentPosts={recentPosts}
      searchQuery={searchQuery}
      onSearchChange={handleSearch}
      selectedCategory={selectedCategory}
      onSelectCategory={handleSelectCategory}
      onBlogClick={handleBlogClick}
    />
  );

  if (sidebarOnly) return sidebarEl;

  return (
    <div className="w-full py-40">
      <div className="hidden sm-flex items-center justify-between mb-20">
        <Button
          onClick={() => setIsMobileCategoryOpen(true)}
          icon="Filter"
          text={`Categories & Search${selectedCategory ? ` (${selectedCategory})` : ''}`}
          iconWidth="11"
          iconHeight="11"
          version="v2"
          variant={selectedCategory || searchQuery ? 'primary' : 'outline'}
          color={selectedCategory || searchQuery ? 'white' : 'dark'}
          bg={selectedCategory || searchQuery ? 'dark' : 'tertiary'}
          className="rounded-30 font-500"
        />
        <p className="small-text text-gray font-500">{filteredPosts.length} Articles</p>
      </div>

      <div className="flex sm-grid-cols-1 items-start gap-12 w-full">
        <div className="w-70 sm-w-full pr-10 sm-pr-1">
          {selectedCategory && (
            <div className="flex items-center justify-between mb-20 p-12 bg-forth rounded-5">
              <p className="small-text font-500 text-dark">
                Category filter: <span className="text-primary font-600">{selectedCategory}</span>
              </p>
              <Button
                text="Clear"
                version="v0"
                bg="transparent"
                color="danger"
                className="small-text font-600 cursor-pointer"
                onClick={() => setSelectedCategory(null)}
              />
            </div>
          )}

          {isSkeleton || (loading && !activeBlogs.length) ? (
            <div className="grid-cols-1 gap-20">
              {[1, 2].map((n) => <Skeleton key={n} variant="card" />)}
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="text-center py-100 bg-forth rounded-10">
              <h4 className="title-text font-600 text-dark uppercase">No articles found</h4>
              <p className="para-text text-gray capitalize mt-6">Try adjusting your search query or category filter.</p>
            </div>
          ) : (
            filteredPosts.map((post) => (
              <CardLayout key={post.id || post._id || post.blogName} version="blog" post={post} onClick={handleBlogClick} />
            ))
          )}
        </div>

        <div className="w-30 sm-hidden pl-10 overflow-auto h-550 sticky" style={{ top: '19%' }}>
          {sidebarEl}
        </div>
      </div>

      <Modal
        type="sidebar"
        placement="left"
        size="sm"
        title="Categories & Search"
        isOpen={isMobileCategoryOpen}
        onClose={() => setIsMobileCategoryOpen(false)}
        footer={null}
      >
        <div className="py-10">{sidebarEl}</div>
      </Modal>
    </div>
  );
});

FilterSection.displayName = 'BlogFilterSection';

export default FilterSection;
