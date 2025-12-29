import React, { useState, useEffect, useCallback } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, Image, Pressable, Animated, Easing, Modal, TouchableWithoutFeedback, Keyboard, KeyboardAvoidingView, Platform } from "react-native";
import * as Clipboard from "expo-clipboard";
import { SafeAreaView } from 'react-native-safe-area-context';
import { RootSiblingParent } from 'react-native-root-siblings';
import { showToast } from '../../utils/toast';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Provider, useDispatch, useSelector } from 'react-redux';
import type { RootState } from '../../store/store';
import { Token } from "../../utils/wallet/tokenSlice";
import WalletListModal from "../../components/wallet/walletListModal";
import SlippageSettingModal from "../../components/wallet/SlippageSettingModal";
import SwapTokenSelectionModal from "../../components/wallet/swapTokenSelectionModal";
import { ethers } from "ethers";
import { getRouterContract, PANCAKE_ROUTER_ADDRESS } from "../../utils/swap/pancakeRouter";
import ERC20_ABI from "../../utils/abis/erc20.json"; // create ERC20 standard ABI
import i18n from "../../i18n";
import { EXCEPTIONAL_ROUTES } from "../../utils/tokenUtils";
import { initializeWallets, refreshWalletHoldings, setActiveWallet } from '../../utils/wallet/walletSlice';
import { AppDispatch } from '../../store/store';
import TransactionDetailModal from "../../components/wallet/transactionDetailModal";
import { SwapTransaction } from "../../types/transaction";
import SwapTransactionDetailModal from "../../components/wallet/swapTransactionDetailModal";
import { RootStackParamList } from '../../types/navigation';
import { StackScreenProps } from '@react-navigation/stack';
import { WalletInfo } from "../../types/wallet";
type Props = StackScreenProps<RootStackParamList, 'Swap'>;

const SwapScreen: React.FC<Props> = ({ route, navigation }) => {
    const { source } = route.params;
    const activeWallet = useSelector((state: RootState) => state.wallets.activeWallet);
    const dispatch = useDispatch<AppDispatch>();
    const [balance, setBalance] = useState(0);
    const [sourceToken, setSourceToken] = useState<Token>(source);
    const tokens = useSelector((state: any) => state.tokens.list);
    const { nodes, activeNode } = useSelector(
        (state: RootState) => state.node
    );
    const [sendAmount, setSendAmount] = useState("");
    const [amountPercent, setAmountPercent] = useState(0);
    const [receiveAmount, setReceiveAmount] = useState("");
    const [targetToken, setTargetToken] = useState<Token>();
    const [swapPrice, setSwapPrice] = useState(0);
    const [minimumReceiveAmount, setMinimumReceiveAmount] = useState("0");
    const [priceSlippage, setPriceSlippage] = useState(0);
    const [listModalVisible, setListModalVisible] = useState(false);
    const [slippageVisible, setSlippageVisible] = useState(false);
    const [tokenSelectionVisible, setTokenSelectionVisible] = useState(false);
    const [type, setType] = useState("Out");
    const slippagePercent = useSelector((state: RootState) => state.slippage.value); // e.g., 1 for 1%
    const [buttonText, setButtonText] = useState(`${i18n.t("title_hit_input_exchange_number")}`);
    const [pathText, setPathText] = useState("-");
    const spinValue = React.useRef(new Animated.Value(0)).current;
    const [isSpinning, setIsSpinning] = useState(false);

    const walletSpinValue = React.useRef(new Animated.Value(0)).current;
    const [walletSpinning, setWalletSpinning] = useState(false);
    const [confirmModalVisible, setConfirmModalVisible] = useState(false);
    const [errorModalVisible, setErrorModalVisible] = useState(false);
    const [currentTransaction, setCurrentTransaction] = useState<SwapTransaction | null>(null);
    const [transactionModalVisible, setTransactionModalVisible] = useState(false);
    const [path, setPath] = useState<string[]>([]);
    const [isReverting, setIsReverting] = useState(false);
    const from = sourceToken.address;
    const to = targetToken?.address;
    const startWalletSpinning = () => {
        setWalletSpinning(true);
        Animated.loop(
            Animated.timing(walletSpinValue, {
                toValue: 1,
                duration: 1000,
                easing: Easing.linear,
                useNativeDriver: true,
            })
        ).start();
    };

    const stopWalletSpinning = () => {
        setWalletSpinning(false);
        walletSpinValue.stopAnimation();
        walletSpinValue.setValue(0);
    };
    const walletSpin = walletSpinValue.interpolate({
        inputRange: [0, 1],
        outputRange: ["0deg", "360deg"],
    });

    const reloadActiveWalletHoldings = async () => {
        await dispatch(refreshWalletHoldings());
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
        const type = "Swap";

        // Format date
        const block = await provider.getBlock(tx.blockNumber!);
        const date = new Date((block?.timestamp as number) * 1000);
        const formattedDate = date.toISOString().replace('T', ' ').split('.')[0];

        // Gas fee in BNB
        const gasFeeBNB = (Number(receipt.gasUsed) * Number(tx.gasPrice)) / 1e18;

        // 4. Try to detect "Swap" events
        const iface = new ethers.Interface([
            "event Swap(address indexed sender, uint amount0In, uint amount1In, uint amount0Out, uint amount1Out, address indexed to)"
        ]);

        // PancakeSwap/Uniswap V2 pair events emit these logs
        const swapLogs = receipt.logs
            .map((log: any) => {
                try {
                    return iface.parseLog(log);
                } catch {
                    return null;
                }
            })
            .filter(Boolean);

        if (!swapLogs.length) {
        }

        let amountIn = "0";
        let amountOut = "0";

        // 5. Extract amounts
        for (const parsed of swapLogs) {
            if (parsed) {
                const { amount0In, amount1In, amount0Out, amount1Out } = parsed.args;
                if (BigInt(amount0In) > 0n || BigInt(amount1In) > 0n) {
                    amountIn = ethers.formatUnits(
                        BigInt(amount0In) > 0n ? amount0In : amount1In,
                        sourceToken.decimals
                    );
                    amountOut = ethers.formatUnits(
                        BigInt(amount0Out) > 0n ? amount0Out : amount1Out,
                        targetToken?.decimals
                    );
                }
            }
        }

        // 7. Build unified swap transaction object
        const transaction = {
            id: tx.hash,
            type,
            fromToken: sourceToken.address,
            toToken: targetToken?.address || "",
            fromSymbol: sourceToken.symbol,
            toSymbol: targetToken?.symbol || "",
            amountFrom: amountIn,
            amountTo: amountOut,
            address: tx.from,
            gasFee: gasFeeBNB.toFixed(6),
            date: formattedDate,
            blockNumber: tx.blockNumber,
        };

        return transaction;
    }
    const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

    const confirm = async () => {
        setIsSpinning(true);
        const provider = new ethers.JsonRpcProvider(activeNode?.url);
        const wallet = new ethers.Wallet(activeWallet?.privateKey as string, provider);
        const router = getRouterContract(provider).connect(wallet);
        setConfirmModalVisible(false);
        setButtonText(`${i18n.t("message_swap_waiting")}`);
        showToast(`${i18n.t("toast_swap_processing")}`);
        const amountIn = ethers.parseUnits(sendAmount, sourceToken.decimals);
        const deadline = BigInt(Math.floor(Date.now() / 1000) + 60 * 10); // 10 minutes


        try {
            const isBNBIn = sourceToken.symbol === "BNB";
            const isBNBOut = targetToken?.symbol === "BNB";

            let tx;

            if (isBNBIn) {
                // ✅ Case 1: BNB → Token
                const amounts = await router.getAmountsOut(amountIn, path);
                const amountOutMin = amounts[path.length - 1] - (amounts[path.length - 1] * BigInt(Math.round(slippagePercent * 10)) / 1000n);

                tx = await router.swapExactETHForTokensSupportingFeeOnTransferTokens(
                    amountOutMin,
                    path,
                    wallet.address,
                    deadline,
                    { value: amountIn } // send BNB
                );
            } else if (isBNBOut) {
                // ✅ Case 2: Token → BNB
                const tokenIn = new ethers.Contract(sourceToken.address, ERC20_ABI, wallet);
                const allowance = await tokenIn.allowance(wallet.address, PANCAKE_ROUTER_ADDRESS);

                if (allowance < amountIn) {
                    const approveTx = await tokenIn.approve(PANCAKE_ROUTER_ADDRESS, amountIn);
                    await approveTx.wait();
                }

                const amounts = await router.getAmountsOut(amountIn, path);
                const amountOutMin = amounts[path.length - 1] - (amounts[path.length - 1] * BigInt(Math.round(slippagePercent * 10)) / 1000n);

                tx = await router.swapExactTokensForETHSupportingFeeOnTransferTokens(
                    amountIn,
                    amountOutMin,
                    path,
                    wallet.address,
                    deadline
                );
            } else {
                // ✅ Case 3: Token → Token
                const tokenIn = new ethers.Contract(sourceToken.address, ERC20_ABI, wallet);
                const allowance = await tokenIn.allowance(wallet.address, PANCAKE_ROUTER_ADDRESS);

                if (allowance < amountIn) {
                    const approveTx = await tokenIn.approve(PANCAKE_ROUTER_ADDRESS, amountIn);
                    await approveTx.wait();
                }

                const amounts = await router.getAmountsOut(amountIn, path);
                const amountOutMin = amounts[path.length - 1] - (amounts[path.length - 1] * BigInt(Math.round(slippagePercent * 10)) / 1000n);

                tx = await router.swapExactTokensForTokensSupportingFeeOnTransferTokens(
                    amountIn,
                    amountOutMin,
                    path,
                    wallet.address,
                    deadline
                );
            }

            await tx.wait();
            setIsSpinning(false);
            showToast(`${i18n.t("toast_swap_success")}`);
            setSendAmount("");
            setReceiveAmount("");
            setButtonText(`${i18n.t("title_hit_input_exchange_number")}`)
            await refresh();
            // const transaction = await getTransactionData(tx.hash, wallet.address);
            // setCurrentTransaction(transaction);
            // setTransactionModalVisible(true);

        } catch (error) {
            setIsSpinning(false);
            setErrorModalVisible(true);
        }

    }

    const handleSwap = async () => {
        try {
            if (buttonText !== `${i18n.t("title_exchange")}`)
                return;
            if (!activeWallet || !sourceToken || !targetToken) {
                showToast(`${i18n.t("toast_swap_missing_inputs_notification")}`)
                return;
            }


            setConfirmModalVisible(true);


        } catch (err) {
            setButtonText(`${sourceToken.symbol} ${i18n.t("toast_message_swap_failed")}`);
        }
    };
    const formatSymbol = (symbol: string) => {
        if (symbol.length >= 6) {
            const shortString = symbol.slice(0, 3) + '...';
            return shortString;
        } else {
            return symbol;
        }
    }
    useEffect(() => {
        const fetchEstimatedAmount = async () => {
            try {
                if (!activeWallet || !sourceToken || !targetToken) {
                    setReceiveAmount("");
                    setPathText("-");
                    setButtonText(`${i18n.t("title_hit_input_exchange_number")}`)
                    return;
                }
                if (buttonText === i18n.t("message_swap_waiting")) {
                    return;
                }
                setButtonText(`${i18n.t("title_price_udpating")}`);
                const provider = new ethers.JsonRpcProvider(activeNode?.url);
                const router = getRouterContract(provider);

                const amountIn = ethers.parseUnits(sendAmount, sourceToken.decimals);

                const from = sourceToken.address;
                const to = targetToken.address;

                let path: string[];
                if (
                    EXCEPTIONAL_ROUTES[from.toLowerCase()] &&
                    EXCEPTIONAL_ROUTES[from.toLocaleLowerCase()][to.toLowerCase()]
                ) {
                    path = EXCEPTIONAL_ROUTES[from.toLowerCase()][to.toLowerCase()];
                    setPath(path)
                } else {
                    path = [sourceToken.address, targetToken.address];
                    setPath(path)
                }

                // onvert path addresses → token symbols
                const formattedPath = path
                    .map(addr => {
                        const token = tokens.find(
                            (t: { address: string; }) => t.address.toLowerCase() === addr.toLowerCase()
                        );
                        return token ? token.symbol : addr.slice(0, 6) + "..."; // fallback if missing
                    })
                    .join(" -> ");

                // Update UI state
                setPathText(formattedPath);

                const amountsOut = await router.getAmountsOut(amountIn, path);

                setReceiveAmount(Number(ethers.formatUnits(amountsOut[path.length - 1], targetToken.decimals)).toString());
                setMinimumReceiveAmount((Number(ethers.formatUnits(amountsOut[path.length - 1], targetToken.decimals)) * (100 - slippagePercent) / 100.0).toString());
                const balanceHolding = activeWallet?.holdings.find(h => h.address === sourceToken.address)?.holding;
                const formatttedAmountIn = ethers.formatUnits(amountIn, sourceToken.decimals);
                if (!balanceHolding || balanceHolding < Number(formatttedAmountIn))
                    setButtonText(`${i18n.t("message_hint_amount_Insufficient")}`);
                else
                    setButtonText(`${i18n.t("title_exchange")}`)
            } catch (err) {
                setButtonText(`${i18n.t("message_update_price_failed")}`);
                setReceiveAmount("");
                setMinimumReceiveAmount("-")
            }
        };

        fetchEstimatedAmount();
    }, [sendAmount, sourceToken, targetToken, activeWallet, useSelector((state: RootState) => state.slippage.value)]);

    useEffect(() => {
        if (buttonText === i18n.t("title_price_udpating")) {
            setIsSpinning(true);
            Animated.loop(
                Animated.timing(spinValue, {
                    toValue: 1,
                    duration: 1000,
                    easing: Easing.linear,
                    useNativeDriver: true,
                })
            ).start();
        } else {
            setIsSpinning(false);
            spinValue.stopAnimation();
            spinValue.setValue(0);
        }
    }, [buttonText]);

    useEffect(() => {
        if (activeWallet) {
            startWalletSpinning();
            reloadActiveWalletHoldings().finally(stopWalletSpinning);
        }
    }, [activeWallet?.address]);

    const spin = spinValue.interpolate({
        inputRange: [0, 1],
        outputRange: ["0deg", "360deg"],
    });
    const setMainWallet = useCallback((w: WalletInfo) => {
        dispatch(setActiveWallet(w.address));
        setListModalVisible(false);
    }, [dispatch])

    const refresh = async () => {
        if (walletSpinning) return; // prevent re-click during load
        startWalletSpinning();
        try {
            await reloadActiveWalletHoldings();
        } catch (error) {
        } finally {
            stopWalletSpinning();
        }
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
                            <Text style={styles.headerText}>{i18n.t("title_exchange")}</Text>
                        </View>
                        <View style={styles.content}>
                            <KeyboardAvoidingView
                                style={styles.modalContainer}
                                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                            >
                                <View style={styles.mainSection}>
                                    <View style={styles.actionRow}>
                                        <Text> {activeWallet?.name}</Text>
                                        <View style={styles.iconGroup}>
                                            <TouchableOpacity
                                                onPress={refresh}
                                            >
                                                <Animated.Image
                                                    source={require('../../../assets/ic_refresh_black.png')}
                                                    style={[styles.topIcon, { transform: [{ rotate: walletSpin }] }]}
                                                />
                                            </TouchableOpacity>

                                            <TouchableOpacity onPress={() => setListModalVisible(true)}><Image source={require('../../../assets/wallet.png')} style={styles.topIcon} /></TouchableOpacity>
                                            <TouchableOpacity onPress={() => setSlippageVisible(true)}><Image source={require('../../../assets/ic_setting_black.png')} style={styles.topIcon} /></TouchableOpacity>
                                        </View>

                                    </View>
                                    <Text style={styles.address}>{activeWallet?.address.slice(0, 6) + '...' + activeWallet?.address.slice(-4)}</Text>
                                    <View style={styles.balanceRow}>
                                        <Text>{i18n.t("title_token_send")}</Text>
                                        <Text>{i18n.t("title_token_balance")}: {activeWallet?.holdings.find(h => h.address === sourceToken.address)?.holding.toFixed(8)}</Text>
                                    </View>

                                    <View style={styles.firstRow}>
                                        <View >
                                            <Pressable style={styles.sourceSection} onPress={() => {
                                                setType("Out");
                                                setTokenSelectionVisible(true);

                                            }}>
                                                <View style={styles.sourceToken}>
                                                    <Image source={{ uri: sourceToken?.logoURL }} style={styles.tokenIcon} />
                                                </View>
                                                <View style={styles.symbol}>
                                                    <TouchableOpacity style={styles.downArrow} onPress={() => {
                                                        setType("Out");
                                                        setTokenSelectionVisible(true);
                                                    }}>
                                                        <Text style={styles.symbolText}>{sourceToken?.symbol.length < 6 ? sourceToken?.symbol : sourceToken?.symbol.slice(0, 3) + '...'}</Text>
                                                        <Ionicons name="caret-down" size={16} color="black" />
                                                    </TouchableOpacity>
                                                    <Text>{i18n.t("title_bsc_link")}</Text>

                                                </View>
                                            </Pressable>

                                        </View>

                                        <View style={styles.sendAmountInput}>
                                            <TextInput placeholder={i18n.t("title_transfer_out_number")} autoCapitalize="none" keyboardType="numeric"
                                                value={sendAmount} onChangeText={setSendAmount} style={styles.sendAmountText} />
                                            {sendAmount && (
                                                <Text style={{ fontSize: 10 }}>
                                                    {"≈" + Number(Number(sendAmount) * Number(sourceToken.price)).toFixed(4) + "$"}
                                                </Text>
                                            )}
                                        </View>
                                    </View>
                                    <View style={styles.percentRow}>
                                        {
                                            [
                                                { label: `${i18n.t("clean_up")}`, value: 0 },
                                                { label: '25%', value: 25 },
                                                { label: '50%', value: 50 },
                                                { label: '75%', value: 75 },
                                                { label: '100%', value: 100 },
                                            ].map((item) => (
                                                <TouchableOpacity key={item.label} onPress={() => {
                                                    const amt = ((activeWallet?.holdings.find(h => h.address === sourceToken.address)?.holding || 0) * item.value / 100).toFixed(4);
                                                    setSendAmount(amt);
                                                }}>
                                                    <Text style={styles.proText}>{item.label}</Text>
                                                </TouchableOpacity>
                                            ))
                                        }

                                    </View>

                                    <TouchableOpacity style={styles.estimateTitleRow} onPress={() => {
                                        if (targetToken?.address) {
                                            setSourceToken(targetToken);
                                            setTargetToken(undefined);
                                        }
                                    }}>
                                        <Text>{i18n.t("title_swap_receive")}</Text>
                                        <Image source={require('../../../assets/ic_up_down.png')} style={styles.updownIcon} />
                                    </TouchableOpacity>
                                    <View style={styles.firstRow}>
                                        <View >
                                            <Pressable style={styles.sourceSection} onPress={() => {
                                                setType("In");
                                                setTokenSelectionVisible(true);
                                            }}>
                                                <View style={styles.sourceToken}>
                                                    {targetToken ? <Image source={{ uri: targetToken?.logoURL }} style={styles.tokenIcon} />
                                                        : <Image source={require('../../../assets/ic_token_unkown.png')} style={styles.tokenIcon} />
                                                    }
                                                </View>
                                                <View style={styles.symbol}>
                                                    <TouchableOpacity style={styles.downArrow} onPress={() => {
                                                        setType("In");
                                                        setTokenSelectionVisible(true);
                                                    }}>
                                                        <Text style={styles.symbolText}>{formatSymbol(targetToken?.symbol || i18n.t("title_select"))}</Text>
                                                        <Ionicons name="caret-down" size={16} color="black" />
                                                    </TouchableOpacity>
                                                    {targetToken && (<Text>{i18n.t("title_bsc_link")}</Text>)}
                                                </View>

                                            </Pressable>

                                        </View>
                                        <View style={styles.sendAmountInput}>
                                            <TextInput placeholder={i18n.t("title_receiver_number")} autoCapitalize="none"
                                                value={receiveAmount
                                                    ? parseFloat(receiveAmount).toFixed(7)
                                                    : ""} style={styles.sendAmountText} editable={false} />
                                            {receiveAmount && (
                                                <Text style={{ fontSize: 10 }}>
                                                    {"≈" + Number(Number(receiveAmount) * Number(targetToken?.price)).toFixed(7) + "$"}
                                                </Text>
                                            )}
                                        </View>
                                    </View>
                                    <View>
                                        <TouchableOpacity
                                            onPress={handleSwap}
                                            disabled={buttonText === i18n.t("message_update_price_failed") || buttonText === i18n.t("message_hint_amount_Insufficient") || buttonText === i18n.t("message_swap_waiting") || !sendAmount || !receiveAmount}
                                            style={[styles.swapButton, { backgroundColor: buttonText === i18n.t("message_swap_waiting") ? `rgba(144, 170, 172, 0.68)` : `rgba(52, 179, 190, 1)` }]}
                                        >
                                            <View style={styles.buttonRow}>
                                                {isSpinning && (
                                                    <Animated.Image
                                                        source={require("../../../assets/ic_refresh_black.png")}
                                                        style={[styles.spinIcon, { transform: [{ rotate: spin }] }]}
                                                    />
                                                )}
                                                <Text style={styles.swapButtonText}>{buttonText}</Text>
                                            </View>
                                        </TouchableOpacity>
                                    </View>
                                    <View style={styles.swapInfoSection}>
                                        <View style={styles.infoRow}>
                                            <Text style={styles.infoText}>{i18n.t("title_exchange_price")}</Text>
                                            <View style={{ flexDirection: 'row' }}>
                                                {!isReverting && <Text style={styles.infoText}>{sendAmount && receiveAmount ? "1 " + sourceToken.symbol + " ≈ " + Number(Number(receiveAmount) / Number(sendAmount)).toFixed(7) + " " + targetToken?.symbol : "-"}</Text>}
                                                {isReverting && <Text style={styles.infoText}>{sendAmount && receiveAmount ? "1 " + targetToken?.symbol + " ≈ " + Number(Number(sendAmount) / Number(receiveAmount)).toFixed(7) + " " + sourceToken?.symbol : "-"}</Text>}
                                                {sendAmount && receiveAmount && (
                                                    <TouchableOpacity onPress={() => setIsReverting(!isReverting)}>
                                                        <Image source={require('../../../assets/transfer.png')} style={{ width: 20, height: 20 }} />
                                                    </TouchableOpacity>)
                                                }
                                            </View>
                                        </View>
                                        <View style={styles.infoRow}>
                                            <Text style={styles.infoText}>{i18n.t("title_min_receive_number")}</Text>
                                            <Text style={styles.infoText}>{sendAmount && receiveAmount && minimumReceiveAmount ? Number(minimumReceiveAmount).toFixed(7) + "(≈" + Number(Number(minimumReceiveAmount) * Number(targetToken?.price)).toFixed(4) + "$)" : "-"}</Text>
                                        </View>
                                        <View style={styles.infoRow}>
                                            <Text style={styles.infoText}>{i18n.t("title_price_slippage")}</Text>
                                            <View style={styles.iconGroup}>
                                                <Text style={styles.infoText}>{slippagePercent ? slippagePercent.toFixed(1).toString() + "%" : "0%"}</Text>
                                                {sendAmount && receiveAmount && <TouchableOpacity onPress={() => setSlippageVisible(true)}>
                                                    <Image style={styles.slippageIcon} source={require('../../../assets/ic_below_up.png')} />
                                                </TouchableOpacity>
                                                }
                                            </View>

                                        </View>
                                        <View style={styles.infoRow}>
                                            <Text style={styles.infoText}>{i18n.t("title_token_route")}</Text>
                                            <Text style={styles.infoText}>{pathText}</Text>
                                        </View>
                                    </View>
                                </View>
                            </KeyboardAvoidingView>
                        </View>
                    </View>
                </TouchableWithoutFeedback>
                <WalletListModal visible={listModalVisible} onClose={setListModalVisible} setMainWallet={setMainWallet} />
                <SlippageSettingModal visible={slippageVisible} onClose={setSlippageVisible} />
                <SwapTokenSelectionModal visible={tokenSelectionVisible} onClose={setTokenSelectionVisible} type={type} setSourceToken={setSourceToken} setTargetToken={setTargetToken} sourceToken={sourceToken} targetToken={targetToken} />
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
                <Modal transparent visible={errorModalVisible} animationType="fade">
                    <View style={styles.overlay}>
                        <View style={styles.alertBox}>
                            <Text style={styles.alertMessage}>
                                {i18n.t("message_swap_failed")}
                            </Text>

                            <View style={styles.buttonRow}>
                                <TouchableOpacity style={styles.cancelButton} onPress={() => {
                                    setErrorModalVisible(false);
                                    setButtonText(`${i18n.t("title_exchange")}`);
                                }}>
                                    <Text style={styles.cancelText}>{i18n.t("btn_title_cancel")}</Text>
                                </TouchableOpacity>

                            </View>
                        </View>
                    </View>
                </Modal>
                <SwapTransactionDetailModal visible={transactionModalVisible} onClose={setTransactionModalVisible} tx={currentTransaction as SwapTransaction} />

            </RootSiblingParent>
        </SafeAreaView >

    );

}
export default SwapScreen;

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
        paddingVertical: 12,
        backgroundColor: 'rgba(52, 179, 190, 1)',
        height: 50,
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
        backgroundColor: '#f7f3f3fd',
    },
    modalContainer: {
        flex: 1,
        justifyContent: 'flex-start',
    },
    mainSection: {
        marginTop: 15,
        marginHorizontal: 15,
        backgroundColor: 'white',
        borderRadius: 5,
        padding: 15,
    },
    actionRow: {
        flexDirection: 'row',
        justifyContent: "space-between",
    },
    topIcon: {
        width: 20,
        height: 20,
        marginLeft: 10,
    },
    iconGroup: {
        flexDirection: "row",
    },
    address: {
        paddingLeft: 5,
    },
    balanceRow: {
        flexDirection: 'row',
        justifyContent: "space-between",
        paddingTop: 25,
        paddingLeft: 5,
    },
    firstRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        backgroundColor: '#dbd6d6fd',
        marginTop: 10,
        borderRadius: 5,
        padding: 5,

    },
    sourceSection: {
        flexDirection: 'row',
        justifyContent: 'flex-start',
        padding: 5,
        borderRadius: 5,
        backgroundColor: 'white',
    },
    sourceToken: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 5,

    },
    symbolText: {
        fontSize: 14,
        fontWeight: 'bold',
        marginRight: 10,
    },
    tokenIcon: {
        marginLeft: 4,
        width: 34,
        height: 34,
        borderRadius: 17,
    },
    downArrow: {
        flexDirection: "row",
    },
    symbol: {
        flexDirection: "column",
        justifyContent: "center",
        width: 90,
        backgroundColor: 'white',
        padding: 5,
    },
    sendAmountInput: {
        justifyContent: "center",
        alignItems: "center",
        padding: 5,
    },
    sendAmountText: {
        fontSize: 14,
    },
    percentRow: {
        flexDirection: "row",
        justifyContent: "flex-end",
        marginTop: 15,
    },
    proText: {
        paddingHorizontal: 5,
    },
    updownIcon: {
        width: 30,
        height: 30,
    },
    estimateTitleRow: {
        width: '50%',
        flexDirection: 'row',
        justifyContent: "space-between",
        alignItems: "center",
        paddingTop: 25,
        paddingLeft: 5,
    },
    swapButton: {
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 30,
        padding: 10,
        borderRadius: 5,
        height: 50,
    },
    swapButtonText: {
        fontSize: 12,
        fontWeight: 'bold',
        color: 'white',
        textAlign: "center",
    },
    swapInfoSection: {
        backgroundColor: 'white',
        borderWidth: 0.2,
        borderRadius: 5,
        borderColor: "#cbc8c8ff",
        padding: 10,
        marginTop: 25,
    },
    infoRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        paddingBottom: 10,
    },
    infoText: {
        color: '#5c5959ff',
        fontSize: 10,
    },
    swapButtonInner: {
        alignItems: "center",
        justifyContent: "center",
    },

    buttonRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "flex-end",
    },

    spinIcon: {
        width: 22,
        height: 22,
        marginRight: 8,
        tintColor: "white",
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
    slippageIcon: {
        width: 18,
        height: 18,
        marginLeft: 8,
    }
});
