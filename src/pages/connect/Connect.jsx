import React, { lazy, Suspense, memo } from 'react';
import LazySection from '../../components/common/LazySection';
import Container from '../../components/common/Container';
import Skeleton from '../../components/common/Skeleton';
import Banner from '../../components/layout/generic/Banner';
import SEO from '../../seo';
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
];

const Connect = () => (
  <>
    <SEO page="connect" breadcrumbs={BREADCRUMBS} />
    <Banner title="Connect Us" desc="Get In Touch With Us" breadcrumbs={BREADCRUMBS} />
    {CONNECT_SECTIONS.map(({ id, Component, isEager, minHeight, containerClass, containerStyle, skeleton }) => {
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

export default memo(Connect);
