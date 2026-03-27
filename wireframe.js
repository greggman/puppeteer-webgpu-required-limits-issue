function assert(condition, ...args) {
  if (!condition) {
    console.error('ASSERTION FAILED:', ...args);
    throw new console.error(`Assertion failed: ${args.join(' ')}`);
  }
}

function fail(msg) {
  console.error(msg);
  throw new console.error(msg);
}

async function main() {
  const adapter = await navigator.gpu?.requestAdapter({
    featureLevel: 'compatibility',
  });
  const { maxStorageBuffersInVertexStage } = adapter?.limits ?? {};
  console.log('adapter.limits.maxStorageBuffersInVertexStage:', maxStorageBuffersInVertexStage);
  console.log('adapter.features:', [...adapter?.features].join(', '));
  if (maxStorageBuffersInVertexStage < 2) {
    console.log('your device does not support support the needed functionality for this example');
    return;
  }
  const deviceRequest = {
    requiredLimits: {
      maxStorageBuffersInVertexStage,
    },
  };
  console.log(`device = adapter.requestDevice(${JSON.stringify(deviceRequest, null, 2)})`);
  const device = await adapter?.requestDevice(deviceRequest);
  if (!device) {
    fail('need a browser that supports WebGPU');
    return;
  }
  console.log('device.limits.maxStorageBuffersInVertexStage:', device.limits.maxStorageBuffersInVertexStage);
  console.log('device.features:', [...device.features].join(', '));
  assert(
    device.limits.maxStorageBuffersInVertexStage === maxStorageBuffersInVertexStage,
    'device limits do not match required limits',
  );
  console.log('--done--');
}

main();
