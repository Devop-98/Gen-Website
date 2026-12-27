import React, { lazy, Suspense, memo } from 'react';
import Container from '../../components/common/Container';
import LazySection from '../../components/common/LazySection';
import Skeleton from '../../components/common/Skeleton';
import Banner from '../../components/layout/generic/Banner';
import SEO from '../../seo';
import { carpetPatchBanner } from '../../utils';

const AboutSection = lazy(() => import('../home/sections/AboutSection'));
const DetailSection = lazy(() => import('./sections/DetailSection'));
const PatchSection = lazy(() => import('../home/sections/PatchSection'));

const BREADCRUMBS = [
  { label: 'Home', path: '/' },
  { label: 'About Us', path: '/about' },
];

const ABOUT_SECTIONS = [
  {
    id: 'about-main',
    Component: AboutSection,
    isEager: true,
    containerStyle: { background: 'var(--forth)' },
    skeleton: <Skeleton variant="split" className="py-50" />,
  },
  {
    id: 'about-detail',
    Component: DetailSection,
    minHeight: '360px',
    skeleton: <Skeleton variant="array-card" count={4} className="grid-cols-2 sm-grid-cols-1 gap-16 py-50" imageHeight="80px" />,
  },
  {
    id: 'patch',
    Component: PatchSection,
    minHeight: '300px',
    containerClass: 'relative z-10',
    containerStyle: {
      backgroundImage: `linear-gradient(90deg, rgba(10, 15, 25, 0.94) 0%, rgba(10, 15, 25, 0.82) 50%, rgba(10, 15, 25, 0.45) 100%), url(${carpetPatchBanner})`,
      backgroundPosition: 'center',
      backgroundSize: 'cover',
      backgroundRepeat: 'no-repeat',
      backgroundAttachment: 'fixed',
    },
    skeleton: <Skeleton variant="banner" height="280px" theme="translucent" className="my-20" />,
  },
];

const About = () => (
  <>
    <SEO page="about" breadcrumbs={BREADCRUMBS} />
    <Banner title="About Us" desc="Quality, Precision & Trusted Supply Partner" breadcrumbs={BREADCRUMBS} />
    {ABOUT_SECTIONS.map(({ id, Component, isEager, minHeight = '200px', containerClass, containerStyle, skeleton }) => {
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
        <LazySection key={id} placeholderHeight={minHeight} placeholder={<Container className={containerClass} style={containerStyle}>{skeleton}</Container>}>
          {content}
        </LazySection>
      );
    })}
  </>
);

export default memo(About);
