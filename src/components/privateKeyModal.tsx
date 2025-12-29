import React, { useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import Ionicons from 'react-native-vector-icons/Ionicons';

interface PrivateKeyModalProps {
  visible: boolean;
  onClose: () => void;
  privateKey: string;
}

const PrivateKeyModal: React.FC<PrivateKeyModalProps> = ({ visible, onClose, privateKey }) => {
  const [masked, setMasked] = useState(true);

  const toggleMask = () => setMasked((prev) => !prev);

  const maskedKey = masked
    ? privateKey.replace(/.(?=.{4})/g, '*') // mask all except last 4 chars
    : privateKey;

  return (
    <Modal visible={visible} animationType="slide" transparent={true}>
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Private Key</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#fff" />
            </TouchableOpacity>
          </View>

          {/* QR Code */}
          <View style={styles.qrContainer}>
            <TouchableOpacity onPress={toggleMask} activeOpacity={0.8}>
              {masked ? (
                <View style={styles.maskedQR}>
                  <Ionicons name="eye-off" size={40} color="#aaa" />
                </View>
              ) : (
                <QRCode value={privateKey} size={180} />
              )}
            </TouchableOpacity>
          </View>

          {/* Plaintext */}
          <TouchableOpacity style={styles.textContainer} onPress={toggleMask}>
            <Text style={styles.privateKey}>{maskedKey}</Text>
            <Ionicons
              name={masked ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color="#bbb"
              style={{ marginLeft: 8 }}
            />
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    width: '90%',
    backgroundColor: '#1e1e1e',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 16,
  },
  title: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  qrContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 20,
  },
  maskedQR: {
    width: 180,
    height: 180,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
  },
  textContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  privateKey: {
    color: '#fff',
    fontSize: 12,
    letterSpacing: 0.5,
  },
});

export default PrivateKeyModal;
