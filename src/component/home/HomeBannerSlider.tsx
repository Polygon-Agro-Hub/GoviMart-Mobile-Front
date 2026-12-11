import React, { useEffect, useRef, useState } from "react";
import {
    View,
    ScrollView,
    Image,
    Dimensions,
    NativeSyntheticEvent,
    NativeScrollEvent,
} from "react-native";
import { IMAGE_WIDTH, IMAGE_HEIGHT } from "@/constants/home";

const { width } = Dimensions.get("window");

export const BANNER_WIDTH = width - 48;
export const BANNER_HEIGHT = Math.round(
    (BANNER_WIDTH * IMAGE_HEIGHT) / IMAGE_WIDTH
);

interface BannerSlide {
    id: number | string;
    image: string;
    details: string;
}

interface BannerSliderProps {
    bannerSlides: BannerSlide[];
}

const HomeBannerSlider: React.FC<BannerSliderProps> = ({ bannerSlides }) => {
    const slideScrollRef = useRef<ScrollView>(null);
    const [activeSlideIndex, setActiveSlideIndex] = useState(0);

    useEffect(() => {
        if (bannerSlides.length <= 1) return;
        const timer = setInterval(() => {
            const nextIndex = (activeSlideIndex + 1) % bannerSlides.length;
            setActiveSlideIndex(nextIndex);
            slideScrollRef.current?.scrollTo({
                x: nextIndex * BANNER_WIDTH,
                animated: true,
            });
        }, 4000);

        return () => clearInterval(timer);
    }, [activeSlideIndex, bannerSlides.length]);

    if (!bannerSlides || bannerSlides.length === 0) {
        return null;
    }

    const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
        const index = Math.round(e.nativeEvent.contentOffset.x / BANNER_WIDTH);
        setActiveSlideIndex(index);
    };

    return (
        <View className="mx-6 mt-4">
            <View
                style={{
                    width: BANNER_WIDTH,
                    height: BANNER_HEIGHT,
                    borderRadius: 20,
                    overflow: "hidden",
                }}
            >
                <ScrollView
                    ref={slideScrollRef}
                    horizontal
                    pagingEnabled
                    snapToInterval={BANNER_WIDTH}
                    snapToAlignment="start"
                    decelerationRate="fast"
                    showsHorizontalScrollIndicator={false}
                    onMomentumScrollEnd={handleScrollEnd}
                    style={{ width: BANNER_WIDTH, height: BANNER_HEIGHT }}
                >
                    {bannerSlides.map((slide) => (
                        <Image
                            key={slide.id}
                            source={{ uri: slide.image }}
                            style={{
                                width: BANNER_WIDTH,
                                height: BANNER_HEIGHT,
                            }}
                            resizeMode="cover"
                        />
                    ))}
                </ScrollView>
            </View>

            {/* Indicators */}
            <View className="flex-row justify-center items-center gap-1.5 mt-3">
                {bannerSlides.map((_, index) => (
                    <View
                        key={index}
                        className="w-1.5 h-1.5 rounded-full"
                        style={{
                            backgroundColor:
                                activeSlideIndex === index ? "#6D5AE6" : "#E5E5EA",
                        }}
                    />
                ))}
            </View>
        </View>
    );
};

export default HomeBannerSlider;