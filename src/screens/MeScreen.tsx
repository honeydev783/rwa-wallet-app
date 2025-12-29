import React, { useEffect, useState } from 'react';
import { View, Text, Button, Alert, TextInput, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScrollView } from 'react-native-gesture-handler';
import { Ionicons } from "@expo/vector-icons";
import { useLanguage } from '../contexts/LanguageProvider';
import i18n from '../i18n';
import LanguageModal from '../components/me/languageModal';
import { RootSiblingParent } from 'react-native-root-siblings'; // Add this import
import { showToast } from '../utils/toast';
import CurrentNodeModal from '../components/me/currentNodeModal';
import AboutUsModal from '../components/me/aboutUsModal';
import { useNavigation } from '@react-navigation/native';
import { RootStackParamList } from '../types/navigation';
import { StackNavigationProp } from "@react-navigation/stack";
import MyAssetsModal from '../components/me/myAssetsModal';
type NavigationProp = StackNavigationProp<RootStackParamList, "MainTabs">;

const MeScreen: React.FC = () => {
  const { language, changeLanguage } = useLanguage();
  const [visibleLangagleModal, setVisibleLangageModal] = useState(false);
  const [visibleNodeModal, setVisibleNodeModal] = useState(false);
  const [visibleAboutModal, setVisibleAboutModal] = useState(false);
  const [visibleAssetsModal, setVisibleAssetsModal] = useState(false);
  const navigation = useNavigation<NavigationProp>();
  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <RootSiblingParent>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{i18n.t("title_bar_my")}</Text>
        </View>
        <View style={styles.content}>
          <ScrollView style={styles.itemView}>
            <TouchableOpacity style={styles.itemRow} onPress={()=> setVisibleAssetsModal(true)} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
              <View style={styles.leftItems}>
                <Image source={require('../../assets/ic_bar_assets.png')} style={styles.icon} />
                <Text style={styles.itemText}>{i18n.t('item_title_assets_total')}</Text>
              </View>
              <View style={styles.rightItem}>
                <Ionicons name="chevron-forward" size={20} />
              </View>
            </TouchableOpacity>
            {/* <TouchableOpacity style={styles.itemRow}>
              <View style={styles.leftItems}>
                <Image source={require('../../assets/ic_growth.png')} style={styles.icon} />
                <Text style={styles.itemText}>PR {i18n.t('title_global_ranking')}</Text>
              </View>
              <View style={styles.rightItem}>
                <Ionicons name="chevron-forward" size={20} />
              </View>
            </TouchableOpacity> */}
            <TouchableOpacity style={styles.itemRow} onPress={() => navigation.navigate('ManageWallet')} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
              <View style={styles.leftItems}>
                <Image source={require('../../assets/ic_my_wallet.png')} style={styles.icon} />
                <Text style={styles.itemText}>{i18n.t('item_title_wallet_manager')}</Text>
              </View>
              <View style={styles.rightItem}>
                <Ionicons name="chevron-forward" size={20} />
              </View>
            </TouchableOpacity>
            {/* <TouchableOpacity style={styles.itemRow}>
              <View style={styles.leftItems}>
                <Image source={require('../../assets/ic_item_vip.png')} style={styles.icon} />
                <Text style={styles.itemText}> {i18n.t('item_title_vip_channel')}</Text>
              </View>
              <View style={styles.rightItem}>
                <Text>{i18n.t('message_validity', { d: 0 })}</Text>
                <Ionicons name="chevron-forward" size={20} />
              </View>
            </TouchableOpacity> */}
            {/* <TouchableOpacity style={styles.itemRow}>
              <View style={styles.leftItems}>
                <Image source={require('../../assets/ic_shared.png')} style={styles.icon} />
                <Text style={styles.itemText}>{i18n.t('title_get')}{i18n.t('item_title_promotion')}</Text>
              </View>
              <View style={styles.rightItem}>
                <Ionicons name="chevron-forward" size={20} />
              </View>
            </TouchableOpacity> */}
            {/* <TouchableOpacity style={styles.itemRow}>
              <View style={styles.leftItems}>
                <Image source={require('../../assets/profile.png')} style={styles.icon} />
                <Text style={styles.itemText}>{i18n.t('item_my_dao')}</Text>
              </View>
              <View style={styles.rightItem}>
                <Ionicons name="chevron-forward" size={20} />
              </View>
            </TouchableOpacity> */}
            {/* <TouchableOpacity style={styles.itemRow}>
              <View style={styles.leftItems}>
                <Image source={require('../../assets/ic_bar_assets.png')} style={styles.icon} />
                <Text style={styles.itemText}>{i18n.t('item_behavior_earning')}</Text>
              </View>
              <View style={styles.rightItem}>
                <Ionicons name="chevron-forward" size={20} />
              </View>
            </TouchableOpacity> */}


            {/* <TouchableOpacity style={styles.firstRow} onPress={() => changeLanguage('zh')}
            >
              <View style={styles.leftItems}>
                <Image source={require('../../assets/ic_private_key_way.png')} style={styles.icon} />
                <Text style={styles.itemText}>{i18n.t('app_lock_name')}</Text>
              </View>
              <View style={styles.rightItem}>
                <Ionicons name="chevron-forward" size={20} />
              </View>
            </TouchableOpacity> */}
            <TouchableOpacity style={styles.itemRow} onPress={() => setVisibleNodeModal(true)} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
              <View style={styles.leftItems}>
                <Image source={require('../../assets/ic_server_node.png')} style={styles.icon} />
                <Text style={styles.itemText}>{i18n.t('item_title_server_node')}</Text>
              </View>
              <View style={styles.rightItem}>
                <Ionicons name="chevron-forward" size={20} />
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={styles.itemRow} onPress={() => setVisibleLangageModal(true)} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
              <View style={styles.leftItems}>
                <Image source={require('../../assets/ic_language.png')} style={styles.icon} />
                <Text style={styles.itemText}>{i18n.t('item_title_language')}</Text>
              </View>
              <View style={styles.rightItem}>
                <Ionicons name="chevron-forward" size={20} />
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={styles.itemRow} onPress={() => showToast(`${i18n.t("message_clear_webview_cache")}`)} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
              <View style={styles.leftItems}>
                <Image source={require('../../assets/ic_clear_cache.png')} style={styles.icon} />
                <Text style={styles.itemText}> {i18n.t('item_title_clear_webview_cache')}</Text>
              </View>
              <View style={styles.rightItem}>
                <Ionicons name="chevron-forward" size={20} />
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={styles.itemRow} onPress={() => setVisibleAboutModal(true)} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
              <View style={styles.leftItems}>
                <Image source={require('../../assets/ic_info.png')} style={styles.icon} />
                <Text style={styles.itemText}>{i18n.t('title_about_us')}</Text>
              </View>
              <View style={styles.rightItem}>
                {/* <View style={styles.circleMark}>

                </View> */}
                <Ionicons name="chevron-forward" size={20} />
              </View>
            </TouchableOpacity>
          </ScrollView>
        </View>
        <LanguageModal visible={visibleLangagleModal} onClose={setVisibleLangageModal} />
        <CurrentNodeModal visible={visibleNodeModal} onClose={setVisibleNodeModal} />
        <AboutUsModal visible={visibleAboutModal} onClose={setVisibleAboutModal} />
        <MyAssetsModal visible={visibleAssetsModal} onClose={setVisibleAssetsModal} />
      </RootSiblingParent>
    </SafeAreaView>
  );
}

export default MeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(52, 179, 190, 1)',

  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    backgroundColor: 'rgba(52, 179, 190, 1)',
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
    backgroundColor: '#f2eeeeff',
    padding: 0,
  },
  itemView: {
    marginTop: 10,
    backgroundColor: '#f2eeeeff',
  },
  firstRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 15,
    borderBottomColor: '#a4a1a1ff',
    borderBottomWidth: 0.2,
    backgroundColor: 'white',
    marginTop: 10,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 17,
    borderBottomColor: '#a4a1a1ff',
    borderBottomWidth: 0.2,
    backgroundColor: 'white',
  },
  leftItems: {
    flexDirection: 'row',
    justifyContent: 'flex-start'
  },
  rightItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    width: 20,
    height: 20,
    marginRight: 10,
  },
  itemText: {
    fontSize: 13,
  },
  circleMark: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'red',
  }

})