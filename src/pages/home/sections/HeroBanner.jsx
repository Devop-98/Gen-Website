import React from 'react';
import { useNavigate } from 'react-router-dom';

import Image from '../../../components/common/Image';
import Button from '../../../components/common/Button';
import { ShrinkingHeadline } from '../../../components/common/animation';

import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay } from 'swiper/modules';
import 'swiper/css';

const SLIDES = [
    {
        id: 1,
        tag: 'Industrial Precision',
        title: 'High-Grade Metals & Vinyl Solutions',
        buttonText: 'Explore Collection',
        path: '/product',
        image: 'https://images.unsplash.com/photo-1565793298595-6a879b1d9492?auto=format&fit=crop&w=1200&fm=webp&q=75',
        alt: 'High-Grade Metals and Industrial Manufacturing',
    },
    {
        id: 2,
        tag: 'Global Supply Chain',
        title: 'Built for Commercial Reliability',
        buttonText: 'Request a Quote',
        path: '/connect',
        image: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1200&fm=webp&q=75',
        alt: 'Global Logistics and Warehouse Supply',
    },
];

const HeroSlider = React.memo(({ onNavigate }) => {
    const swiperRef = React.useRef(null);
    const [activeIndex, setActiveIndex] = React.useState(0);

    const handleSwiper = React.useCallback((instance) => {
        swiperRef.current = instance;
    }, []);

    const handleSlideChange = React.useCallback((s) => {
        setActiveIndex(s.realIndex ?? s.activeIndex ?? 0);
    }, []);

    const goPrev = React.useCallback(() => {
        const s = swiperRef.current;
        if (s && !s.destroyed) s.slidePrev();
    }, []);

    const goNext = React.useCallback(() => {
        const s = swiperRef.current;
        if (s && !s.destroyed) s.slideNext();
    }, []);

    const goToSlide = React.useCallback((idx) => {
        const s = swiperRef.current;
        if (!s || s.destroyed) return;
        if (s.params.loop) s.slideToLoop(idx);
        else s.slideTo(idx);
    }, []);

    return (
        <div className="w-full relative overflow-hidden hero-banner">
            <Swiper
                onSwiper={handleSwiper}
                onSlideChange={handleSlideChange}
                onRealIndexChange={handleSlideChange}
                modules={[Autoplay]}
                slidesPerView={1}
                loop={SLIDES.length > 1}
                autoplay={{ delay: 4500, disableOnInteraction: false, pauseOnMouseEnter: true }}
                speed={600}
                className="w-full h-full overflow-hidden hero-swiper"
                style={{ height: '100%' }}
            >
                {SLIDES.map((slide, idx) => {
                    const TitleTag = idx === 0 ? 'h1' : 'h2';
                    const smallImg = slide.image.replace('w=1200', 'w=640');
                    return (
                    <SwiperSlide key={slide.id} style={{ height: '100%' }}>
                        <div className="w-full relative overflow-hidden cursor-pointer h-full" onClick={() => onNavigate(slide.path)}>
                            <Image
                                src={slide.image}
                                srcSet={`${smallImg} 640w, ${slide.image} 1200w`}
                                sizes="100vw"
                                alt={slide.alt}
                                width={1200}
                                height={675}
                                aspectRatio="auto"
                                className="w-full h-full object-cover flex filter-b3"
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                loading={idx === 0 ? 'eager' : 'lazy'}
                                fetchPriority={idx === 0 ? 'high' : undefined}
                                decoding={idx === 0 ? 'sync' : 'async'}
                            />
                            <div className="absolute top-0 left-0 h-full w-full flex items-end">
                                <div className='w-full flex items-end px-50 py-90'>
                                    <div className="w-60">
                                        <p className="text-white font-400 headpara-text uppercase">{slide.tag}</p>
                                        <ShrinkingHeadline as={TitleTag} minScale={0.92} className="text-white font-500 large-text uppercase mt-6">{slide.title}</ShrinkingHeadline>
                                    </div>
                                    <div className="w-40 flex justify-end">
                                        <Button
                                            text={slide.buttonText}
                                            version="v1"
                                            bg="white"
                                            color="dark"
                                            className="rounded-5"
                                            onClick={(e) => { e?.stopPropagation?.(); onNavigate(slide.path); }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </SwiperSlide>
                    );
                })}
            </Swiper>

            <div className="absolute left-0 w-full flex items-center justify-center gap-16" style={{ bottom: '24px', zIndex: 20, userSelect: 'none' }}>
                <Button
                    aria-label="Previous slide"
                    icon="ChevronLeft"
                    version="icon"
                    bg="transparent"
                    color="#ffffff"
                    iconWidth="16"
                    iconHeight="16"
                    iconStrokeWidth="2.5"
                    className="p-6"
                    style={{ opacity: 0.9 }}
                    onClick={goPrev}
                />
                <div className="flex items-center gap-4">
                    {SLIDES.map((slide, idx) => {
                        const isActive = idx === activeIndex;
                        return (
                            <button
                                key={slide.id}
                                type="button"
                                aria-label={`Go to slide ${idx + 1}`}
                                onClick={() => goToSlide(idx)}
                                className="cursor-pointer flex items-center justify-center bg-transparent border-0"
                                style={{ minWidth: '24px', minHeight: '24px', padding: '8px 4px', margin: 0, flexShrink: 0 }}
                            >
                                <span
                                    aria-hidden="true"
                                    style={{
                                        display: 'block',
                                        width: isActive ? '34px' : '7px',
                                        height: isActive ? '5px' : '7px',
                                        borderRadius: '999px',
                                        backgroundColor: isActive ? '#ffffff' : 'rgba(255, 255, 255, 0.55)',
                                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                    }}
                                />
                            </button>
                        );
                    })}
                </div>
                <Button
                    aria-label="Next slide"
                    icon="ChevronRight"
                    version="icon"
                    bg="transparent"
                    color="#ffffff"
                    iconWidth="16"
                    iconHeight="16"
                    iconStrokeWidth="2.5"
                    className="p-6"
                    style={{ opacity: 0.9 }}
                    onClick={goNext}
                />
            </div>
        </div>
    );
});
HeroSlider.displayName = 'HeroSlider';

const HeroBanner = React.memo(() => {
    const navigate = useNavigate();
    const handleNavigate = React.useCallback((path) => navigate(path), [navigate]);

    return (
        <div className="w-full">
            <HeroSlider onNavigate={handleNavigate} />
        </div>
    );
});
HeroBanner.displayName = 'HeroBanner';

export default HeroBanner;
