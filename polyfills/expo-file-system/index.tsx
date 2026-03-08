const PREFIX = '__expo_fs__:';

export const documentDirectory = 'file:///expo-file-system/documents/';
export const cacheDirectory = 'file:///expo-file-system/cache/';

function storageKey(uri: string): string {
  return PREFIX + uri;
}

export async function readAsStringAsync(uri: string, _options?: any): Promise<string> {
  const data = localStorage.getItem(storageKey(uri));
  if (data === null) {
    throw new Error(`File not found: ${uri}`);
  }
  return data;
}

export async function writeAsStringAsync(uri: string, contents: string, _options?: any): Promise<void> {
  localStorage.setItem(storageKey(uri), contents);
}

export async function deleteAsync(uri: string, _options?: any): Promise<void> {
  localStorage.removeItem(storageKey(uri));
}

export async function getInfoAsync(uri: string, _options?: any): Promise<{
  exists: boolean;
  isDirectory: boolean;
  size: number;
  modificationTime: number;
  uri: string;
}> {
  const data = localStorage.getItem(storageKey(uri));
  if (data === null) {
    return { exists: false, isDirectory: false, size: 0, modificationTime: 0, uri };
  }
  return {
    exists: true,
    isDirectory: false,
    size: new Blob([data]).size,
    modificationTime: Date.now() / 1000,
    uri,
  };
}

export async function makeDirectoryAsync(_uri: string, _options?: any): Promise<void> {
  // No-op on web — directories are implicit
}

export async function copyAsync(_options: { from: string; to: string }): Promise<void> {
  const data = localStorage.getItem(storageKey(_options.from));
  if (data === null) throw new Error(`File not found: ${_options.from}`);
  localStorage.setItem(storageKey(_options.to), data);
}

export async function moveAsync(_options: { from: string; to: string }): Promise<void> {
  await copyAsync(_options);
  localStorage.removeItem(storageKey(_options.from));
}

export const EncodingType = {
  UTF8: 'utf8',
  Base64: 'base64',
};
