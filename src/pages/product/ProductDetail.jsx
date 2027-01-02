import { useState, useEffect, useMemo, useCallback, memo } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';

import Container from '../../components/common/Container';
import Image from '../../components/common/Image';
import Icon from '../../components/common/Icon';
import Button from '../../components/common/Button';
import Tab from '../../components/common/Tab';
import Fields from '../../components/forms/Fields';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import Skeleton from '../../components/common/Skeleton';
import Banner from '../../components/layout/generic/Banner';
import { showToast } from '../../components/common/Toast';
import SEO from '../../seo/seoConfig';
import { ProductSpecify } from './sections/FilterSection';

import { getUsersApi } from '../../api';
import { useCart, useProducts, useProductCategories, useUsers, normalizeUser, useVendorConfig } from '../../feature';
import { findVendorByMobile, matchBySlugOrId, matchesVendorRef, resolveImagePath, shareContent, slugify, unwrapUserList } from '../../utils';

const VENDOR_MOBILE = String(import.meta.env.VITE_VENDOR || '').trim();

const DEFAULT_IMAGES = ['Product1.jpg'];
const SHARE_PLATFORMS = ['Facebook', 'WhatsApp', 'Instagram'];
const DETAIL_TABS = [
  { name: 'Specifications', value: 'specifications' },
  { name: 'Product Details', value: 'details' },
  { name: 'Materials & Care', value: 'materials' },
];

const getProductDetailTabs = (product) => {
  if (product?.detailTabs) return product.detailTabs;
  const specMap = {};
  (product?.specifications || []).forEach((s) => {
    if (s?.name && s?.spec) specMap[s.name] = s.spec;
  });
  const grades = (specMap['Available Grades'] || specMap['Commonly Specified Grades'] || '304 / 304L; 316 / 316L')
    .split(/[;,]/)
    .map((g) => g.trim())
    .filter(Boolean);
  const standards = (specMap['Applicable Standards'] || 'ASTM A312, ASME B16.5')
    .split(/[;,]/)
    .map((s) => s.trim())
    .filter(Boolean);
  return {
    specifications: {
      rows: [
        { label: 'Category', value: product?.category || 'Jubilant Metal' },
        { label: 'Form', value: product?.productName || product?.name || 'Industrial Grade' },
        { label: 'Size range', value: specMap['Dimensional / Pressure Range'] || 'Standard NB Sizes' },
        { label: 'Process', value: specMap['Construction / Form'] || 'Seamless / Forged' },
        { label: 'Test certificate', value: 'EN 10204 3.1 MTC' },
      ],
      grades,
      standards,
    },
    productDetails: {
      bullets: [
        { lead: `${specMap['Construction / Form'] || product?.productName || product?.name || 'Industrial Product'}.`, text: product?.description || '' },
        { lead: '100% PMI tested.', text: 'Every batch is verified for alloy composition before dispatch.' },
        { lead: 'Documentation included.', text: 'EN 10204 3.1 MTC with dimensional verification.' },
        { lead: 'Third-party inspection support', text: 'available on request.' },
      ],
      note: specMap['Technical Note'] || 'Grades listed are commonly specified options. Confirm specification, class, dimensions, heat treatment and MTC before order confirmation.',
    },
    materialsCare: [
      { icon: 'Home', title: 'Storage', text: 'Keep in a dry, covered area, off the ground, away from contamination.' },
      { icon: 'Droplet', title: 'Cleaning', text: 'Clean bevels & seating surfaces gently with non-corrosive solution.' },
      { icon: 'Wrench', title: 'Handling', text: 'Use nylon slings and keep protective end/flange shields intact.' },
    ],
  };
};

const ProductDetail = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { addToCart, setIsCartOpen } = useCart();
  const { users } = useUsers();
  const { flags } = useVendorConfig();
  const isMagnifyEnabled = flags.MAGNIFY;
  const isPrice = flags.PRICE;
  const isSkeleton = flags.SKELETON;
  const { products, loading, lastFetchedAt: productsLastFetchedAt, getProducts, getProductById } = useProducts();
  const { productCategories, lastFetchedAt: categoriesLastFetchedAt, getProductCategories } = useProductCategories();

  const [apiVendorUser, setApiVendorUser] = useState(null);
  const [fetchedProduct, setFetchedProduct] = useState(null);
  const [imgSelection, setImgSelection] = useState({ key: '', value: 0 });
  const [colorSelection, setColorSelection] = useState({ key: '', value: null });
  const [quantity, setQuantity] = useState(1);
  const [tabSelection, setTabSelection] = useState({ key: '', value: 'specifications' });
  const [gradeSelection, setGradeSelection] = useState({ key: '', value: [0, 1] });
  const [zoomOrigin, setZoomOrigin] = useState(null);
  const [isPackagingModalOpen, setIsPackagingModalOpen] = useState(false);

  const syncProductDetail = useCallback((force = false) => {
    const baseParams = { limit: 100, isDeleted: false, isActive: true, website: true };
    if (force || !products?.length || !productsLastFetchedAt) getProducts({ ...baseParams, ...(VENDOR_MOBILE && { vendorMobile: VENDOR_MOBILE }) }).catch(() => { });
    if (force || !productCategories?.length || !categoriesLastFetchedAt) getProductCategories({ ...baseParams, ...(VENDOR_MOBILE && { vendorMobile: VENDOR_MOBILE }) }).catch(() => { });
    if (VENDOR_MOBILE && (force || !users?.length)) {
      getUsersApi({ ...baseParams, mobile: VENDOR_MOBILE })
        .then((res) => {
          const found = findVendorByMobile(unwrapUserList(res).map(normalizeUser), VENDOR_MOBILE);
          if (found) setApiVendorUser(found);
        })
        .catch(() => { });
    }
    if (id) {
      getProductById?.(id)
        .then((res) => {
          const item = res?.product || res?.data || res;
          if (item && (item._id || item.id)) setFetchedProduct(item);
        })
        .catch(() => { });
    }
  }, [id, products?.length, productsLastFetchedAt, productCategories?.length, categoriesLastFetchedAt, users?.length, getProducts, getProductCategories, getProductById]);

  useEffect(() => {
    syncProductDetail(false);
  }, [syncProductDetail]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onRealtime = (e) => {
      const entityType = e?.detail?.entityType;
      if (!entityType || ['Product', 'ProductCategory', 'Review', 'User'].includes(entityType)) syncProductDetail(true);
    };
    window.addEventListener('realtime-entity-updated', onRealtime);
    return () => window.removeEventListener('realtime-entity-updated', onRealtime);
  }, [syncProductDetail]);

  const vendorUser = useMemo(
    () => (VENDOR_MOBILE ? findVendorByMobile([...(apiVendorUser ? [apiVendorUser] : []), ...(users || [])], VENDOR_MOBILE) : null),
    [apiVendorUser, users]
  );

  const activeProducts = useMemo(
    () => (products || []).filter((p) => p && !p.isBanner && !p.isDeleted && p.isActive !== false && matchesVendorRef(p, vendorUser, VENDOR_MOBILE)),
    [products, vendorUser]
  );

  const product = useMemo(() => {
    const stateProd = location.state?.product;
    const liveMatched = id ? activeProducts.find((p) => matchBySlugOrId(p, id)) : null;
    if (liveMatched && fetchedProduct) {
      return new Date(fetchedProduct.updatedAt || 0) > new Date(liveMatched.updatedAt || 0)
        ? { ...liveMatched, ...fetchedProduct }
        : { ...fetchedProduct, ...liveMatched };
    }
    if (liveMatched) return stateProd ? { ...stateProd, ...liveMatched } : liveMatched;
    if (fetchedProduct) return stateProd ? { ...stateProd, ...fetchedProduct } : fetchedProduct;
    return stateProd || activeProducts[0] || null;
  }, [id, location.state, fetchedProduct, activeProducts]);

  const activeCategory = useMemo(() => {
    if (!product) return null;
    const pCatId = String(product.categoryId?._id || product.categoryId?.id || product.categoryId || '');
    const pCatName = String(product.category || product.categoryName || '').toLowerCase();
    return (productCategories || []).find(
      (c) =>
        (pCatId && String(c.id || c._id) === pCatId) ||
        (pCatName && String(c.categoryName || c.name || '').toLowerCase() === pCatName)
    ) || null;
  }, [product, productCategories]);

  const productName = product?.productName || product?.name || product?.title || 'Product Detail';
  const categoryName = activeCategory?.categoryName || activeCategory?.name || product?.category || 'Products';
  const productSlug = slugify(productName) || product?.slug || product?.id || id || '';
  const rawPrice = Number(product?.rawPrice ?? String(product?.price || '').replace(/[^0-9.]/g, '')) || 0;
  const priceText = product?.priceFormatted || (rawPrice ? `₹${rawPrice}` : 'Price on Request');
  const stockCount = Number(product?.stockCount ?? product?.totalStock ?? 10);
  const inStock = typeof product?.inStock === 'boolean' ? product.inStock : stockCount > 0;
  const siteName = import.meta.env.VITE_SITE_NAME || vendorUser?.fullname || 'Jubilant Metal And Alloys';

  const productImages = useMemo(() => {
    if (!product) return DEFAULT_IMAGES;
    const primary = resolveImagePath(product.image) ? [product.image] : [];
    const gallery = (Array.isArray(product.images) ? product.images : []).filter((u) => Boolean(resolveImagePath(u)));
    const valid = [...primary, ...gallery];
    return valid.length ? valid : DEFAULT_IMAGES;
  }, [product]);

  const productKey = String(product?._id || product?.id || product?.slug || id || '');
  const selectedImgIdx = imgSelection.key === productKey && imgSelection.value < productImages.length ? imgSelection.value : 0;
  const setSelectedImgIdx = useCallback((value) => setImgSelection({ key: productKey, value }), [productKey]);
  const selectedColor = colorSelection.key === productKey && colorSelection.value !== null ? colorSelection.value : (product?.colors?.[0] || 'Default');
  const setSelectedColor = useCallback((value) => setColorSelection({ key: productKey, value }), [productKey]);
  const activeDetailTab = tabSelection.key === productKey ? tabSelection.value : 'specifications';
  const setActiveDetailTab = useCallback((value) => setTabSelection({ key: productKey, value }), [productKey]);
  const selectedGrades = gradeSelection.key === productKey ? gradeSelection.value : [0, 1];

  const breadcrumbs = useMemo(
    () => [
      { label: 'Home', path: '/' },
      { label: categoryName, path: `/product?category=${encodeURIComponent(categoryName)}` },
      { label: productName, path: `/product/${productSlug}` },
    ],
    [categoryName, productName, productSlug]
  );

  const trendingProducts = useMemo(() => {
    const pid = String(product?.id || product?._id || '');
    const rest = activeProducts.filter((p) => String(p.id || p._id) !== pid);
    const flagged = rest.filter((p) => p.trending);
    return [...flagged, ...rest.filter((p) => !p.trending)].slice(0, 3);
  }, [activeProducts, product]);

  const productDetailTabs = useMemo(() => getProductDetailTabs({ ...product, category: categoryName, name: productName }), [product, categoryName, productName]);

  const productHighlights = useMemo(
    () =>
      Array.isArray(product?.highlights) && product.highlights.length >= 3
        ? product.highlights.slice(0, 3)
        : ['ASTM / ASME Certified', 'EN 10204 3.1 MTC', '100% PMI Tested'],
    [product]
  );

  const handleAddToCart = useCallback(() => {
    if (!product) return;
    addToCart({
      id: product.id || product._id || Date.now(),
      _id: product._id || null,
      productId: product._id || product.id || null,
      name: productName,
      price: rawPrice,
      priceFormatted: priceText,
      image: productImages[selectedImgIdx] || product.image,
      category: categoryName,
      categoryId: activeCategory?.id || product.categoryId || null,
      color: selectedColor,
      quantity,
    });
    showToast('Added to cart', 'success');
  }, [product, addToCart, productName, rawPrice, priceText, productImages, selectedImgIdx, categoryName, activeCategory, selectedColor, quantity]);

  const handleBuyNow = useCallback(() => {
    handleAddToCart();
    setIsCartOpen(false);
    navigate('/cart');
  }, [handleAddToCart, setIsCartOpen, navigate]);

  const handleToggleGrade = useCallback((idx) => {
    setGradeSelection((prev) => {
      const current = prev.key === productKey ? prev.value : [0, 1];
      return {
        key: productKey,
        value: current.includes(idx) ? current.filter((item) => item !== idx) : [...current, idx],
      };
    });
  }, [productKey]);

  const handleShare = useCallback(
    (platform) => {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      shareContent({ platform, url: `${origin}/product/${productSlug}`, title: productName });
    },
    [productSlug, productName]
  );



  return (
    <>
      <SEO
        page="productDetail"
        title={product ? (product.metaTitle || productName) : undefined}
        description={product ? (product.metaDescription || product.shortDesc || product.desc || product.description || `Explore ${productName} by ${siteName}.`) : undefined}
        image={product ? productImages[0] : undefined}
        path={`/product/${productSlug}`}
        type="product"
        product={product ? {
          name: productName,
          description: product.shortDesc || product.desc || product.description,
          images: productImages,
          price: rawPrice > 0 ? rawPrice : undefined,
          currency: product.currency || 'INR',
          stock: inStock ? stockCount : 0,
          sku: product.sku || product.id || `JM-${id || '01'}`,
          brand: product.vendor || siteName,
        } : undefined}
        breadcrumbs={breadcrumbs}
      />
      <Banner title="Product Overview" desc={productName} breadcrumbs={breadcrumbs} />

      <Container>
        <div className='w-full'>
          {isSkeleton || (loading && !product) ? (
            <Skeleton variant="product-detail" />
          ) : (
            <>
              <div className="py-50 w-full grid-cols-2 sm-grid-cols-1 gap-12">
                <div className="pr-10 sm-pr-1">
                  <div className="flex items-start gap-12">
                    <div className="w-15 sm-w-25 grid-cols-1 gap-12">
                      {productImages.map((img, idx) => (
                        <div
                          key={idx}
                          onClick={() => setSelectedImgIdx(idx)}
                          className={`cursor-pointer rounded-10 overflow-hidden ${selectedImgIdx === idx ? 'border-primary' : 'border-ec opacity-70'}`}
                        >
                          <Image src={resolveImagePath(img)} alt={`Thumbnail ${idx + 1}`} className="flex object-cover w-full h-100px rounded-10" />
                        </div>
                      ))}
                    </div>
                    <div
                      className="w-85 sm-w-75 rounded-10 overflow-hidden"
                      onMouseMove={(e) => {
                        if (!isMagnifyEnabled) return;
                        const rect = e.currentTarget.getBoundingClientRect();
                        const x = ((e.clientX - rect.left) / rect.width) * 100;
                        const y = ((e.clientY - rect.top) / rect.height) * 100;
                        setZoomOrigin(`${x.toFixed(1)}% ${y.toFixed(1)}%`);
                      }}
                      onMouseLeave={() => setZoomOrigin(null)}
                    >
                      <Image
                        src={resolveImagePath(productImages[selectedImgIdx])}
                        alt={productName}
                        className="w-full h-500 sm-h-350 object-cover flex rounded-10"
                        style={{
                          transition: 'transform 0.15s ease-out',
                          transformOrigin: zoomOrigin || 'center center',
                          transform: isMagnifyEnabled && zoomOrigin ? 'scale(1.8)' : 'scale(1)',
                          cursor: isMagnifyEnabled ? 'zoom-in' : 'default',
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="pl-10 sm-pl-1 w-90 sm-w-full sm-mt-20">
                  {categoryName && (
                    <div className="mb-8">
                      <Badge
                        text={categoryName}
                        color="primary"
                        size="md"
                        shape="pill"
                        className="uppercase font-600 cursor-pointer"
                        onClick={() => navigate(`/product?category=${encodeURIComponent(categoryName)}`)}
                      />
                    </div>
                  )}

                  <h2 className="head-text text-dark font-600 uppercase my-10 sm-my-6">{productName}</h2>
                  <p className="text-gray mini-text font-400">
                    Vendor: <span className="text-primary font-600">{siteName}</span> | Brand: <span className="text-primary font-600">{product?.brand || 'Others'}</span>
                  </p>
                  {isPrice && <p className="text-dark headpara-text font-700 mt-12">{priceText}</p>}

                  <div className="mt-16 flex items-center gap-12 flex-wrap">
                    {[
                      ['Box', 'text-primary', 'border-primary', productHighlights[0]],
                      ['Shield', 'text-gray', 'border-ec', productHighlights[1]],
                      ['Layers', 'text-gray', 'border-ec', productHighlights[2]],
                    ].map(([iconName, textCls, borderCls, label]) => (
                      <p key={label} className={`mini-text ${textCls} ${borderCls} w-max px-14 py-4 rounded-20 flex items-center gap-8 font-500 uppercase mb-8`}>
                        <Icon name={iconName} width="14" height="14" className={textCls} />
                        {label}
                      </p>
                    ))}
                  </div>

                  <div className="mt-4">
                    <p className="mini-text text-primary font-500">
                      {inStock ? `Hurry up, only ${stockCount} items left in stock.` : 'Out of stock'}
                    </p>
                    <div style={{ width: '100%', height: '4px', backgroundColor: 'var(--forth)', borderRadius: '4px', overflow: 'hidden' }} className="mt-8">
                      <div style={{ width: `${Math.min(100, Math.max(0, stockCount))}%`, height: '100%', backgroundColor: 'var(--primary)' }} />
                    </div>
                  </div>

                  <p className="small-text text-gray font-400 mt-10">
                    {product?.description || product?.shortDesc || 'High quality product crafted to provide top-tier durability, exceptional performance, and timeless aesthetics.'}
                  </p>

                  {Array.isArray(product?.colors) && product.colors.length > 0 && (
                    <div className="mt-12">
                      <p className="mini-text text-dark font-500 uppercase">
                        Color: <span className="text-gray font-400 ml-2">{selectedColor}</span>
                      </p>
                      <div className="flex items-center gap-8 mt-6">
                        {product.colors.map((c, idx) => (
                          <div
                            key={idx}
                            onClick={() => setSelectedColor(c)}
                            title={c}
                            style={{
                              width: '28px',
                              height: '28px',
                              borderRadius: '6px',
                              backgroundColor: c,
                              cursor: 'pointer',
                              outline: selectedColor === c ? '2px solid #141414' : 'none',
                              outlineOffset: '2px',
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-12 w-80 sm-w-90">
                    <p className="mini-text text-dark font-500 uppercase mb-4">Quantity</p>
                    <Fields type="quantity" value={quantity} onChange={(val) => setQuantity(Math.max(1, Number(val) || 1))} min={1} />
                  </div>

                  <div className="grid-cols-2 gap-12 w-80 mt-12">
                    <Button onClick={handleAddToCart} text="Add To Cart" version="v3" bg="tertiary" color="dark" />
                    <Button onClick={handleBuyNow} text="Buy It Now" version="v3" bg="primary" color="white" />
                  </div>
                </div>

                <div className="pr-10 sm-pr-1 mt-10">
                  <Tab tabs={DETAIL_TABS} activeTab={activeDetailTab} onChange={setActiveDetailTab} version="v1" />

                  <div className="mt-16">
                    {activeDetailTab === 'specifications' && (
                      <div>
                        <div className="grid-cols-2 sm-grid-cols-1" style={{ columnGap: '28px', rowGap: '2px' }}>
                          {(productDetailTabs.specifications?.rows || []).map((row, idx) => (
                            <div key={idx} className="flex items-center justify-between py-10" style={{ borderBottom: '1px dashed #e5e7eb', gap: '12px' }}>
                              <span className="small-text text-gray font-400">{row.label}</span>
                              <span className="small-text text-dark font-600 text-right">{row.value}</span>
                            </div>
                          ))}
                        </div>

                        {(productDetailTabs.specifications?.grades || []).length > 0 && (
                          <div className="mt-20">
                            <p className="text-gray font-600 uppercase mb-10" style={{ fontSize: '11px', letterSpacing: '0.06em' }}>Grades</p>
                            <div className="flex flex-wrap gap-8">
                              {productDetailTabs.specifications.grades.map((grade, gIdx) => {
                                const isHighlighted = selectedGrades.includes(gIdx);
                                return (
                                  <button
                                    key={gIdx}
                                    type="button"
                                    onClick={() => handleToggleGrade(gIdx)}
                                    className="mini-text font-500 cursor-pointer transition-colors"
                                    style={{
                                      padding: '6px 14px',
                                      borderRadius: '999px',
                                      border: isHighlighted ? '1px solid #fecaca' : '1px solid #e5e7eb',
                                      backgroundColor: isHighlighted ? '#fef2f2' : '#f8fafc',
                                      color: isHighlighted ? 'var(--primary)' : '#374151',
                                    }}
                                  >
                                    {grade}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {(productDetailTabs.specifications?.standards || []).length > 0 && (
                          <div className="mt-20">
                            <p className="text-gray font-600 uppercase mb-10" style={{ fontSize: '11px', letterSpacing: '0.06em' }}>Standards</p>
                            <div className="flex flex-wrap gap-8">
                              {productDetailTabs.specifications.standards.map((std, sIdx) => (
                                <span key={sIdx} className="mini-text font-500 text-dark" style={{ padding: '6px 14px', borderRadius: '999px', backgroundColor: '#f3f4f6', border: '1px solid #e5e7eb' }}>
                                  {std}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {activeDetailTab === 'details' && (
                      <div>
                        <div className="flex flex-column gap-12">
                          {(productDetailTabs.productDetails?.bullets || []).map((b, bIdx) => (
                            <div key={bIdx} className="flex items-start gap-12">
                              <span className="flex items-center justify-center rounded-5 icon bg-light-primary">
                                <Icon name="Check" width="12" height="12" stroke="var(--primary)" strokeWidth="2.5" />
                              </span>
                              <p className="small-text text-dark font-400 w-90">
                                <strong className="text-dark font-600">{b.lead}</strong> {b.text}
                              </p>
                            </div>
                          ))}
                        </div>

                        {productDetailTabs.productDetails?.note && (
                          <div className="mt-20 flex items-start gap-10 p-10 rounded-5 bg-light-warning">
                            <Icon name="Info" width="16" height="16" stroke="var(--warning)" className="mt-2" />
                            <p className="small-text text-gray font-400 w-90">{productDetailTabs.productDetails.note}</p>
                          </div>
                        )}
                      </div>
                    )}

                    {activeDetailTab === 'materials' && (
                      <div className="grid-cols-3 sm-grid-cols-1 gap-12">
                        {(productDetailTabs.materialsCare || []).map((card, cIdx) => (
                          <div key={cIdx} className="p-14 rounded-5 bg-forth">
                            <div className="icon-lg bg-primary rounded-20">
                              <Icon name={card.icon} width="18" height="18" stroke="var(--white)" />
                            </div>
                            <h5 className="mid-text font-500 text-dark pt-9">{card.title}</h5>
                            <p className="mini-text font-400 text-gray mt-3">{card.text}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="pl-10 sm-pl-1 w-90 sm-w-full mt-14">
                  <div className="flex gap-10 items-center">
                    <p className="small-text text-gray font-500">Share:</p>
                    <div className="flex gap-10 items-center">
                      {SHARE_PLATFORMS.map((iconName) => (
                        <div
                          key={iconName}
                          onClick={() => handleShare(iconName)}
                          className="cursor-pointer hover:opacity-80 flex items-center justify-center p-6 bg-forth rounded-full transition-all"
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

                  {trendingProducts.length > 0 && (
                    <>
                      <h3 className="title-text text-muted text-dark font-600 uppercase mt-16">Trending Products</h3>
                      <div className="grid-cols-3 sm-grid-cols-2 gap-12 mt-12">
                        {trendingProducts.map((p) => {
                          const tName = p.productName || p.name || p.title || 'Product';
                          const tSlug = slugify(tName) || p.id || p._id;
                          const tPrice = p.priceFormatted || (p.rawPrice ? `₹${p.rawPrice}` : p.price);
                          return (
                            <div key={p.id || p._id} className="cursor-pointer" onClick={() => navigate(`/product/${tSlug}`, { state: { product: p } })}>
                              <div className="rounded-10 overflow-hidden h-200">
                                <Image src={resolveImagePath(p.image)} alt={tName} className="w-full h-full object-cover flex" />
                              </div>
                              <h4 className="headmini-text text-dark font-600 mt-8 line-clamp1">{tName}</h4>
                              {isPrice && tPrice && <p className="mini-text text-gray font-600 mt-2">{tPrice}</p>}
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              </div>

              <ProductSpecify currentProduct={product} />
            </>
          )}

          <Modal isOpen={isPackagingModalOpen} onClose={() => setIsPackagingModalOpen(false)} title="Packaging Demonstration" size="lg">
            <div className="rounded-10 overflow-hidden bg-dark">
              <Image src="Packaging.mp4" controls autoPlay className="w-full h-400 sm-h-250 object-contain" />
            </div>
          </Modal>
        </div>
      </Container>
    </>
  );
};

export default memo(ProductDetail);
