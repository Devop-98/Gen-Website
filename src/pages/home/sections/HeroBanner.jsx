import React, { memo, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay } from 'swiper/modules';
import 'swiper/css';

import Image from '../../../components/common/Image';
import Button from '../../../components/common/Button';
import { configData } from '../../../utils/apiData';

const CATEGORIES = [
    { id: 'steel-coils', name: 'Steel Coils', image: 'https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?auto=format&fit=crop&w=600&q=80', path: '/product?category=Steel%20Coils' },
    { id: 'alloy-sheets', name: 'Alloy Sheets', image: 'https://images.unsplash.com/photo-1535813547-99c456a41d4a?auto=format&fit=crop&w=600&q=80', path: '/product?category=Alloy%20Sheets' },
    { id: 'pvc-curtains', name: 'PVC Curtains', image: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=600&q=80', path: '/product?category=PVC%20Curtains' },
    { id: 'industrial-pipes', name: 'Metal Pipes', image: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80', path: '/product?category=Metal%20Pipes' },
    { id: 'fasteners', name: 'Brackets', image: 'https://images.unsplash.com/photo-1530124566582-a618bc2615dc?auto=format&fit=crop&w=600&q=80', path: '/product?category=Brackets' },
    { id: 'freight', name: 'Logistics', image: 'https://images.unsplash.com/photo-1578575437130-527eed3abbec?auto=format&fit=crop&w=600&q=80', path: '/product?category=Logistics' },
];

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

const HeroSlider = memo(({ onNavigate }) => {
    const [swiper, setSwiper] = useState(null);
    const [activeIndex, setActiveIndex] = useState(0);

    const handleSlideChange = useCallback((s) => setActiveIndex(s.realIndex), []);

    return (
        <div className="w-full relative overflow-hidden">
            <Swiper
                onSwiper={setSwiper}
                onSlideChange={handleSlideChange}
                modules={[Autoplay]}
                slidesPerView={1}
                loop
                autoplay={{ delay: 4500, disableOnInteraction: false, pauseOnMouseEnter: true }}
                speed={600}
                className="w-full overflow-hidden"
            >
                {SLIDES.map((slide) => (
                    <SwiperSlide key={slide.id}>
                        <div className="w-full relative overflow-hidden cursor-pointer h-600" onClick={() => onNavigate(slide.path)}>
                            <Image src={slide.image} alt={slide.alt} className="w-full h-full object-cover flex filter-b4" loading="eager" />
                            <div className="absolute top-0 left-0 w-full h-full flex items-center justify-center">
                                <div className="pt-30 sm-pt-20">
                                    <p className="text-white font-500 headpara-text uppercase text-center">{slide.tag}</p>
                                    <h2 className="text-white font-600 large-text uppercase mt-2 text-center">{slide.title}</h2>
                                    <Button
                                        text={slide.buttonText}
                                        version="v1"
                                        bg="white"
                                        color="dark"
                                        className="rounded-30 font-500 mx-auto flex mt-16"
                                        onClick={(e) => { e?.stopPropagation?.(); onNavigate(slide.path); }}
                                    />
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
                    onClick={() => swiper?.slidePrev()}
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
                                onClick={() => swiper?.slideToLoop(idx)}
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
                    onClick={() => swiper?.slideNext()}
                />
            </div>
        </div>
    );
});
HeroSlider.displayName = 'HeroSlider';

const CategorySection = memo(({ onNavigate, className = '' }) => (
    <div className={`grid-cols-6 md-grid-cols-4 sm-grid-cols-2 gap-12 w-full ${className}`}>
        {CATEGORIES.map((cat) => (
            <div key={cat.id} onClick={() => onNavigate(cat.path)} className="bg-white rounded-5 p-10 cursor-pointer">
                <Image src={cat.image} alt={cat.name} className="object-cover flex w-full h-150 bg-forth bordb" loading="lazy" />
                <div className="flex items-center justify-between w-full mt-6">
                    <p className="font-500 para-text text-dark">{cat.name}</p>
                    <Button
                        aria-label={cat.name}
                        icon="ChevronRight"
                        version="icon"
                        variant="outline"
                        border="tertiary"
                        bg="transparent"
                        color="gray"
                        className="rounded-30"
                        onClick={(e) => { e?.stopPropagation?.(); onNavigate(cat.path); }}
                    />
                </div>
            </div>
        ))}
    </div>
));
CategorySection.displayName = 'CategorySection';

const HeroBanner = memo(() => {
    const navigate = useNavigate();
    const handleNavigate = useCallback((path) => navigate(path), [navigate]);

    const heroConfig = configData?.HeroBanner?.[0] || configData?.HeroBanner || {};
    const heroBannerCat = Boolean(heroConfig.HeroBannerCat);
    const catShow = heroConfig.CatShow !== false;

    return (
        <div className="w-full">
            {catShow && heroBannerCat && <CategorySection onNavigate={handleNavigate} className="mb-15" />}
            <HeroSlider onNavigate={handleNavigate} />
            {catShow && !heroBannerCat && <CategorySection onNavigate={handleNavigate} className="mt-15" />}
        </div>
    );
});
HeroBanner.displayName = 'HeroBanner';

export default HeroBanner;
