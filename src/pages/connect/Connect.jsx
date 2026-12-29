import React, { lazy, Suspense, memo } from 'react';
import LazySection from '../../components/common/LazySection';
import Container from '../../components/common/Container';
import Skeleton from '../../components/common/Skeleton';
import Banner from '../../components/layout/generic/Banner';
import SEO from '../../seo/seoConfig';
import { useVendorConfig } from '../../feature';
import { metalPatchBanner } from '../../utils';

const DetailSection = lazy(() => import('./sections/DetailSection'));
const PatchSection = lazy(() => import('../home/sections/PatchSection'));

const PATCH_STYLE = {
  backgroundImage: `linear-gradient(90deg, rgba(10, 15, 25, 0.94) 0%, rgba(10, 15, 25, 0.82) 50%, rgba(10, 15, 25, 0.45) 100%), url(${metalPatchBanner})`,
  backgroundPosition: 'center',
  backgroundSize: 'cover',
  backgroundRepeat: 'no-repeat',
  backgroundAttachment: 'fixed',
};

const BREADCRUMBS = [
  { label: 'Home', path: '/' },
  { label: 'Connect Us', path: '/connect' },
];

const CONNECT_SECTIONS = [
  {
    id: 'detailsection',
    Component: DetailSection,
    isEager: true,
    minHeight: '500px',
    skeleton: <Skeleton variant="connect" />,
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

const Connect = () => {
  const { flags } = useVendorConfig();
  return (
    <>
      <SEO page="connect" breadcrumbs={BREADCRUMBS} />
      <Banner title="Connect Us" desc="Get In Touch With Us" breadcrumbs={BREADCRUMBS} />
      {CONNECT_SECTIONS.map(({ id, Component, isEager, minHeight, containerClass, containerStyle, skeletonStyle, skeleton }) => {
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

export default memo(Connect);
