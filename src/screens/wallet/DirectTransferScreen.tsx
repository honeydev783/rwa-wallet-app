import React, { useEffect, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, Image, Modal, Platform, TouchableWithoutFeedback, KeyboardAvoidingView, Keyboard } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as ImagePicker from "expo-image-picker";
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCameraPermissions } from 'expo-camera';
import { StatusBar } from 'expo-status-bar';
import { RootStackParamList } from '../../types/navigation';
import TokenSelectionModal from "../../components/wallet/tokenSelectionModal";
import { Provider, useDispatch, useSelector } from 'react-redux';
import { store } from '../../store/store';
import { initializeWallets, setActiveWallet } from '../../utils/wallet/walletSlice';
import type { RootState } from '../../store/store';
import { transferTokenWithReduxWallet } from "../../utils/tokenTransfer";
import { StackScreenProps } from '@react-navigation/stack';
import { Token } from "../../utils/wallet/tokenSlice";
import i18n from "../../i18n";
import { WalletInfo } from "../../types/wallet";
import { RootSiblingParent } from "react-native-root-siblings";
import { showToast, showToastK } from "../../utils/toast";
import { ethers } from 'ethers';
import TransactionDetailModal from "../../components/wallet/transactionDetailModal";
import { Transaction } from "../../types/transaction";
import LoadingModal from "../../components/wallet/loadingModal";
import { useKeyboardHeight } from "../../utils/wallet/keyboardHeight";
type DirectTransferProps = StackScreenProps<RootStackParamList, 'DirectTransfer'>;

const DirectTransferScreen: React.FC<DirectTransferProps> = ({ route, navigation }) => {
  const tokens: Token[] = useSelector((state: any) => state.tokens.list);
  const { wallets, activeWallet, loading } = useSelector((state: RootState) => state.wallets);
  const { address } = route.params || {};
  const [walletAddress, setWalletAddress] = useState(address || "");
  const [amount, setAmount] = useState("");
  const [walletBalance, setWalletBalance] = useState<number>(0.1); // Placeholder for balance
  // const [tokenName, setToken] = useState("BNB"); // Example token
  const [tokenAddress, setTokenAddress] = useState("0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c");
  const [scanning, setScanning] = useState(false);
  const { nodes, activeNode } = useSelector(
    (state: RootState) => state.node
  );
  const [permission, requestPermission] = useCameraPermissions();
  const isPermissionGranted = Boolean(permission?.granted);
  const [visible, setVisible] = useState(false);
  const [token, setToken] = useState<Token>(tokens[0]);
  const selectedNode: string = useSelector((state: any) => state.node.activeNode?.url);
  const [confirmModalVisible, setConfirmModalVisible] = useState(false);
  const [currentTransaction, setCurrentTransaction] = useState<Transaction | null>(null);
  const [transactionModalVisible, setTransactionModalVisible] = useState(false);
  const [loadingVisible, setLoadingVisible] = useState(false);
  const keyboardHeight = useKeyboardHeight();

  const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  // Function to handle "Paste" action
  const handlePaste = async () => {
    const clipboardContent = await Clipboard.getStringAsync();
    setWalletAddress(clipboardContent);
  };
  async function getTransactionData(txHash: string, walletAddress: string) {
    const node = activeNode?.url;
    const provider = new ethers.JsonRpcProvider(node);
    // Get transaction
    const tx = await provider.getTransaction(txHash);
    if (!tx) {
      return null;
    }

    // Get transaction receipt to access logs and gasUsed
    const receipt = await provider.getTransactionReceipt(txHash);
    if (!receipt) {
      return null;
    }

    // Determine type: In/Out
    const type =
      tx.to?.toLowerCase() === walletAddress.toLowerCase()
        ? "In"
        : tx.from.toLowerCase() === walletAddress.toLowerCase()
          ? "Out"
          : "";

    // Format date
    const block = await provider.getBlock(tx.blockNumber!);
    const date = new Date((block?.timestamp as number) * 1000);
    const formattedDate = date.toISOString().replace('T', ' ').split('.')[0];

    // Gas fee in BNB
    const gasFeeBNB = (Number(receipt.gasUsed) * Number(tx.gasPrice)) / 1e18;

    const token = tokens.find(
      (t: Token) => t.address.toLowerCase() === (tx.to?.toLowerCase())
    );
    // For token transfers, parse the logs
    let symbol = token?.symbol;
    let amount = '';
    if (receipt.logs && receipt.logs.length > 0) {
      const iface = new ethers.Interface([
        "event Transfer(address indexed from, address indexed to, uint256 value)"
      ]);
      const log = receipt.logs.find((log) => {
        // Ensure topics[2] exists
        if (!log.topics || !log.topics[2]) return false;

        // Normalize: remove "0x" and lowercase both
        const topicAddress = log.topics[2].toLowerCase().replace(/^0x/, "");
        const wallet = walletAddress.toLowerCase().replace(/^0x/, "");

        return topicAddress.includes(wallet);
      });

      if (log) {
        try {
          const parsed = iface.parseLog(log);

          amount = ethers.formatUnits(parsed?.args.value, token?.decimals);
        } catch (err) {
        }
      }
    }

    const transaction: Transaction = {
      id: tx.hash,
      from: tx.from.toLowerCase(),
      to: walletAddress.toLowerCase() || '',
      type,
      symbol: symbol || "",
      amount,
      date: formattedDate,
      gasFee: gasFeeBNB.toFixed(6),
      blockNumber: tx.blockNumber!.toString(),
    };

    return transaction;
  }


  // Function to handle "Scan QR Code" action
  const handleScanQRCode = async () => {
    requestPermission();

    setScanning(true);
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status === "granted") {
      navigation.navigate('Scancode');
    } else {
      showToastK(`${i18n.t("text_need_camera_request")}`, keyboardHeight);
    }

  };

  const confirm = async () => {
    if (!activeWallet) {
      setConfirmModalVisible(false);
      showToastK(`${i18n.t("no_active_wallet")}`, keyboardHeight);
      return;
    }

    if(!selectedNode) {
      setConfirmModalVisible(false);
      showToastK(`${i18n.t("no_active_wallet")}`, keyboardHeight);
      return;
    }
    setConfirmModalVisible(false);
    // showToast(`${i18n.t("dialog_message_do_transfer")}`)
    setLoadingVisible(true);

    try {

      const txHash = await transferTokenWithReduxWallet(
        activeWallet,
        token.address,
        token.decimals,
        walletAddress,
        amount,
        selectedNode
      );

      const transaction = await getTransactionData(txHash, walletAddress)
      setLoadingVisible(false);
      setCurrentTransaction(transaction)
      setTransactionModalVisible(true)
    } catch (error: any) {
      await sleep(2500);
      setLoadingVisible(false);
      showToastK(`${i18n.t("toast_message_transfer_failed")}`, keyboardHeight)
    }
    setWalletAddress("");
    setAmount("");
  }

  // Function to handle "Submit"
  const handleSubmit = async () => {
    if (!walletAddress) {
      showToastK(`${i18n.t("edit_hint_input_address")}`, keyboardHeight);
      return;
    }
    if (!amount) {
      showToastK(`${i18n.t("title_transfer_count")}`, keyboardHeight);
      return;
    }
    if (walletBalance < Number(amount)) {
      showToastK(`${i18n.t("toast_message_usdt_Insufficient")}`, keyboardHeight)
      return;
    }
    if (!activeWallet) {
      showToastK(`${i18n.t("no_active_wallet")}`, keyboardHeight);
      return;
    }
    setConfirmModalVisible(true)

  };
  useEffect(() => {
    setWalletBalance(Number(activeWallet?.holdings.find(h => h.address == token.address)?.holding))
  }, [token])

  useEffect(() => {
    if(!activeWallet) {
      return
    }
    if(Number(amount) > Number(activeWallet?.holdings.find(h => h.address === token.address)?.holding)) {
        showToastK(`${i18n.t("toast_message_usdt_Insufficient")}`, keyboardHeight)
    }
  }, [amount])

  const toogleModal = () => {
    setVisible(!visible);
  }
  if (!permission) {
    // Permission dialog is shown while requesting
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="auto" />
        <Text>{i18n.t("text_request_camera_access")}</Text>
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <RootSiblingParent>
        <TouchableWithoutFeedback onPress={() => Keyboard.dismiss()}>
          <View style={{ flex: 1 }}>
            <View style={styles.header}>
              <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                <Ionicons name="chevron-back" size={20} color="white" />
              </TouchableOpacity>
              <Text style={styles.headerText}>{i18n.t("title_transaction")}</Text>
            </View>
            <KeyboardAvoidingView
              style={styles.modalContainer}
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
              <View style={styles.content}>
                {/* Address Section */}
                <View style={styles.section}>
                  <View style={styles.row}>
                    <Text style={styles.rowText}>{i18n.t("title_to_address")}</Text>
                    <View style={styles.iconsContainer}>
                      <TouchableOpacity onPress={handlePaste}>
                        <Text style={styles.allButtonText}>{i18n.t("title_paste")}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={handleScanQRCode} style={{ marginLeft: 10 }}>
                        <Image source={require('../../../assets/ic_scan.png')} style={{ width: 23, height: 23, tintColor: 'black' }} />
                      </TouchableOpacity>
                    </View>
                  </View>
                  <TextInput
                    style={styles.input}
                    placeholder={i18n.t("edit_hint_copy_input_address")}
                    value={walletAddress}
                    autoCapitalize="none"
                    onChangeText={setWalletAddress}
                  />
                </View>

                {/* Transfer Amount Section */}
                <View style={styles.section}>
                  <View style={styles.row}>
                    <Text style={styles.rowText}>{i18n.t("title_transfer_amount")}</Text>
                    <View style={styles.tokenContainer}>
                      <TouchableOpacity onPress={() => setVisible(true)} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                        <Text style={styles.tokenText}>{token.symbol}</Text>
                      </TouchableOpacity>
                      <Ionicons name="chevron-forward" size={18} color="black" />
                    </View>
                  </View>
                  <TextInput
                    style={styles.input}
                    placeholder={i18n.t("title_transfer_count")}
                    keyboardType="numeric"
                    value={amount}
                    autoCapitalize="none"
                    onChangeText={setAmount}
                  />
                  <TouchableOpacity onPress={() => setAmount(walletBalance.toString())} style={styles.allButton}>
                    <Text style={styles.allButtonText}>{i18n.t("title_all_amount")}</Text>
                  </TouchableOpacity>
                  <View style={styles.row}>
                    <Text style={styles.balanceText}>{i18n.t("title_wallet_balance")}</Text>
                    <Text style={styles.balanceAmount}>{activeWallet?.holdings.find(h => h.address === token.address)?.holding}</Text>
                  </View>
                </View>

                {/* Submit Button */}
                <TouchableOpacity style={styles.submitButton} disabled={loadingVisible} onPress={handleSubmit}>
                  <Text style={styles.submitButtonText}>{i18n.t("btn_title_submit")}</Text>
                </TouchableOpacity>
              </View>
            </KeyboardAvoidingView>
          </View>
        </TouchableWithoutFeedback>
        {
          visible && (
            <TokenSelectionModal visible={visible} setToken={setToken} onClose={toogleModal} />
          )
        }
        <Modal transparent visible={confirmModalVisible} animationType="fade">
          <View style={styles.overlay}>
            <View style={styles.alertBox}>
              <Text style={styles.alertTitle}>{i18n.t("dialog_title_hint")}</Text>
              <Text style={styles.alertMessage}>
                {i18n.t("title_confirm_proceed_transaction")}
              </Text>

              <View style={styles.buttonRow}>
                <TouchableOpacity style={styles.cancelButton} onPress={() => setConfirmModalVisible(false)}>
                  <Text style={styles.cancelText}>{i18n.t("btn_title_cancel")}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.okButton}
                  onPress={async () => { await confirm() }}
                >
                  <Text style={styles.okText}>{i18n.t("confirm_button")}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
        <LoadingModal
          visible={loadingVisible}
          message={i18n.t("dialog_message_do_transfer")}
        />
        <TransactionDetailModal visible={transactionModalVisible} onClose={setTransactionModalVisible} tx={currentTransaction as Transaction} symbol={currentTransaction?.symbol as string} />
      </RootSiblingParent>
    </SafeAreaView>
  );
}
export default DirectTransferScreen;
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(52, 179, 190, 1)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    backgroundColor: 'rgba(52, 179, 190, 1)',
    // height: 50,
  },
  backButton: {
    position: 'absolute',
    left: 8,
  },
  headerText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    textAlign: 'center',
  },
  content: {
    flex: 1,
    backgroundColor: '#ede8e8ef',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-start',
  },
  section: {
    marginTop: 10,
    padding: 10,
    backgroundColor: 'white',
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  rowText: {
    fontSize: 14,
    color: "#333",
  },
  iconsContainer: {
    flexDirection: "row",
  },
  input: {
    padding: 10,
    marginBottom: 10,
    fontSize: 16,

  },
  tokenContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  tokenText: {
    fontSize: 14,
    marginRight: 5,
  },
  allButton: {
    alignItems: "flex-end",
  },
  allButtonText: {
    color: "rgba(52, 179, 190, 1)",
    fontSize: 14,
  },
  balanceText: {
    fontSize: 14,
    color: "#333",
  },
  balanceAmount: {
    fontSize: 14,
    color: "#333",
  },
  submitButton: {
    backgroundColor: "rgba(52, 179, 190, 1)",
    paddingVertical: 15,
    borderRadius: 8,
    margin: 20,
    alignItems: "center",
  },
  submitButtonText: {
    color: "#fff",
    fontSize: 16,
  },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  alertBox: {
    width: '90%',
    flexDirection: 'column',
    backgroundColor: "white",
    padding: 10,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },
  alertTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#222",
    paddingLeft: 10,
    marginBottom: 8,
    textAlign: "left",
  },
  alertMessage: {
    fontSize: 16,
    fontFamily: 'bold',
    color: "#333",
    textAlign: "left",
    paddingLeft: 10,
    paddingTop: 10,
    marginBottom: 20,
  },
  buttonRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingTop: 30,
  },
  cancelButton: {
    backgroundColor: "#fff",
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  okButton: {
    backgroundColor: "#fff",
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  cancelText: { color: "#333", fontSize: 13, fontFamily: 'bold', },
  okText: { color: "#333", fontSize: 13, fontFamily: 'bold', },
});
