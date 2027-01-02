import React from "react";

import Container from "../../common/Container";
import Breadcrumb from "../../common/Breadcrumb";
import Skeleton from "../../common/Skeleton";
import { CurtainReveal, ShrinkingHeadline } from "../../common/animation";
import { useVendorConfig } from "../../../feature";
import { resolveImagePath, carpetBanner } from "../../../utils/imageResolver";

const defaultBannerImg = carpetBanner;

const Banner = ({ title, desc, style, breadcrumbs, productData, loading, bgImage, image, backgroundImage }) => {
    const { flags } = useVendorConfig();

    if (loading || flags.SKELETON) {
        return (
            <Container
                className="relative w-full"
                style={{
                    background: "#f8fafc",
                    padding: "120px 0px 80px 0px",
                    borderBottom: "1px solid #e2e8f0",
                    ...style,
                    backgroundImage: "none",
                }}
            >
                <div className="w-full py-60 flex flex-column items-center justify-center gap-12">
                    <Skeleton width="280px" height="36px" borderRadius="6px" />
                    <Skeleton width="220px" height="14px" borderRadius="4px" />
                    <Skeleton width="150px" height="12px" borderRadius="4px" />
                </div>
            </Container>
        );
    }

    const mainHeading = title || "Banner";
    const rawImg = bgImage || backgroundImage || image || defaultBannerImg;
    const bannerImg = resolveImagePath(rawImg);
    const bannerBackground = bannerImg
        ? (bannerImg.includes("gradient") || bannerImg.startsWith("url(")
            ? bannerImg
            : `linear-gradient(rgba(10, 15, 25, 0.72), rgba(10, 15, 25, 0.82)), url(${bannerImg}) center/cover no-repeat`)
        : `linear-gradient(rgba(10, 15, 25, 0.72), rgba(10, 15, 25, 0.82)), url(${carpetBanner}) center/cover no-repeat`;

    const itemsList = productData
        ? [
            { label: "Home", path: "/" },
            { label: productData.category || "Products", path: "/product" },
            { label: productData.title || "Product Detail" }
        ]
        : Array.isArray(breadcrumbs)
            ? breadcrumbs
            : [
                { label: "Home", path: "/" },
                { label: title || "Page" }
            ];

    return (
        <Container
            className="relative"
            style={{
                background: bannerBackground,
                padding: "120px 0px 80px 0px",
                ...style
            }}
        >
            <CurtainReveal className="relative w-full py-60 text-center">
                <ShrinkingHeadline as="h2" minScale={0.9} style={{ transformOrigin: "center center" }} className="text-white font-500 large-text text-center uppercase mt-40">
                    {mainHeading}
                </ShrinkingHeadline>

                {desc && (
                    <p className="para-text text-white opacity-85 mt-8 max-w-600 mx-auto">
                        {desc}
                    </p>
                )}

                <div className="mt-8 flex justify-center">
                    <Breadcrumb items={itemsList} className="justify-center" />
                </div>
            </CurtainReveal>
        </Container>
    );
};

export default React.memo(Banner);
