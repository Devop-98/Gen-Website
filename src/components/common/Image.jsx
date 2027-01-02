import React from "react";
import Icon from "./Icon";
import { getGitHubMediaProxyUrl, resolveImagePath } from "../../utils/imageResolver";

const isVideoSrc = (url) => typeof url === "string" && /\.(mp4|webm|ogg)($|\?|#)/i.test(url);

const PlaceholderBox = ({
    className = "",
    style,
    width,
    height,
    aspectRatio,
    fallbackIcon = "Image",
    fallbackText = "No image uploaded",
    hideFallbackText = false,
    children,
    ...rest
}) => {
    const numW = parseFloat(width);
    const numH = parseFloat(height);
    const compact = hideFallbackText || (Boolean(numW) && numW <= 70) || (Boolean(numH) && numH <= 70);
    const iconSize = compact ? "20" : "42";

    const hasWClass = /\bw-/.test(className);
    const hasHClass = /\bh-/.test(className);

    return (
        <div
            role={rest["aria-label"] ? "img" : undefined}
            className={`relative overflow-hidden bg-forth border-ec flex flex-column items-center justify-center gap-6 text-gray ${className}`.trim()}
            style={{
                aspectRatio,
                width: hasWClass ? undefined : (width ?? undefined),
                height: hasHClass ? undefined : (height ?? undefined),
                padding: compact ? "6px" : "12px",
                boxSizing: "border-box",
                ...style,
            }}
            {...rest}
        >
            <Icon name={fallbackIcon} width={iconSize} height={iconSize} stroke="#94a3b8" />
            {!compact && fallbackText && (
                <p className="mini-text text-gray font-400 text-center m-0">{fallbackText}</p>
            )}
            {children}
        </div>
    );
};

export const Image = React.memo(({
    src,
    alt = "",
    fallback,
    fallbackIcon = "Image",
    fallbackText = "No image uploaded",
    hideFallbackText = false,
    className = "",
    loading = "lazy",
    width,
    height,
    aspectRatio,
    style,
    decoding,
    preload = "none",
    poster,
    onError,
    crossOrigin,
    fetchPriority,
    fetchpriority,
    srcSet,
    sizes,
    ...props
}) => {
    const resolved = resolveImagePath(src);
    const imgRef = React.useRef(null);
    const [imgState, setImgState] = React.useState({ forSrc: resolved, src: resolved, hasError: !resolved });
    const imgSrc = imgState.forSrc === resolved ? imgState.src : resolved;
    const hasError = imgState.forSrc === resolved ? imgState.hasError : !resolved;

    const handleError = React.useCallback(
        (e) => {
            const proxyUrl = getGitHubMediaProxyUrl(imgSrc);
            if (proxyUrl && proxyUrl !== imgSrc) {
                setImgState({ forSrc: resolved, src: proxyUrl, hasError: false });
                return;
            }
            if (fallback && imgSrc !== fallback) {
                setImgState({ forSrc: resolved, src: fallback, hasError: false });
                return;
            }
            setImgState({ forSrc: resolved, src: imgSrc, hasError: true });
            onError?.(e);
        },
        [resolved, imgSrc, fallback, onError]
    );

    React.useEffect(() => {
        const el = imgRef.current;
        if (el && el.complete && el.naturalWidth === 0 && !hasError) {
            const id = requestAnimationFrame(() => handleError());
            return () => cancelAnimationFrame(id);
        }
        return undefined;
    }, [imgSrc, hasError, handleError]);

    const isEager = loading === "eager" || fetchPriority === "high" || fetchpriority === "high";
    const computedRatio =
        aspectRatio ||
        (width && height && !isNaN(Number(width)) && !isNaN(Number(height)) ? `${width} / ${height}` : undefined);

    if (isVideoSrc(resolved)) {
        return (
            <video
                src={resolved}
                poster={poster}
                className={className}
                style={{ aspectRatio: computedRatio, objectFit: "cover", width: width || "100%", height: height || "100%", ...style }}
                autoPlay
                loop
                muted
                playsInline
                preload={preload}
                {...props}
            />
        );
    }

    if (hasError || (!imgSrc && !fallback)) {
        return (
            <PlaceholderBox
                className={className}
                style={style}
                width={width}
                height={height}
                aspectRatio={computedRatio}
                fallbackIcon={fallbackIcon}
                fallbackText={fallbackText}
                hideFallbackText={hideFallbackText}
                aria-label={alt || fallbackText}
                {...props}
            />
        );
    }

    return (
        <img
            ref={imgRef}
            src={imgSrc || fallback}
            alt={alt}
            loading={loading}
            decoding={decoding || (isEager ? "sync" : "async")}
            width={width}
            height={height}
            srcSet={srcSet}
            sizes={sizes}
            className={className}
            referrerPolicy="no-referrer"
            crossOrigin={crossOrigin}
            fetchPriority={fetchPriority}
            style={{ aspectRatio: computedRatio, objectFit: computedRatio ? "cover" : undefined, ...style }}
            onError={handleError}
            {...props}
        />
    );
});
Image.displayName = "Image";

export const ImageDiv = React.memo(
    React.forwardRef(({
        image,
        fallback,
        fallbackIcon = "Image",
        fallbackText = "No image uploaded",
        children,
        className = "",
        innerClassName = "",
        overlay = false,
        overlayClass = "",
        innerRef,
        preload = "none",
        poster,
        ...props
    }, ref) => {
        const bgImage = resolveImagePath(image);
        const isVideo = isVideoSrc(bgImage);
        const [bgState, setBgState] = React.useState({ forBg: bgImage, src: bgImage, hasError: !bgImage });
        const activeBg = bgState.forBg === bgImage ? bgState.src : bgImage;
        const bgError = bgState.forBg === bgImage ? bgState.hasError : !bgImage;

        const handleBgError = React.useCallback(() => {
            const proxyUrl = getGitHubMediaProxyUrl(activeBg);
            if (proxyUrl && proxyUrl !== activeBg) {
                setBgState({ forBg: bgImage, src: proxyUrl, hasError: false });
                return;
            }
            if (fallback && activeBg !== fallback) {
                setBgState({ forBg: bgImage, src: fallback, hasError: false });
                return;
            }
            setBgState({ forBg: bgImage, src: activeBg, hasError: true });
        }, [bgImage, activeBg, fallback]);

        return (
            <div ref={ref} className={`relative overflow-hidden ${className}`} {...props}>
                {isVideo ? (
                    <video
                        ref={innerRef}
                        src={bgImage}
                        poster={poster}
                        className={`${innerClassName} absolute top-0 left-0 w-full h-full object-cover`}
                        style={{ zIndex: 0 }}
                        autoPlay
                        loop
                        muted
                        playsInline
                        preload={preload}
                    />
                ) : bgError || (!activeBg && !fallback) ? (
                    <PlaceholderBox
                        className={`${innerClassName} w-full h-full`.trim()}
                        style={{ position: "absolute", inset: 0, zIndex: 0 }}
                        fallbackIcon={fallbackIcon}
                        fallbackText={fallbackText}
                    />
                ) : (
                    <>
                        <div
                            ref={innerRef}
                            className={innerClassName}
                            style={{ position: "absolute", inset: 0, zIndex: 0, background: `url(${activeBg || fallback}) center/cover no-repeat` }}
                        />
                        <img
                            src={activeBg || fallback}
                            alt=""
                            aria-hidden="true"
                            onError={handleBgError}
                            style={{ display: "none" }}
                        />
                    </>
                )}
                {overlay && !bgError && (
                    <div className={overlayClass} style={{ position: "absolute", inset: 0, zIndex: 10, backgroundColor: "rgba(0, 0, 0, 0.4)" }} />
                )}
                <div className="relative z-20 h-full">{children}</div>
            </div>
        );
    })
);
ImageDiv.displayName = "ImageDiv";

export default Image;
