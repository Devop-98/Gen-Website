import React, { lazy, Suspense, memo } from 'react';
import LazySection from '../../components/common/LazySection';
import Container from '../../components/common/Container';
import Skeleton from '../../components/common/Skeleton';
import Banner from '../../components/layout/generic/Banner';
import SEO from '../../seo/seoConfig';
import { useVendorConfig } from '../../feature';
import { metalPatchBanner } from '../../utils';

const DetailSection = lazy(() => import('./sections/DetailSection'));
const TrendingSection = lazy(() => import('../home/sections/TrendingSection'));
const PatchSection = lazy(() => import('../home/sections/PatchSection'));

const PATCH_STYLE = {
  backgroundImage: `linear-gradient(90deg, rgba(10, 15, 25, 0.94) 0%, rgba(10, 15, 25, 0.82) 50%, rgba(10, 15, 25, 0.45) 100%), url(${metalPatchBanner})`,
  backgroundPosition: 'center',
  backgroundSize: 'cover',
  backgroundRepeat: 'no-repeat',
  backgroundAttachment: 'fixed',
};

const FORTH_STYLE = { background: 'var(--forth)' };

const BREADCRUMBS = [
  { label: 'Home', path: '/' },
  { label: 'Cart', path: '/cart' },
];

const CART_SECTIONS = [
  {
    id: 'detail',
    Component: DetailSection,
    isEager: true,
    minHeight: '420px',
    containerStyle: FORTH_STYLE,
    skeleton: <Skeleton variant="cart" />,
  },
  {
    id: 'trending',
    Component: TrendingSection,
    minHeight: '360px',
    skeleton: <Skeleton variant="trending" count={5} />,
  },
  {
    id: 'patch',
    Component: PatchSection,
    minHeight: '300px',
    containerClass: 'relative z-10',
    containerStyle: PATCH_STYLE,
    skeletonStyle: { background: 'var(--forth)', borderTop: '1px solid #e2e8f0' },
    skeleton: <Skeleton variant="patch" />,
  },
];

const Cart = () => {
  const { flags } = useVendorConfig();
  return (
    <>
      <SEO page="cart" breadcrumbs={BREADCRUMBS} />
      <Banner title="Shopping Cart" desc="Review your items and complete your Cash on Delivery order" breadcrumbs={BREADCRUMBS} />
      {CART_SECTIONS.map(({ id, Component, isEager, minHeight, containerClass, containerStyle, skeletonStyle, skeleton }) => {
        const placeholder = <Container className={containerClass} style={flags.SKELETON ? (skeletonStyle || containerStyle) : containerStyle}>{skeleton}</Container>;
        if (flags.SKELETON) return <React.Fragment key={id}>{placeholder}</React.Fragment>;
        const content = (
          <Container className={containerClass} style={containerStyle}>
            <Suspense fallback={skeleton}>
              <Component />
            </Suspense>
          </Container>
        );
        return isEager ? (
          <React.Fragment key={id}>{content}</React.Fragment>
        ) : (
          <LazySection key={id} placeholderHeight={minHeight} rootMargin="300px" placeholder={placeholder}>
            {content}
          </LazySection>
        );
      })}
    </>
  );
};

export default memo(Cart);
