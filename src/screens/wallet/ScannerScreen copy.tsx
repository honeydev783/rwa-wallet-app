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
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from "@react-navigation/native";

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const SCAN_RECT_WIDTH = screenWidth * 0.7;
const SCAN_RECT_HEIGHT = SCAN_RECT_WIDTH;
const SCAN_RECT_BORDER_WIDTH = 2;

export default function ScannerScreen() {
  const navigation = useNavigation();
  const [hasPermission, setHasPermission] = useState(false);
  const [cameraError, setCameraError] = useState<CameraMountError | null>(null);
  const [scannedData, setScannedData] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(true);
  const [torchOn, setTorchOn] = useState(false);
  const isSimulator = !Device.isDevice;

  const cameraRef = useRef<CameraView>(null);
  const scanLineAnim = useRef(new Animated.Value(0)).current;


  const [permission, requestPermission] = useCameraPermissions();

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
    // if (!isScanning || isSimulator) return;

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

  const handleBarCodeScanned = ({ type, data }: BarcodeScanningResult) => {
    if (!isScanning || scannedData) return;

    setIsScanning(false);
    scanLineAnim.stopAnimation();
    setScannedData(data);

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
        <Pressable style={styles.cancelBtn}>
          <Text style={styles.cancelText}>Back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" hidden /> {/* Hide for full immersion on iOS */}
      {/* Camera Full Screen */}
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

      {/* Overlay: Semi-transparent mask with cutout */}
      <View style={styles.overlay}>
        {/* Top mask */}
        <View style={[styles.maskSection, styles.topMask]} />
        {/* Bottom mask */}
        <View style={[styles.maskSection, styles.bottomMask]} />
        {/* Left and right masks */}
        <View style={styles.sideMasks}>
          <View style={[styles.maskSection, styles.leftMask]} />
          <View style={[styles.maskSection, styles.rightMask]} />
        </View>
      </View>

      {/* Scanning Rectangle */}
      <View
        style={[
          styles.scanRect,
          {
            borderWidth: SCAN_RECT_BORDER_WIDTH,
            borderColor: '#0BCD4C',
            width: SCAN_RECT_WIDTH,
            height: SCAN_RECT_HEIGHT,
          },
        ]}
      >
        {/* Animated Scanning Line */}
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

      {/* Instructions */}
      <View style={styles.instructions}>
        <Text style={styles.instructionText}>Align QR code within the frame</Text>
      </View>

      {/* Controls */}
      <View style={styles.controls}>
        <TouchableOpacity style={styles.cancelBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.torchBtn, torchOn && styles.torchOn]} onPress={toggleTorch}>
          <Text style={styles.torchText}>  {torchOn ? '🔦' : '💡'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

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
    height: (screenHeight - SCAN_RECT_HEIGHT) / 2,
  },
  bottomMask: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: (screenHeight - SCAN_RECT_HEIGHT) / 2,
  },
  sideMasks: {
    position: 'absolute',
    top: (screenHeight - SCAN_RECT_HEIGHT) / 2,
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
    top: (screenHeight - SCAN_RECT_HEIGHT) / 2,
    left: (screenWidth - SCAN_RECT_WIDTH) / 2,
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
  instructions: {
    position: 'absolute',
    bottom: 100,
    alignSelf: 'center',
  },
  instructionText: {
    color: '#fff',
    fontSize: 14,
    textAlign: 'center',
  },
  controls: {
    position: 'absolute',
    top: 50,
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