import Toast from 'react-native-root-toast';

import { Keyboard } from "react-native";

export const showToastK = (message: string, keyboardHeight = 0) => {
  Toast.show(message, {
    duration: Toast.durations.SHORT,
    position: Toast.positions.BOTTOM,
    containerStyle: {
      marginBottom: keyboardHeight + 40, // 👈 raise toast above keyboard
    }
  });
};


export const showToast = (message: string) => {
  Toast.show(message, {
    duration: Toast.durations.SHORT,
    position: Toast.positions.BOTTOM,
    shadow: true,
    animation: true,
    hideOnPress: true,
    backgroundColor: '#222',
    textColor: '#fff',
    opacity: 0.95,
    containerStyle: { borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10, marginBottom: 60 },
  });
};
