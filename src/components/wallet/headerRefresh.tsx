import React from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';
import { fetchTokens } from '../../utils/wallet/tokenSlice';
export const HeaderRefresh = ({ translateY, rotation }: any) => {
  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: translateY.interpolate({
            inputRange: [0, 30, 100],
            outputRange: [0, 1, 1],
            extrapolate: 'clamp',
          }),
          transform: [{ translateY }],
        },
      ]}

    >
      <View style={styles.circle}>
        <Animated.Image
          source={require('../../../assets/ic_refresh_z.png')}
          style={[styles.icon, { transform: [{ rotate: rotation }] }]}
        />
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 55, // status bar + header top
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 10,
  },
  circle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#dfdfdfff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    width: 20,
    height: 20,
    tintColor: 'black',
  },
});
