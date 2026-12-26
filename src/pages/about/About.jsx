import React, { lazy, Suspense, memo } from 'react';
import Container from '../../components/common/Container';
import LazySection from '../../components/common/LazySection';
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

const SECTIONS = [
  { id: 'about-main', Component: AboutSection, isEager: true, containerStyle: { background: 'var(--forth)' } },
  { id: 'about-detail', Component: DetailSection, minHeight: '360px' },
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
  },
];

const About = () => (
  <>
    <SEO page="about" breadcrumbs={BREADCRUMBS} />
    <Banner title="About Us" desc="Quality, Precision & Trusted Supply Partner" breadcrumbs={BREADCRUMBS} />
    {SECTIONS.map(({ id, Component, isEager, minHeight = '200px', containerClass, containerStyle }) => {
      const inner = (
        <Suspense fallback={<div className="w-full" style={{ minHeight }} />}>
          <Container className={containerClass} style={containerStyle}>
            <Component />
          </Container>
        </Suspense>
      );
      return isEager ? (
        <React.Fragment key={id}>{inner}</React.Fragment>
      ) : (
        <LazySection key={id} placeholderHeight={minHeight} placeholder={<div className="w-full" style={{ minHeight }} />}>
          {inner}
        </LazySection>
      );
    })}
  </>
);

export default memo(About);
