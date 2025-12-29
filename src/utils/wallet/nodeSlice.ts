import { createSlice, PayloadAction, createAsyncThunk } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getFailedNodes, getFastestNode, pingNode } from '../nodeUtils'
import { fetchTokens } from './tokenSlice';
import { AppDispatch, RootState } from '../../store/store';
export type NodeStatus = {
    name: string;
    url: string;
    speedMs?: number;
    blockHeight?: number;
    status?: string;
};

interface NodeState {
    nodes: NodeStatus[];
    activeNode: NodeStatus | null;
    loading: boolean;
}
const DEFAULT_NODE: NodeStatus = {
    name: "BSC-nodereal",
    url: "https://binance.nodereal.io",
};

const initialNodes: NodeStatus[] = [
    { name: "BSC-nodereal", url: "https://binance.nodereal.io" },
    { name: "BSC-nodeclud", url: "https://rpc-bsc.48.club" },
    { name: "BSC-bnbchain4", url: "https://bsc-dataseed4.bnbchain.org" },
    { name: "BSC-ninicoin2", url: "https://bsc-dataseed2.ninicoin.io" },
    { name: "BSC-smart-public", url: "https://binance-smart-chain-public.nodies.app" },
    { name: "BSC-defibit-3", url: "https://bsc-dataseed3.defibit.io" },
    { name: "BSC-defibit-4", url: "https://bsc-dataseed4.defibit.io" },
    { name: "BSC-defibit-1", url: "https://bsc-dataseed1.defibit.io" },
];

const STORAGE_KEY = 'custom_nodes';
const SELECT_NODE_STORAGE_KEY = 'selected_nodes';

export const loadNodes = createAsyncThunk('nodes/loadNodes', async () => {
    const data = await AsyncStorage.getItem(STORAGE_KEY);
    const customNodes = data ? JSON.parse(data) : [];

    // Merge default, initial, and custom nodes (dedup by URL)
    const merged = [...initialNodes, ...customNodes].filter(
        (node, index, self) =>
            index === self.findIndex((n) => n.url === node.url)
    );

    return merged;
});
export const loadActiveNode = createAsyncThunk('nodes/loadAciveNode', async () => {
    const data = await AsyncStorage.getItem(SELECT_NODE_STORAGE_KEY);
    const customNode = data ? JSON.parse(data) : null;
    return customNode;
});

export const saveNodes = async (nodes: NodeStatus[]) => {
    const customOnly = nodes.filter((n) => !initialNodes.some((def) => def.url === n.url));
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(customOnly));
}

export const saveActiveNode = async (nodes: NodeStatus[], activeNode: NodeStatus | null) => {
    if (activeNode !== null)
        await AsyncStorage.setItem(SELECT_NODE_STORAGE_KEY, JSON.stringify(activeNode))
    else
        await AsyncStorage.setItem(SELECT_NODE_STORAGE_KEY, JSON.stringify(nodes[0]));
}

export const initializeNodesOnStartup1 = createAsyncThunk(
    "nodes/initialize",
    async (_, { dispatch }) => {
        const nodes = await dispatch(fetchRecommendedNodes()).unwrap();
        //const fastest = await getFastestNode(nodes)
        const fastest = await getFailedNodes(nodes)
       
        await dispatch(setActiveNode(fastest[0]));
        await saveActiveNode(nodes, fastest[0]);

    }
);

export const initializeNodesOnStartup = createAsyncThunk<void, void, {dispatch: AppDispatch; state: RootState}>(
    "nodes/initialize",
    async (_, { dispatch }) => {
        const nodes = await dispatch(fetchRecommendedNodes()).unwrap();
        const fastest = await getFastestNode(nodes)
        
        await dispatch(setActiveNode(fastest));
        await saveActiveNode(nodes, fastest);

    }
);
export const fetchRecommendedNodes = createAsyncThunk(
    "nodes/fetchFastNodes",
    async (_, { dispatch }) => {
        const merged = await dispatch(loadNodes()).unwrap();
        const apiNodes = await dispatch(fetchNodesFromApi()).unwrap() ?? [];
        if (apiNodes) {
            const nodes = [...merged, ...apiNodes].filter(
                (node, index, self) => index === self.findIndex(n => n.url === node.url)
            );
            dispatch(setNodes(nodes));
            await saveNodes(nodes);
            return nodes
        } else {
            return merged
        }
    }
)


export const fetchNodesFromApi = createAsyncThunk(
    "nodes/fetchNodes",
    async () => {
        try {
            const res = await fetch('https://ios.peoplerwa.io/api/nodes');
            const json = await res.json();
            if (json.code === 0 && Array.isArray(json.data)) {
                const apiNodes: NodeStatus[] = json.data.map((n: any) => ({
                    name: n.title,
                    url: n.url,
                }));
                return apiNodes
            } else {
                return [];
            }
        } catch (error) {
            return [];
        }
    }
);

const nodeSlice = createSlice({
    name: 'nodes',
    initialState: {
        nodes: initialNodes,
        activeNode: null,
        loading: false
    } as NodeState,
    reducers: {
        setNodes(state, action: PayloadAction<NodeStatus[]>) {
            state.nodes = action.payload;
        },
        addCustomNode: (state, action: PayloadAction<NodeStatus>) => {
            state.nodes.push(action.payload);
            saveNodes(state.nodes);
        },

        setActiveNode: (state, action: PayloadAction<NodeStatus>) => {
            state.activeNode = action.payload;
            saveActiveNode(state.nodes, state.activeNode);
        },

        setNodeSpeeds: (state, action: PayloadAction<NodeStatus[]>) => {
            state.nodes = action.payload;
        },
        // updateNodeStatus: (state, action: PayloadAction<NodeStatus>) => {
        //     const index = state.nodes.findIndex(n => n.url === action.payload.url);
        //     if (index !== -1) {
        //         state.nodes[index] = { ...state.nodes[index], ...action.payload };
        //     }
        // },
        updateNodeStatus: (state, action: PayloadAction<NodeStatus>) => {
            const index = state.nodes.findIndex(n => n.url === action.payload.url);

            // Update in the nodes array
            if (index !== -1) {
                state.nodes[index] = { ...state.nodes[index], ...action.payload };
            }

            // ⬅️ NEW: If this node is the active node, update it too
            if (state.activeNode?.url === action.payload.url) {
                state.activeNode = { ...state.activeNode, ...action.payload };
            }
        },
    },
    extraReducers(builder) {
        builder
            .addCase(loadNodes.pending, (state) => {
                state.loading = true;
            })
            .addCase(loadNodes.fulfilled, (state, action) => {
                state.nodes = action.payload;
                state.loading = false;
            })
            .addCase(loadNodes.rejected, (state) => {
                state.loading = false;
            })
            .addCase(loadActiveNode.pending, (state) => {
                state.loading = true;
            })
            .addCase(loadActiveNode.fulfilled, (state, action) => {
                state.activeNode = action.payload;
                state.loading = false;
            })
            .addCase(loadActiveNode.rejected, (state) => {
                state.loading = false;
            });
    },
});

export const { setNodes, addCustomNode, setActiveNode, setNodeSpeeds, updateNodeStatus } = nodeSlice.actions;

export default nodeSlice.reducer;