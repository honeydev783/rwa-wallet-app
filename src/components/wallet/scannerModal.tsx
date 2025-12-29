import React, { useRef, useEffect, useState } from 'react';
import {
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
  StatusBar,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import i18n from '../../i18n';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
const SCAN_RECT_WIDTH = screenWidth * 0.7;
const SCAN_RECT_HEIGHT = SCAN_RECT_WIDTH;
const SCAN_RECT_BORDER_WIDTH = 2;

interface ScannerModalProps {
  visible: boolean;
  onClose: (visible: boolean) => void;
  onScan: (data: string) => void;
}

const ScannerModal: React.FC<ScannerModalProps> = ({ visible, onClose, onScan }) => {
  const [hasPermission, setHasPermission] = useState(false);
  const [cameraError, setCameraError] = useState<CameraMountError | null>(null);
  const [isScanning, setIsScanning] = useState(true);
  const [torchOn, setTorchOn] = useState(false);
  const cameraRef = useRef<CameraView>(null);
  const scanLineAnim = useRef(new Animated.Value(0)).current;
  const [permission, requestPermission] = useCameraPermissions();
  const insets = useSafeAreaInsets();

  const SCAN_RECT_X = (screenWidth - SCAN_RECT_WIDTH) / 2;
  const SCAN_RECT_Y = (screenHeight - SCAN_RECT_HEIGHT) / 2 + insets.top;

  // Permissions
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

  // Animate scan line
  useEffect(() => {
    if (!isScanning) return;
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

  const handleBarCodeScanned = ({ data }: BarcodeScanningResult) => {
    if (!isScanning || !data) return;
    setIsScanning(false);
    scanLineAnim.stopAnimation();
    onScan(data); //  Return scanned data to parent
    onClose(false); // Close modal automatically
  };

  const handleCameraError = (error: CameraMountError) => {
    setCameraError(error);
    Alert.alert('Camera Error', error.message);
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" hidden />
        {hasPermission ? (
          <>
            <CameraView
              ref={cameraRef}
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={isScanning ? handleBarCodeScanned : undefined}
              onMountError={handleCameraError}
              enableTorch={torchOn}
            />

            {/* Dark Mask Overlay */}
            <View style={styles.overlay}>
              <View style={[styles.maskSection, styles.topMask, { height: (screenHeight - SCAN_RECT_HEIGHT) / 2 + insets.top }]} />
              <View style={[styles.maskSection, styles.bottomMask, { height: (screenHeight - SCAN_RECT_HEIGHT) / 2 + insets.bottom }]} />
              <View style={[styles.sideMasks, { top: (screenHeight - SCAN_RECT_HEIGHT) / 2 + insets.top }]}>
                <View style={[styles.maskSection, styles.leftMask]} />
                <View style={[styles.maskSection, styles.rightMask]} />
              </View>
            </View>

            {/* Scan Rectangle */}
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

            {/* Controls */}
            <View style={[styles.controls, { top: 50 + insets.top }]}>
              <TouchableOpacity style={styles.cancelBtn} onPress={()=>onClose(false)}>
                <Text style={styles.cancelText}>{i18n.t("btn_title_cancel")}</Text>
              </TouchableOpacity>
              {/* <TouchableOpacity style={[styles.torchBtn, torchOn && styles.torchOn]} onPress={() => setTorchOn(!torchOn)}>
                <Text style={styles.torchText}>{torchOn ? '🔦' : '💡'}</Text>
              </TouchableOpacity> */}
            </View>
          </>
        ) : (
          <Text style={styles.errorText}>Camera permission denied or error occurred.</Text>
        )}
      </SafeAreaView>
    </Modal>
  );
};

export default ScannerModal;

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#000' },
  overlay: { 
    ...StyleSheet.absoluteFillObject, 
    justifyContent: 'center', 
    alignItems: 'center'
},
  maskSection: { 
    backgroundColor: 'rgba(0, 0, 0, 0.5)'
},
  topMask: { 
    position: 'absolute', 
    top: 0, 
    left: 0, 
    right: 0 
},
  bottomMask: { 
    position: 'absolute', 
    bottom: 0, 
    left: 0, 
    right: 0 
},
  sideMasks: { 
    position: 'absolute', 
    left: 0, 
    right: 0, 
    height: SCAN_RECT_HEIGHT, 
    flexDirection: 'row' 
},
  leftMask: { 
    flex: 1 
},
  rightMask: { 
    flex: 1 
},
  scanRect: { 
    position: 'absolute', 
    borderRadius: 10, 
    overflow: 'hidden', 
    backgroundColor: 'transparent' 
},
  scanLine: { 
    position: 'absolute', 
    top: 0, 
    left: 0, 
    right: 0, 
    height: 2, 
    backgroundColor: '#0BCD4C' 
},
  controls: { 
    position: 'absolute', 
    left: 20, 
    right: 20, 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center' 
},
  cancelBtn: { 
    backgroundColor: 'rgba(255, 255, 255, 0.2)', 
    paddingHorizontal: 15, 
    paddingVertical: 10, 
    borderRadius: 20 
},
  cancelText: { 
    color: '#fff', 
    fontSize: 14, 
    fontWeight: 'bold' 
},
  torchBtn: { 
    backgroundColor: 'rgba(255, 255, 255, 0.2)', 
    paddingHorizontal: 15, 
    paddingVertical: 10, 
    borderRadius: 20 
},
  torchOn: { 
    backgroundColor: 'rgba(255, 165, 0, 0.5)' 
},
  torchText: { 
    color: '#fff', 
    fontSize: 14 
},
  errorText: { 
    flex: 1, 
    color: '#fff', 
    textAlign: 'center', 
    textAlignVertical: 'center', 
    fontSize: 16 
},
});
