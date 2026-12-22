import type { PlanDto } from "@/src/features/pricing/application/dtos/plan.dto";
import { PlanCard } from "@/src/features/pricing/components/PlanCard";
import { useEffect, useRef, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const CARD_GAP = 12;
const MAX_CARD_WIDTH = 380;
const ARROW_SIZE = 40;
const COMPACT_ARROW_SIZE = 32;
const FLOATING_ARROW_MIN_WIDTH = 520;
const MIN_COMPACT_WIDTH = 340;
const COMPACT_AVAILABLE_HEIGHT = 620;
const MAX_STRETCHED_CARD_HEIGHT = 640;

interface PlansCarouselProps {
  plans: PlanDto[];
  selectedPlanCode: string | null;
  onChoosePlan: (plan: PlanDto) => void;
  footer?: React.ReactNode;
  isProcessing?: boolean;
  processingPlanCode?: string | null;
}

export function PlansCarousel({
  plans,
  selectedPlanCode,
  onChoosePlan,
  footer,
  isProcessing = false,
  processingPlanCode = null,
}: PlansCarouselProps) {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const [measuredHeight, setMeasuredHeight] = useState(0);
  const [controlsHeight, setControlsHeight] = useState(0);
  const [footerHeight, setFooterHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const listRef = useRef<ScrollView>(null);
  const targetOffsetRef = useRef<number | null>(null);

  const screenPadding =
    windowWidth >= 1024 ? 64 : windowWidth >= 640 ? 48 : 32;
  const containerWidth = Math.max(
    0,
    measuredWidth || windowWidth - screenPadding,
  );
  const effectiveWidth = Math.max(containerWidth, 200);

  const isNarrow = effectiveWidth < FLOATING_ARROW_MIN_WIDTH;
  const arrowSize = isNarrow ? COMPACT_ARROW_SIZE : ARROW_SIZE;
  const arrowGutter = arrowSize + 4;
  const usableWidth = Math.max(160, effectiveWidth - arrowGutter * 2);

  const columns = usableWidth >= 960 ? 3 : usableWidth >= 620 ? 2 : 1;
  const visibleCount = Math.max(1, Math.min(columns, plans.length));
  const cardWidth = Math.min(
    MAX_CARD_WIDTH,
    (usableWidth - CARD_GAP * (visibleCount - 1)) / visibleCount,
  );
  const snapInterval = cardWidth + CARD_GAP;
  const visibleGroupWidth =
    visibleCount * cardWidth + (visibleCount - 1) * CARD_GAP;
  const sidePadding = Math.max(0, (effectiveWidth - visibleGroupWidth) / 2);
  const pageCount = Math.max(1, Math.ceil(plans.length / visibleCount));
  const showNavigation = pageCount > 1;
  const lastVisibleIndex = Math.max(0, plans.length - visibleCount);
  const availableHeight = measuredHeight || Math.max(0, windowHeight - 180);
  const isCompact =
    windowWidth < MIN_COMPACT_WIDTH ||
    cardWidth < 300 ||
    availableHeight < COMPACT_AVAILABLE_HEIGHT;

  const initialPlanIndex = Math.min(1, Math.max(0, plans.length - 1));
  const [activePage, setActivePage] = useState(() =>
    Math.min(Math.floor(initialPlanIndex / visibleCount), pageCount - 1),
  );
  const activePageRef = useRef(activePage);
  activePageRef.current = activePage;

  const safeActivePage = Math.min(activePage, pageCount - 1);
  const getPageOffset = (page: number) => {
    const clampedPage = Math.max(0, Math.min(page, pageCount - 1));
    const firstVisibleIndex = Math.min(
      clampedPage * visibleCount,
      lastVisibleIndex,
    );
    return firstVisibleIndex * snapInterval;
  };

  const arrowOffset = Math.max(0, sidePadding - arrowSize - 4);
  const centerVertically =
    measuredHeight > 0 &&
    contentHeight > 0 &&
    contentHeight <= measuredHeight;
  const layoutReady =
    measuredHeight > 0 && (!showNavigation || controlsHeight > 0);
  const topContentPadding = isCompact ? 2 : 4;
  const bottomContentPadding = insets.bottom + (isCompact ? 8 : 12);
  const verticalPadding = topContentPadding + bottomContentPadding;
  const controlsMargin = showNavigation ? (isCompact ? 2 : 4) : 0;
  const horizontalVerticalPadding = 2 + (isCompact ? 12 : 20);
  const availableCardArea =
    measuredHeight > 0
      ? measuredHeight -
        (showNavigation ? controlsHeight + controlsMargin : 0) -
        (footer ? footerHeight : 0) -
        verticalPadding
      : 0;
  const stretchCardMinHeight =
    availableCardArea > 0
      ? Math.min(
          MAX_STRETCHED_CARD_HEIGHT,
          Math.max(0, availableCardArea - horizontalVerticalPadding),
        )
      : 0;

  useEffect(() => {
    if (activePage !== safeActivePage) {
      setActivePage(safeActivePage);
    }
  }, [activePage, safeActivePage]);

  useEffect(() => {
    const page = Math.min(activePageRef.current, pageCount - 1);
    targetOffsetRef.current = null;
    listRef.current?.scrollTo({
      x: getPageOffset(page),
      animated: false,
    });
    // Recentra la página activa al cambiar el ancho/layout.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapInterval, sidePadding, visibleCount, pageCount, plans.length]);

  const releaseTarget = () => {
    targetOffsetRef.current = null;
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offset = event.nativeEvent.contentOffset.x;
    const targetOffset = targetOffsetRef.current;

    if (targetOffset !== null) {
      if (Math.abs(offset - targetOffset) < 2) {
        targetOffsetRef.current = null;
      }
      return;
    }

    let nearestPage = 0;
    let smallestDistance = Number.POSITIVE_INFINITY;
    for (let page = 0; page < pageCount; page += 1) {
      const distance = Math.abs(offset - getPageOffset(page));
      if (distance < smallestDistance) {
        smallestDistance = distance;
        nearestPage = page;
      }
    }

    activePageRef.current = nearestPage;
    setActivePage((current) =>
      current === nearestPage ? current : nearestPage,
    );
  };

  const scrollToPage = (page: number, animated = true) => {
    const clampedPage = Math.max(0, Math.min(page, pageCount - 1));
    const offset = getPageOffset(clampedPage);

    targetOffsetRef.current = offset;
    activePageRef.current = clampedPage;
    setActivePage(clampedPage);
    listRef.current?.scrollTo({ x: offset, animated });
  };

  const handleChoose = (plan: PlanDto, index: number) => {
    onChoosePlan(plan);

    const firstVisibleIndex = Math.min(
      safeActivePage * visibleCount,
      lastVisibleIndex,
    );
    const lastVisible = firstVisibleIndex + visibleCount - 1;
    if (index < firstVisibleIndex || index > lastVisible) {
      scrollToPage(Math.floor(index / visibleCount));
    }
  };

  const webSnapList =
    Platform.OS === "web"
      ? ({ scrollSnapType: "x mandatory", scrollPaddingLeft: sidePadding } as object)
      : null;
  const webSnapItem =
    Platform.OS === "web" ? ({ scrollSnapAlign: "start" } as object) : null;

  const renderArrow = (direction: -1 | 1) => {
    const targetPage = safeActivePage + direction;
    const disabled = targetPage < 0 || targetPage >= pageCount;

    return (
      <Pressable
        onPress={() => scrollToPage(targetPage)}
        disabled={disabled}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={direction < 0 ? "Plan anterior" : "Plan siguiente"}
        accessibilityState={{ disabled }}
        className={`absolute items-center justify-center rounded-full border border-slate-200 bg-white shadow-md active:bg-slate-100 ${
          disabled ? "opacity-30" : ""
        }`}
        style={{
          width: arrowSize,
          height: arrowSize,
          top: "42%",
          transform: [{ translateY: -arrowSize / 2 }],
          [direction < 0 ? "left" : "right"]: arrowOffset,
        }}>
        <Text
          className={
            isNarrow
              ? "text-lg leading-5 text-[#1E40AF]"
              : "text-2xl leading-7 text-[#1E40AF]"
          }>
          {direction < 0 ? "‹" : "›"}
        </Text>
      </Pressable>
    );
  };

  return (
    <ScrollView
      className="w-full flex-1"
      showsVerticalScrollIndicator={false}
      onLayout={(event) => {
        setMeasuredWidth(event.nativeEvent.layout.width);
        setMeasuredHeight(event.nativeEvent.layout.height);
      }}
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: centerVertically ? "center" : "flex-start",
      }}>
      <View
        className="w-full"
        style={{
          paddingTop: topContentPadding,
          paddingBottom: bottomContentPadding,
          opacity: layoutReady ? 1 : 0,
        }}
        onLayout={(event) => setContentHeight(event.nativeEvent.layout.height)}>
        {showNavigation ? (
          <View
            onLayout={(event) =>
              setControlsHeight(event.nativeEvent.layout.height)
            }
            className={`flex-row items-center justify-center ${
              isCompact ? "mb-0.5" : "mb-1"
            }`}>
            <View className="flex-row items-center justify-center">
              {Array.from({ length: pageCount }, (_, page) => (
                <Pressable
                  key={page}
                  onPress={() => scrollToPage(page)}
                  accessibilityRole="tab"
                  accessibilityLabel={
                    visibleCount === 1 && plans[page]
                      ? `Ver plan ${plans[page].name}`
                      : `Ver página ${page + 1} de ${pageCount}`
                  }
                  accessibilityState={{ selected: safeActivePage === page }}
                  className="h-8 w-6 items-center justify-center">
                  <View
                    className={`h-2 w-2 rounded-full border ${
                      safeActivePage === page
                        ? "border-[#1E40AF] bg-[#1E40AF]"
                        : "border-slate-400 bg-transparent"
                    }`}
                  />
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        <View>
          <ScrollView
            ref={listRef}
            horizontal
            style={[{ flexGrow: 0 }, webSnapList]}
            showsHorizontalScrollIndicator={false}
            snapToInterval={snapInterval}
            snapToAlignment="start"
            decelerationRate="fast"
            disableIntervalMomentum
            contentContainerStyle={{
              flexDirection: "row",
              alignItems: "stretch",
              paddingHorizontal: sidePadding,
              paddingTop: 2,
              paddingBottom: isCompact ? 12 : 20,
            }}
            onContentSizeChange={() => {
              const page = Math.min(activePageRef.current, pageCount - 1);
              listRef.current?.scrollTo({
                x: getPageOffset(page),
                animated: false,
              });
            }}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            onScrollBeginDrag={releaseTarget}
            onMomentumScrollEnd={releaseTarget}>
            {plans.map((item, index) => (
              <View
                key={item.code}
                style={[
                  {
                    width: cardWidth,
                    marginRight: index === plans.length - 1 ? 0 : CARD_GAP,
                    alignSelf: "stretch",
                    minHeight: stretchCardMinHeight || undefined,
                  },
                  webSnapItem,
                ]}>
                <PlanCard
                  plan={item}
                  isRecommended={item.code === "standard"}
                  isSelected={selectedPlanCode === item.code}
                  isProcessing={isProcessing && processingPlanCode === item.code}
                  isDisabled={isProcessing}
                  compact={isCompact}
                  onChoose={(plan) => handleChoose(plan, index)}
                />
              </View>
            ))}
          </ScrollView>

          {showNavigation ? (
            <>
              {renderArrow(-1)}
              {renderArrow(1)}
            </>
          ) : null}
        </View>

        {footer ? (
          <View
            className="w-full px-2 pt-1"
            onLayout={(event) =>
              setFooterHeight(event.nativeEvent.layout.height)
            }>
            {footer}
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}
