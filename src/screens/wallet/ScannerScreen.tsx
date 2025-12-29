import React, { useRef, useEffect, useState } from 'react';
import {
  Camera,
  CameraView,
  BarcodeScanningResult,
  CameraMountError,
  useCameraPermissions,
} from 'expo-camera';
import * as Device from 'expo-device';
import {
  Alert,
  Animated,
  Dimensions,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackScreenProps } from '@react-navigation/stack';
import { RootStackParamList } from '../../types/navigation';
import i18n from '../../i18n';
type DirectTransferProps = StackScreenProps<RootStackParamList, 'Scancode'>;

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const SCAN_RECT_WIDTH = screenWidth * 0.7;
const SCAN_RECT_HEIGHT = SCAN_RECT_WIDTH;
const SCAN_RECT_BORDER_WIDTH = 2;

const ScannerScreen: React.FC<DirectTransferProps> = ({ route, navigation }) => {
  const [hasPermission, setHasPermission] = useState(false);
  const [cameraError, setCameraError] = useState<CameraMountError | null>(null);
  const [scannedData, setScannedData] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(true);
  const [torchOn, setTorchOn] = useState(false);
  const isSimulator = !Device.isDevice;
  const cameraRef = useRef<CameraView>(null);
  const scanLineAnim = useRef(new Animated.Value(0)).current;
  const [permission, requestPermission] = useCameraPermissions();
  const insets = useSafeAreaInsets(); // Get safe area insets

  // Calculate scan rectangle position, accounting for safe area
  const SCAN_RECT_X = (screenWidth - SCAN_RECT_WIDTH) / 2;
  const SCAN_RECT_Y = (screenHeight - SCAN_RECT_HEIGHT) / 2 + insets.top;

  useEffect(() => {
    const checkPermissions = async () => {
      if (!permission) return;
      setHasPermission(permission.granted);
      if (!permission.granted) {
        const response = await requestPermission();
        setHasPermission(response.granted);
        if (!response.granted) {
          Alert.alert('Camera Access Needed', 'Please grant camera permission to scan QR codes.');
        }
      }
    };
    checkPermissions();
  }, [permission]);

  useEffect(() => {
    const animateScanLine = () => {
      scanLineAnim.setValue(0);
      Animated.loop(
        Animated.timing(scanLineAnim, {
          toValue: SCAN_RECT_HEIGHT - 4,
          duration: 2000,
          useNativeDriver: true,
        })
      ).start();
    };

    animateScanLine();
    return () => scanLineAnim.stopAnimation();
  }, [isScanning]);

  const handleBarCodeScanned = ({ type, data, bounds }: BarcodeScanningResult) => {
    if (!isScanning || scannedData) return;

    

    // Validate bounds
    const { origin, size } = bounds;
    if (!origin || !size) {
      return;
    }

    const qrX = origin.x;
    const qrY = origin.y;
    const qrWidth = size.width;
    const qrHeight = size.height;

    // Adjust for camera preview scaling (if necessary)
    // Note: Camera preview may stretch to fill the screen, so we normalize coordinates
    const cameraWidth = screenWidth; // Assume camera preview matches screen width
    const cameraHeight = screenHeight; // Assume camera preview matches screen height
    const normalizedQrX = qrX * (screenWidth / cameraWidth);
    const normalizedQrY = qrY * (screenHeight / cameraHeight);

    // Check if QR code is within the scan rectangle
    const isWithinScanRect =
      normalizedQrX >= SCAN_RECT_X &&
      normalizedQrY >= SCAN_RECT_Y &&
      normalizedQrX + qrWidth <= SCAN_RECT_X + SCAN_RECT_WIDTH &&
      normalizedQrY + qrHeight <= SCAN_RECT_Y + SCAN_RECT_HEIGHT;

    if (!isWithinScanRect) {
      
      return;
    }

    if (data) {
      setIsScanning(false);
      scanLineAnim.stopAnimation();
      setScannedData(data);
      navigation.navigate('DirectTransfer', { address: data });
    }
  };

  const resetScan = () => {
    setScannedData(null);
    setIsScanning(true);
  };

  const toggleTorch = () => {
    setTorchOn(!torchOn);
  };

  const handleCameraError = (error: CameraMountError) => {
    setCameraError(error);
    Alert.alert('Camera Error', `Failed to load camera: ${error.message}`);
  };

  if (!hasPermission || cameraError) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" />
        <Text style={styles.errorText}>Camera permission denied or error occurred.</Text>
        <Pressable style={styles.cancelBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.cancelText}>Back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <StatusBar barStyle="light-content" hidden />
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={isScanning ? handleBarCodeScanned : undefined}
        onCameraReady={() => setIsScanning(true)}
        onMountError={handleCameraError}
        enableTorch={torchOn}
      />

      <View style={styles.overlay}>
        <View style={[styles.maskSection, styles.topMask, { height: (screenHeight - SCAN_RECT_HEIGHT) / 2 + insets.top }]} />
        <View style={[styles.maskSection, styles.bottomMask, { height: (screenHeight - SCAN_RECT_HEIGHT) / 2 + insets.bottom }]} />
        <View style={[styles.sideMasks, { top: (screenHeight - SCAN_RECT_HEIGHT) / 2 + insets.top }]}>
          <View style={[styles.maskSection, styles.leftMask]} />
          <View style={[styles.maskSection, styles.rightMask]} />
        </View>
      </View>

      <View
        style={[
          styles.scanRect,
          {
            borderWidth: SCAN_RECT_BORDER_WIDTH,
            borderColor: '#0BCD4C',
            width: SCAN_RECT_WIDTH,
            height: SCAN_RECT_HEIGHT,
            top: SCAN_RECT_Y,
            left: SCAN_RECT_X,
          },
        ]}
      >
        {isScanning && (
          <Animated.View
            style={[
              styles.scanLine,
              {
                transform: [{ translateY: scanLineAnim }],
              },
            ]}
          />
        )}
      </View>

      <View style={[styles.controls, { top: 50 + insets.top }]}>
        <TouchableOpacity style={styles.cancelBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.cancelText}>{i18n.t("btn_title_cancel")}</Text>
        </TouchableOpacity>
        
      </View>
    </SafeAreaView>
  );
};

export default ScannerScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  maskSection: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  topMask: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  bottomMask: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  sideMasks: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: SCAN_RECT_HEIGHT,
    flexDirection: 'row',
  },
  leftMask: {
    flex: 1,
  },
  rightMask: {
    flex: 1,
  },
  scanRect: {
    position: 'absolute',
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  scanLine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: '#0BCD4C',
  },
  controls: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cancelBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 20,
  },
  cancelText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  torchBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 20,
  },
  torchOn: {
    backgroundColor: 'rgba(255, 165, 0, 0.5)',
  },
  torchText: {
    color: '#fff',
    fontSize: 14,
  },
  errorText: {
    flex: 1,
    color: '#fff',
    textAlign: 'center',
    textAlignVertical: 'center',
    fontSize: 16,
  },
});