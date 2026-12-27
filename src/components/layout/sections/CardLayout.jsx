import React, { useRef, useState, useCallback, useEffect, memo } from 'react';
import { useNavigate, Link } from 'react-router-dom';

import Image from '../../common/Image';
import Button from '../../common/Button';
import Badge from '../../common/Badge';
import Icon from '../../common/Icon';
import Fields from '../../forms/Fields';
import Heading from '../generic/Heading';

import { getUsersApi } from '../../../api';
import { resolveImagePath, formatPrice, formatDate, slugify, findVendorByMobile, matchesVendorRef, unwrapUserList } from '../../../utils';
import { useCart, useProducts, useProductCategories, useUsers, normalizeUser } from '../../../feature';

const isPrice = String(import.meta.env.VITE_PRICE).toLowerCase() === 'true';
const VENDOR_MOBILE = String(import.meta.env.VITE_VENDOR || '').trim();

export const useVendorCatalog = ({ withProducts = false, withCategories = false } = {}) => {
  const [apiVendorUser, setApiVendorUser] = useState(null);
  const { users } = useUsers();
  const { products, loading: productsLoading, getProducts } = useProducts();
  const { productCategories, loading: categoriesLoading, getProductCategories } = useProductCategories();

  const fetchCatalog = useCallback((force = false) => {
    const baseParams = { limit: 100, isDeleted: false, isActive: true, website: true };
    const vendorParams = { ...baseParams, ...(VENDOR_MOBILE && { vendorMobile: VENDOR_MOBILE }) };
    if (withProducts && (force || !products?.length)) getProducts(vendorParams).catch(() => {});
    if (withCategories && (force || !productCategories?.length)) getProductCategories(vendorParams).catch(() => {});
    if (VENDOR_MOBILE && (force || !users?.length)) {
      getUsersApi({ ...baseParams, mobile: VENDOR_MOBILE })
        .then((res) => {
          const found = findVendorByMobile(unwrapUserList(res).map(normalizeUser), VENDOR_MOBILE);
          if (found) setApiVendorUser(found);
        })
        .catch(() => {});
    }
  }, [withProducts, withCategories, getProducts, getProductCategories, products?.length, productCategories?.length, users?.length]);

  useEffect(() => {
    fetchCatalog(false);
  }, [fetchCatalog]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onRealtime = (e) => {
      const entityType = e?.detail?.entityType;
      if (!entityType || ['Product', 'ProductCategory', 'User'].includes(entityType)) {
        fetchCatalog(true);
      }
    };
    window.addEventListener('realtime-entity-updated', onRealtime);
    return () => window.removeEventListener('realtime-entity-updated', onRealtime);
  }, [fetchCatalog]);

  const vendorUser = React.useMemo(
    () => (VENDOR_MOBILE ? findVendorByMobile([...(apiVendorUser ? [apiVendorUser] : []), ...(users || [])], VENDOR_MOBILE) : null),
    [apiVendorUser, users]
  );

  const activeProducts = React.useMemo(
    () =>
      withProducts
        ? (products || [])
            .filter((p) => p && !p.isBanner && !p.isDeleted && p.isActive !== false && matchesVendorRef(p, vendorUser, VENDOR_MOBILE))
            .map((p) => ({
              ...p,
              id: String(p.id || p._id || ''),
              name: p.productName || p.name || p.title || 'Product',
              priceFormatted: p.priceFormatted || (p.rawPrice ? `₹${p.rawPrice}` : p.price),
            }))
        : [],
    [withProducts, products, vendorUser]
  );

  const activeCategories = React.useMemo(
    () =>
      withCategories
        ? (productCategories || []).filter((c) => c && !c.isDeleted && c.isActive !== false && matchesVendorRef(c, vendorUser, VENDOR_MOBILE))
        : [],
    [withCategories, productCategories, vendorUser]
  );

  return { vendorUser, activeProducts, activeCategories, productsLoading, categoriesLoading };
};

const getProductTitle = (item) => item?.productName || item?.name || item?.title || '';
const getProductPrice = (item) => {
  const raw = item?.rawPrice ?? item?.price;
  return item?.priceFormatted || (typeof raw === 'number' ? formatPrice(raw) : raw && raw !== '-' ? formatPrice(raw) : '');
};

const AddToCartButton = memo(({ item, onAdded }) => {
  const { addToCart } = useCart();
  return (
    <div className="product-btn w-full absolute bottom-0 left-0 z-2">
      <div className="p-18">
        <Button
          onClick={(e) => {
            e.stopPropagation();
            addToCart({
              ...item,
              id: item.id || item._id,
              name: getProductTitle(item),
              price: item.rawPrice ?? item.price ?? 0,
            });
            onAdded?.(item);
          }}
          text="Add to Cart"
          icon="Cart"
          iconWidth="18"
          iconHeight="18"
          iconStrokeWidth="2"
          iconPosition="left"
          version="v3"
          bg="primary"
          color="white"
          className="rounded-30 w-full"
        />
      </div>
    </div>
  );
});
AddToCartButton.displayName = 'AddToCartButton';

export const FeatureCard = memo(({
  item,
  onClick,
  onSelect,
  minWidth = '280px',
  maxWidth = '280px',
  isFluid = false,
}) => {
  const { addToCart } = useCart();
  const handleCardClick = onClick || onSelect;
  if (!item) return null;

  const tag = item.tag || item.subCategory || item.category || 'Featured';
  const title = item.title || getProductTitle(item);
  const productName = getProductTitle(item);
  const priceDisplay = getProductPrice(item);

  return (
    <div
      onClick={() => handleCardClick?.(item)}
      className={`h-350 sm-h-350 rounded-10 relative overflow-hidden cursor-pointer feature-card ${!isFluid ? 'flex-shrink-0' : 'w-full'}`}
      style={!isFluid ? { minWidth, maxWidth } : undefined}
    >
      <Image src={resolveImagePath(item.image)} alt={title} className="w-full h-full object-cover flex filter-b5" />
      <div className="absolute bottom-0 left-0 w-full feature-info">
        <div className="px-12 mb-20 feature-data">
          <p className="small-text font-400 text-white">{tag}</p>
          <h3 className="title-text font-600 text-white mt-3 uppercase line-clamp1">{title}</h3>
        </div>
        <div className="rounded-5 p-14 flex items-center justify-between bg-gray feature-div">
          <div className="flex items-center gap-8 w-60">
            <Image src={resolveImagePath(item.image)} alt={productName} height="45px" className="flex object-cover rounded-5 w-30" />
            <div className="w-70">
              <p className="small-text font-400 text-white line-clamp1">{productName}</p>
              {isPrice && priceDisplay && <p className="mini-text font-500 text-white">{priceDisplay}</p>}
            </div>
          </div>
          <Button
            onClick={(e) => {
              e.stopPropagation();
              addToCart({ id: item.id || item._id, name: productName.replace('...', ''), price: item.rawPrice ?? item.price ?? 0, image: item.image });
              handleCardClick?.(item);
            }}
            text="Shop Now"
            version="v2"
            bg="white"
            color="dark"
            className="rounded-20"
          />
        </div>
      </div>
    </div>
  );
});
FeatureCard.displayName = 'FeatureCard';

export const FeatureCard2 = memo(({ item, onClick, onSelect, className = '', imageHeight = 'h-250 sm-h-200' }) => {
  const handleCardClick = onClick || onSelect;
  if (!item) return null;
  const title = item.title || item.name;
  const description = item.description || item.subtitle;

  return (
    <div onClick={() => handleCardClick?.(item)} className={`w-full ${handleCardClick ? 'cursor-pointer' : ''} ${className}`.trim()}>
      <Image src={resolveImagePath(item.image)} alt={title} className={`w-full ${imageHeight} object-cover flex rounded-10`} />
      <h3 className="mid-text text-dark text-center font-600 uppercase mt-16">{title}</h3>
      {description && <p className="small-text text-gray text-muted font-400 mt-4 text-center">{description}</p>}
    </div>
  );
});
FeatureCard2.displayName = 'FeatureCard2';

export const FeatureCard3 = memo(({ item, onClick, onShopLook, minWidth, maxWidth, className = '' }) => {
  const { addToCart } = useCart();
  const [activeImage, setActiveImage] = useState(item?.image);
  useEffect(() => { setActiveImage(item?.image); }, [item?.image]);
  if (!item) return null;

  const productImages = item.products ?? item.images?.slice(0, 2) ?? (item.image ? [item.image] : []);

  return (
    <div
      style={minWidth || maxWidth ? { minWidth, maxWidth } : undefined}
      className={`feed-card relative rounded-10 overflow-hidden h-400 cursor-pointer w-full ${minWidth || maxWidth ? 'flex-shrink-0' : ''} ${className}`.trim()}
    >
      <Image src={resolveImagePath(activeImage)} alt={item.title} className="feed-img w-full h-full object-cover flex" onClick={() => onClick?.(item)} />
      <div className="absolute top-0 right-0">
        <div className="bg-white rounded-full icon-lg m-15 flex items-center justify-center">
          <Icon name="Instagram" width="18" height="18" className="text-danger" />
        </div>
      </div>
      <div className="absolute bottom-0 left-0 w-full">
        <div className="p-15">
          {productImages.length > 0 && (
            <div className="flex items-center gap-12">
              {productImages.map((prodImg, idx) => (
                <div
                  key={idx}
                  onClick={(e) => { e.stopPropagation(); setActiveImage(prodImg); }}
                  className={`bg-white p-2 rounded-5 shadow-sm cursor-pointer transition-all ${activeImage === prodImg ? 'border-primary' : 'border-transparent'}`}
                >
                  <Image src={resolveImagePath(prodImg)} alt="Tagged Product" width="50px" height="50px" className="flex object-cover rounded-5" />
                </div>
              ))}
            </div>
          )}
          <div className="shop-look-btn-wrapper w-full">
            <Button
              onClick={(e) => { e.stopPropagation(); (onShopLook || addToCart)(item); }}
              text={item.buttonText || 'Shop the Look'}
              version="v3"
              bg="white"
              color="dark"
              className="rounded-30 w-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
});
FeatureCard3.displayName = 'FeatureCard3';

export const ProductCard = memo(({
  item,
  onClick,
  onProductClick,
  onCategoryClick,
  minWidth = '270px',
  maxWidth = '270px',
  isFluid = false,
}) => {
  const handleCardClick = onClick || onProductClick;
  if (!item) return null;

  if (item.isBanner) {
    return (
      <div className="overflow-hidden rounded-5 relative sm-h-350" style={{ ...(!isFluid ? { minWidth, maxWidth } : {}), height: '386px' }}>
        <Image src={resolveImagePath(item.image)} alt={item.title} className="h-full w-full object-cover flex filter-b5" />
        <div className="absolute bottom-0 left-0 px-16 py-20">
          <p className="text-primary font-500 para-text">{item.subtitle}</p>
          <h3 className="text-white font-600 title-text mt-4">{item.title}</h3>
        </div>
      </div>
    );
  }

  const badge = item.badge || item.badges?.[0];
  const price = getProductPrice(item);
  const originalPrice = item.originalPrice ? formatPrice(item.originalPrice) : null;
  const name = getProductTitle(item);

  return (
    <div onClick={() => handleCardClick?.(item)} className={`cursor-pointer ${!isFluid ? 'flex-shrink-0' : 'w-full'}`} style={!isFluid ? { minWidth, maxWidth } : undefined}>
      <div className="w-full overflow-hidden rounded-10 relative product-card" style={{ aspectRatio: '1 / 1' }}>
        {badge && (
          <div className="top-0 left-0 absolute z-2">
            <Badge
              text={typeof badge === 'object' ? (badge.text || badge.label || badge.name) : badge}
              bg={typeof badge === 'object' ? (badge.color || badge.bg || '#C8281E') : '#C8281E'}
              textColor="#ffffff"
              shape="pill"
              size="xs"
              className="m-12"
            />
          </div>
        )}
        <Image src={resolveImagePath(item.image)} alt={name} width={300} height={300} loading="lazy" decoding="async" aspectRatio="1 / 1" className="flex w-full h-full object-cover" />
        <AddToCartButton item={item} />
      </div>

      <p
        onClick={(e) => {
          if (onCategoryClick) {
            e.stopPropagation();
            onCategoryClick(item.category || item.categoryId);
          }
        }}
        className="text-gray font-500 uppercase mini-text mt-5 hover:text-primary transition-colors"
      >
        {item.category}
      </p>

      <h3 className="headmini-text text-dark uppercase font-600 mt-2 line-clamp1">{name}</h3>

      {isPrice && price && (
        <div className="flex items-center gap-6 mt-2">
          <p className="mini-text text-danger font-600">{price}</p>
          {originalPrice && <p className="mini-text text-gray font-400 line-through">{originalPrice}</p>}
        </div>
      )}

      {Array.isArray(item.colors) && item.colors.length > 0 && (
        <div className="flex items-center gap-8 mt-6">
          {item.colors.map((color, cIdx) => (
            <span key={cIdx} style={{ width: '14px', height: '14px', borderRadius: '3px', backgroundColor: color, border: '1px solid rgba(0,0,0,0.15)' }} />
          ))}
        </div>
      )}
    </div>
  );
});
ProductCard.displayName = 'ProductCard';

export const ProductCard2 = memo(({
  item,
  onClick,
  onProductClick,
  minWidth = '270px',
  maxWidth = '270px',
  isFluid = false,
}) => {
  const [selectedVariant, setSelectedVariant] = useState(0);
  const handleCardClick = onClick || onProductClick;
  if (!item) return null;

  const variantImages = item.variants || item.images || [];
  const activeImage = variantImages[selectedVariant] ?? item.image;
  const price = getProductPrice(item);
  const rawOld = item.oldPrice || item.originalPrice;
  const oldPrice = rawOld ? (typeof rawOld === 'number' ? formatPrice(rawOld) : (item.oldPriceFormatted || item.originalPriceFormatted || formatPrice(rawOld))) : null;
  const name = getProductTitle(item);
  const inStock = typeof item.inStock === 'boolean' ? item.inStock : Number(item.totalStock ?? item.stockCount ?? 1) > 0;

  return (
    <div onClick={() => handleCardClick?.(item)} className={`cursor-pointer ${!isFluid ? 'flex-shrink-0' : 'w-full'}`} style={!isFluid ? { minWidth, maxWidth } : undefined}>
      <div className="w-full rounded-5 relative overflow-hidden product-card" style={{ aspectRatio: '1 / 1' }}>
        <div className="absolute top-0 right-0 m-10 z-2">
          <Badge text={inStock ? 'In stock' : 'Out of stock'} color={inStock ? 'success' : 'danger'} size="xs" shape="rounded" className="font-400" />
        </div>
        <Image src={resolveImagePath(activeImage)} alt={name} width={300} height={300} loading="lazy" decoding="async" aspectRatio="1 / 1" className="h-full w-full object-cover flex" />
        <AddToCartButton item={item} />
      </div>

      <div className="pt-10">
        <p className="mini-text text-gray font-500 uppercase">{item.vendor || item.category}</p>
        <h3 className="headmini-text text-dark font-600 line-clamp1" title={name}>{name}</h3>
        <Fields type="rating" value={item.rating || 0} size={13} activeColor="#f59e0b" inactiveColor="#d1d5db" disabled className="mt-5" />

        {isPrice && price && (
          <div className="flex items-center gap-6 mt-4 flex-wrap">
            <p className={`small-text font-600 ${oldPrice ? 'text-danger' : 'text-dark'}`}>{price}</p>
            {oldPrice && <p className="mini-text text-gray line-through font-400">{oldPrice}</p>}
            {item.discount && <Badge text={item.discount} color="danger" size="xs" shape="rounded" className="font-500" />}
          </div>
        )}

        {variantImages.length > 1 && (
          <div className="flex items-center gap-6 mt-8">
            {variantImages.map((vUrl, vIdx) => (
              <div
                key={vIdx}
                onClick={(e) => { e.stopPropagation(); setSelectedVariant(vIdx); }}
                className={`rounded-full cursor-pointer ${selectedVariant === vIdx ? 'border-primary' : 'border-gray'}`}
              >
                <Image width="25px" height="25px" src={resolveImagePath(vUrl)} alt={`${name || 'Product'} view ${vIdx + 1}`} className="flex object-cover rounded-full p-3" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});
ProductCard2.displayName = 'ProductCard2';

export const BlogCard = memo(({ item, post, data, onClick, onSelect, className = '', imageHeight = 'h-450 sm-h-250', ...props }) => {
  const navigate = useNavigate();
  const blog = item || post || data;
  const handleClick = onClick || onSelect;
  if (!blog) return null;

  const blogTitle = blog.blogName || blog.title || blog.name || '';
  const slug = slugify(blogTitle) || blog.slug || String(blog._id || blog.id || 'detail');
  const detailUrl = `/blog-detail/${slug}`;
  const authorName = blog.createdBy?.fullname || blog.author || blog.creatorName || 'Admin';
  const formattedDate = formatDate(blog.createdAt || blog.date, 'short') || blog.date || 'Recent';
  const commentsCount = Array.isArray(blog.reviews) ? blog.reviews.length : Number(blog.comments || 0);

  const triggerClick = (e) => {
    e?.stopPropagation?.();
    if (typeof handleClick === 'function') {
      handleClick(blog);
      return;
    }
    navigate(detailUrl, { state: { blog } });
  };

  return (
    <article className={`mb-30 pb-30 bordb ${className}`} {...props}>
      <Link to={detailUrl} state={{ blog }} onClick={triggerClick} className={`block w-full ${imageHeight} rounded-10 overflow-hidden mb-20 sm-mb-12 cursor-pointer`} style={{ aspectRatio: '16 / 9' }}>
        <Image src={resolveImagePath(blog.image)} alt={blogTitle} width={800} height={450} aspectRatio="16 / 9" loading="lazy" decoding="async" className="flex object-cover h-full w-full hover:scale-105 transition-transform" />
      </Link>

      <div className="flex items-center flex-wrap gap-12">
        <div className="flex items-center gap-6">
          <Icon name="Customers" width="14" height="14" stroke="var(--gray)" />
          <p className="small-text text-gray font-500">By {authorName}</p>
        </div>
        <div className="flex items-center gap-6 ml-10">
          <Icon name="Calendar" width="14" height="14" stroke="var(--gray)" />
          <p className="small-text text-gray font-500">{formattedDate}</p>
        </div>
        <div className="flex items-center gap-6 ml-10">
          <Icon name="WhatsApp" width="14" height="14" stroke="var(--gray)" />
          <p className="small-text text-gray font-500">{commentsCount} {commentsCount === 1 ? 'Comment' : 'Comments'}</p>
        </div>
      </div>

      <h2 className="text-dark font-600 head-text uppercase mt-12 sm-mt-6 line-clamp2 hover:text-primary transition-colors">
        <Link to={detailUrl} state={{ blog }} onClick={triggerClick} className="cursor-pointer text-inherit">{blogTitle}</Link>
      </h2>

      <p className="text-gray font-400 para-text line-clamp3 mt-6">{blog.shortDesc || blog.excerpt || blog.description}</p>

      <div className="mt-16">
        <Button text="Read More" version="v2" bg="primary" color="white" icon="ArrowUpRight" iconPosition="right" className="rounded-30 cursor-pointer" onClick={triggerClick} />
      </div>
    </article>
  );
});
BlogCard.displayName = 'BlogCard';

export const CategoryGrid = memo(({ items = [], variant = 1, showAll = false, onCategoryClick }) => {
  if (!items.length) return null;

  if (variant === 2) {
    const visible = showAll ? items : items.slice(0, 6);
    return (
      <div className="grid-cols-6 sm-grid-cols-3 mt-30 gap-12">
        {visible.map((cat, idx) => {
          const title = cat.categoryName || cat.name || cat.title || 'Category';
          return (
            <div key={cat.id || cat._id || idx} className="px-12 py-16 border-ec rounded-10 cursor-pointer text-center" onClick={() => onCategoryClick?.(cat)}>
              <Image src={resolveImagePath(cat.image || cat.avatar || cat.icon)} alt={title} width="110" height="110" loading={idx < 3 ? 'eager' : 'lazy'} fetchPriority={idx < 3 ? 'high' : undefined} className="flex object-cover rounded-full mx-auto" />
              <p className="text-dark font-500 small-text text-center mt-18">{title}</p>
            </div>
          );
        })}
      </div>
    );
  }

  if (variant === 3) {
    const visible = showAll ? items : items.slice(0, 3);
    return (
      <>
        <style>{`
          .category-card { transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
          .category-card:hover { transform: translateY(-2px); }
          .card-image-right { clip-path: polygon(18% 0, 100% 0, 100% 100%, 0% 100%); transition: clip-path 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
          .category-card:hover .card-image-right { clip-path: polygon(10% 0, 100% 0, 100% 100%, 0% 100%); }
        `}</style>
        <div className="grid-cols-3 sm-grid-cols-1 mt-30" style={{ gap: '20px' }}>
          {visible.map((cat, idx) => {
            const title = cat.categoryName || cat.name || cat.title || 'Category';
            const accent = cat.accentColor || '#2563EB';
            return (
              <div key={cat.id || cat._id || idx} className="category-card bg-forth rounded-5 overflow-hidden flex cursor-pointer relative" onClick={() => onCategoryClick?.(cat)}>
                <div className="w-50 sm-w-60 p-20">
                  <div className="icon-lg rounded-5" style={{ backgroundColor: cat.bgColor || '#EFF6FF', color: accent }}>
                    <Icon name={cat.iconName || 'Layers'} width="22" height="22" stroke={accent} />
                  </div>
                  <h3 className="mid-text text-dark font-600 pt-8">{title}</h3>
                  <p className="text-gray mini-text line-clamp3 mt-4">{cat.description}</p>
                  <p className="mini-text font-500 mt-6 flex items-center gap-4" style={{ color: accent }}>
                    Explore Products <Icon name="ArrowRight" width="13" height="13" stroke="currentColor" />
                  </p>
                </div>
                <div className="card-image-right w-50 sm-w-40 relative overflow-hidden rounded-5 h-200">
                  <Image src={resolveImagePath(cat.image || cat.avatar || cat.icon)} alt={title} className="card-image-element w-full h-full object-cover flex" loading="lazy" />
                  <div style={{ position: 'absolute', bottom: 0, right: 0, width: '60px', height: '60px', background: accent, clipPath: 'polygon(100% 0, 100% 100%, 0 100%)', opacity: 0.85, zIndex: 2 }} />
                </div>
              </div>
            );
          })}
        </div>
      </>
    );
  }

  const totalRows = Math.ceil(items.length / 6);
  return (
    <div className="grid-cols-6 sm-grid-cols-3 mt-30 border-ec">
      {items.map((cat, index) => {
        const title = cat.categoryName || cat.name || cat.title || 'Category';
        const isLastInRow = (index + 1) % 6 === 0 || index === items.length - 1;
        const isLastRow = Math.floor(index / 6) >= totalRows - 1;
        return (
          <div
            key={cat.id || cat._id || index}
            onClick={() => onCategoryClick?.(cat)}
            style={{ borderRight: isLastInRow ? 'none' : '1px solid #EBEBEB', borderBottom: isLastRow ? 'none' : '1px solid #EBEBEB' }}
            className="p-25 sm-p-14 grid-cols-1 cursor-pointer"
          >
            <Image src={resolveImagePath(cat.image || cat.avatar || cat.icon)} alt={title} width="100px" height="100px" className="rounded-full object-cover flex mx-auto" />
            <p className="small-text text-center text-dark font-500 mt-16">{title}</p>
          </div>
        );
      })}
    </div>
  );
});
CategoryGrid.displayName = 'CategoryGrid';

export const SlideLayout = memo(({
  version = 'slide',
  col = 4,
  items = [],
  renderItem,
  cardVersion = 'product',
  onItemClick,
  onSelect,
  onCategoryClick,
  children,
  gap = '12',
  scrollStep = 280,
  className = '',
  showProgress = true,
  showControls = true,
  title,
  tag,
  subtitle,
  headingVersion = 'v2',
  header,
  actionText,
  actionLink,
  btnClass = 'rounded-30',
}) => {
  const scrollRef = useRef(null);
  const [scrollProgress, setScrollProgress] = useState(100);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    const maxScroll = scrollWidth - clientWidth;
    if (maxScroll <= 1) {
      setScrollProgress(100);
      setCanScrollLeft(false);
      setCanScrollRight(false);
    } else {
      setScrollProgress(Math.min(100, Math.max(15, ((scrollLeft + clientWidth) / scrollWidth) * 100)));
      setCanScrollLeft(scrollLeft > 2);
      setCanScrollRight(scrollLeft < maxScroll - 2);
    }
  }, []);

  useEffect(() => {
    if (version === 'grid') return undefined;
    updateScrollState();
    window.addEventListener('resize', updateScrollState);
    let ro;
    if (typeof ResizeObserver !== 'undefined' && scrollRef.current) {
      ro = new ResizeObserver(updateScrollState);
      ro.observe(scrollRef.current);
    }
    return () => {
      window.removeEventListener('resize', updateScrollState);
      ro?.disconnect();
    };
  }, [version, items, children, updateScrollState]);

  const scroll = useCallback((dir) => {
    scrollRef.current?.scrollBy({ left: dir === 'left' ? -scrollStep : scrollStep, behavior: 'smooth' });
  }, [scrollStep]);

  const content =
    children ||
    (items &&
      items.map((item, idx) =>
        renderItem ? (
          renderItem(item, idx)
        ) : (
          <CardLayout
            key={item?.id || item?._id || idx}
            version={cardVersion}
            item={item}
            isFluid={version === 'grid'}
            onClick={onItemClick ? () => onItemClick(item) : undefined}
            onSelect={onSelect}
            onCategoryClick={onCategoryClick}
          />
        )
      ));

  if (version === 'grid') {
    return (
      <div className={className}>
        {title && <Heading version={headingVersion} tag={tag} title={title} subtitle={subtitle} actionText={actionText} actionLink={actionLink} />}
        <div className={`grid-cols-${col} sm-grid-cols-2 ${title ? 'mt-25' : ''}`} style={{ gap: `${gap}px` }}>
          {content}
        </div>
      </div>
    );
  }

  const arrowStyle = (enabled) => ({
    opacity: enabled ? 1 : 0.4,
    cursor: enabled ? 'pointer' : 'not-allowed',
    pointerEvents: enabled ? 'auto' : 'none',
  });

  if (version === 'btnslide') {
    return (
      <div className={className}>
        {(title || header || showControls) && (
          <div className="flex items-end justify-between">
            {header || (title ? <Heading version={headingVersion} tag={tag} title={title} subtitle={subtitle} actionText={actionText} actionLink={actionLink} /> : <div />)}
            {showControls && (
              <div className="flex items-center gap-8">
                <Button aria-label="Previous" icon="ChevronLeft" version="icon" variant="outline" border="tertiary" bg="transparent" color={canScrollLeft ? 'dark' : 'gray'} style={arrowStyle(canScrollLeft)} className={btnClass} onClick={() => scroll('left')} />
                <Button aria-label="Next" icon="ChevronRight" version="icon" variant="outline" border="tertiary" bg="transparent" color={canScrollRight ? 'dark' : 'gray'} style={arrowStyle(canScrollRight)} className={btnClass} onClick={() => scroll('right')} />
              </div>
            )}
          </div>
        )}
        <div ref={scrollRef} onScroll={updateScrollState} style={{ scrollBehavior: 'smooth', scrollbarWidth: 'none', msOverflowStyle: 'none', gap: `${gap}px` }} className="flex overflow-auto mt-25">
          {content}
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      {title && <Heading version={headingVersion} tag={tag} title={title} subtitle={subtitle} actionText={actionText} actionLink={actionLink} />}
      <div ref={scrollRef} onScroll={updateScrollState} style={{ scrollBehavior: 'smooth', scrollbarWidth: 'none', msOverflowStyle: 'none', gap: `${gap}px` }} className={`flex overflow-auto ${title ? 'mt-25' : ''}`}>
        {content}
      </div>
      {(showProgress || showControls) && (
        <div className="flex items-center justify-between mt-20">
          {showProgress && (
            <div style={{ height: '3px' }} className="w-80 sm-w-60 bg-tertiary relative">
              <div style={{ height: '3px', width: `${scrollProgress}%`, transition: 'width 0.25s ease' }} className="top-0 left-0 bg-primary absolute" />
            </div>
          )}
          {showControls && (
            <div className="flex items-center gap-12">
              <Button aria-label="Scroll Previous" onClick={() => scroll('left')} icon="ArrowLeft" iconWidth="18" iconHeight="18" iconStrokeWidth="2" variant="outline" version="icon" color={canScrollLeft ? 'primary' : 'gray'} style={arrowStyle(canScrollLeft)} className="border-primary rounded-30" />
              <Button aria-label="Scroll Next" onClick={() => scroll('right')} icon="ArrowRight" iconWidth="18" iconHeight="18" iconStrokeWidth="2" variant="outline" version="icon" color={canScrollRight ? 'primary' : 'gray'} style={arrowStyle(canScrollRight)} className="border-primary rounded-30" />
            </div>
          )}
        </div>
      )}
    </div>
  );
});
SlideLayout.displayName = 'SlideLayout';

const SINGLE_CARDS = {
  blog: BlogCard,
  feature: FeatureCard,
  feature2: FeatureCard2,
  feature3: FeatureCard3,
  product2: ProductCard2,
  product: ProductCard,
};

const CardLayout = memo(({ version = 'product', ...props }) => {
  if (version === 'category') return <CategoryGrid {...props} />;
  if (version === 'slide' || version === 'btnslide' || version === 'grid' || (Array.isArray(props.items) && !props.item)) {
    return <SlideLayout version={version} {...props} />;
  }
  const Card = SINGLE_CARDS[version] || ProductCard;
  return <Card {...props} />;
});
CardLayout.displayName = 'CardLayout';

export default CardLayout;
