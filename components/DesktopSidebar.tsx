import FontAwesome from "@expo/vector-icons/FontAwesome";
import { Ionicons } from "@expo/vector-icons";
import type { BottomTabBarProps } from "expo-router/tabs";
import React from "react";
import { Pressable, Text, View, type ViewStyle } from "react-native";

import Colors from "@/constants/Colors";

const EXPANDED_WIDTH = 240;
const COLLAPSED_WIDTH = 72;
const EXPANDED_PADDING = 14;
const COLLAPSED_PADDING = 10;

const ROUTE_LABEL_WIDTH = 150;
const CTA_LABEL_WIDTH = 152;
const MENU_LABEL_WIDTH = 134;

const TRANSITION_STYLE = {
  transitionProperty:
    "width, padding-left, padding-right, opacity, margin-left",
  transitionDuration: "220ms",
  transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
} as unknown as ViewStyle;

type DesktopSidebarProps = BottomTabBarProps & {
  onCameraPress: () => void;
  isDark: boolean;
};

export function DesktopSidebar({
  state,
  descriptors,
  navigation,
  insets,
  onCameraPress,
  isDark,
}: DesktopSidebarProps) {
  const [collapsed, setCollapsed] = React.useState(false);

  const toggleCollapsed = React.useCallback(() => {
    setCollapsed((prev) => !prev);
  }, []);

  const activeColor = Colors[isDark ? "dark" : "light"].tint;
  const inactiveColor = isDark ? "#A1A1AA" : "#52525B";

  const collapsibleLabelStyle = (
    expandedWidth: number,
    expandedMargin: number,
  ): ViewStyle => ({
    opacity: collapsed ? 0 : 1,
    width: collapsed ? 0 : expandedWidth,
    minWidth: 0,
    marginLeft: collapsed ? 0 : expandedMargin,
    overflow: "hidden",
    ...TRANSITION_STYLE,
  });

  return (
    <View
      style={[
        {
          width: collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH,
          paddingTop: insets.top + 20,
          paddingBottom: insets.bottom + 20,
          paddingHorizontal: collapsed
            ? COLLAPSED_PADDING
            : EXPANDED_PADDING,
          backgroundColor: isDark ? "#1c1c1e" : "#E8E8E8",
          gap: 8,
          overflow: "hidden",
        },
        TRANSITION_STYLE,
      ]}>
      <View
        style={[
          {
            flexDirection: "row",
            alignItems: "center",
            paddingLeft: collapsed ? 6 : 0,
            marginBottom: 12,
            minHeight: 40,
          },
          TRANSITION_STYLE,
        ]}>
        <Pressable
          onPress={toggleCollapsed}
          accessibilityRole="button"
          accessibilityLabel={collapsed ? "Expandir menú" : "Colapsar menú"}
          style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            alignItems: "center",
            justifyContent: "center",
          }}>
          <Ionicons name="menu" size={22} color={inactiveColor} />
        </Pressable>
        <View
          style={collapsibleLabelStyle(MENU_LABEL_WIDTH, 10)}
          accessibilityElementsHidden={collapsed}
          importantForAccessibility={
            collapsed ? "no-hide-descendants" : "auto"
          }>
          <Text
            numberOfLines={1}
            style={{ color: inactiveColor, fontSize: 14, fontWeight: "600" }}>
            Menú
          </Text>
        </View>
      </View>

      <Pressable
        onPress={onCameraPress}
        accessibilityRole="button"
        accessibilityLabel="Capturar ticket"
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#1E40AF",
          paddingVertical: 12,
          paddingHorizontal: 16,
          borderRadius: 14,
          marginBottom: 12,
          minHeight: 44,
        }}>
        <FontAwesome name="camera" size={18} color="#ffffff" />
        <View
          style={collapsibleLabelStyle(CTA_LABEL_WIDTH, 10)}
          accessibilityElementsHidden={collapsed}
          importantForAccessibility={
            collapsed ? "no-hide-descendants" : "auto"
          }>
          <Text
            numberOfLines={1}
            style={{ color: "#ffffff", fontWeight: "600", fontSize: 14 }}>
            Capturar ticket
          </Text>
        </View>
      </Pressable>

      {state.routes.map((route, index) => {
        if (route.name === "camera") return null;

        const { options } = descriptors[route.key];
        const isFocused = state.index === index;
        const color = isFocused ? activeColor : inactiveColor;
        const label = options.title ?? route.name;

        return (
          <Pressable
            key={route.key}
            onPress={() => navigation.navigate(route.name)}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected: isFocused }}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              paddingVertical: 12,
              paddingHorizontal: 14,
              borderRadius: 12,
              backgroundColor: isFocused
                ? isDark
                  ? "rgba(255,255,255,0.08)"
                  : "rgba(0,0,0,0.06)"
                : "transparent",
              minHeight: 44,
            }}>
            {options.tabBarIcon?.({ focused: isFocused, color, size: 22 })}
            <View
              style={collapsibleLabelStyle(ROUTE_LABEL_WIDTH, 12)}
              accessibilityElementsHidden={collapsed}
              importantForAccessibility={
                collapsed ? "no-hide-descendants" : "auto"
              }>
              <Text
                numberOfLines={1}
                style={{
                  color,
                  fontSize: 14,
                  fontWeight: isFocused ? "600" : "500",
                }}>
                {label}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
