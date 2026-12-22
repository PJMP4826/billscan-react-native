import type { PlanDto } from "@/src/features/pricing/application/dtos/plan.dto";
import { PlanCard } from "@/src/features/pricing/components/PlanCard";
import { useEffect, useRef, useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";

const RECOMMENDED_PLAN_CODE = "standard";
const CARD_GAP = 12;
const ARROW_SIZE = 40;
const ARROW_GUTTER = ARROW_SIZE + 4;
// A la altura del botón de la card, visible sin hacer scroll.
const ARROW_TOP = 160;

// react-native-web ignora snapToInterval: en web se usa CSS scroll snap.
const webSnapList =
  Platform.OS === "web" ? ({ scrollSnapType: "x mandatory" } as object) : null;
const webSnapItem =
  Platform.OS === "web" ? ({ scrollSnapAlign: "center" } as object) : null;

interface PlansCarouselProps {
  plans: PlanDto[];
  selectedPlanCode: string | null;
  onChoosePlan: (plan: PlanDto) => void;
}

export function PlansCarousel({
  plans,
  selectedPlanCode,
  onChoosePlan,
}: PlansCarouselProps) {
  const { width: windowWidth } = useWindowDimensions();
  const listRef = useRef<FlatList<PlanDto>>(null);
  // Destino de un scroll programático; evita que los puntos parpadeen en el camino.
  const targetIndexRef = useRef<number | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(1);
  const [measuredWidth, setMeasuredWidth] = useState(0);

  const lastIndex = Math.max(0, plans.length - 1);
  // Se acota en cada render: plans puede llegar vacío o cambiar de tamaño.
  const activeIndex = Math.min(selectedIndex, lastIndex);

  const containerWidth = measuredWidth || windowWidth - 32;
  // Deja un carril a cada lado para que las flechas no tapen la card.
  const cardWidth = Math.min(340, containerWidth - ARROW_GUTTER * 2);
  const sidePadding = Math.max(0, (containerWidth - cardWidth) / 2);
  const snapInterval = cardWidth + CARD_GAP;

  // Recentra la card activa si cambia el ancho (rotación, resize).
  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;
  useEffect(() => {
    listRef.current?.scrollToOffset({
      offset: activeIndexRef.current * snapInterval,
      animated: false,
    });
  }, [snapInterval, sidePadding]);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offset = event.nativeEvent.contentOffset.x;
    const target = targetIndexRef.current;

    if (target !== null) {
      if (Math.abs(offset - target * snapInterval) < 2) {
        targetIndexRef.current = null;
      }
      return;
    }

    const index = Math.round(offset / snapInterval);
    setSelectedIndex(Math.max(0, Math.min(index, lastIndex)));
  };

  const releaseTarget = () => {
    targetIndexRef.current = null;
  };

  const scrollToPlan = (index: number) => {
    if (index < 0 || index > lastIndex || index === activeIndex) return;

    targetIndexRef.current = index;
    setSelectedIndex(index);
    listRef.current?.scrollToOffset({
      offset: index * snapInterval,
      animated: true,
    });
  };

  const renderArrow = (direction: -1 | 1) => {
    const nextIndex = activeIndex + direction;
    const disabled = nextIndex < 0 || nextIndex > lastIndex;

    return (
      <Pressable
        onPress={() => scrollToPlan(nextIndex)}
        disabled={disabled}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={direction < 0 ? "Plan anterior" : "Plan siguiente"}
        accessibilityState={{ disabled }}
        className={`absolute items-center justify-center rounded-full border border-slate-200 bg-white shadow-md active:bg-slate-100 ${
          disabled ? "opacity-30" : ""
        }`}
        style={{
          width: ARROW_SIZE,
          height: ARROW_SIZE,
          top: ARROW_TOP,
          [direction < 0 ? "left" : "right"]: 0,
        }}>
        <Text className="text-2xl leading-7 text-[#1E40AF]">
          {direction < 0 ? "‹" : "›"}
        </Text>
      </Pressable>
    );
  };

  return (
    <ScrollView
      className="w-full flex-1"
      showsVerticalScrollIndicator={false}
      onLayout={(event) => setMeasuredWidth(event.nativeEvent.layout.width)}>
      <View className="mb-1 flex-row items-center justify-center">
        {plans.map((plan, index) => (
          <Pressable
            key={plan.code}
            onPress={() => scrollToPlan(index)}
            accessibilityRole="tab"
            accessibilityLabel={`Ver plan ${plan.name}`}
            accessibilityState={{ selected: activeIndex === index }}
            className="h-8 w-6 items-center justify-center">
            <View
              className={`h-2 w-2 rounded-full border ${
                activeIndex === index
                  ? "border-[#1E40AF] bg-[#1E40AF]"
                  : "border-slate-400 bg-transparent"
              }`}
            />
          </Pressable>
        ))}
      </View>

      <View>
        <FlatList
          ref={listRef}
          style={[{ flexGrow: 0 }, webSnapList]}
          // Todas montadas: la card más alta define la altura del carousel.
          initialNumToRender={plans.length}
          data={plans}
          horizontal
          onContentSizeChange={() =>
            listRef.current?.scrollToOffset({
              offset: activeIndexRef.current * snapInterval,
              animated: false,
            })
          }
          keyExtractor={(plan) => plan.code}
          showsHorizontalScrollIndicator={false}
          snapToInterval={snapInterval}
          snapToAlignment="start"
          decelerationRate="fast"
          disableIntervalMomentum
          contentContainerStyle={{
            paddingHorizontal: sidePadding,
            paddingBottom: 24,
          }}
          ItemSeparatorComponent={() => <View style={{ width: CARD_GAP }} />}
          getItemLayout={(_, index) => ({
            length: snapInterval,
            offset: snapInterval * index,
            index,
          })}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          onScrollBeginDrag={releaseTarget}
          onMomentumScrollEnd={releaseTarget}
          renderItem={({ item, index }) => (
            <View style={[{ width: cardWidth, flexGrow: 1 }, webSnapItem]}>
              <PlanCard
                plan={item}
                isRecommended={item.code === RECOMMENDED_PLAN_CODE}
                isSelected={selectedPlanCode === item.code}
                onChoose={(plan) => {
                  onChoosePlan(plan);
                  scrollToPlan(index);
                }}
              />
            </View>
          )}
        />

        {plans.length > 1 && (
          <>
            {renderArrow(-1)}
            {renderArrow(1)}
          </>
        )}
      </View>
    </ScrollView>
  );
}