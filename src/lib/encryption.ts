import nacl from 'tweetnacl';

/**
 * Generate a random encryption key for a conversation
 */
export function generateEncryptionKey(): Uint8Array {
  return nacl.randomBytes(32); // 256-bit key
}

/**
 * Convert Uint8Array to Base64 string
 */
export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Convert Base64 string to Uint8Array
 */
export function base64ToBytes(base64: string): Uint8Array {
  try {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch (e) {
    console.error('Error decoding base64:', e);
    throw new Error('Invalid Base64 string');
  }
}

/**
 * Encrypt a message using the shared key
 * Uses XSalsa20-Poly1305 (authenticated encryption)
 */
export function encryptMessage(message: string, keyBase64: string): {
  encryptedMessage: string;
  nonce: string;
} {
  try {
    const key = base64ToBytes(keyBase64);
    if (key.length !== 32) {
      throw new Error('Invalid key length. Expected 32 bytes.');
    }

    const messageBytes = new TextEncoder().encode(message);
    const nonce = nacl.randomBytes(24); // 192-bit nonce for XSalsa20-Poly1305

    const encryptedContent = nacl.secretbox(messageBytes, nonce, key);

    if (!encryptedContent) {
      throw new Error('Encryption failed');
    }

    return {
      encryptedMessage: bytesToBase64(encryptedContent),
      nonce: bytesToBase64(nonce),
    };
  } catch (e) {
    console.error('Encryption error:', e);
    throw new Error(`Message encryption failed: ${e instanceof Error ? e.message : 'Unknown error'}`);
  }
}

/**
 * Decrypt a message using the shared key
 */
export function decryptMessage(
  encryptedMessageBase64: string,
  nonceBase64: string,
  keyBase64: string
): string {
  try {
    const key = base64ToBytes(keyBase64);
    const encryptedMessage = base64ToBytes(encryptedMessageBase64);
    const nonce = base64ToBytes(nonceBase64);

    if (key.length !== 32) {
      throw new Error('Invalid key length. Expected 32 bytes.');
    }
    if (nonce.length !== 24) {
      throw new Error('Invalid nonce length. Expected 24 bytes.');
    }

    const decryptedBytes = nacl.secretbox.open(encryptedMessage, nonce, key);

    if (!decryptedBytes) {
      throw new Error('Decryption failed - authentication tag verification failed');
    }

    return new TextDecoder().decode(decryptedBytes);
  } catch (e) {
    console.error('Decryption error:', e);
    throw new Error(`Message decryption failed: ${e instanceof Error ? e.message : 'Unknown error'}`);
  }
}

/**
 * Encrypt binary data (like audio)
 */
export function encryptBinary(data: Uint8Array, keyBase64: string): {
  encryptedData: string;
  nonce: string;
} {
  try {
    const key = base64ToBytes(keyBase64);
    if (key.length !== 32) {
      throw new Error('Invalid key length. Expected 32 bytes.');
    }

    const nonce = nacl.randomBytes(24);
    const encryptedContent = nacl.secretbox(data, nonce, key);

    if (!encryptedContent) {
      throw new Error('Binary encryption failed');
    }

    return {
      encryptedData: bytesToBase64(encryptedContent),
      nonce: bytesToBase64(nonce),
    };
  } catch (e) {
    console.error('Binary encryption error:', e);
    throw new Error(`Binary encryption failed: ${e instanceof Error ? e.message : 'Unknown error'}`);
  }
}

/**
 * Decrypt binary data (like audio)
 */
export function decryptBinary(
  encryptedDataBase64: string,
  nonceBase64: string,
  keyBase64: string
): Uint8Array {
  try {
    const key = base64ToBytes(keyBase64);
    const encryptedData = base64ToBytes(encryptedDataBase64);
    const nonce = base64ToBytes(nonceBase64);

    if (key.length !== 32) {
      throw new Error('Invalid key length. Expected 32 bytes.');
    }
    if (nonce.length !== 24) {
      throw new Error('Invalid nonce length. Expected 24 bytes.');
    }

    const decryptedBytes = nacl.secretbox.open(encryptedData, nonce, key);

    if (!decryptedBytes) {
      throw new Error('Binary decryption failed - authentication tag verification failed');
    }

    return decryptedBytes;
  } catch (e) {
    console.error('Binary decryption error:', e);
    throw new Error(`Binary decryption failed: ${e instanceof Error ? e.message : 'Unknown error'}`);
  }
}
