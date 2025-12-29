
import { NodeStatus } from "./wallet/nodeSlice";

const DEFAULT_PING_TIMEOUT = 3000; // ms

export async function pingNode(
  url: string,
  timeout = 3000
): Promise<{ speedMs: number; blockHeight: number }> {
  let speedMs = 9999;
  let blockHeight = 0;

  const start = Date.now();

  // --------------------------
  // 1. Measure Speed (never blocked by blockHeight)
  // --------------------------
  try {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);

    // Light request to measure speed
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        method: "eth_blockNumber",
        params: [],
        id: 1,
      }),
      signal: controller.signal,
    });

    clearTimeout(id);
    speedMs = Date.now() - start;
  } catch {
    // speed failed → keep speedMs = fallback
    
  }

  // --------------------------
  // 2. Fetch BlockHeight (optional)
  // --------------------------
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        method: "eth_blockNumber",
        params: [],
        id: 2,
      }),
    });

    const json = await res.json();
    const parsedHeight = parseInt(json?.result ?? "0", 16);

    if (!isNaN(parsedHeight)) blockHeight = parsedHeight;
  } catch {
    
    // blockHeight failed → keep blockHeight = 0
  }

  // --- always return speedMs + blockHeight safely ---
  return { speedMs, blockHeight };
}


// export async function getFastestNode(nodes: NodeStatus[], timeout = DEFAULT_PING_TIMEOUT) {
//   // Filter out nodes without URLs
//   const validNodes = nodes.filter(n => n.url);

//   const jobs = validNodes.map(async n => {
//     const { speedMs, blockHeight } = await pingNode(n.url!, timeout); // never undefined
//     return { ...n, speedMs, blockHeight };
//   });

//   const results = await Promise.allSettled(jobs);

//   const nodesWithSpeeds = results.map((r, i) =>
//     r.status === "fulfilled"
//       ? (r.value as NodeStatus)
//       : { ...validNodes[i], speedMs: 9999 }
//   );

//   nodesWithSpeeds.sort((a, b) => (a.speedMs ?? 9999) - (b.speedMs ?? 9999));
//   return nodesWithSpeeds[0] || nodes[0]; // fallback to first node
// }

// export async function getFastestNode(nodes: NodeStatus[], timeout = DEFAULT_PING_TIMEOUT) {
//   const validNodes = nodes.filter(n => n.url);
//   if (validNodes.length === 0) return nodes[0];

//   // Create AbortControllers for each request
//   const controllers = validNodes.map(() => new AbortController());

//   // Start ping jobs that resolve as soon as speedMs is known
//   const jobs = validNodes.map((node, index) =>
//     new Promise(async (resolve) => {
//       try {
//         const result = await pingNode(node.url!, timeout);
//         resolve({ ...node, ...result, _index: index });
//       } catch (_) {
//         resolve(null);
//       }
//     })
//   );

//   // Wait for the first successful node
//   let fastest: any = null;

//   while (jobs.length && !fastest) {
//     fastest = await Promise.race(jobs);
//   }

//   // If nothing returned → fallback
//   if (!fastest) {
//     return nodes[0];
//   }

//   const winningIndex = fastest._index;

//   // Abort all other slow requests
//   controllers.forEach((ctrl, i) => {
//     if (i !== winningIndex) ctrl.abort();
//   });

//   // Clean return object
//   delete fastest._index;

//   return fastest as NodeStatus;
// }

// export async function getFastestNode(nodes: NodeStatus[], timeout = DEFAULT_PING_TIMEOUT) {
//   const validNodes = nodes.filter(n => n.url);
//   if (validNodes.length === 0) return nodes[0];

//   const jobs = validNodes.map((node) =>
//     pingNode(node.url!, timeout)
//       .then(result => ({ ...node, ...result }))   // success → candidate
//       .catch(() => Promise.reject())              // failure → remove from race
//   );

//   try {
//     // returns the FIRST *successful* one
//     const fastest = await Promise.any(jobs);
//     return fastest;
//   } catch (err) {
//     // all nodes failed
//     return nodes[0];
//   }
// }

export async function getFastestNode(nodes: NodeStatus[], timeout = DEFAULT_PING_TIMEOUT) {
  const validNodes = nodes.filter(n => n.url);
  if (validNodes.length === 0) return nodes[0];

  const jobs = validNodes.map((node) =>
    pingNode(node.url!, timeout).then(result => {

      // Reject nodes that failed speed test
      if (!result || result.speedMs === 9999) {
        return Promise.reject("speed failed");
      }

      return { ...node, ...result };
    })
  );

  try {
    return await Promise.any(jobs);    // first truly working node
  } catch {
    return nodes[0];                   // all failed
  }
}


export async function getFailedNodes(
  nodes: NodeStatus[],
  timeout = DEFAULT_PING_TIMEOUT
) {
  const validNodes = nodes.filter(n => n.url);
  if (validNodes.length === 0) return [];

  const results = await Promise.all(
    validNodes.map(async (node) => {
      const result = await pingNode(node.url!, timeout);

      return {
        ...node,
        ...result,
        failed: result.speedMs === 9999
      };
    })
  );

  // Return ONLY nodes that failed
  return results.filter(n => n.failed);
}

export function getFastestAvailableNode(nodes: NodeStatus[]): NodeStatus | null {
  if (!nodes || nodes.length === 0) return null;

  const validNodes = nodes.filter(n => 
    typeof n.speedMs === "number" &&
    n.speedMs !== 9999 &&
    n.speedMs !== null &&
    n.speedMs !== undefined
  );

  if (validNodes.length === 0) return null;

  // sort by speedMs (ascending)
  validNodes.sort((a, b) => (a.speedMs! - b.speedMs!));

  return validNodes[0];   // fastest node
}