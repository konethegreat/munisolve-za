import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import * as nodeModule from 'node:module';

const sentinelContext = { _contextName: 'AuthContext' };
globalThis.__useAuthTestContext = sentinelContext;
globalThis.__useAuthTestUseContext = () => null;

const reactMockSource =
  'export function useContext(ctx) { return globalThis.__useAuthTestUseContext(ctx); }';
const authContextMockSource =
  'export const AuthContext = globalThis.__useAuthTestContext;';

if (typeof nodeModule.registerHooks === 'function') {
  nodeModule.registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === 'react') {
        return { shortCircuit: true, url: 'test-mock:react' };
      }
      if (specifier === '../context/AuthContext') {
        return { shortCircuit: true, url: 'test-mock:auth-context' };
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url === 'test-mock:react') {
        return { shortCircuit: true, format: 'module', source: reactMockSource };
      }
      if (url === 'test-mock:auth-context') {
        return { shortCircuit: true, format: 'module', source: authContextMockSource };
      }
      return nextLoad(url, context);
    },
  });
} else {
  const loaderSource = `
export async function resolve(specifier, context, nextResolve) {
  if (specifier === 'react') {
    return { shortCircuit: true, url: 'test-mock:react' };
  }
  if (specifier === '../context/AuthContext') {
    return { shortCircuit: true, url: 'test-mock:auth-context' };
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url === 'test-mock:react') {
    return { shortCircuit: true, format: 'module', source: ${JSON.stringify(reactMockSource)} };
  }
  if (url === 'test-mock:auth-context') {
    return { shortCircuit: true, format: 'module', source: ${JSON.stringify(authContextMockSource)} };
  }
  return nextLoad(url, context);
}
`;
  nodeModule.register(`data:text/javascript,${encodeURIComponent(loaderSource)}`);
}

const { useAuth } = await import('./useAuth.js');

afterEach(() => {
  globalThis.__useAuthTestUseContext = () => null;
});

test('useAuth returns the AuthContext value when inside AuthProvider', () => {
  const authValue = {
    user: { id: 'u1', role: 'CITIZEN' },
    token: 'jwt-123',
    loading: false,
    isAuthenticated: true,
  };
  let receivedContext = null;
  globalThis.__useAuthTestUseContext = (ctx) => {
    receivedContext = ctx;
    return authValue;
  };

  const result = useAuth();
  assert.equal(receivedContext, sentinelContext);
  assert.equal(result, authValue);
});

test('useAuth throws a descriptive error when AuthContext is null', () => {
  globalThis.__useAuthTestUseContext = () => null;

  assert.throws(
    () => useAuth(),
    {
      name: 'Error',
      message: 'useAuth must be used within an AuthProvider',
    },
  );
});

test('useAuth throws a descriptive error when AuthContext is undefined', () => {
  globalThis.__useAuthTestUseContext = () => undefined;

  assert.throws(
    () => useAuth(),
    {
      name: 'Error',
      message: 'useAuth must be used within an AuthProvider',
    },
  );
});
