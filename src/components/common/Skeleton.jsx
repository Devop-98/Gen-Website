import React from "react";

const THEMES = {
    light: { bg: "#e2e8f0", card: "#ffffff", grad: "linear-gradient(90deg, #e2e8f0 25%, #f1f5f9 50%, #e2e8f0 75%)" },
    dark: { bg: "#1e293b", card: "#0f172a", grad: "linear-gradient(90deg, #1e293b 25%, #334155 50%, #1e293b 75%)" },
    adaptive: { bg: "rgba(0,0,0,0.08)", card: "rgba(255,255,255,0.05)", grad: "linear-gradient(90deg, rgba(0,0,0,0.08) 25%, rgba(0,0,0,0.15) 50%, rgba(0,0,0,0.08) 75%)" },
    translucent: { bg: "rgba(255,255,255,0.22)", card: "rgba(255,255,255,0.06)", grad: "linear-gradient(90deg, rgba(255,255,255,0.18) 25%, rgba(255,255,255,0.36) 50%, rgba(255,255,255,0.18) 75%)" },
};

const ANIMATIONS = {
    shimmer: "sk-shimmer 1.5s infinite linear",
    pulse: "sk-pulse 1.5s infinite ease-in-out",
    none: "none",
};

const LINE_WIDTHS = ["100%", "92%", "96%", "65%"];
const SkeletonContext = React.createContext({ theme: "light", animation: "shimmer" });

const BaseSkeleton = React.memo(({ width = "100%", height = "16px", borderRadius = "4px", style = {}, className = "", theme, animation, ...props }) => {
    const ctx = React.useContext(SkeletonContext);
    const activeTheme = theme || ctx.theme;
    const activeAnim = animation || ctx.animation;
    const palette = THEMES[activeTheme] || THEMES.light;

    const baseStyle = React.useMemo(() => ({
        display: "inline-block",
        position: "relative",
        overflow: "hidden",
        verticalAlign: "middle",
        width,
        height,
        borderRadius,
        backgroundColor: activeAnim === "shimmer" ? "transparent" : palette.bg,
        backgroundImage: activeAnim === "shimmer" ? palette.grad : "none",
        backgroundSize: activeAnim === "shimmer" ? "200% 100%" : "auto",
        animation: ANIMATIONS[activeAnim] || "none",
        ...style,
    }), [width, height, borderRadius, activeAnim, palette, style]);

    return <div className={`skeleton-element ${className}`} style={baseStyle} {...props} />;
});
BaseSkeleton.displayName = "BaseSkeleton";

const SectionHeaderSkeleton = React.memo(({ tagWidth = "120px", titleWidth = "48%", subtitleWidth, hasButton = false, buttonWidth = "110px", hasArrows = false }) => (
    <div className="w-full flex items-end justify-between gap-12 flex-wrap">
        <div className="flex-1 min-w-0 flex flex-column gap-8">
            <BaseSkeleton width={tagWidth} height="10px" />
            <BaseSkeleton width={titleWidth} height="24px" />
            {subtitleWidth && <BaseSkeleton width={subtitleWidth} height="13px" />}
        </div>
        {hasButton && <BaseSkeleton width={buttonWidth} height="34px" borderRadius="20px" />}
        {hasArrows && (
            <div className="flex items-center gap-8">
                <BaseSkeleton width="32px" height="32px" borderRadius="50%" />
                <BaseSkeleton width="32px" height="32px" borderRadius="50%" />
            </div>
        )}
    </div>
));
SectionHeaderSkeleton.displayName = "SectionHeaderSkeleton";

const SliderTrackSkeleton = React.memo(() => (
    <div className="w-full flex items-center justify-between gap-12 mt-16">
        <BaseSkeleton width="85%" height="4px" borderRadius="4px" />
        <div className="flex items-center gap-8 flex-shrink-0">
            <BaseSkeleton width="32px" height="32px" borderRadius="50%" />
            <BaseSkeleton width="32px" height="32px" borderRadius="50%" />
        </div>
    </div>
));
SliderTrackSkeleton.displayName = "SliderTrackSkeleton";

const ProductCardSkeleton = React.memo(() => (
    <div className="w-full">
        <div
            className="w-full rounded-5 border-ec bg-white p-12 flex flex-column justify-between"
            style={{ aspectRatio: "1 / 1", boxSizing: "border-box" }}
        >
            <div className="flex justify-end">
                <BaseSkeleton width="62px" height="20px" borderRadius="4px" />
            </div>
            <BaseSkeleton width="100%" height="34px" borderRadius="20px" />
        </div>
        <div className="pt-10 flex flex-column gap-6">
            <BaseSkeleton width="42%" height="10px" />
            <BaseSkeleton width="85%" height="14px" />
            <BaseSkeleton width="84px" height="12px" />
            <BaseSkeleton width="48px" height="14px" />
        </div>
    </div>
));
ProductCardSkeleton.displayName = "ProductCardSkeleton";

const SkeletonCard = React.memo(({ theme, width, height, imageHeight, className = "", style = {} }) => (
    <div
        className={`rounded-5 p-12 border-ec ${className}`}
        style={{ background: (THEMES[theme] || THEMES.light).card, width: width || "100%", height: "auto", boxSizing: "border-box", ...style }}
    >
        <BaseSkeleton height={imageHeight || height || "180px"} borderRadius="6px" />
        <div className="mt-12 flex flex-column gap-8">
            <BaseSkeleton width="35%" height="12px" />
            <BaseSkeleton width="85%" height="18px" />
            <div className="flex flex-column gap-4 mt-4">
                <BaseSkeleton width="100%" height="12px" />
                <BaseSkeleton width="65%" height="12px" />
            </div>
            <div className="flex justify-between items-center mt-10">
                <BaseSkeleton width="30%" height="16px" />
                <BaseSkeleton width="70px" height="28px" borderRadius="4px" />
            </div>
        </div>
    </div>
));
SkeletonCard.displayName = "SkeletonCard";

const Skeleton = React.memo(({
    variant = "text",
    width,
    height,
    borderRadius,
    count,
    rows = 1,
    className = "",
    theme = "light",
    animation = "shimmer",
    style = {},
    imageHeight,
    ...props
}) => {
    const contextValue = React.useMemo(() => ({ theme, animation }), [theme, animation]);

    let content;
    switch (variant) {
        case "hero":
            content = (
                <div
                    className={`w-full relative overflow-hidden flex items-end bg-forth bordb ${className}`.trim()}
                    style={{ height: height || "520px", ...style }}
                >
                    <div className="w-full flex items-end justify-between px-50 py-90 sm-px-16 sm-py-30 gap-12">
                        <div className="w-60 sm-w-full flex flex-column gap-10">
                            <BaseSkeleton width="160px" height="14px" />
                            <BaseSkeleton width="82%" height="36px" />
                            <BaseSkeleton width="58%" height="36px" />
                        </div>
                        <BaseSkeleton width="150px" height="44px" borderRadius="6px" />
                    </div>
                    <div className="absolute bottom-20 w-full flex justify-center gap-8">
                        <BaseSkeleton width="32px" height="32px" borderRadius="50%" />
                        <BaseSkeleton width="32px" height="32px" borderRadius="50%" />
                    </div>
                </div>
            );
            break;

        case "category": {
            const catCount = count !== undefined ? Number(count) : 6;
            content = (
                <div className={`w-full py-50 ${className}`.trim()} style={style}>
                    <SectionHeaderSkeleton tagWidth="110px" titleWidth="52%" subtitleWidth="42%" hasButton buttonWidth="78px" />
                    <div className="w-full grid-cols-6 md-grid-cols-3 sm-grid-cols-2 gap-12 mt-30">
                        {Array.from({ length: catCount }, (_, idx) => (
                            <div key={idx} className="bg-white border-ec rounded-5 p-20 flex flex-column items-center justify-center gap-12">
                                <BaseSkeleton width="72px" height="72px" borderRadius="50%" />
                                <BaseSkeleton width="70%" height="12px" />
                            </div>
                        ))}
                    </div>
                </div>
            );
            break;
        }

        case "product-row":
        case "product_row": {
            const cardCount = count !== undefined ? Number(count) : 5;
            const rowCount = Math.max(1, Number(rows) || 1);
            content = (
                <div className={`w-full py-20 flex flex-column gap-24 ${className}`.trim()} style={style}>
                    {Array.from({ length: rowCount }, (_, rIdx) => (
                        <div key={rIdx} className="w-full py-10">
                            <div className="w-full flex items-center justify-between gap-12 mb-16">
                                <BaseSkeleton width="320px" height="22px" />
                                <div className="flex items-center gap-8">
                                    <BaseSkeleton width="30px" height="30px" borderRadius="50%" />
                                    <BaseSkeleton width="30px" height="30px" borderRadius="50%" />
                                </div>
                            </div>
                            <div className="w-full grid-cols-5 md-grid-cols-3 sm-grid-cols-2 gap-12">
                                {Array.from({ length: cardCount }, (_, idx) => (
                                    <ProductCardSkeleton key={idx} />
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            );
            break;
        }

        case "product-page": {
            const cardCount = count !== undefined ? Number(count) : 5;
            content = (
                <div className={`w-full py-40 ${className}`.trim()} style={style}>
                    <div className="w-full flex items-center justify-between gap-12 pb-16 mb-20 bordb">
                        <BaseSkeleton width="120px" height="36px" borderRadius="20px" />
                        <div className="flex items-center gap-10">
                            <BaseSkeleton width="90px" height="14px" />
                            <BaseSkeleton width="150px" height="36px" borderRadius="20px" />
                        </div>
                    </div>
                    <div className="w-full grid-cols-5 md-grid-cols-3 sm-grid-cols-2 gap-12">
                        {Array.from({ length: cardCount }, (_, idx) => (
                            <ProductCardSkeleton key={idx} />
                        ))}
                    </div>
                </div>
            );
            break;
        }

        case "product-detail":
            content = (
                <div className={`w-full py-50 flex flex-column gap-30 ${className}`.trim()} style={style}>
                    <div className="w-full grid-cols-2 sm-grid-cols-1 gap-20 items-start">
                        <div className="w-full flex items-start gap-12">
                            <div className="w-15 sm-w-25 flex flex-column gap-10">
                                {[0, 1, 2].map((idx) => (
                                    <BaseSkeleton key={idx} width="100%" height="96px" borderRadius="10px" />
                                ))}
                            </div>
                            <div className="w-85 sm-w-75">
                                <BaseSkeleton width="100%" height="460px" borderRadius="10px" />
                            </div>
                        </div>
                        <div className="w-full flex flex-column gap-12">
                            <BaseSkeleton width="30%" height="12px" />
                            <BaseSkeleton width="78%" height="32px" />
                            <BaseSkeleton width="110px" height="22px" />
                            <BaseSkeleton width="90%" height="14px" />
                            <BaseSkeleton width="75%" height="14px" />
                            <BaseSkeleton width="140px" height="38px" borderRadius="6px" className="mt-6" />
                            <div className="grid-cols-2 gap-12 w-80 mt-8">
                                <BaseSkeleton height="44px" borderRadius="30px" />
                                <BaseSkeleton height="44px" borderRadius="30px" />
                            </div>
                            <div className="grid-cols-2 gap-12 mt-16 pt-16 bordt">
                                {[0, 1, 2, 3, 4, 5].map((idx) => (
                                    <BaseSkeleton key={idx} height="18px" />
                                ))}
                            </div>
                        </div>
                    </div>
                    <div className="w-full grid-cols-3 sm-grid-cols-1 gap-12">
                        {[0, 1, 2].map((idx) => (
                            <SkeletonCard key={idx} imageHeight="180px" />
                        ))}
                    </div>
                </div>
            );
            break;

        case "patch":
            content = (
                <div className={`w-full py-90 sm-py-40 ${className}`.trim()} style={style}>
                    <div className="w-75 sm-w-full flex flex-column gap-14">
                        <BaseSkeleton width="190px" height="30px" borderRadius="20px" />
                        <BaseSkeleton width="84%" height="32px" />
                        <BaseSkeleton width="60%" height="32px" />
                        <div className="flex flex-column gap-6 mt-6">
                            <BaseSkeleton width="90%" height="14px" />
                            <BaseSkeleton width="72%" height="14px" />
                        </div>
                        <BaseSkeleton width="160px" height="42px" borderRadius="30px" className="mt-10" />
                    </div>
                </div>
            );
            break;

        case "trending": {
            const cardCount = count !== undefined ? Number(count) : 5;
            content = (
                <div className={`w-full py-50 sm-py-20 ${className}`.trim()} style={style}>
                    <SectionHeaderSkeleton tagWidth="140px" titleWidth="44%" hasButton buttonWidth="135px" />
                    <div className="w-full grid-cols-5 md-grid-cols-3 sm-grid-cols-2 gap-12 mt-20">
                        {Array.from({ length: cardCount }, (_, idx) => (
                            <div
                                key={idx}
                                className="h-350 rounded-10 border-ec bg-white p-12 flex flex-column justify-end gap-10"
                                style={{ boxSizing: "border-box" }}
                            >
                                <BaseSkeleton width="42%" height="11px" />
                                <BaseSkeleton width="82%" height="18px" />
                                <div className="rounded-5 p-10 bg-forth flex items-center justify-between gap-8 mt-4">
                                    <div className="flex items-center gap-8 w-65">
                                        <BaseSkeleton width="34px" height="34px" borderRadius="5px" />
                                        <div className="flex-1 flex flex-column gap-4">
                                            <BaseSkeleton width="90%" height="11px" />
                                            <BaseSkeleton width="55%" height="10px" />
                                        </div>
                                    </div>
                                    <BaseSkeleton width="62px" height="26px" borderRadius="20px" />
                                </div>
                            </div>
                        ))}
                    </div>
                    <SliderTrackSkeleton />
                </div>
            );
            break;
        }

        case "offer": {
            const offerCount = count !== undefined ? Number(count) : 3;
            content = (
                <div className={`w-full py-40 ${className}`.trim()} style={style}>
                    <SectionHeaderSkeleton tagWidth="160px" titleWidth="56%" subtitleWidth="40%" />
                    <div className="w-full grid-cols-3 sm-grid-cols-1 gap-12 mt-30">
                        {Array.from({ length: offerCount }, (_, idx) => (
                            <div
                                key={idx}
                                className="h-350 rounded-10 border-ec bg-forth p-15 flex flex-column justify-between"
                                style={{ boxSizing: "border-box" }}
                            >
                                {idx === 0 ? (
                                    <div className="bg-white rounded-8 border-ec p-12 w-60 ml-auto flex flex-column gap-8">
                                        <BaseSkeleton width="65%" height="14px" />
                                        {[0, 1, 2].map((r) => (
                                            <div key={r} className="flex items-center gap-8">
                                                <BaseSkeleton width="30px" height="30px" borderRadius="5px" />
                                                <div className="flex-1 flex flex-column gap-4">
                                                    <BaseSkeleton width="85%" height="10px" />
                                                    <BaseSkeleton width="45%" height="9px" />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : <div />}
                                <div className="flex justify-end">
                                    <BaseSkeleton width="42px" height="24px" borderRadius="6px" />
                                </div>
                            </div>
                        ))}
                    </div>
                    <SliderTrackSkeleton />
                </div>
            );
            break;
        }

        case "cart":
            content = (
                <div className={`w-full py-40 sm-py-20 ${className}`.trim()} style={style}>
                    <div className="flex items-end justify-between gap-12 mb-20">
                        <div className="flex flex-column gap-6">
                            <BaseSkeleton width="140px" height="28px" />
                            <BaseSkeleton width="60px" height="14px" />
                        </div>
                        <BaseSkeleton width="130px" height="14px" />
                    </div>
                    <div className="w-full flex sm-grid-cols-1 items-start" style={{ gap: "20px" }}>
                        <div className="w-65 sm-w-full flex flex-column gap-12">
                            {[0, 1].map((idx) => (
                                <div key={idx} className="bg-white border-ec rounded-10 p-18 flex items-center justify-between" style={{ gap: "16px" }}>
                                    <div className="flex items-center" style={{ gap: "16px", flex: 1 }}>
                                        <BaseSkeleton width="84px" height="84px" borderRadius="10px" />
                                        <div className="flex flex-column gap-6" style={{ flex: 1 }}>
                                            <BaseSkeleton width="90px" height="10px" />
                                            <BaseSkeleton width="55%" height="16px" />
                                            <BaseSkeleton width="110px" height="12px" />
                                            <BaseSkeleton width="54px" height="12px" className="mt-4" />
                                        </div>
                                    </div>
                                    <div className="flex items-center" style={{ gap: "20px" }}>
                                        <BaseSkeleton width="130px" height="40px" borderRadius="8px" />
                                        <BaseSkeleton width="72px" height="18px" />
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="w-35 sm-w-full bg-white border-ec rounded-10 p-20 flex flex-column gap-12">
                            <div className="flex items-center justify-between">
                                <BaseSkeleton width="130px" height="18px" />
                                <BaseSkeleton width="70px" height="12px" />
                            </div>
                            <BaseSkeleton width="80px" height="14px" />
                            <BaseSkeleton width="160px" height="12px" />
                            <BaseSkeleton width="100%" height="96px" borderRadius="10px" />
                            <BaseSkeleton width="100%" height="14px" />
                            <BaseSkeleton width="100%" height="14px" />
                            <BaseSkeleton width="100%" height="22px" />
                            <BaseSkeleton width="100%" height="56px" borderRadius="10px" />
                            <BaseSkeleton width="100%" height="44px" borderRadius="30px" />
                        </div>
                    </div>
                </div>
            );
            break;

        case "blog-list":
        case "blog-detail": {
            const isDetail = variant === "blog-detail";
            content = (
                <div className={`w-full py-40 flex sm-grid-cols-1 items-start gap-20 ${className}`.trim()} style={style}>
                    <div className="w-30 sm-w-full flex flex-column gap-12">
                        <BaseSkeleton width="100%" height="44px" borderRadius="8px" />
                        <div className="flex flex-column gap-8">
                            <BaseSkeleton width="110px" height="16px" />
                            {[0, 1, 2, 3].map((idx) => (
                                <BaseSkeleton key={idx} width="100%" height="46px" borderRadius="5px" />
                            ))}
                        </div>
                        <div className="flex flex-column gap-10 mt-6">
                            <BaseSkeleton width="130px" height="16px" />
                            {[0, 1, 2].map((idx) => (
                                <div key={idx} className="flex items-center gap-10">
                                    <BaseSkeleton width="76px" height="76px" borderRadius="5px" />
                                    <div className="flex-1 flex flex-column gap-6">
                                        <BaseSkeleton width="45%" height="10px" />
                                        <BaseSkeleton width="85%" height="14px" />
                                        <BaseSkeleton width="70%" height="11px" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="w-70 sm-w-full">
                        {isDetail ? (
                            <div className="w-full flex flex-column gap-14">
                                <BaseSkeleton width="100%" height="360px" borderRadius="10px" />
                                <BaseSkeleton width="75%" height="28px" />
                                <BaseSkeleton width="35%" height="12px" />
                                <BaseSkeleton width="100%" height="14px" />
                                <BaseSkeleton width="96%" height="14px" />
                                <BaseSkeleton width="88%" height="14px" />
                                <BaseSkeleton width="65%" height="14px" />
                            </div>
                        ) : (
                            <div className="w-full grid-cols-2 sm-grid-cols-1 gap-12">
                                {Array.from({ length: count !== undefined ? Number(count) : 4 }, (_, idx) => (
                                    <SkeletonCard key={idx} imageHeight="220px" />
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            );
            break;
        }

        case "about-highlights":
            content = (
                <div className={`w-full py-60 ${className}`.trim()} style={style}>
                    <SectionHeaderSkeleton tagWidth="120px" titleWidth="38%" subtitleWidth="55%" />
                    <div className="w-full grid-cols-2 sm-grid-cols-1 gap-12 mt-30">
                        {[0, 1, 2, 3].map((idx) => (
                            <div key={idx} className="bg-forth rounded-10 p-20 flex items-start gap-14 border-ec">
                                <BaseSkeleton width="40px" height="40px" borderRadius="8px" />
                                <div className="flex-1 flex flex-column gap-8">
                                    <BaseSkeleton width="55%" height="18px" />
                                    <BaseSkeleton width="100%" height="12px" />
                                    <BaseSkeleton width="82%" height="12px" />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            );
            break;

        case "connect":
            content = (
                <div className={`w-full py-60 flex sm-grid-cols-1 items-start gap-20 ${className}`.trim()} style={style}>
                    <div className="w-60 sm-w-full flex flex-column gap-14">
                        <SectionHeaderSkeleton tagWidth="110px" titleWidth="55%" subtitleWidth="72%" />
                        <div className="w-80 sm-w-full flex flex-column gap-12 mt-10">
                            {[0, 1, 2].map((idx) => (
                                <BaseSkeleton key={idx} width="100%" height="46px" borderRadius="30px" />
                            ))}
                            <BaseSkeleton width="100%" height="100px" borderRadius="12px" />
                            <BaseSkeleton width="150px" height="44px" borderRadius="8px" className="mt-8" />
                        </div>
                    </div>
                    <div className="w-40 sm-w-full flex flex-column gap-14">
                        <SectionHeaderSkeleton tagWidth="90px" titleWidth="75%" subtitleWidth="60%" />
                        <div className="flex flex-column gap-14 mt-10">
                            {[0, 1, 2, 3, 4].map((idx) => (
                                <div key={idx} className="flex items-start gap-12">
                                    <BaseSkeleton width="40px" height="40px" borderRadius="50%" />
                                    <div className="flex-1 flex flex-column gap-6">
                                        <BaseSkeleton width="50%" height="15px" />
                                        <BaseSkeleton width="85%" height="12px" />
                                        <BaseSkeleton width="45%" height="11px" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            );
            break;

        case "array-text":
        case "array_text":
        case "arrayText":
        case "table": {
            const lineCount = count !== undefined ? Number(count) : 4;
            content = (
                <div className={`w-full flex flex-column gap-8 ${className}`} style={style}>
                    {Array.from({ length: lineCount }, (_, idx) => (
                        <BaseSkeleton
                            key={idx}
                            width={width || LINE_WIDTHS[idx % 4]}
                            height={height || "14px"}
                            borderRadius={borderRadius || "4px"}
                            style={{ margin: 0 }}
                        />
                    ))}
                </div>
            );
            break;
        }
        case "image":
        case "rect":
        case "banner":
            content = <BaseSkeleton width={width || "100%"} height={height || "200px"} borderRadius={borderRadius || "8px"} className={className} style={style} {...props} />;
            break;
        case "circle":
            content = <BaseSkeleton width={width || "40px"} height={height || width || "40px"} borderRadius="50%" className={className} style={style} {...props} />;
            break;
        case "card":
            content = <SkeletonCard theme={theme} width={width} height={height} imageHeight={imageHeight} className={className} style={style} />;
            break;
        case "array-card":
        case "array_card":
        case "arrayCard":
        case "card-grid": {
            const cardCount = count !== undefined ? Number(count) : 4;
            const gridClass = className.includes("grid-") ? `w-full ${className}` : `w-full grid-cols-4 md-grid-cols-2 sm-grid-cols-1 gap-12 ${className}`;
            content = (
                <div className={gridClass} style={style}>
                    {Array.from({ length: cardCount }, (_, idx) => (
                        <SkeletonCard key={idx} theme={theme} imageHeight={imageHeight} />
                    ))}
                </div>
            );
            break;
        }
        case "split":
            content = (
                <div className={`w-full grid-cols-2 sm-grid-cols-1 gap-20 items-center ${className}`} style={style}>
                    <div className="w-full flex flex-column gap-12">
                        <BaseSkeleton width="180px" height="12px" />
                        <BaseSkeleton width="90%" height="32px" />
                        <BaseSkeleton width="70%" height="32px" />
                        <BaseSkeleton width="100%" height="14px" className="mt-6" />
                        <BaseSkeleton width="92%" height="14px" />
                        <BaseSkeleton width="74%" height="14px" />
                        <BaseSkeleton width="155px" height="42px" borderRadius="30px" className="mt-14" />
                    </div>
                    <div className="w-full relative">
                        <BaseSkeleton height={height || "460px"} borderRadius="10px" />
                        <BaseSkeleton
                            width="150px"
                            height="112px"
                            borderRadius="16px"
                            style={{ position: "absolute", bottom: "20px", right: "20px" }}
                        />
                    </div>
                </div>
            );
            break;
        case "supplier":
            content = (
                <div className={`w-full flex sm-grid-cols-1 gap-12 items-start ${className}`} style={style}>
                    <div className="w-25 sm-w-full bg-white border-ec rounded-5 p-15 flex flex-column gap-12">
                        <div className="flex items-center gap-10 pb-12 bordb">
                            <BaseSkeleton width="42px" height="42px" borderRadius="50%" />
                            <div className="flex-1 flex flex-column gap-6">
                                <BaseSkeleton width="75%" height="15px" />
                                <BaseSkeleton width="55%" height="11px" />
                            </div>
                        </div>
                        <BaseSkeleton width="100%" height="38px" borderRadius="8px" />
                        <div className="grid-cols-2 gap-8">
                            <BaseSkeleton height="48px" borderRadius="8px" />
                            <BaseSkeleton height="48px" borderRadius="8px" />
                        </div>
                        <BaseSkeleton width="100%" height="14px" />
                        <BaseSkeleton width="85%" height="14px" />
                        <BaseSkeleton width="100%" height="40px" borderRadius="30px" />
                    </div>
                    <div className="w-75 sm-w-full grid-cols-3 md-grid-cols-2 sm-grid-cols-2 gap-12">
                        {Array.from({ length: count !== undefined ? Number(count) : 6 }, (_, idx) => (
                            <ProductCardSkeleton key={idx} />
                        ))}
                    </div>
                </div>
            );
            break;
        default:
            content = (
                <BaseSkeleton
                    width={width || "100%"}
                    height={height || "16px"}
                    borderRadius={borderRadius || "4px"}
                    className={className}
                    style={variant === "text" ? { margin: "4px 0", ...style } : style}
                    {...props}
                />
            );
    }

    return <SkeletonContext.Provider value={contextValue}>{content}</SkeletonContext.Provider>;
});
Skeleton.displayName = "Skeleton";

export default Skeleton;
