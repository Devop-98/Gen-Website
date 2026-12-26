import React from 'react';
import { useNavigate } from 'react-router-dom';

import Image from '../../../components/common/Image';
import Container from '../../../components/common/Container';
import Button from '../../../components/common/Button';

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
        image: 'https://images.unsplash.com/photo-1565793298595-6a879b1d9492?auto=format&fit=crop&w=1600&q=80',
        alt: 'High-Grade Metals and Industrial Manufacturing',
    },
    {
        id: 2,
        tag: 'Global Supply Chain',
        title: 'Built for Commercial Reliability',
        buttonText: 'Request a Quote',
        path: '/connect',
        image: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1600&q=80',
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
        <div className="w-full relative overflow-hidden">
            <Swiper
                onSwiper={handleSwiper}
                onSlideChange={handleSlideChange}
                onRealIndexChange={handleSlideChange}
                modules={[Autoplay]}
                slidesPerView={1}
                loop={SLIDES.length > 1}
                autoplay={{ delay: 4500, disableOnInteraction: false, pauseOnMouseEnter: true }}
                speed={600}
                className="w-full overflow-hidden"
            >
                {SLIDES.map((slide) => (
                    <SwiperSlide key={slide.id}>
                        <div className="w-full relative overflow-hidden cursor-pointer h-100 sm-h-450" onClick={() => onNavigate(slide.path)}>
                            <Image src={slide.image} alt={slide.alt} className="w-full h-full object-cover flex filter-b3" loading="eager" />
                            <div className="absolute top-0 left-0 h-full w-full flex items-end">
                                <div className='w-full flex items-end px-50 py-90'>
                                    <div className="w-60">
                                        <p className="text-white font-400 headpara-text uppercase">{slide.tag}</p>
                                        <h2 className="text-white font-500 large-text uppercase mt-6">{slide.title}</h2>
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
                ))}
            </Swiper>

            <div className="absolute left-0 w-full flex items-center justify-center gap-12 z-10" style={{ bottom: '24px', userSelect: 'none' }}>
                <Button
                    aria-label="Previous"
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
                <div className="flex items-center gap-8">
                    {SLIDES.map((slide, idx) => {
                        const isActive = idx === activeIndex;
                        return (
                            <Button
                                key={slide.id}
                                aria-label={`Slide ${idx + 1}`}
                                version="none"
                                bg={isActive ? '#ffffff' : 'rgba(255, 255, 255, 0.5)'}
                                style={{
                                    width: isActive ? '36px' : '7px',
                                    height: isActive ? '4px' : '7px',
                                    borderRadius: isActive ? '999px' : '50%',
                                    padding: 0,
                                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                }}
                                onClick={() => goToSlide(idx)}
                            />
                        );
                    })}
                </div>
                <Button
                    aria-label="Next"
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
