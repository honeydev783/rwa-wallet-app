import React, { act, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
  Image,
  TouchableWithoutFeedback
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useSelector, useDispatch } from 'react-redux';
import {
  setNodeSpeeds,
  addCustomNode,
  setActiveNode,
  NodeStatus,
  updateNodeStatus,
  fetchNodesFromApi,
  initializeNodesOnStartup,
  fetchRecommendedNodes,
  saveActiveNode,
} from '../../utils/wallet/nodeSlice';
import { refreshPortfolioData } from '../../utils/wallet/walletSlice';
import { RootState, AppDispatch, store } from '../../store/store';
import i18n from '../../i18n';
import { RootSiblingParent } from 'react-native-root-siblings';
import { showToast } from '../../utils/toast';
import { pingNode } from '../../utils/nodeUtils';
const MeasureNodeSpeedScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigation = useNavigation();
  const { nodes, loading, activeNode } = useSelector(
    (state: RootState) => state.node
  );
  const [visible, setVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');

  const checkNodeSpeed = async (node: NodeStatus) => {
    const start = Date.now();
    let speedMs = 9999;
    let blockHeight = node.blockHeight ?? 0;

    try {
      // Measure speed
      await fetch(node.url, { method: "HEAD", cache: "no-store" });
      speedMs = Date.now() - start;

      // Fetch actual blockHeight
      const res = await fetch(node.url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          method: "eth_blockNumber",
          params: [],
          id: 1,
        }),
      });

      const json = await res.json();
      blockHeight = parseInt(json?.result ?? '0', 16) || 0; // avoid NaN
    } catch (err) {
      speedMs = 9999;
    }

    const status =
      speedMs <= 500 ? "Fast" : speedMs <= 1000 ? "Medium" : "Slow";

    dispatch(updateNodeStatus({ ...node, speedMs, blockHeight, status, }));

  };

  const testAllNodes = async () => {
    await Promise.all(
      nodes.map(async (node) => {
        await checkNodeSpeed(node);
      })
    );
    // nodes.forEach((node) => {
    //   if (node.url !== activeNode?.url)
    //     checkNodeSpeed(node);
    // });
  };

  const handleNewNode = () => {
    if (!title.trim()) {
      showToast(`${i18n.t("input_node_title")}`);
      return;
    }

    const existingNode = nodes.find(
      (node) => node.url.toLowerCase() === url.trim().toLowerCase()
    );
    if (existingNode) {
      showToast(`${i18n.t("node_already_exists")}`);
      return;
    }

    dispatch(addCustomNode({ name: title, url }));
    setVisible(false);
    setTitle('');
    setUrl('');
  };

  const handleSelectNode = async (node: NodeStatus) => {
    dispatch(setActiveNode(node));
    await saveActiveNode(nodes, node)
  };
  useEffect(() => {
    const initNodes = async () => {
      try {
        // 1️⃣ Fetch recommended nodes first
        const nodesFromApi = await dispatch(fetchRecommendedNodes()).unwrap();

        // 2️⃣ Once nodes are fetched, test their speed
        if (nodesFromApi.length > 0) {
          await testAllNodes();
        }
      } catch (err) {
        console.error("Error initializing nodes:", err);
      }
    };

    initNodes();
  }, []);


  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <RootSiblingParent>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
            hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
          >
            <Ionicons name="chevron-back" size={20} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerText}>{i18n.t("title_bsc_link")}</Text>
        </View>
        <View style={styles.content}>
          <View style={styles.colorIcons}>
            <Text>{i18n.t("title_node_speed")}</Text>
            <View style={[styles.nodeStatus, { backgroundColor: 'green', marginLeft: 15 }]}></View>
            <Text style={styles.statusText}>{i18n.t("fast")}</Text>
            <View style={[styles.nodeStatus, { backgroundColor: 'yellow', marginLeft: 15 }]}></View>
            <Text style={styles.statusText}>{i18n.t("centre")}</Text>
            <View style={[styles.nodeStatus, { backgroundColor: 'red', marginLeft: 15 }]}></View>
            <Text style={styles.statusText}>{i18n.t("slow")}</Text>
          </View>
          <View style={styles.description}>
            <Text>{i18n.t("statement_network_node_1")}</Text>
          </View>

          {/* <ActivityIndicator size="large" color="#1bb8ca" /> */}
          <View style={styles.scrollTitle}>
            <Text style={styles.statusText}>{i18n.t("title_recommended_node")}</Text>
          </View>
          <ScrollView style={styles.infoList}>
            {nodes.map((node, index) => {
              const node1 = activeNode && node.url === activeNode.url ? activeNode : node;
              return (
                <TouchableOpacity
                  key={node.url + '-' + index}
                  style={styles.infoSection}
                  onPress={() => handleSelectNode(node)}
                  activeOpacity={0.7}
                >
                  {/* Left Column */}
                  <View style={styles.infoColLeft}>
                    <View style={styles.infoRow}>
                      <Text style={styles.nodeName}>{node.name}</Text>
                      {activeNode?.url === node1.url && (
                        <Image
                          source={require('../../../assets/ic_selected.png')}
                          style={styles.icon}
                        />
                      )}
                    </View>
                    <Text
                      style={styles.nodeUrl}
                      numberOfLines={1} // change to 2 if you prefer wrapping
                      ellipsizeMode="tail"
                    >
                      {node1.url}
                    </Text>
                  </View>

                  {/* Right Column */}
                  {node1.speedMs === undefined || node1.speedMs === null ? (
                    <ActivityIndicator size="small" color="#1bb8ca" />
                  ) : (
                    <View style={styles.infoColRight}>
                      {node1.blockHeight !== 0 ?
                        (<View style={styles.horizontalAlign}>
                          <Text style={styles.nodeSpeed}>{node1.speedMs ?? '--'} ms</Text>
                          <View
                            style={[
                              styles.nodeStatus,
                              {
                                backgroundColor:
                                  node1.speedMs < 500
                                    ? 'green'
                                    : node1.speedMs >= 500 && node1.speedMs < 1000
                                      ? 'yellow'
                                      : 'red',
                              },
                            ]}
                          />
                        </View>) : (<View style={styles.horizontalAlign}>
                          <Text>Something went wrong</Text>
                          <View
                            style={[
                              styles.nodeStatus,
                              {
                                backgroundColor: 'red',
                              },
                            ]}
                          />
                        </View>)}
                      {node1.blockHeight !== 0 && (
                        <Text style={styles.blockHeight}>
                          Block {node1.blockHeight ?? '--'}
                        </Text>
                      )}
                    </View>
                  )}
                </TouchableOpacity>)
            })}
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity onPress={() => setVisible(true)}>
              <Text style={styles.footerText}>{i18n.t("btn_title_add_custom_token")}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Modal for adding new node */}
        <Modal
          animationType="slide"
          transparent
          visible={visible}
          onRequestClose={() => setVisible(false)}
        >
          <TouchableWithoutFeedback onPress={() => setVisible(false)}>
            <View style={styles.overlay}>
              <View style={styles.modal}>
                <Text style={styles.modalHeader}>{i18n.t("btn_title_add_custom_token")}</Text>
                <TextInput
                  style={styles.nodeTitleInput}
                  placeholder={i18n.t("node_title")}
                  value={title}
                  autoCapitalize="none"
                  onChangeText={setTitle}
                />
                <TextInput
                  style={styles.nodeUrlInput}
                  placeholder="https:// http://"
                  value={url}
                  onChangeText={setUrl}
                  autoCapitalize="none"
                  multiline
                />
                <View style={styles.modalButtons}>
                  <TouchableOpacity style={styles.item} onPress={() => setVisible(false)}>
                    <Text style={styles.cancelButton}>{i18n.t("btn_title_cancel")}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.item} onPress={handleNewNode}>
                    <Text style={styles.confirmButton}>{i18n.t("btn_title_ok")}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </Modal>
      </RootSiblingParent>
    </SafeAreaView>
  );
};

export default MeasureNodeSpeedScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(52, 179, 190, 1)',
  },

  title: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 20,
    textAlign: "center",
  },
  content: {
    flex: 1,
    backgroundColor: "#fff"
  },
  scrollTitle: {
    backgroundColor: '#e8e4e4ee',
    paddingHorizontal: 10,
    paddingVertical: 15,
    textAlign: 'left',
  },
  colorIcons: {
    paddingHorizontal: 10,
    marginTop: 20,
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
  },
  nodeCard: {
    borderWidth: 1,
    borderColor: "#eee",
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
    backgroundColor: "#f9f9f9",
  },
  statusText: {
    fontSize: 14,
    fontWeight: "600",
  },
  nodeName: {
    fontSize: 14,
    fontWeight: "600",
  },
  tip: {
    marginTop: 20,
    fontSize: 11,
    color: "#444",
    lineHeight: 18,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    backgroundColor: 'rgba(52, 179, 190, 1)',
    textAlign: 'center',
  },
  backButton: {
    position: 'absolute',
    left: 10,
    marginRight: 8,
  },
  headerText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    textAlign: 'center',
  },
  nodeStatus: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginLeft: 10,
    marginRight: 5,
  },
  description: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
  },
  narrative: {
    paddingHorizontal: 10,
    marginBottom: 10,
  },
  NodeListHeader: {
    padding: 10,
    backgroundColor: '#f5f1f1ff',
  },
  nodeList: {
    flex: 1,
  },
  infoList: {
    flex: 1,
  },
  infoSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: '#ccc',
  },

  infoColLeft: {
    flex: 7, // 70%
    flexDirection: 'column',
    justifyContent: 'center',
  },
  infoColRight: {
    flexDirection: 'column',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },

  nodeUrl: {
    fontSize: 10,
    color: '#555',
    flexShrink: 1, // ensures text shrinks before overflowing
  },
  nodeSpeed: {
    fontSize: 11,
    color: '#333',
    marginRight: 6,
  },
  blockHeight: {
    fontSize: 10,
    color: '#666',
  },

  horizontalAlign: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    marginLeft: 10,
    width: 16,
    height: 16,
    alignItems: 'center',
  },

  footer: {
    paddingVertical: 10,
    alignItems: 'center',
    marginBottom: 20,
  },
  footerText: {
    color: '#327ae6ff',
    fontFamily: 'bold',
  },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 10,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  modal: {
    backgroundColor: 'white',
    borderRadius: 20,
    paddingBottom: 0,   // remove any extra bottom padding
    overflow: 'hidden', // ensures borders are clipped nicely
  },
  modalHeader: {
    paddingTop: 20,
    marginBottom: 15,
    fontSize: 18,
    color: 'black',
    textAlign: 'center',
  },
  nodeTitleInput: {
    padding: 10,
    marginHorizontal: 20,
    marginBottom: 15,
    fontSize: 14,
    backgroundColor: '#eee8e8e1',
    borderRadius: 7,
  },
  nodeUrlInput: {
    padding: 10,
    marginHorizontal: 20,
    fontSize: 14,
    backgroundColor: '#eee8e8e1',
    borderRadius: 7,
    height: 60,
    marginBottom: 20, // remove this to avoid extra space
  },

  modalButtons: {
    flexDirection: 'row',
    borderTopWidth: 0.3,
    borderColor: 'grey',
    height: 50, // fixed row for buttons
  },

  item: {
    flex: 1,                   // Each button takes 50%
    justifyContent: 'center',
    alignItems: 'center',
    borderRightWidth: 0.3,     // divider between buttons
    borderColor: 'grey',
    height: '100%',             // Make button fill full row height
  },

  // Remove paddingVertical inside Text if possible
  cancelButton: {
    color: 'black',
    fontSize: 14,
    textAlign: 'center',
  },

  confirmButton: {
    color: 'blue',
    fontSize: 14,
    textAlign: 'center',
  },

});