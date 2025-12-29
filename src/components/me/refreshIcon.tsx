import React, { useRef, useEffect } from 'react';
import { TouchableOpacity, Animated, Easing, Image } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '../../store/store';
import { refreshPortfolioData } from '../../utils/wallet/walletSlice';
import Icon from 'react-native-vector-icons/Feather';

const RefreshIcon = () => {
    const dispatch = useDispatch<AppDispatch>();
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
                    spinAnimation(); // continue spinning while loading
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

    const handlePress = async () => {
        // Just dispatch the refresh — the slice automatically sets loading=true/false
        await dispatch(refreshPortfolioData());
    };

    return (
        <TouchableOpacity onPress={handlePress} disabled={loading}>
            <Animated.View style={{ transform: [{ rotate: spin }] }}>
                <Image
                    source={require('../../../assets/ic_refresh_z.png')}
                    style={{ width: 20, height: 20, tintColor: 'white' }}
                />
            </Animated.View>
        </TouchableOpacity>
    );
};

export default RefreshIcon;
