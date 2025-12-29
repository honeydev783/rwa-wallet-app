import React, { useState, useEffect, useRef } from 'react';
import RNRestart from 'react-native-restart';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, Pressable, Linking, Alert, Animated, Easing, RefreshControl, PanResponder } from 'react-native';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import Ionicons from 'react-native-vector-icons/Ionicons';
import WalletManagementModal from '../components/wallet/walletManagementModal';
import { setTokenVisibility, Token } from '../utils/wallet/tokenSlice';
import { useNavigation } from '@react-navigation/native';
import { RootStackParamList } from '../../src/types/navigation';
import { StackNavigationProp } from "@react-navigation/stack";
import { store, RootState } from '../store/store';
import { initializeWallets, refreshPortfolioData, refreshWalletHoldings, setActiveWallet, setEyeOpened, updateActiveWalletFully } from '../utils/wallet/walletSlice';
import { WalletInfo } from '../types/wallet';
import { Provider, useDispatch, useSelector, TypedUseSelectorHook } from 'react-redux';
import TokenDetailsModal from '../components/wallet/tokenDetailsModal';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppDispatch } from '../store/store';
import { HeaderRefresh } from '../components/wallet/headerRefresh';
// import { SwipeableTokenRow } from '../components/wallet/SwipeableTokenRow';
import i18n from '../i18n';
import SwipeableTokenRow, { SwipeableTokenRowRef } from "../components/wallet/SwipeableTokenRow"
import { useFocusEffect } from "@react-navigation/native";

const useTypedSelector: TypedUseSelectorHook<RootState> = useSelector;
import { fetchTokens } from '../utils/wallet/tokenSlice';
import { getFastestAvailableNode } from '../utils/nodeUtils';
import { NodeStatus, setActiveNode } from '../utils/wallet/nodeSlice';
import AsyncStorage from '@react-native-async-storage/async-storage';
type NavigationProp = StackNavigationProp<RootStackParamList, "MainTabs">;
interface TokenInfo {
  name: string;
  priceChange: number;
  price: number;
}
const Header: React.FC<{ blockchainStatus: string; onEyePress: () => void; eyeOpened: boolean; onPress: () => void; handleNodeSpeed: () => void; }> = ({
  blockchainStatus,
  onEyePress,
  eyeOpened,
  onPress,
  handleNodeSpeed,

}) => {
  const { nodes, activeNode } = useSelector(
    (state: RootState) => state.node
  );

  return (<View style={styles.header}>
    <View style={styles.headerLeft}>
      <View style={styles.iconRow}>
        <TouchableOpacity style={styles.hamburger} onPress={onPress} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="menu" size={24} color="white" />
        </TouchableOpacity>

        <TouchableOpacity onPress={handleNodeSpeed} style={styles.nodeTouchableIcon} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <View style={[styles.blockchainStatus, {
            backgroundColor:
              activeNode?.speedMs && activeNode?.speedMs < 500
                ? 'green'
                : activeNode?.speedMs && activeNode?.speedMs >= 500 && activeNode?.speedMs < 1000
                  ? 'yellow'
                  : 'red'
          }]}>

          </View>
        </TouchableOpacity>
      </View>
    </View>
    <Text style={styles.headerTitle}>{i18n.t("title_my_assets")}</Text>
  </View>
  )
}

const WalletDetails: React.FC<{ totalValue: number, walletName: string | undefined; onEyePress: () => void; eyeOpened: boolean; gotoHandleScreen: () => void; isWatch: boolean | undefined, loading: boolean }> =
  ({
    walletName,
    onEyePress,
    eyeOpened,
    gotoHandleScreen,
    totalValue,
    isWatch,
    loading
  }) => (
    <View style={styles.walletDetails}>
      <View style={styles.walletHeader}>
        <View style={styles.leftDetails}>
          <Text style={styles.walletName}>{walletName}</Text>
          <TouchableOpacity onPress={onEyePress} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
          >
            <Ionicons
              name={eyeOpened ? 'eye-off' : 'eye'}
              size={16}
              color="white"
            />
          </TouchableOpacity>
          {isWatch && (
            <View >
              <Text style={styles.watchMark}>{i18n.t("title_observe_wallet")}</Text>
            </View>

          )}
        </View>
        <TouchableOpacity onPress={gotoHandleScreen}>
          <Text style={styles.detailsText}>{i18n.t("title_details")} {'>'}</Text>
        </TouchableOpacity>

      </View>
      <View style={styles.walletBalance}>
        <Text style={styles.walletAmount}>
          <Text style={styles.dollarSign}>{eyeOpened ? '' : '$'}</Text>
          {eyeOpened ? '***' : totalValue?.toFixed(4)}
        </Text>
        {loading && <RefreshIcon />}
      </View>
    </View>
  );

const ActionButtons: React.FC<{ handleTransfer: () => void; handleReceiver: () => void; goToSwapScreen: () => void; isWatch: boolean | undefined; }> = ({ handleTransfer, handleReceiver, goToSwapScreen, isWatch }) => (
  <View style={styles.actionButtons}>
    {!isWatch && (<TouchableOpacity style={styles.actionButton} onPress={handleTransfer}>
      <Image
        source={require('../../assets/transfer.png')} // path to custom icon
        style={{ width: 20, height: 20 }}
      />
      <Text style={styles.actionButtonText}>{i18n.t("title_transfer")}</Text>
    </TouchableOpacity>)}
    <TouchableOpacity style={styles.actionButton} onPress={handleReceiver}>
      <Image
        source={require('../../assets/receive.png')} // path to custom icon
        style={{ width: 20, height: 20 }}
      />
      <Text style={styles.actionButtonText}>{i18n.t("title_receive")}</Text>
    </TouchableOpacity>
    {!isWatch && (<TouchableOpacity style={styles.actionButton} onPress={goToSwapScreen}>
      <Image
        source={require('../../assets/swap.png')} // path to custom icon
        style={{ width: 20, height: 20 }}
      />
      <Text style={styles.actionButtonText}>{i18n.t("title_exchange")}</Text>
    </TouchableOpacity>)}
  </View>
);

const AssetsSection: React.FC<{
  tokens: Token[]; activeWallet: WalletInfo | null; handleAssets: () => void; showDetailModal: () => void; setSelectedToken: (token: Token) => void;
  handleOpenAveAI: (address: string) => void; navigation: any; eyeOpened: boolean; onScrollPositionChange: (isTop: boolean) => void;
}> = ({
  tokens,
  activeWallet,
  handleAssets,
  showDetailModal,
  setSelectedToken,
  handleOpenAveAI,
  navigation,
  eyeOpened,
  onScrollPositionChange,
}) => {

    const dispatch = useDispatch();
    const [openRow, setOpenRow] = React.useState<string | null>(null);
    const rowRefs = useRef<Map<string, SwipeableTokenRowRef>>(new Map()).current;
    // Close all rows
    const closeAll = () => {
      rowRefs.forEach((ref) => ref?.close());
      setOpenRow(null);
    };
    useFocusEffect(
      React.useCallback(() => {
        // When screen is focused → close all swipe rows
        closeAll();

        return () => {
          // Screen losing focus → also close all rows
          closeAll();
        };
      }, [])
    );

    return (
      <View style={styles.assetsSection}> 
        <View style={styles.assetsHeader}>
          <Text style={styles.assetsHeaderText}>{i18n.t("title_assets")}</Text>
          <TouchableOpacity style={styles.addTokenButton} onPress={handleAssets}>
            <Image source={require('../../assets/ic_plus_o.png')} style={{ width: 15, height: 15 }} />
          </TouchableOpacity>
        </View>
        <ScrollView style={styles.tokenList} onScroll={(e) => {
          const y = e.nativeEvent.contentOffset.y;
          onScrollPositionChange(y <= 0);
        }}
          scrollEventThrottle={16}
        >

          {tokens.map((token) => {
            const isOpen = openRow === token.address;
            return token.isShown ? (
              <SwipeableTokenRow
                key={token.address}
                ref={(ref) => {
                  if (ref) rowRefs.set(token.address, ref);
                  else rowRefs.delete(token.address);
                }}
                isOpen={isOpen}
                onTouch={() => {
                  rowRefs.forEach((r, addr) => {
                    if (addr !== token.address) r?.close();
                  });
                }}
                onOpen={() => {
                  setOpenRow(token.address);
                }}
                onClose={() => {
                  if (openRow === token.address) setOpenRow(null);
                }}
                onDelete={() => {
                  dispatch(setTokenVisibility({ address: token.address, isShown: false }));
                  setOpenRow(null);
                }}
              >
                <View style={styles.tokenRow}>
                  <Pressable style={styles.tokenInfo} onPress={() => handleOpenAveAI(token.address)}>
                    <Image style={styles.tokenIcon} source={{ uri: token.logoURL }} />
                    <View style={styles.tokenDetails}>
                      <View style={styles.addressRow}>
                        <Text style={styles.tokenSymbol}>{token.symbol}</Text>
                        <Image source={require('../../assets/price.png')} style={styles.priceIcon} />
                      </View>
                      <View style={styles.addressRow}>
                        <Text style={styles.tokenContract}>
                          {token.address.slice(0, 4) + "..." + token.address.slice(-4)}
                        </Text>
                        <Text style={styles.tokenPrice}>(${token.price.toFixed(4)})</Text>
                      </View>
                    </View>
                  </Pressable>

                  <TouchableOpacity
                    style={styles.touchableMiddle}
                    onPress={() => {
                      setSelectedToken(token);
                      showDetailModal();
                    }}
                  />

                  <TouchableOpacity
                    style={styles.tokenAmount}
                    onPress={() => navigation.navigate("Swap", { source: token })}
                  >
                    <Text style={styles.amount}>
                      {!eyeOpened
                        ? (activeWallet?.holdings.find(h => h.address === token.address)?.holding || 0)?.toFixed(4)
                        : "***"}
                    </Text>
                    <Text style={styles.tokenValue}>
                      {!eyeOpened
                        ? `$${((activeWallet?.holdings.find(h => h.address === token.address)?.holding || 0) * token.price || 0).toFixed(4)}`
                        : "***"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </SwipeableTokenRow>
            ) : null;
          })}
        </ScrollView>
      </View >
    )
  };
const RefreshIcon = () => {
  const loading = useSelector((state: RootState) => state.wallets.loading);
  const rotation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let isMounted = true;

    const spinAnimation = () => {
      rotation.setValue(0);
      Animated.timing(rotation, {
        toValue: 1,
        duration: 1000,
        easing: Easing.linear,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished && isMounted && loading) {
          spinAnimation(); 
        }
      });
    };

    if (loading) {
      spinAnimation();
    } else {
      rotation.stopAnimation();                                               
      rotation.setValue(0);
    }

    return () => {
      isMounted = false;
      rotation.stopAnimation();
    };
  }, [loading, rotation]);

  const spin = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '-360deg'],
  });

  return (
    <Animated.View
      style={{
        transform: [{ rotate: spin }],
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Image
        source={require('../../assets/ic_refresh_z.png')}
        style={{ width: 20, height: 20, tintColor: 'white' }}
      />
    </Animated.View>
  );
};

const MAX_PULL = 100;
const TRIGGER_PULL = 60;

const WalletScreen: React.FC = () => {
  const [assetScrollTop, setAssetScrollTop] = useState(true);
  const dispatch = useDispatch<AppDispatch>();
  const { wallets, activeWallet, loading, eyeOpened } = useSelector((state: RootState) => state.wallets);
  const tokens = useSelector((state: any) => state.tokens.list);
  const [blockchainStatus, setBlockchainStatus] = useState('online');
  const [modalVisible, setModalVisible] = useState(false);
  const featuredTokens = useSelector((state: any) => state.tokens.featuredTokens);
  const navigation = useNavigation<NavigationProp>();
  const [tokenDetailVisible, setTokenDetailVisible] = useState(false);
  const [clickedToken, setClickedToken] = useState<Token>(tokens[0] || null);
  const { nodes, activeNode } = useSelector(
    (state: RootState) => state.node
  );

  const [totalValue, setTotalValue] = useState(0);
  const translateY = useRef(new Animated.Value(0)).current;
  const rotation = useRef(new Animated.Value(0)).current;
  const spinAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const pulledEnough = useRef(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const loopAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const refreshAllowed =
    assetScrollTop === true &&
    modalVisible === false &&
    tokenDetailVisible === false;
  //Handle continuous rotation when loading
  // useEffect(() => {
  //   setTotalValue(activeWallet?.holdings.reduce((acc: any, token: { address: string, holding: number }) => {
  //     const priceOfToken = tokens.find((t: Token) => t.address === token.address)?.price || 0;
  //     return acc + (token.holding * priceOfToken);
  //   }, 0));
  // }, [activeWallet?.address, tokens, activeWallet?.holdings]);
  useEffect(() => {
    if (!activeWallet?.holdings || tokens.length === 0) return;

    const value = activeWallet.holdings.reduce((acc, token) => {
      const price = Number(tokens.find((t: any) => t.address === token.address)?.price ?? 0);
      const holding = Number(token.holding ?? 0);

      return acc + (holding * price);
    }, 0);

    setTotalValue(value);
  }, [activeWallet?.address, tokens, activeWallet?.holdings]);

  // useEffect(() => {
  //   const handleMissingActiveNode = async () => {
  //     if (!activeNode) {
  //       const node = getFastestAvailableNode(nodes)
  //       alert("selected node" + JSON.stringify(node))
  //       await dispatch(setActiveNode(node as NodeStatus))
  //     } else {
  //       alert("active node" + JSON.stringify(activeNode))
  //     }
  //   }

  //   // You can also run extra logic here
  // }, []);

  const handleOpenAveAI = async (address: string, chain = 'bsc') => {
    try {
      const url = `https://ave.ai/token/${address}-${chain}`;
      const supported = await Linking.canOpenURL(url);

      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert('Error', 'Cannot open the link.');
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to open Ave.ai.');
    }
  };

  const visitFetchTokenUrl = async (name: string) => {
    let url = '';
    let tokenName = name.toLowerCase();
    if (tokenName === 'btc') {
      url = 'https://ave.ai/token/TN3W4H6rK2ce4vX9YnFQHwKENnHjoxb3m9-tron';
    } else {
      if (tokenName === 'eth') {
        url = 'https://ave.ai/token/0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2-eth';
      } else {
        url = 'https://ave.ai/token/0xbb4cdb9cbd36b01bd1cbaebf2de08d9173bc095c-bsc';
      }
    }
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert('Error', 'Can not open the link.')
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to open Ave.ai');
    }
  }
  const toggleModal = () => {
    setModalVisible(!modalVisible);
  };

  const handleEyePress = () => {
    dispatch(setEyeOpened(!eyeOpened));
  };

  const handleAssets = () => {
    navigation.navigate("Assets");
  }
  const handleNode = () => {
    navigation.navigate("ManageNodes");
  }

  const goToTransferScreen = () => {
    navigation.navigate("Transfer");
  }

  const goToReceiveScreen = () => {
    navigation.navigate("Receive");
  }
  const goToDetailsScreen = () => {
    navigation.navigate('WalletDetails', { index: activeWallet?.index as number, address: activeWallet?.address as string, name: activeWallet?.name as string, isWatch: activeWallet?.isWatch as boolean, holdings: activeWallet?.holdings as { address: string; holding: number; }[] });
  }
  const goToSwapScreen = () => {
    navigation.navigate('Swap', {
      source: {
        logoURL: 'https://www.iconaves.com/token_icon/bsc/0x55d398326f99059ff775485246999027b3197955_1743508127.png',
        address: '0x55d398326f99059ff775485246999027b3197955',
        name: 'Tether USD',
        symbol: 'USDT',
        decimals: 18,
        price: 1,
        isShown: true,
        isCustom: false,
      }
    });
  }

  const closeDetailModal = () => {
    setTokenDetailVisible(false);
  }
  const showDetailModal = () => {
    setTokenDetailVisible(true);
  }

  const spin = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '-360deg'],
  });

  const startRotationLoop = () => {
    rotation.setValue(0);
    loopAnimRef.current = Animated.loop(
      Animated.timing(rotation, {
        toValue: 1,
        duration: 1000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loopAnimRef.current.start();
  };

  const stopRotationLoop = () => {
    loopAnimRef.current?.stop();
    loopAnimRef.current = null;
    rotation.setValue(0);
  };

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    startRotationLoop();

    try {
      await dispatch(refreshPortfolioData());
    } catch (err) {
      stopRotationLoop();
      setIsRefreshing(false);

      Animated.spring(translateY, {
        toValue: 0,
        bounciness: 8,
        useNativeDriver: true,
      }).start();
    } finally {
      stopRotationLoop();
      setIsRefreshing(false);

      Animated.spring(translateY, {
        toValue: 0,
        bounciness: 8,
        useNativeDriver: true,
      }).start();
    }
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        if (!refreshAllowed) return false; 
        return gestureState.dy > 5 && !isRefreshing;
      },
      onPanResponderMove: (_, gestureState) => {
        const pull = Math.min(gestureState.dy, MAX_PULL);
        translateY.setValue(pull);

        if (!isRefreshing) {
          rotation.setValue(pull / MAX_PULL);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy >= TRIGGER_PULL) {
          handleRefresh();
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            bounciness: 8,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  useEffect(() => {
    
    if (!activeNode?.url || !activeWallet?.address || !tokens[1].priceRoute) return;
    
    const timer = setTimeout(() => {
      handleRefresh();
    }, 1200); // 1.2 sec delay fixes iOS first-run permission issue

    return () => clearTimeout(timer);
  }, [activeNode?.url, tokens[1].priceRoute]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}
      {...(refreshAllowed ? panResponder.panHandlers : {})}
    >
      <Header blockchainStatus={activeNode?.status as string} onEyePress={handleEyePress} eyeOpened={eyeOpened} onPress={toggleModal} handleNodeSpeed={handleNode} />

      <HeaderRefresh translateY={translateY} rotation={spin} />

      <View style={styles.content}>
        <WalletDetails
          walletName={activeWallet?.name}
          onEyePress={handleEyePress}
          eyeOpened={eyeOpened}
          gotoHandleScreen={goToDetailsScreen}
          totalValue={totalValue}
          isWatch={activeWallet?.isWatch}
          loading={loading}
        />
        <ActionButtons handleTransfer={goToTransferScreen} handleReceiver={goToReceiveScreen} goToSwapScreen={goToSwapScreen} isWatch={activeWallet?.isWatch} />
        {Number(featuredTokens[0].price) !== 0 && Number(featuredTokens[1].price) !== 0 && Number(featuredTokens[2].price) !== 0 && (<View style={styles.buttonRow}>
          {
            featuredTokens.map((item: TokenInfo, index: number) => (
              <TouchableOpacity style={item.priceChange > 0 ? styles.itemButton : styles.downButton} key={index} onPress={() => visitFetchTokenUrl(item.name)}>
                <View style={styles.symbolRow}>
                  <Text style={styles.symbolText}>{item.name}</Text>
                  <Text style={item.priceChange > 0 ? styles.upChangeText : styles.downChangeText}>{item.priceChange}%</Text>
                </View>
                <Text style={item.priceChange > 0 ? styles.upPriceText : styles.downPriceText}>${item.price}</Text>
              </TouchableOpacity>
            ))
          }
        </View>)}
        <AssetsSection onScrollPositionChange={(isTop) => setAssetScrollTop(isTop)}
          tokens={tokens} activeWallet={activeWallet} handleAssets={handleAssets} showDetailModal={showDetailModal} setSelectedToken={setClickedToken} handleOpenAveAI={handleOpenAveAI} navigation={navigation} eyeOpened={eyeOpened} />
        <WalletManagementModal visible={modalVisible} onClose={toggleModal} />
        <TokenDetailsModal visible={tokenDetailVisible} onClose={closeDetailModal} selectedToken={clickedToken} />
      </View>
    </SafeAreaView>
  );
};



const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(52, 179, 190, 1)',

  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    backgroundColor: 'rgba(52, 179, 190, 1)',
  },
  headerLeft: {
    position: 'absolute',
    left: 10,
    zIndex: 10,
  },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  hamburger: {
    marginRight: 10,
  },
  nodeTouchableIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: 30,
    height: 30,
    backgroundColor: 'rgba(52, 179, 190, 1)'
  },
  blockchainStatus: {
    marginLeft: 15,
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    height: "100%",
    backgroundColor: 'white',
    padding: 0,
  },
  walletDetails: {
    marginTop: 10,
    marginRight: 20,
    marginLeft: 20,
    padding: 15,
    backgroundColor: 'rgba(52, 179, 190, 1)',
    borderRadius: 5,
    color: 'white',
  },
  walletHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leftDetails: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
  },
  walletName: {
    fontSize: 12,
    fontWeight: 'bold',
    color: 'white',
    marginRight: 10,
  },
  detailsText: {
    fontSize: 12,
    color: 'white',
  },
  walletBalance: {
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  walletAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  dollarSign: {
    fontSize: 12,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#f4f1f1ff',
    marginRight: 20,
    marginLeft: 20,
  },
  actionButton: {
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 5,

  },
  actionButtonText: {
    color: 'black',
    fontSize: 14,
  },
  assetsSection: {
    flex: 1,
    padding: 0,
    backgroundColor: "white",
  },
  assetsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingLeft: 20,
    paddingRight: 20,
    paddingTop: 20,
  },
  assetsHeaderText: {
    fontSize: 12,
    fontWeight: 'normal',
  },
  addTokenButton: {
    color: 'black',
    backgroundColor: '#f6f4f4ff',
    borderRadius: 100,
    padding: 5,
  },
  tokenList: {
    flex: 1,
    marginTop: 10,
    backgroundColor: '#ffffff',

  },
  tokenRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    // borderRadius: 5,
    borderBottomWidth: 0.2,
    borderBottomColor: '#cac8c87d',
    padding: 10,
    backgroundColor: "#fff"
  },
  tokenInfo: {
    flexShrink: 1,
    flexGrow: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  touchableMiddle: {
    flexGrow: 1,
    height: '100%',
  },
  tokenIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  tokenDetails: {
    marginLeft: 10,
  },
  tokenSymbol: {
    fontSize: 14,
    fontWeight: 'normal',
  },
  tokenContract: {
    fontSize: 10,
    color: 'gray',
  },
  tokenPrice: {
    fontSize: 12,
    color: 'gray',
  },
  tokenAmount: {
    flexGrow: 0,
    flexShrink: 0,
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: 14,
    fontWeight: 'normal',
  },
  tokenValue: {
    fontSize: 10,
    color: 'gray',
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  priceIcon: {
    width: 18,
    height: 18,
    marginLeft: 10,
  },
  watchMark: {
    borderWidth: 1,
    borderColor: 'white',
    padding: 2,
    color: 'white',
    borderRadius: 2,
    fontWeight: '400',
    marginLeft: 5,
  },
  buttonRow: {
    marginTop: 5,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  itemButton: {
    flexDirection: 'column',
    alignItems: 'center',
    width: '33%',
    backgroundColor: '#69efb380',
    paddingVertical: 5,
    borderRadius: 8,
  },
  downButton: {
    flexDirection: 'column',
    alignItems: 'center',
    width: '33%',
    backgroundColor: '#ef403a55',
    paddingVertical: 5,
    borderRadius: 8,
  },
  symbolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  symbolText: {
    fontSize: 11,
    fontWeight: '600',
    color: 'black',
    marginRight: 5,
  },
  upChangeText: {
    fontSize: 10,
    fontWeight: '400',
    color: '#339a4eff'
  },
  upPriceText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#339a4eff'
  },
  downChangeText: {
    fontSize: 10,
    fontWeight: '400',
    color: '#f03a2aff'
  },
  downPriceText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#f03a2aff'
  }
});

export default WalletScreen;
