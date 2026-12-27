import React, { lazy, Suspense, memo } from 'react';
import LazySection from '../../components/common/LazySection';
import Container from '../../components/common/Container';
import Skeleton from '../../components/common/Skeleton';
import SEO from '../../seo';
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

const HOME_SECTIONS = [
  { id: 'hero', Component: HeroBanner, isEager: true, isContainer: false },
  {
    id: 'category',
    Component: CategorySection,
    minHeight: '280px',
    skeleton: <Skeleton variant="array-card" count={6} className="grid-cols-6 sm-grid-cols-3 gap-12 py-40" imageHeight="100px" />,
  },
  {
    id: 'product',
    Component: ProductSection,
    minHeight: '360px',
    containerStyle: FORTH_STYLE,
    skeleton: <Skeleton variant="array-card" count={4} className="py-30" imageHeight="220px" />,
  },
  {
    id: 'about',
    Component: AboutSection,
    minHeight: '400px',
    skeleton: <Skeleton variant="split" className="py-50" />,
  },
  {
    id: 'patch',
    Component: PatchSection,
    minHeight: '300px',
    containerClass: 'relative z-10',
    containerStyle: PATCH_STYLE,
    skeleton: <Skeleton variant="banner" height="280px" theme="translucent" className="my-20" />,
  },
  {
    id: 'trending',
    Component: TrendingSection,
    minHeight: '360px',
    containerStyle: FORTH_STYLE,
    skeleton: <Skeleton variant="array-card" count={4} className="py-40" imageHeight="240px" />,
  },
  {
    id: 'offer',
    Component: OfferSection,
    minHeight: '360px',
    skeleton: <Skeleton variant="array-card" count={3} className="grid-cols-3 sm-grid-cols-1 gap-12 py-40" imageHeight="320px" />,
  },
];

const Home = () => (
  <>
    <SEO page="home" />
    {HOME_SECTIONS.map(({ id, Component, isEager, minHeight = '200px', isContainer = true, containerClass, containerStyle, skeleton }) => {
      const placeholder = isContainer ? (
        <Container className={containerClass} style={containerStyle}>{skeleton}</Container>
      ) : (
        skeleton
      );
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

export default memo(Home);
