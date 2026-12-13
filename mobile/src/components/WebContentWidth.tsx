import { Platform, StyleSheet, View, type ViewProps } from "react-native";

const MAX_CONTENT_WIDTH = 720;

export function WebContentWidth({ style, children, ...props }: ViewProps) {
  if (Platform.OS !== "web") {
    return (
      <View style={style} {...props}>
        {children}
      </View>
    );
  }
  return (
    <View style={[styles.outer, style]} {...props}>
      <View style={styles.inner}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    backgroundColor: "transparent",
  },
  inner: {
    flex: 1,
    width: "100%",
    maxWidth: MAX_CONTENT_WIDTH,
  },
});