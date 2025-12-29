import React, {
  forwardRef,
  useImperativeHandle,
  useRef,
  useEffect,
} from "react";
import {
  Animated,
  PanResponder,
  TouchableOpacity,
  View,
  StyleSheet,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";

const DELETE_WIDTH = 50;
const ICON_SIZE = 20;

export interface SwipeableTokenRowRef {
  close: () => void;
}

interface Props {
  children: React.ReactNode;
  onDelete: () => void;

  /** parent controls these */
  isOpen: boolean;
  onOpen: () => void;
  onClose?: () => void;
  onTouch: () => void;
}

const SwipeableTokenRow = forwardRef<SwipeableTokenRowRef, Props>(
  ({ children, onDelete, isOpen, onOpen, onClose, onTouch }, ref) => {
    const translateX = useRef(new Animated.Value(0)).current;
    const isOpenRef = useRef(isOpen);

    const animateTo = (value: number) => {
      Animated.timing(translateX, {
        toValue: value,
        duration: 140,
        useNativeDriver: true,
      }).start();
    };

    useEffect(() => {
      isOpenRef.current = isOpen;
    }, [isOpen]);

    /** external isOpen change */
    useEffect(() => {
      if (isOpen) animateTo(-DELETE_WIDTH);
      else animateTo(0);
    }, [isOpen]);

    /** exposed to parent */
    useImperativeHandle(ref, () => ({
      close: () => {
        animateTo(0);
        onClose?.();
      },
    }));

    /** stable pan responder */
    const panResponder = useRef(
      PanResponder.create({
        // Don't capture on start so children taps still work.
        onStartShouldSetPanResponder: () => false,
        // Respond to move if horizontal movement exceeds small threshold or velocity indicates flick.
        onMoveShouldSetPanResponder: (_, g) => {
          // swallow only horizontal moves or strong horizontal velocity
          return Math.abs(g.dx) > 5 || Math.abs(g.vx) > 0.35;
        },

        onPanResponderMove: (_, g) => {
          // Only horizontal movement: clamp between 0 and -DELETE_WIDTH
          const x = Math.min(0, Math.max(-DELETE_WIDTH, g.dx));
          translateX.setValue(x);
        },

        onPanResponderRelease: (_, g) => {
          // Decide using BOTH distance and leftward velocity.
          // This catches slow drags and fast flicks.
          const velocityOpen = g.vx < -0.35; // fast left flick
          const distanceOpen = g.dx < -DELETE_WIDTH / 2; // dragged more than half
          const shouldOpen = velocityOpen || distanceOpen;

          if (shouldOpen) {
            animateTo(-DELETE_WIDTH);
            onOpen();
          } else {
            animateTo(0);
            // if row was open, call onClose
            if (isOpenRef.current) onClose?.();
          }
        },

        onPanResponderTerminate: () => {
          // gesture cancelled (e.g., system interruption) -> close if not open
          if (isOpenRef.current) onClose?.();
          animateTo(isOpenRef.current ? -DELETE_WIDTH : 0);
        },
      })
    ).current;


    return (
      <View style={styles.wrapper} {...panResponder.panHandlers}>
        <View style={styles.deleteBg}>
          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={() => {
              onDelete();
              animateTo(0);
              onClose?.();
            }}
          >
            <Ionicons name="trash" size={ICON_SIZE} color="white" />
          </TouchableOpacity>
        </View>

        <Animated.View
          style={[styles.content, { transform: [{ translateX }] }]}
        >
          {children}
        </Animated.View>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  wrapper: {
    width: "100%",
    overflow: "hidden",
  },
  deleteBg: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: DELETE_WIDTH,
    backgroundColor: "red",
    justifyContent: "center",
    alignItems: "center",
  },
  deleteBtn: {
    width: DELETE_WIDTH,
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    backgroundColor: "white",
  },
});

export default SwipeableTokenRow;
