import React, { lazy, Suspense, memo } from 'react';
import Container from '../../components/common/Container';
import LazySection from '../../components/common/LazySection';
import Skeleton from '../../components/common/Skeleton';
import Banner from '../../components/layout/generic/Banner';
import SEO from '../../seo/seoConfig';
import { useVendorConfig } from '../../feature';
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
    skeleton: <Skeleton variant="split" className="py-60" />,
  },
  {
    id: 'about-detail',
    Component: DetailSection,
    minHeight: '360px',
    skeleton: <Skeleton variant="about-highlights" />,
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
    skeletonStyle: { background: 'var(--forth)', borderTop: '1px solid #e2e8f0' },
    skeleton: <Skeleton variant="patch" />,
  },
];

const About = () => {
  const { flags } = useVendorConfig();
  return (
    <>
      <SEO page="about" breadcrumbs={BREADCRUMBS} />
      <Banner title="About Us" desc="Quality, Precision & Trusted Supply Partner" breadcrumbs={BREADCRUMBS} />
      {ABOUT_SECTIONS.map(({ id, Component, isEager, minHeight = '200px', containerClass, containerStyle, skeletonStyle, skeleton }) => {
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
          <LazySection key={id} placeholderHeight={minHeight} placeholder={placeholder}>
            {content}
          </LazySection>
        );
      })}
    </>
  );
};

export default memo(About);
