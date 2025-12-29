// src/components/WalletActionModal.tsx
import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, TouchableWithoutFeedback } from 'react-native';
import i18n from '../../i18n';

interface WalletActionModalProps {
  visible: boolean;
  onClose: () => void;
  onCreateWallet: () => void;
  onImportWallet: () => void;

}

const WalletActionModal: React.FC<WalletActionModalProps> = ({
  visible,
  onClose,
  onCreateWallet,
  onImportWallet,
}) => {
  return (
    visible && (<Modal
      animationType="slide"
      transparent={true}
      presentationStyle="overFullScreen"
      visible={visible}
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={() => {
        onClose();
      }}>
        <View style={styles.overlay}>
          <View style={styles.modalContainer}>
            <TouchableOpacity style={styles.button} onPress={onCreateWallet}>
              <Text style={styles.buttonText}>{i18n.t("btn_title_create_wallet")}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.button} onPress={onImportWallet}>
              <Text style={styles.buttonText}>{i18n.t("btn_title_import_wallet")}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.button, styles.cancelButton]} onPress={onClose}>
              <Text style={[styles.buttonText, { color: 'black' }]}>{i18n.t("btn_title_cancel")}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableWithoutFeedback>
    </Modal>)
  );
};

export default WalletActionModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
  },
  button: {
    backgroundColor: '#f4f4f4',
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    marginVertical: 6,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#5584f3ff',
  },
  cancelButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
  },
});
