import React, { lazy, Suspense, memo } from 'react';
import LazySection from '../../components/common/LazySection';
import Container from '../../components/common/Container';
import Skeleton from '../../components/common/Skeleton';
import SEO from '../../seo/seoConfig';
import { useVendorConfig } from '../../feature';
import { carpetPatchBanner } from '../../utils';
import HeroBanner from './sections/HeroBanner';

const CategorySection = lazy(() => import('./sections/CategorySection'));
const ProductSection = lazy(() => import('./sections/ProductSection'));
const AboutSection = lazy(() => import('./sections/AboutSection'));
const PatchSection = lazy(() => import('./sections/PatchSection'));
const TrendingSection = lazy(() => import('./sections/TrendingSection'));
const OfferSection = lazy(() => import('./sections/OfferSection'));

const PATCH_STYLE = {
  backgroundImage: `linear-gradient(90deg, rgba(10, 15, 25, 0.94) 0%, rgba(10, 15, 25, 0.82) 50%, rgba(10, 15, 25, 0.45) 100%), url(${carpetPatchBanner})`,
  backgroundPosition: 'center',
  backgroundSize: 'cover',
  backgroundRepeat: 'no-repeat',
  backgroundAttachment: 'fixed',
};

const FORTH_STYLE = { background: 'var(--forth)' };
const SKELETON_PATCH_STYLE = { background: 'var(--forth)', borderTop: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0' };

const HOME_SECTIONS = [
  { id: 'hero', Component: HeroBanner, isEager: true, isContainer: false, skeleton: <Skeleton variant="hero" /> },
  {
    id: 'category',
    Component: CategorySection,
    minHeight: '280px',
    skeleton: <Skeleton variant="category" count={6} />,
  },
  {
    id: 'product',
    Component: ProductSection,
    minHeight: '360px',
    containerStyle: FORTH_STYLE,
    skeleton: <Skeleton variant="product-row" rows={2} count={5} />,
  },
  {
    id: 'about',
    Component: AboutSection,
    minHeight: '400px',
    skeleton: <Skeleton variant="split" className="py-60" />,
  },
  {
    id: 'patch',
    Component: PatchSection,
    minHeight: '300px',
    containerClass: 'relative z-10',
    containerStyle: PATCH_STYLE,
    skeletonStyle: SKELETON_PATCH_STYLE,
    skeleton: <Skeleton variant="patch" />,
  },
  {
    id: 'trending',
    Component: TrendingSection,
    minHeight: '360px',
    containerStyle: FORTH_STYLE,
    skeleton: <Skeleton variant="trending" count={5} />,
  },
  {
    id: 'offer',
    Component: OfferSection,
    minHeight: '360px',
    skeleton: <Skeleton variant="offer" count={3} />,
  },
];

const Home = () => {
  const { flags } = useVendorConfig();
  return (
    <>
      <SEO page="home" />
      {HOME_SECTIONS.map(({ id, Component, isEager, minHeight = '200px', isContainer = true, containerClass, containerStyle, skeletonStyle, skeleton }) => {
        const placeholder = isContainer ? (
          <Container className={containerClass} style={flags.SKELETON ? (skeletonStyle || containerStyle) : containerStyle}>{skeleton}</Container>
        ) : (
          skeleton
        );
        if (flags.SKELETON) return <React.Fragment key={id}>{placeholder}</React.Fragment>;
        const inner = isEager ? <Component /> : <Suspense fallback={skeleton}>{<Component />}</Suspense>;
        const content = isContainer ? <Container className={containerClass} style={containerStyle}>{inner}</Container> : inner;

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

export default memo(Home);
